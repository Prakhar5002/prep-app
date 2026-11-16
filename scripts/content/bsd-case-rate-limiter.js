window.PREP_SITE.registerTopic({
  id: "bsd-case-rate-limiter",
  module: 'backend-sd',
  title: "Distributed Rate Limiter",
  estimatedReadTime: "55 min",
  tags: ["system-design","rate-limiting","redis-cluster","hot-key","multi-region","fail-open","fail-closed","api-gateway","load-shedding","quotas","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A distributed rate limiter checks on every request whether a caller is still within its allowance, across many servers. Counters live in a shared store like Redis, updated with <strong>one atomic script per check</strong>, so two servers can't both let through the last request. It must answer in about a millisecond, and fail open if the store is down.</p>
  <p class="interview-say-why"><span>Why it matters</span> It protects your API from abuse and overload, and it sits on the critical path of every request.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into the algorithms, like token bucket, and the failure behaviour, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Enforce limits in layers: coarse per-IP limits at the edge, per-key and per-tenant limits at each region's gateway against that region's Redis Cluster (one atomic script per check), and capacity protection (concurrency limits, load shedding) inside services. Treat the limiter as a dependency on every request: it must answer in ~1-2 ms, stay inside the region, and degrade to per-node local limits instead of taking the API down.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>The numbers drive the shape.</strong> 300K req/s at peak × ~2 rules = ~600K checks/s. A token-bucket script costs several Redis commands, so plan ~30-50K scripts/s per primary and run them at about half that. Result: ~30 primaries across 3 regions. Live state is only a few GB, so <em>ops/s and hot keys</em> are the binding limits, not RAM.</li>
    <li><strong>Every check is a write</strong>, so no read cache helps. Only edge filtering, a local deny cache and leasing for high-rate keys cut Redis load.</li>
    <li><strong>Enforce per region by default.</strong> A synchronous cross-region check costs 20-200 ms against a 1-2 ms budget, so it never goes on the hot path. A global limit is either split across regions by traffic share and synced asynchronously (worst-case over-admission ≈ R × the remaining budget, during one sync interval), or the tenant is pinned to a home region.</li>
    <li><strong>A hot key is one tenant on one shard.</strong> A tenant-wide 50K/s limit is one key, so one slot, so one primary, which is already at its ceiling. Fix it with leasing (debit model): each gateway debits B tokens from the central bucket and spends them locally, so Redis ops fall by B. Nothing is admitted beyond the bucket, but up to C + gateways × B can arrive as one burst. Lease only high-rate keys: on a "5 logins a minute" limit one gateway would hoard the whole budget while the others return false 429s.</li>
    <li><strong>The fail mode is set per rule.</strong> The default is <em>fail-to-local</em>: each gateway enforces limit ÷ N on its own. Fail-open is for cheap reads. Fail-closed is for endpoints where an uncounted request costs real money (SMS/OTP sends, card attempts). Put a 5-10 ms timeout and a circuit breaker in front of every limiter call.</li>
    <li><strong>Rate limits, quotas and load shedding are three different systems.</strong> Per-second limits are approximate and ephemeral (Redis). Monthly quotas are durable and must be close to exact (stream + database). Load shedding protects capacity even when every client is under its limit.</li>
    <li><strong>Redis replication is asynchronous:</strong> a failover loses recent counts and buckets refill (a short extra burst). Security state like lockouts belongs in a durable store.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Answering "token bucket in Redis with a Lua script" and stopping there. That is the LLD answer (<a href="#/topic/lld-rate-limiter">Rate Limiter (LLD)</a>). The HLD interviewer then asks: one Redis or thirty? Which region owns the counter? What happens to the API when Redis is down? What does your biggest customer do to one shard? Where in the stack does this run, and what protects you when every client is under its limit but the backend is still overloaded? The second classic mistake is "fail closed for safety", which turns a cache outage into a full API outage.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"The limiter sits on every request, so it gets a 1-2 ms budget and a 5-10 ms timeout. If it can't answer, each gateway falls back to its share of the limit locally. That is slightly loose, but it is never an outage. The only exceptions are routes where an uncounted request costs money."</div>
  <div class="revision-say">"Limits are enforced per region against regional Redis. A global limit is either split by traffic share and synced asynchronously, which bounds over-admission to one sync interval, or the tenant is pinned to a home region. I would not put a cross-region round trip on the check path."</div>
  <div class="revision-say">"Our biggest tenant's 50K/s limit is one key on one shard, so gateways lease tokens in batches of about 100. Redis then sees ~500 ops/s for that tenant, and the tokens in flight are about 50 ms of their traffic: a timing burst, not over-admission. Low limits like login attempts never lease, because one gateway would hoard the budget."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<p>A rate limiter answers one question on every request: <em>"is this caller still within its allowance?"</em> Asked of a single process, it is an LLD exercise: pick an algorithm, keep a map, make it thread-safe. That is covered in <a href="#/topic/lld-rate-limiter">Rate Limiter (LLD)</a>, along with the five algorithms, the Lua script and the class design. This page is the <strong>distributed</strong> version: hundreds of gateway instances, several regions, a sharded store, a biggest customer, and failures. The algorithm is the easy 10%.</p>

<div class="callout insight"><div class="callout-title">What a deep interviewer is really testing</div>
<p>Whether you treat the limiter as <strong>a dependency on the critical path of every request</strong>: its latency budget, its failure mode, the shard holding the hottest key, and the speed of light between regions.</p></div>

<h3>Functional requirements</h3>
<ul>
  <li>Limit by a <strong>key</strong>: IP, API key, user, tenant, route, or a combination (a tenant on <code>POST /search</code>). <strong>Several rules per request</strong>; deny if <em>any</em> is over.</li>
  <li><strong>Configurable rules:</strong> per plan, per-customer overrides, rate plus burst, a cost per request (an export costs 50, a GET 1).</li>
  <li><strong>Standard responses:</strong> 429 with <code>Retry-After</code> plus remaining/reset headers.</li>
  <li><strong>Operability:</strong> shadow ("log-only") mode for new rules, dashboards of who is limited, an emergency override.</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Latency:</strong> adds ≤ ~1-2 ms at p99; it runs on every request.</li>
  <li><strong>Availability:</strong> a limiter failure must <em>not</em> become an API outage.</li>
  <li><strong>Accuracy:</strong> approximate is fine for per-second/minute limits (a short burst over); not for paid quotas or security limits.</li>
  <li><strong>Scale and shape:</strong> hundreds of thousands of checks/s, millions of keys, a heavy tail of big tenants, 3 regions with some customers calling all of them.</li>
</ul>

<h3>Clarifying questions, and how each answer changes the design</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design becomes</th></tr></thead>
  <tbody>
    <tr><td>What is the limit protecting: our capacity, fairness between tenants, cost of a downstream (SMS, LLM, card network), or security (brute force)?</td><td>Capacity</td><td>You actually need load shedding and concurrency limits in services, keyed on our health rather than on the caller. A per-client limit does not protect capacity when the limits add up to more than you have.</td></tr>
    <tr><td></td><td>Cost or security</td><td>Low limits, high accuracy, fail-closed or fail-to-strict-local, and durable lockout state. Leasing is not allowed.</td></tr>
    <tr><td>Per second/minute, or per month?</td><td>Per month (billing quota)</td><td>A different system: durable usage events → aggregation → database, exact counting with idempotency, and minutes of lag are acceptable. Do not keep monthly quotas only in Redis.</td></tr>
    <tr><td>Is the limit global, or per region?</td><td>"10K/min globally, from any region"</td><td>Async cross-region sync or home-region pinning (deep dive 2). If per region is acceptable, regions stay independent and everything is simpler.</td></tr>
    <tr><td></td><td>No, never over (e.g. a contractual cap on a paid API)</td><td>A central counter with a synchronous check, cost-weighted. Accept the latency, or do a pre-authorise/reserve step like a card hold.</td></tr>
    <tr><td>Who are the callers: our own apps, partners with API keys, anonymous traffic?</td><td>Anonymous and public</td><td>IP/ASN limits at the edge come first. Limiter state is created only after the key is validated, because otherwise random keys explode memory.</td></tr>
    <tr><td>How skewed is traffic? What is the biggest tenant's limit?</td><td>One tenant at 50K/s</td><td>The hot-key deep dive becomes mandatory (leasing or sub-buckets).</td></tr>
  </tbody>
</table>

<div class="callout note"><div class="callout-title">The three systems people call "rate limiting"</div>
<p><strong>Rate limit</strong> (per second/minute, per client, approximate, ephemeral) · <strong>quota</strong> (per day/month, per account, durable, billed) · <strong>load shedding</strong> (based on our own health, regardless of client). Name all three in the first two minutes, scope to the first, and say where the other two plug in. Stripe's engineering blog (2017) is the well-known public example. It described four limiters in production: a request-rate limiter, a concurrent-requests limiter, a fleet-usage load shedder and a worker-utilisation load shedder. The last two are not about the client at all.</p></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<p>Numbers follow <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: 10⁵ s/day, peak ≈ 3× average, Redis ~100K simple ops/s per instance, same-DC round trip ~0.5 ms, cross-region ~20-80 ms, cross-continent ~100-200 ms. The scenario is <strong>a public API platform</strong> (partners plus our own apps), served from 3 regions.</p>

<h3>1. Traffic: checks per second</h3>
<pre><code class="language-text">API requests:   10¹⁰ / day  ÷ 10⁵ s       ≈ 100K req/s average
Peak (× 3):                                ≈ 300K req/s
Rules checked in Redis per request: ~2  (key/user + tenant or route;
  the per-IP rule runs at the edge, not in Redis)
Checks:         300K × 2                   ≈ 600K checks/s at peak
Busiest region carries ~½:                 ≈ 150K req/s, 300K checks/s
</code></pre>
<p><strong>Decision:</strong> 600K checks/s is beyond any single box. The old "50K checks/s, one Redis is enough" answer only holds for a single-region product about 10× smaller. Here the store is sharded, and there is one cluster <em>per region</em> (next point).</p>

<h3>2. Read:write ratio: 1:1, and why that matters</h3>
<p>Every check reads a counter and writes it back atomically, so there is no read-mostly path to cache. Fewer Redis ops come only from dropping traffic at the edge, a local deny cache (an over-limit client on a low-rate or windowed key costs zero ops until reset), and leasing tokens for high-rate keys (deep dive 3).</p>
<p><strong>Decision:</strong> no "cache in front of the limiter" box in the diagram. That would be a red flag.</p>

<h3>3. Redis capacity: primaries per region</h3>
<pre><code class="language-text">Simple GET/SET:        ~100K ops/s per primary (single-threaded execution)
Token-bucket script:   TIME + HMGET + HSET + PEXPIRE, ~4 commands
  → plan ~30-50K scripts/s per primary, run at ~50% → ~20K/s planned
Busiest region:        300K ÷ 20K  ≈ 15 primaries (+15 replicas)
Other two regions:     ~180K and ~120K checks/s → ~9 and ~6 primaries
Total:                 ~30 primaries, ~60 nodes with replicas
</code></pre>
<p><strong>Decision:</strong> a Redis Cluster per region, sharded by key, one replica per primary. The 50% headroom matters because traffic per shard is uneven (hot keys), and losing one primary moves its load to a freshly promoted replica. The planning figures are ranges; benchmark the actual script with <code>redis-benchmark</code> or your load tool before committing to a count.</p>

<h3>4. Memory: small, and that is the point</h3>
<pre><code class="language-text">Active keys in a 10-min window: ~2×10⁷ callers × 2 rules = 4×10⁷ keys
Per key: key name ~40 B + small hash (2 fields) + Redis overhead
         ≈ 150-250 B → call it 200 B
Total:   4×10⁷ × 200 B ≈ 8 GB globally; busiest region ~4 GB
         over 15 primaries ≈ 300 MB each
</code></pre>
<p><strong>Decision:</strong> RAM is not the constraint, so the shard count comes from ops/s (point 3). Keys get a TTL of "time until the bucket is full again", so idle callers cost nothing. <strong>The danger is key cardinality under attack.</strong> A script sending random API keys at 1M req/s would create 1M keys/s × 200 B = 200 MB/s, spread over all ~15 shards: ~12 GB per minute of key TTL, enough to fill the cluster's spare memory within tens of minutes and evict real counters. So limiter state is created only <em>after</em> the API key is validated, and unauthenticated traffic is limited by IP/ASN at the edge.</p>

<h3>5. Durable storage per year</h3>
<pre><code class="language-text">Rules + overrides: ~10⁵ rules × ~1 KB        ≈ 100 MB (fits anywhere)
Log every decision: 300K/s × 200 B = 60 MB/s ≈ 5 TB/day  ← don't
Log denies only (say ~1% of requests):
                    3K/s × 200 B = 0.6 MB/s  ≈ 50 GB/day → keep ~14 days
Allowed traffic:    metrics counters (per rule, per tenant), not logs
</code></pre>
<p><strong>Decision:</strong> limiter <em>state</em> has no durable storage at all. It is ephemeral by design. What you keep is rules (Postgres, replicated, pushed out to gateways) and <em>deny</em> events (a stream, then cheap storage). If the interviewer adds monthly billing quotas, that is a separate usage pipeline (Variant A in Examples).</p>

<h3>6. Bandwidth and latency</h3>
<pre><code class="language-text">Per check on the wire: ~200 B request (EVALSHA, sha, key, args)
                       + ~50 B reply ≈ 250 B
600K checks/s × 250 B  ≈ 150 MB/s ≈ 1.2 Gbps globally (~0.6 in busiest)
Latency: same-DC RTT ~0.1-0.5 ms + script ~10-50 µs → p50 ~0.5-1 ms
Cross-region RTT 20-80 ms; cross-continent 100-200 ms
</code></pre>
<p><strong>Decision:</strong> bandwidth is a non-issue against 10-25 Gbps NICs. The number that shapes the design is <strong>RTT</strong>. The check budget is ~1-2 ms, and one cross-region hop is 10-100× that. So <em>the counter must live in the same region as the request</em>, and the 2 rule checks must be sent in parallel or pipelined, not one after the other.</p>

<h3>7. Gateway fleet and connections</h3>
<pre><code class="language-text">L7 gateway (TLS, auth, limiter call, proxy): plan ~10K req/s per box
  (ranges widely: 5-30K depending on TLS reuse, payloads, plugins)
Busiest region: 150K ÷ 10K ≈ 15 boxes → ~20-25 with N+1 and headroom
Little's law: 300K checks/s × ~1 ms ≈ 300 checks in flight (150K req × 2)
Connections: 25 gateways × 8 workers × 15 shards ≈ 3,000 total
             ≈ 200 per shard  (fine; Redis default maxclients is 10,000)
</code></pre>
<p><strong>Decision:</strong> check limits in the <em>gateway tier</em>, not in every one of 2,000 service pods. 2,000 pods × 4 connections each would put ~8,000 connections on every shard, close to the default <code>maxclients</code> and wasteful in memory and file descriptors. Services keep their own <em>capacity</em> protection (concurrency limits), which needs no shared state.</p>

<h3>8. The hot key, estimated separately</h3>
<pre><code class="language-text">Biggest tenant: tenant-wide limit 50K req/s, and they use it
All 50K checks/s hit ONE key → ONE slot → ONE primary
One primary: ~30-50K scripts/s ceiling → this one tenant saturates it
</code></pre>
<p><strong>Decision:</strong> average load per shard (300K ÷ 15 = 20K) looks fine, but the hottest shard is not. This number alone justifies token leasing for high-rate keys (deep dive 3). As <a href="#/topic/bsd-bb-partitioning">Partitioning</a> puts it, no partitioning scheme spreads a single key.</p>

<h3>API design</h3>
<p><strong>Internal check API</strong> (gateway → limiter). This is the shape Envoy's global rate-limit service uses: a domain plus a list of descriptors, with one decision per descriptor.</p>
<pre><code class="language-text">rpc ShouldRateLimit(Request) returns (Response)
Request  { domain: "public-api",
           descriptors: [ {tenant: "acme"},
                          {api_key: "k_91f", route: "POST /search"} ],
           hits_addend: 1 }            // cost; an export might be 50
Response { overall_code: OK | OVER_LIMIT,
           statuses: [ {code, current_limit, limit_remaining,
                        duration_until_reset}, ... ] }
</code></pre>
<p>Often the "limiter" is a library in the gateway (Envoy filter, Kong plugin, OpenResty Lua) talking to Redis directly; a separate limiter <em>service</em> earns its extra ~0.5 ms hop when gateways, services and batch jobs must share rules and state. The field names above are Envoy RLS v3's; the shape is what matters.</p>

<p><strong>Client-facing contract:</strong></p>
<pre><code class="language-text">HTTP/1.1 429 Too Many Requests
Retry-After: 2
RateLimit-Policy: "burst";q=100;w=1, "daily";q=50000;w=86400
RateLimit: "burst";r=0;t=2
</code></pre>
<p>The <code>RateLimit</code>/<code>RateLimit-Policy</code> fields are from an IETF httpapi <em>draft</em> whose syntax has changed between versions; many APIs still send <code>X-RateLimit-*</code>. Say "429 + Retry-After + remaining/reset headers" and move on.</p>

<p><strong>Admin API:</strong> <code>PUT /v1/rules/{id}</code> with match, key, algorithm, rate, burst, <code>fail_mode</code> (open|local|closed), <code>mode</code> (enforce|shadow) and <code>region_scope</code> (regional|global). Versioned and canaried.</p>

<h3>Data model</h3>
<table>
  <thead><tr><th>Data</th><th>Where</th><th>Shape</th><th>Why there</th></tr></thead>
  <tbody>
    <tr><td>Rules, plans, overrides</td><td>Postgres → pushed to every gateway (watch/stream, e.g. xDS or a config service)</td><td><code>rule(id, match, key_spec, algo, rate, burst, period, fail_mode, mode, version)</code></td><td>Tiny, changes rarely, must be identical everywhere; read locally, never per request</td></tr>
    <tr><td>Token-bucket state</td><td>Regional Redis Cluster</td><td>key <code>rl:{t:acme}:search</code> → hash <code>{tokens, ts}</code>, TTL = time to full</td><td>Atomic per-key update, sub-ms, ephemeral</td></tr>
    <tr><td>Deny cache</td><td>Gateway memory</td><td><code>{key → denied_until}</code>, bounded LRU</td><td>Over-limit client costs 0 Redis ops until reset; pays off for low-rate/windowed keys, not 50K/s buckets (a denial there lasts ~20 µs)</td></tr>
    <tr><td>Deny events, usage</td><td>Kafka → object storage / quotas DB</td><td><code>(ts, rule, key, tenant, region, decision)</code></td><td>Debugging, dashboards, billing; never on the hot path</td></tr>
  </tbody>
</table>
<p>The <code>{…}</code> in a key name is a <strong>Redis Cluster hash tag</strong>: only the part in braces is hashed, so all of a tenant's keys land in the same slot and can be checked by one script. That is useful, but it also makes hot keys worse, which deep dive 3 comes back to.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
  clients: our apps, partner servers, scripts, bots
        │
        ▼
 ┌─────────────── EDGE: anycast PoPs, CDN / WAF ───────────────┐
 │ L0  per-IP / per-ASN volumetric limits, bot rules           │
 │     counted per PoP (approximate). Floods die here.         │
 └──────────────────────────────┬──────────────────────────────┘
                                │ nearest healthy region
       ┌────────────────────────┼─────────────────────────┐
       ▼                        ▼                         ▼
   us-east                  eu-west                   ap-south
 ┌───────────────────────────────────────────────┐   (same shape)
 │ L4 LB → API gateway fleet (~20-25 boxes)      │
 │  1 authn: API key / JWT → tenant, plan        │
 │  2 local: deny cache, leased tokens (hot)     │
 │  3 remote: 1 pipelined call, 5-10 ms timeout ─┼──┐
 │  4 OK → route to service │ OVER → 429         │  │
 │                                               │  ▼
 │  Redis Cluster (limiter state, this region)   │ ~6-15 primaries
 │  ◄────────────────────────────────────────────┼──┘ + replicas
 │                                               │
 │ L2  services: concurrency limits, load shed   │
 │ L3  outbound: shared budget for 3rd-party API │
 └───────┬────────────────────────────▲──────────┘
         │ deny events, metrics       │ rules (versioned push)
         ▼                            │
   Kafka → usage rollups → quotas DB  config service (Postgres)
   region counters ⇄ async sync, only for rules marked "global"
</pre></div>
<p>Read it as <strong>four layers, each with a different key and a different job</strong>: L0 is per-IP at the edge to absorb floods, L1 is per-identity at the gateway for fairness and plan limits, L2 is per-capacity in services to protect ourselves, and L3 is per-dependency outbound to protect someone else. The rest of this page is about L1 at scale and how it interacts with the others.</p>

<h3>The check path</h3>
<p>Authenticate and resolve the identity (unauthenticated requests never create limiter keys) → match rules from the local, pushed copy (no network) → deny cache hit? return 429 → leased tokens for a high-rate key? spend one locally → otherwise <strong>one round trip</strong> with the rule checks pipelined, the script using Redis <code>TIME</code> so all gateways share one clock (algorithm and script: <a href="#/topic/lld-rate-limiter">Rate Limiter (LLD)</a>, Example 2) → set headers, proxy or 429, emit a metric (and a deny event only on deny).</p>

<hr>

<h3>Deep dive 1: Where the limiter lives (edge vs gateway vs service)</h3>
<p>"Put it in the API gateway" is half an answer. Each layer can only limit on what it <em>knows</em>, and each costs something different.</p>
<table>
  <thead><tr><th>Layer</th><th>Knows</th><th>Good for</th><th>Blind to</th><th>State</th></tr></thead>
  <tbody>
    <tr><td>Edge / CDN / WAF</td><td>IP, ASN, geo, TLS fingerprint, path; sometimes a validated JWT</td><td>Volumetric floods, scraping, credential stuffing by IP, protecting origin bandwidth</td><td>Who the user/tenant is; plan; per-tenant fairness; shared NAT IPs</td><td>Per PoP, often approximate (check vendor docs)</td></tr>
    <tr><td>API gateway (L1)</td><td>Authenticated identity, tenant, plan, route, cost</td><td>Plan limits, per-key fairness, per-route limits, 429 contract</td><td>Our real-time capacity; which downstream is struggling</td><td>Regional Redis</td></tr>
    <tr><td>Service (L2)</td><td>Its own health: in-flight requests, queue depth, latency, which DB shard</td><td>Concurrency limits, load shedding, per-tenant limits on one expensive resource</td><td>Global picture across services</td><td>Local, in process. No shared state needed.</td></tr>
    <tr><td>Outbound (L3)</td><td>The third party's limit (e.g. an SMS provider's 100 msg/s)</td><td>Staying under a partner's limit across all workers</td><td>—</td><td>Central bucket, or a queue drained at a fixed rate</td></tr>
  </tbody>
</table>

<p><strong>Why not only at the edge?</strong> The edge counts per IP and per PoP, and does not know the plan. An enterprise behind one NAT looks like one abuser; a botnet of 100K IPs at 1 req/s each looks like 100K normal clients. With <strong>anycast</strong> one client nearly always reaches the same PoP, so per-PoP counting is close to global <em>for that client</em> (Cloudflare's 2017 write-up on its rate limiting relied on this). That is enough for floods, not for contract limits.</p>

<p><strong>Why the gateway is still not enough:</strong> per-client limits do not protect capacity. 10,000 tenants × 100 req/s promises 1M req/s against maybe 300K of capacity; on a busy Monday everyone is under their limit and the backend still melts. That is L2: <strong>adaptive concurrency limits and prioritised load shedding</strong> (<a href="#/topic/be-resilience">Resilience</a>; Ladder 4). Rate limiting is a promise to the client; load shedding is a promise to yourself.</p>

<p><strong>Ordering matters.</strong> The IP limit runs <em>before</em> authentication (or bcrypt on the login path becomes the DoS vector); the identity limit runs after it; cost-based limits run before the expensive work. Which <code>X-Forwarded-For</code> hop to trust is in <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>.</p>

<hr>

<h3>Deep dive 2: Global vs per-region limits</h3>
<p>The customer's contract says "6,000 requests per minute". You serve from us-east, eu-west and ap-south. Where is the counter? There are four answers, and each one has a cost.</p>

<table>
  <thead><tr><th>Option</th><th>How</th><th>Hot-path cost</th><th>Error</th><th>Use when</th></tr></thead>
  <tbody>
    <tr><td>A. Independent per-region limits</td><td>Each region enforces its own share (L/R, or a traffic-weighted share)</td><td>Local only (~1 ms)</td><td>Under-admits a customer concentrated in one region; over-admits up to R× if traffic spreads perfectly and the share is L per region</td><td>Default. Most per-second fairness limits.</td></tr>
    <tr><td>B. One central counter</td><td>All regions call one region's Redis</td><td>+20-200 ms per check (cross-region RTT)</td><td>Exact</td><td>Almost never on the request path. Only for rare, high-value actions where +100 ms is acceptable.</td></tr>
    <tr><td>C. Local enforcement + async sync</td><td>Each region counts locally and broadcasts its deltas every s seconds. Each region enforces against local + last-known remote.</td><td>Local only</td><td>Bounded by staleness: up to ~R × the remaining budget, during one sync interval</td><td>Contractual global limits on per-minute or longer windows</td></tr>
    <tr><td>D. Home-region pinning</td><td>Route every request of a tenant to its home region (by API hostname or the edge)</td><td>Local for home-region callers, +RTT for others</td><td>Exact</td><td>Tenants with data residency anyway; B2B with one main region</td></tr>
  </tbody>
</table>

<p><strong>Why B fails, in numbers:</strong> a 1-2 ms budget against a 20-200 ms RTT, so ap-south pays ~200 ms per request for a counter, and the counter's region becomes a global single point of failure.</p>

<p><strong>How C works, concretely.</strong> Each region's count for a window is its own slot in a <strong>G-counter CRDT</strong> (<code>{us: 1200, eu: 800, ap: 300}</code>); only us-east writes <code>us</code>, so merge is a per-slot max with no conflicts. Each region increments its slot locally on every admit, publishes it every s = 0.5-1 s (batched), and admits only if <code>own + Σ last-known others &lt; L</code>.</p>
<p><strong>The error bound.</strong> During one sync interval a region cannot see what the others admitted. In the worst case, a client who hits all R regions at once at the edge of the window gets the remaining budget spent in every region before anyone hears from the others. That is up to <strong>R × the remaining budget</strong>, but only during an s-second blind spot. With R = 3, s = 1 s and a limit of 6,000/min, a client already at 5,900 could get up to ~300 through instead of 100, once. That is fine for a fairness or contract limit. It is not fine for "5 login attempts", so security limits are enforced regionally with a strict share, or at the user's home region.</p>

<p><strong>The sync traffic is cheap if you only sync what matters.</strong> Mark only rules with <code>region_scope: global</code> for sync, typically the per-tenant contract limits. That is ~10⁵ active tenant keys × ~50 B × 1/s ≈ 5 MB/s between regions, versus syncing all 4×10⁷ keys, which would be ~2 GB/s. Per-user per-second limits stay purely regional.</p>

<p><strong>The concentrated-customer problem (option A, or C after its partition fallback).</strong> Under C with live sync the global sum covers a lopsided customer, but static L/3 shares throttle a customer whose traffic is 90% in eu-west at a third of their contract. The fix is <strong>traffic-weighted shares</strong> that are renormalised to sum to L, with a floor (~10%) per region, plus slow-path <strong>borrowing</strong> of unused share. Ladder 1, L5.</p>

<p><strong>Partition behaviour.</strong> If eu-west is cut off, C degrades to A: stale remote counts, then a static floor share after a timeout. The limiter picks <strong>availability over exactness</strong> during a partition, which is right for everything except money (see <a href="#/topic/bsd-bb-consistency">Consistency Models, CAP &amp; PACELC</a>).</p>

<hr>

<h3>Deep dive 3: The Redis Cluster hot key</h3>
<p>Redis Cluster maps every key to one of 16,384 hash slots (CRC16 of the key, or of its <code>{hash tag}</code>), and each slot belongs to one primary. Command execution on a primary is single-threaded. So <strong>one key's throughput is capped by one core</strong>, however many shards you add. From the estimate, the biggest tenant's 50K checks/s on one key saturates the primary that owns it. That also slows <em>every other</em> tenant whose keys happen to share the shard: a noisy neighbour you created yourself.</p>

<p>Detect it first, rather than guess: per-shard CPU and ops/s skew, <code>redis-cli --hotkeys</code> (it needs an LFU eviction policy), or sampled top-K of keys at the gateway (a count-min sketch with a heap, see <a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>).</p>

<p><strong>Fix 1: token leasing (the debit model).</strong> A gateway asks the central bucket for B tokens in one script call. The script debits them (or whatever is left) and the gateway spends them locally, refilling when it runs low. Unspent tokens expire with the lease (~1 s, a separate knob from B) or are returned. Every token is debited centrally before it is spent, so leasing never admits more than the bucket allows over time. What it distorts is <em>timing</em>.</p>
<pre><code class="language-text">Tenant rate 50K/s over 25 gateways   → ~2K/s per gateway
Refill interval 50 ms                 → B ≈ 2K/s × 50 ms = 100
Redis ops: 25 gateways × 20 refills/s = 500 ops/s (50K ÷ 100: 100× fewer)
Tokens in flight ≈ 50K/s × 50 ms = 2,500 (= 25 × 100) ≈ 50 ms of traffic
Burst bound: C + gateways × B (debited tokens spent a little late)
  → a timing distortion, not long-run over-admission
Stranded: leased but unspent before expiry → slight UNDER-admission
</code></pre>
<p><strong>The condition, which must be said out loud:</strong> leasing pays off only for keys whose rate is far above gateways × B per refill interval. On a "5 attempts per minute" login limit it breaks differently: the first gateway to lease takes the whole budget (any B ≥ 5), the other 24 gateways have nothing, so requests landing there get <em>false 429s</em> while the hoarded tokens sit unused until the lease expires. B = 1 avoids the hoarding but makes leasing pointless (one op per request). So the rule config marks which keys may lease (high-rate only), and B ≈ per-gateway rate × refill interval, capped.</p>

<p><strong>Fix 2: split the bucket (salting).</strong> Replace one bucket of rate L with k sub-buckets of L/k on different slots (<code>rl:{t:acme#0}</code> … <code>{t:acme#7}</code>); each request picks one at random, so per-shard load drops by k. The cost is false denies when one sub-bucket is empty and others are not; it evens out when the tenant's traffic is large compared with k, which is exactly when you need the split. Retry once on another sub-bucket, and salt only keys on a hot list (<a href="#/topic/bsd-bb-partitioning">Partitioning</a>).</p>

<p><strong>Fix 3: local shares for very high limits.</strong> Each of N gateways enforces L/N in memory, 0 Redis ops. N comes from service discovery; uneven balancing (HTTP/2 connections pinned to a few gateways) is its weakness. Ladder 2, L5.</p>

<p><strong>Fix 4: the deny cache.</strong> Once a key is denied until T, gateways answer 429 locally until T (bounded LRU, never past the real reset). It pays off mainly for low-rate and windowed keys, where a denial lasts seconds to minutes; for a 50K/s token bucket the next token arrives in ~20 µs, so it buys almost nothing there.</p>

<p><strong>Multi-rule checks interact with slots.</strong> <code>{user:42}</code> and <code>{tenant:acme}</code> live in different slots, so one atomic script cannot check both. Pipeline them and accept (or refund) the small leak; hash-tagging every user key to the tenant makes it atomic but piles the whole tenant onto its hot shard (Interview Q3).</p>

<hr>

<h3>Deep dive 4: Fail-open vs fail-closed (and fail-to-local)</h3>
<p>The limiter is on the critical path of every request, so its failure modes are the API's failure modes. Three things can go wrong: <strong>Redis slow</strong> (hot shard, a big key, slot migration, an AOF fsync stall), <strong>Redis unreachable</strong> (a node down, a network partition), and <strong>Redis wrong</strong> (counts lost after failover).</p>

<p><strong>Rule 1: a tight timeout.</strong> Normal p99 is ~1-2 ms, so the call gets <strong>5-10 ms</strong>, not a library default measured in seconds. With a 1 s timeout and one slow shard (~1/15-2/15 of requests touch it), Little's law parks 150K × ~0.07-0.13 × 1 s ≈ 10-20K requests, ~400-800 per gateway, enough to exhaust worker pools (Ladder 3, L3). This is tighter than the ~50 ms example in the LLD twin, because here the call is on every request of a whole fleet.</p>

<p><strong>Rule 2: a circuit breaker per shard.</strong> Past an error/timeout threshold (e.g. 20-50% over 10 s), stop calling the shard, go degraded, probe half-open every few seconds.</p>

<p><strong>Rule 3: the degraded mode is chosen per rule.</strong></p>
<table>
  <thead><tr><th>Mode</th><th>Behaviour when Redis can't answer</th><th>Blast radius</th><th>Use for</th></tr></thead>
  <tbody>
    <tr><td>fail-open</td><td>Allow, count nothing</td><td>Abuse goes unlimited for the outage</td><td>Cheap, idempotent reads where the limit is only fairness</td></tr>
    <tr><td><strong>fail-to-local</strong> (default)</td><td>Each gateway enforces L/N in memory; N from service discovery</td><td>Loose by the imbalance across gateways; never an outage</td><td>Almost everything</td></tr>
    <tr><td>fail-to-strict-local</td><td>Local, but at a fraction (e.g. L/(2N))</td><td>Some legitimate users get 429 during the outage</td><td>Login, signup, password reset</td></tr>
    <tr><td>fail-closed</td><td>Deny</td><td>The route is down for the whole outage</td><td>Only where an uncounted request costs real money: OTP/SMS sends (SMS pumping fraud), card attempts, paid third-party calls</td></tr>
  </tbody>
</table>
<p>"Fail-closed everywhere for safety" is the classic wrong answer. It means a 30-second Redis failover is a 30-second full API outage, so the limiter becomes the least available part of the system. "Fail-open everywhere" is the other wrong answer, because an attacker who can make the limiter slow (for example by hammering one hot key) switches it off.</p>

<p><strong>Redis failover timeline.</strong> In Redis Cluster a primary is marked failed after <code>cluster-node-timeout</code> (15 s by default, and many teams lower it), then a replica is promoted. Expect roughly <strong>10-30 s</strong> in which that shard's slots (~1/15 of keys in the busiest region) are unavailable. Gateways run fail-to-local for those keys and normally for everyone else.</p>

<p><strong>"Redis wrong": counts lost on failover.</strong> Replication is asynchronous (<a href="#/topic/bsd-bb-replication">Replication &amp; Quorums</a>), so the promoted replica can miss the last fraction of a second or more of increments: buckets come back <em>fuller</em> and clients get a brief extra burst. Fine for fairness; not for brute-force protection, where the <em>lockout</em> itself goes in a durable store and Redis only counts (Ladder 3, L5).</p>
<p><strong>Do not reach for Redlock or a distributed lock here.</strong> A limiter needs an atomic counter, not mutual exclusion, and <a href="#/topic/bsd-bb-consensus">Consensus</a> explains why Redlock is not a correctness tool anyway.</p>

<p><strong>Region down.</strong> Its traffic moves to the other regions, whose Redis clusters now see 1.5-2× load (another reason for the 50% headroom), and whose counters for the moved users start empty, so expect a burst.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>Scaling 10×: 3M req/s, 6M checks/s</h3>
<table>
  <thead><tr><th>What breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Redis cluster size</td><td>6M ÷ 20K planned ≈ 300 primaries (600 nodes). Redis Cluster's gossip grows with node count, and failover and resharding get slower and riskier.</td><td>Cut ops before adding nodes. Leasing for every key above ~1K/s, plus the deny cache, typically removes most ops because traffic is heavy-tailed. Split into several independent clusters per region by tenant hash (cells).</td></tr>
    <tr><td>Hot tenants</td><td>Top tenants now run 500K/s each. At 25 gateways that is 20K/s each × 50 ms, so B ≈ 1,000 and 500K ÷ 1,000 = 500 ops/s per tenant, which is fine, but the burst window (C + gateways × B) and stranded tokens grow with the fleet.</td><td>Move those tenants to fix 3 (local L/N share, recomputed from service discovery) and keep Redis only for reconciliation.</td></tr>
    <tr><td>Gateway fleet and connections</td><td>~300 gateways × workers × hundreds of shards = connection explosion</td><td>A sidecar or limiter service pools the connections, or the client uses a proxy (Envoy's Redis proxy, Twemproxy-style). Per-cell clusters keep each gateway's fan-out bounded.</td></tr>
  </tbody>
</table>

<h3>Scaling 100×: 30M req/s</h3>
<p>60M checks/s would be thousands of Redis primaries, so the architecture inverts. <strong>Local-first, sync-second:</strong> every gateway enforces in memory, and a per-region aggregator collects counts every ~100-500 ms and pushes back adjusted shares (deep dive 2's bound, one level down). <strong>Central exact checks only for low-rate, high-value rules</strong> (logins, OTP sends, money), a tiny fraction of traffic. <strong>The edge absorbs most abuse</strong>, so origin is never sized for attack traffic, and per-gateway count-min sketches find heavy hitters so only those get exact counters.</p>

<h3>Variant A: "Now it's a monthly quota that we bill on"</h3>
<p>The requirements flip: <strong>durable, near-exact, auditable</strong>, and latency-tolerant for the total, though not for the enforcement decision.</p>
<ul>
  <li>Every admitted request emits a usage event <code>(event_id, tenant, units, ts)</code> to Kafka. An aggregator sums usage per tenant per minute. Event ids make the counting idempotent (see <a href="#/topic/be-queues">Queues</a> and <a href="#/topic/bsd-bb-transactions">Transactions, Time &amp; IDs</a>).</li>
  <li>Enforcement reads a cached, minutes-stale "used this month"; near the cap it switches to a tight per-tenant counter seeded from the durable total (like a card authorisation hold). Raw events or hourly rollups are kept for the billing dispute window, which Redis cannot do.</li>
  <li><strong>Numbers:</strong> per-key per-minute rollups = active keys × 1,440 × ~50 B. At 10⁶ keys that is ~70 GB/day (~25 TB/yr) before compacting to hourly after a week. So roll up early, and keep minute granularity for days, not years.</li>
</ul>

<h3>Variant B: "Limit our calls to a third party that allows 100 req/s"</h3>
<p>This is the outbound (L3) case, and the shape changes: the scarce thing is the <em>partner's</em> budget, shared by all of our workers.</p>
<ul>
  <li><strong>Queue + fixed-rate consumers</strong> (leaky bucket as a queue): work goes into SQS/Kafka, and a consumer pool drains at ≤ 100/s in total. This is the simplest and most robust option, and it naturally smooths bursts. The cost is added latency.</li>
  <li><strong>Central token bucket</strong> when callers are synchronous: 100/s is tiny, so one Redis key is fine with no hot-key problem. Treat the partner's 429s as the truth, and back off adaptively (AIMD), and target ~80% of their stated limit, because their window, clock and limit are not yours.</li>
</ul>

` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Shared IPs at the edge</h3>
<p>Corporate NAT, mobile carrier CGNAT and university networks put thousands of users behind one IP, so a per-IP limit blocks a whole office. Keep IP limits high (flood-level). Use per-identity limits for fairness, and exempt or raise limits for known partner ranges. Details are in <a href="#/topic/lld-rate-limiter">Rate Limiter (LLD)</a>.</p>

<h3>2. Key cardinality as an attack surface</h3>
<p>Random API keys, random user ids in the URL, or <code>X-Forwarded-For</code> values that rotate per request all create a new limiter key each time. At 1M req/s and ~200 B per key, that is ~200 MB/s of new state. Create limiter keys only for validated identities, cap per-IP key creation at the edge, and alert on the rate at which new keys appear.</p>

<h3>3. Synchronised resets</h3>
<p>Fixed windows reset at :00, so every throttled client retries at the same second, a self-inflicted thundering herd. They also allow up to 2× the limit across a boundary (100 at 0:59 + 100 at 1:00). Use token buckets or sliding windows (no shared reset instant). Return <code>Retry-After</code> with jitter, and have the SDKs you ship use exponential backoff with jitter.</p>

<h3>4. Retries counted against the client, or not</h3>
<p>Decide explicitly. A client retrying a 503 that <em>we</em> caused should not be pushed into 429. A client retrying in a tight loop should be. Commonly, server errors are refunded and client errors are not. Always make sure 429s are not themselves retried by your own SDK without backoff, which amplifies load.</p>

<h3>5. Cost-variable requests</h3>
<p>GraphQL queries, bulk endpoints and exports vary 1,000× in cost. Charge the bucket with an estimated cost (query complexity, rows requested), then <em>reconcile</em> afterwards with the actual cost: debit or refund the difference.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1: fail-closed by default</h3>
<p>This turns any limiter blip into a full outage. The default should be fail-to-local, with fail-closed reserved for routes where an uncounted request costs money.</p>

<h3>Bug 2: default client timeout on the limiter call</h3>
<p>A timeout of 1 s or more turns a slow shard into exhausted worker pools across the gateway fleet. The limiter call gets 5-10 ms and a circuit breaker.</p>

<h3>Anti-pattern 3: a synchronous global counter</h3>
<p>"One Redis in us-east for consistency" adds 100-200 ms to every ap-south request and makes us-east a global single point of failure.</p>

<h3>Bug 4: per-pod in-memory limits behind autoscaling</h3>
<p>The effective limit is L × pods, so it doubles when the HPA scales out. Either use shared state, or compute L/N from live membership.</p>

<h3>Anti-pattern 5: logging every decision</h3>
<p>At 300K req/s this produces ~5 TB/day of logs that nobody reads. Use metrics for allows and sampled events for denies.</p>

<h3>Anti-pattern 6: pushing rule changes globally at once</h3>
<p>A typo ("limit: 0", or a regex that matches everything) becomes a global outage within seconds. Validate the rule, run it in shadow mode first (log what it <em>would</em> deny), canary it to one region, and keep a kill switch.</p>

<h3>Anti-pattern 7: leasing low limits</h3>
<p>On a "5 per minute" rule the first gateway to lease holds the whole budget, so requests landing on the other gateways get false 429s and the hoarded tokens are stranded until the lease expires. Lease only keys whose rate is far above gateways × B per refill interval.</p>

<h3>Anti-pattern 8: limiting after the expensive work</h3>
<p>Checking the limit after the query runs, or after bcrypt runs, means the "limited" request already cost you everything. Check first, then reconcile the cost.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: Global vs per-region</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A customer's contract says 6,000 requests per minute, and they call us from all three regions. How do you enforce it?</div><div class="qa-answer">
<p>"Not with one central counter. Each region enforces locally against its own Redis. The tenant rule is marked global, so each region keeps its own count slot (a G-counter), publishes it to the other regions every ~1 s, and admits only if its own count plus the last-known counts from the others is under 6,000. On the hot path a check is a local ~1 ms call. The global part is asynchronous. If the customer doesn't actually need a global number, I'd ask whether per-region limits are acceptable, because that is simpler still."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just call one central Redis? It would be exact.</div><div class="qa-answer">
<p>"Exact but slow, and fragile. The budget for a limiter check is 1-2 ms. A cross-region RTT is 20-80 ms within a continent and 100-200 ms across continents, so every ap-south request would pay ~200 ms for a permission check, 100× the budget. The central region also becomes a global single point of failure: if us-east is down, nobody anywhere can be admitted, or we fail open everywhere at once. Exactness is not worth it for a per-minute fairness limit."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · How far over 6,000 can they get with your async scheme?</div><div class="qa-answer">
<p>"During one sync interval a region can't see what the others admitted. Worst case, the client sends to all three regions at once just as the budget runs low, and each region spends the whole remaining budget independently: up to R × remaining, so 3× for one interval. Concretely, if they're at 5,900 with 100 left and sync is 1 s, up to ~300 get through instead of 100. That is a bounded, one-off overshoot of ~3% of the minute's budget. Shortening the sync to 250 ms shrinks the window but costs 4× the sync traffic. For contract limits I'd accept it. For a security limit I wouldn't use this scheme at all."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · eu-west is network-partitioned from the other two for 10 minutes. What happens to this customer?</div><div class="qa-answer">
<p>"Each side stops receiving the other's counts. For a short partition, each region keeps using the last-known remote counts, which only go stale. But the stale phase is not free: each side keeps admitting up to L − (own + stale others), so a client sending to both sides can get each side to spend the same remaining budget, an overshoot of up to about R × the remaining budget over the whole blind spot, not over 1 s. So keep the stale timeout short (3-5 s rather than 30 s). After it, each region falls back to a static <em>floor share</em> (shares summing to L, e.g. traffic-weighted or L/3), enforced locally. So during the partition the customer is limited per region, roughly at their contract in total. Under-admission is possible if their traffic shifts, and after the fallback, over-admission is bounded because the shares add up to L. That is choosing availability over exactness during a partition, which is right for a rate limit. When the partition heals, the slots merge by per-slot max, and nothing conflicts because each region only ever wrote its own slot."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · After that partition fallback (or if you had chosen static per-region shares instead of C), a customer with 90% of traffic in eu-west is throttled at 2,000/min there. Fix it.</div><div class="qa-answer">
<p>"First, note that with C and live sync this doesn't happen: the global sum lets eu-west use the whole 6,000. It bites in the fallback or with static shares. Make the share follow the traffic: a control loop takes the tenant's trailing 5-15 minutes per region (90/5/5), lifts each region to a floor of 10%, and renormalises so the shares sum to L: 80/10/10, so 4,800/600/600 per minute. A region that runs out can borrow unused share through a slow-path RPC, at most once a second per tenant. If the customer is really an EU business, the cleaner fix is home-region pinning: their API hostname routes to eu-west, so the limit is exact and local for 90% of calls, and the 10% from elsewhere pay one cross-region hop."</p>
</div></div>

<h3>Ladder 2: The hot key in Redis Cluster</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Your biggest tenant has a tenant-wide limit of 50K requests per second and uses all of it. What happens in your Redis cluster?</div><div class="qa-answer">
<p>"Their tenant key hashes to one slot, which lives on one primary. A token-bucket script is several commands, so a primary does roughly 30-50K of them a second. This one tenant takes the whole shard, and every other tenant whose keys share that shard sees latency go up. The cluster average looks fine at 20K per shard, which is why I estimate the hottest key separately. I'd detect it from shard CPU skew and top-K key sampling, and fix it with token leasing for this class of key."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why can't you just add more shards?</div><div class="qa-answer">
<p>"Sharding spreads keys, not one key. Adding primaries moves other slots away from the hot shard, which helps the neighbours, but the hot key's slot still lives on exactly one primary, and Redis executes commands on one thread. Read replicas don't help either, because every check is a write. Even multi-threaded I/O in Redis 6+ only offloads socket reads and writes; command execution is still single-threaded. So the fix has to reduce operations per key or split the key, not add capacity."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Walk me through leasing. How big should the batch be?</div><div class="qa-answer">
<p>"Each gateway asks the central bucket for B tokens in one script call. The script debits them (only what is available), and the gateway spends them locally, refilling when low; unspent tokens expire after ~1 s or are returned. I size B as per-gateway rate × refill interval: 50K/s over 25 gateways is 2K/s each, × 50 ms = 100. Redis ops drop to 50K ÷ 100 = 500/s. Because every token is debited centrally first, nothing is admitted beyond the bucket. The cost is timing: ~2,500 tokens (50 ms of traffic) are in flight, so the burst bound becomes C + gateways × B. The key condition: only lease high-rate keys. On a '5 logins per minute' rule one gateway would hoard the whole budget and the others would return false 429s."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · A gateway holding 100 leased tokens crashes. And what if the tenant's traffic is spread so thinly that each gateway uses only 10 of its 100 per second?</div><div class="qa-answer">
<p>"Crashed leases simply expire. Those tokens were already debited from the central bucket, so the tenant is <em>under</em>-admitted by up to 100 tokens for one lease period. That is harmless, and the right direction for an error. Thin spreading is the real problem: if 25 gateways each lease 100 but use 10 before expiry, 2,250 tokens are stranded each lease period, and other gateways get 429s even though the tenant is under its limit. Two fixes: size B per gateway from <em>its</em> observed rate × refill interval (a gateway seeing 10/s needs about 1 token per 50 ms, so it leases a handful, not 100, or skips leasing and checks per request), and return unused tokens when a lease ends instead of letting them expire. Returning costs one extra op per lease, which is still far fewer ops."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now this tenant grows to 1M req/s. What replaces Redis for them?</div><div class="qa-answer">
<p>"At that rate a central per-request store is the wrong tool, even with leasing: B (per-gateway rate × refill interval) grows toward ~1,000, and the burst window and stranded tokens grow with the fleet. I'd switch them to local shares. Each of N gateways enforces L/N in memory, with N taken from service discovery, so autoscaling updates the share. A regional aggregator collects each gateway's actual usage every ~100-500 ms and rebalances the shares when traffic is uneven, which happens with long-lived HTTP/2 connections that pin the client to a few gateways. Accuracy is bounded by the rebalance interval, and Redis is out of their hot path entirely. It's the same pattern as the 100× scaling plan, applied to one tenant first."</p>
</div></div>

<h3>Ladder 3: Fail-open vs fail-closed</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">The limiter's Redis cluster in one region becomes unreachable. What does the API do?</div><div class="qa-answer">
<p>"It keeps serving. Every limiter call has a 5-10 ms timeout and a per-shard circuit breaker. Once the breaker opens, gateways switch to degraded mode for the affected keys, and the default degraded mode is fail-to-local: each gateway enforces its share, limit ÷ N, in memory. Limits get a bit looser but the API stays up. A few rules are configured differently: cheap read-only limits fail open, login and signup fall back to a stricter local limit, and OTP/SMS sends fail closed, because an uncounted SMS send costs money directly."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Isn't failing closed safer? You don't know who's abusing you.</div><div class="qa-answer">
<p>"It is safer for the abuse case and catastrophic for availability. A Redis failover takes roughly 10-30 s. Fail-closed turns that into a 10-30 s full outage of the API, so the limiter, which exists to protect availability, becomes the least available component. It also gives attackers a lever: overload the limiter and you take the whole API down. Fail-to-local keeps most of the protection, since every gateway still enforces a share, so the only real loss is some accuracy. Fail-closed is justified only when admitting an uncounted request has direct cost, like SMS pumping fraud."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Why the 5-10 ms timeout? Why not use the client library's default?</div><div class="qa-answer">
<p>"Because of Little's law. Requests in flight = rate × latency. Normally 150K req/s × 1 ms means ~150 requests waiting on the limiter in the region (~300 checks, at 2 checks per request). If one shard gets slow and the timeout is a typical default of 1 s, only the requests touching it park, ~1/15-2/15 of traffic, but that is still 150K × ~0.1 × 1 s ≈ 10-20K requests, ~400-800 per gateway across 25 gateways, waiting on a permission check. Worker pools exhaust, and healthy routes go down with them. If all shards are slow it is the full 150K. A 5-10 ms timeout, 3-5× the normal p99, caps the damage. Past that point we act as if Redis were down. The circuit breaker then stops us from paying even those 5-10 ms on every request while the shard is sick."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · In fail-to-local mode, how does a gateway know N, and what if the load balancer isn't spreading evenly?</div><div class="qa-answer">
<p>"N comes from service discovery: the number of healthy gateways in the region, refreshed every few seconds and cached, so the fallback doesn't depend on the thing that just failed. Uneven spreading is the weakness. HTTP/2 and gRPC clients hold long-lived connections, so one tenant may land on 3 of 25 gateways and get only 3/25 of their limit: under-admission. Mitigations: the share can be scaled up when a gateway sees most of a tenant's recent traffic (it knows its own pre-outage share from metrics); the gateway can use least-request balancing; and connections can be capped in age so clients rebalance. I'd accept some under-admission for the minutes of an outage and alert on it."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · After the failover, the promoted replica is missing the last second of writes. What does that do to your login-attempt limiter, and how do you fix it?</div><div class="qa-answer">
<p>"Replication is asynchronous, so the new primary can lose recent increments: an attacker's failed-attempt count drops and they get a few extra guesses per account. Across a credential-stuffing run over millions of accounts, that adds up. Fixes, cheapest first: make the <em>lockout decision</em> durable (after 10 failures, write 'locked until T' to Postgres, so Redis can lose counts but not locks); for this low-volume key class only, follow the increment with <code>WAIT 1 5</code> so one replica acknowledges, shrinking the loss window for ~1 extra RTT; and keep the edge's per-IP/ASN limits independent so one failure never removes both layers. I would not make the whole limiter synchronous."</p>
</div></div>

<h3>Ladder 4: Placement and capacity</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Where in the stack would you put the rate limiter?</div><div class="qa-answer">
<p>"In layers, because each layer knows different things. At the edge (CDN/WAF): per-IP and per-ASN flood limits, because they are cheap and stop floods before they reach origin. At the regional gateway, after auth: per-key, per-tenant and per-route limits against regional Redis, where plan limits and the 429 contract live. In services: concurrency limits and load shedding keyed on our own health. On outbound calls: a shared budget for each third-party API. The gateway layer is the 'rate limiter' the question usually means, but the system needs all four."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not do all of it at the CDN? It's the cheapest place.</div><div class="qa-answer">
<p>"The edge doesn't know who the caller is, or knows only roughly. It counts per IP and usually per PoP. An enterprise behind one NAT IP looks like one abuser, while a botnet of 100K IPs at 1 req/s each looks like 100K normal users. It doesn't know the customer's plan or overrides. With anycast, one client mostly lands on one PoP, so per-PoP counting is roughly global for a single client. That is enough for floods, not for per-tenant contract limits. Some edges can validate a JWT and limit on a claim, which helps, but plan and override logic lives with the API, not the CDN config."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Then why not put it in each microservice instead of the gateway?</div><div class="qa-answer">
<p>"Three reasons. First, per-tenant fairness is API-wide, and each service only sees its own slice. Second, identity would be resolved and rules evaluated again in every service, with N teams owning N limiters. Third, the connections: 2,000 service pods each holding ~4 connections to every Redis shard is ~8,000 connections per shard, close to the default <code>maxclients</code> of 10,000. The gateway fleet is ~25 boxes per region. Services do keep the limits only they can enforce: per-resource limits like 'exports per tenant per DB shard', and capacity protection."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · You have 10,000 tenants at 100 req/s each, and the backend sustains 300K. Monday 9 AM, they're all busy and all under their limits. What protects you?</div><div class="qa-answer">
<p>"Not the rate limiter. We promised 1M req/s worth of limits against 300K of capacity, and every request is legitimate under the contract. Protection comes from service-side load shedding: adaptive concurrency limits that track latency (a gradient or AIMD controller lowers the in-flight cap as latency rises), and a cheap reject when the queue is full instead of letting the queue grow. Shed requests get 503 with Retry-After, which is not 429, because it's our fault, not theirs. Separately, the fleet-level fix is capacity planning against the realistic sum of usage, not the sum of limits, plus autoscaling with headroom."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · When you do shed, how do you make it fair and not just drop at random?</div><div class="qa-answer">
<p>"Three dimensions. <strong>Priority:</strong> classify requests (critical: checkout, auth; normal: reads; sheddable: analytics, prefetch, batch) and shed from the bottom up, at lower load thresholds for lower classes. <strong>Fairness:</strong> within a class, per-tenant fair queuing or weighted shares, so the tenant sending 20× more absorbs most of the drops. <strong>Freshness:</strong> under overload serve LIFO, or drop requests that already waited past the client's timeout, since finishing work the client abandoned is pure waste. And clients need retry budgets (e.g. ≤ ~10% extra load from retries), or a retry storm undoes the shedding."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">1. Which algorithm would you pick for the distributed limiter, and does the choice change at HLD scale?</div><div class="qa-answer">
<p>"Token bucket for API limits: two numbers per key, explicit burst, and a refill that is computed lazily, so idle keys cost nothing. Sliding-window counter when the product thinks in 'per minute', rather than a fixed window, which allows up to 2× the limit across a boundary (100 at 0:59 + 100 at 1:00). At HLD scale what matters is the state per key and the ops per check, more than the shape of the curve. Both algorithms need one atomic update and a few hundred bytes per key. A sliding-window <em>log</em> is ruled out except for tiny limits, because its state grows with the limit. The algorithm details and the Lua script are in the LLD topic. The HLD question is where that state lives and what happens when it isn't available."</p>
</div></div>
<div class="qa-block"><div class="qa-question">2. Why a Lua script and not MULTI/EXEC with WATCH?</div><div class="qa-answer">
<p>"A token bucket is read-compute-write. With WATCH/MULTI the client reads, computes and then commits optimistically. Under contention on a hot key the commits keep aborting and retrying, which means extra round trips and more load exactly where load is worst. A Lua script runs atomically on the server in one round trip, with no retries. The constraint in Redis Cluster is that all keys a script touches must be in the same slot, hence hash tags. The script must also be short, because nothing else runs on that shard while it executes."</p>
</div></div>
<div class="qa-block"><div class="qa-question">3. A request has to pass a per-user rule and a per-tenant rule. How many round trips is that, and is it atomic?</div><div class="qa-answer">
<p>"One round trip if I pipeline both script calls (or fire them in parallel to the two shards), but not atomic: the user's token can be spent while the tenant rule denies. Usually I accept that, or refund on deny with a cheap compensating call. Making it atomic means hash-tagging both keys to the tenant so one script checks and debits both. That works for small tenants, but it piles every user of a big tenant onto that tenant's shard, which is the hot key again. So: pipeline by default, and co-locate only when the tenant is small and exactness across rules matters."</p>
</div></div>
<div class="qa-block"><div class="qa-question">4. How do you roll out a new or tighter limit without breaking customers?</div><div class="qa-answer">
<p>"Shadow mode first. The rule evaluates and logs 'would deny' with full context but enforces nothing. A week of that shows exactly which tenants would be hit and how often. We contact those customers or give them overrides, then enforce in one region as a canary, watch the 429 rate per tenant, and roll out. Every rule change is versioned with a one-click rollback, and the gateways keep the last good config locally, so a bad config push or a down config service can't break enforcement."</p>
</div></div>
<div class="qa-block"><div class="qa-question">5. How is a monthly API quota different from a per-second rate limit, architecturally?</div><div class="qa-answer">
<p>"The rate limit is ephemeral, approximate and needs to be fast: Redis, TTL'd keys, and it is fine to lose state on failover. The quota is a billing record: durable, idempotent and auditable. Usage events go through a stream into an aggregator and a database, with event ids so retries don't double-count. Enforcement reads a cached 'used this month' that may be minutes stale, which is fine 10% from the cap. Near the cap it switches to a tight per-tenant counter, like a card authorisation hold. Putting a monthly quota only in Redis means one failover can erase a customer's month of usage, or bill them wrongly."</p>
</div></div>
<div class="qa-block"><div class="qa-question">6. Unauthenticated endpoints like login and signup: what do you limit on?</div><div class="qa-answer">
<p>"Several keys at once, because no single key works. Per IP is high-ish, because of NAT. Per target account (attempts against user X from anywhere) catches distributed guessing against one account. Per ASN or fingerprint at the edge catches botnets. A global failure-rate alarm catches credential stuffing across many accounts. The per-account counter has a durable lockout behind it and step-up challenges (CAPTCHA, email verification) rather than a hard block, so attackers can't lock real users out on purpose. All of these run before the password hash is checked, because bcrypt is deliberately expensive."</p>
</div></div>
<div class="qa-block"><div class="qa-question">7. Redis limiter p99 jumped from 1 ms to 40 ms in one region. What are your suspects?</div><div class="qa-answer">
<p>"Check whether it's one shard or all of them. One shard: a hot key (a tenant's traffic spiked, so check top-K), a big key or an O(N) command someone ran (<code>KEYS</code>, a huge sorted-set range: check SLOWLOG), a slot migration in progress, or a persistence stall (fork for RDB on a big instance, AOF fsync on a slow disk). All shards: client-side problems (gateway CPU saturated, a connection pool too small, so the time is spent queueing in the client rather than in Redis), the network, or a new rule doubling checks per request. Compare Redis-side command latency with client-observed latency. If Redis says 50 µs and the client sees 40 ms, the problem is in the client or the network, not Redis."</p>
</div></div>
<div class="qa-block"><div class="qa-question">8. FDE scenario: an enterprise customer says "we get intermittent 429s, but your usage dashboard shows we're at 60% of our limit." Walk me through it.</div><div class="qa-answer">
<p>"First, get specifics: request ids or timestamps of some 429s, which API keys, which regions, and the headers we returned, because the RateLimit headers tell me which rule denied. Then I work through the usual causes in order:</p>
<ol>
  <li><strong>Burst vs average.</strong> The dashboard shows per-minute averages, while the limit is per second with a burst. A cron job that fires 2,000 requests at :00 is at 60% of the minute and 400% of the second. This is the most common cause.</li>
  <li><strong>A different rule.</strong> The tenant limit is fine, but a per-route rule (exports) or a per-key rule caught them. One of their services may share one API key.</li>
  <li><strong>Regional split.</strong> Their traffic shifted to one region and the static share for that region was exhausted (deep dive 2).</li>
  <li><strong>Our degraded mode.</strong> A Redis incident pushed gateways into fail-to-local, and uneven connection spreading under-admitted them.</li>
  <li><strong>Retries.</strong> Their SDK retries 429s immediately, so each real request costs 3-5 tokens.</li>
</ol>
<p>The fix depends on what I find: pace or jitter the job, a separate key per service, a weighted regional share or home-region pinning, a fix to the degraded-mode share, or honouring Retry-After. I'd close by giving them a per-second view on the dashboard, because the per-minute view is what misled them."</p>
</div></div>
` }

  ]
});
