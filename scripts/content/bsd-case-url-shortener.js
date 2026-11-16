window.PREP_SITE.registerTopic({
  id: "bsd-case-url-shortener",
  module: 'backend-sd',
  title: "URL Shortener",
  estimatedReadTime: "55 min",
  tags: ["system-design","case-study","url-shortener","id-generation","base62","hot-keys","caching","cdn","analytics","kafka","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A URL shortener turns a long link into a short code like <code>sho.rt/aB3xY9z</code>, and redirects anyone who opens it. We generate a <strong>seven-character code</strong>, store it with the long URL, and serve redirects from a cache because reads far outnumber writes. Click counts go to a separate stream so they never slow redirects down.</p>
  <p class="interview-say-why"><span>Why it matters</span> It looks simple, but it covers code generation, caching a hot read path, and counting events at scale.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how we generate unique codes without collisions, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>A tiny write path (~120 creates/s peak) minting 7-character base62 codes into one replicated Postgres, a read path 100× hotter (~12K redirects/s peak) served from in-process L1 + Redis and, for viral links, the CDN, and a click stream 100× bigger than the link writes that goes to Kafka and an OLAP store, never into the link table.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Numbers (same as Drill 4 in <a href="#/topic/bsd-estimation">Estimation</a>):</strong> 100M links/month → ~40 writes/s avg, ~120 peak; 100:1 reads → ~4K redirects/s avg, ~12K peak; ~500 B/row → ~600 GB/yr, ~3 TB in 5 years (~9 TB with 3 copies); 6 × 10⁹ codes in 5 years; ~10 GB hot cache; ~350M click events/day ≈ 4K/s.</li>
    <li><strong>Keyspace decides code length:</strong> 62⁶ ≈ 5.7 × 10¹⁰ would be ~10% full in 5 years; 62⁷ ≈ 3.5 × 10¹² is ~0.2% full. Pick 7 characters.</li>
    <li><strong>Code generation:</strong> random 7-char code inserted under a unique constraint (retry on conflict, ~0.2% of inserts at 5-year fill). Switch to a range-leased counter run through a keyed permutation <em>only if</em> writes go multi-region or the keyspace passes ~10% full. Never "check then insert": the unique index is the check.</li>
    <li><strong>Not a hash of the URL:</strong> truncating a hash to 42 bits still collides (~5M expected collision pairs at 6 × 10⁹ links) and merges different users' links into one code.</li>
    <li><strong>One DB is enough on day one</strong>: 120 writes/s vs ~5K/s planning number per primary; 3 TB in 5 years. Shard by code only when size (not write rate) forces it, at ~10×.</li>
    <li><strong>Redirect status:</strong> 302/307 when you want every click counted and destinations changeable. 301/308 without explicit cache headers are cached by browsers indefinitely, so repeat clicks vanish and the link can't be fixed for that browser; if a 301 is wanted, send it with <code>Cache-Control: private, max-age=60-90</code> to get permanence semantics with bounded browser caching.</li>
    <li><strong>Hot link:</strong> one code lives on one Redis shard (~100K ops/s ceiling). Absorb it with a short-TTL in-process L1, then the CDN with an edge TTL. Links are immutable, so TTLs exist only to bound takedown latency.</li>
    <li><strong>Analytics:</strong> the redirect never waits on analytics. Buffer events in process, send async to Kafka, aggregate in a stream job, store raw + rollups in a columnar store; dedupe by event id, filter bots, HLL for uniques.</li>
    <li><strong>Never reuse a code.</strong> A printed QR code lives for years; reuse redirects old readers to a new owner's destination.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Spending 20 minutes on the database and sharding for a system that writes 120 rows a second, and then putting a synchronous <code>UPDATE links SET clicks = clicks + 1</code> in the redirect path. The real load is the reads and the clicks. The link writes are trivial; the click writes are 100× bigger, and a viral link makes them all land on one row.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"At 120 creates a second at peak this is one Postgres with a synchronous replica. I'm not sharding until storage passes a few TB per node, and then I shard by code, because code is the only key we ever look up by."</div>
  <div class="revision-say">"I'd use 7 base62 characters: 6 would be about 10% full in five years, and random codes would start colliding on one insert in ten. At 7 it's 0.2%, so a random code plus a unique-constraint retry is the simplest correct design."</div>
  <div class="revision-say">"Clicks are 100× the link writes, so they never touch the link table. The redirect drops an event in a buffer and returns; Kafka and a stream job do the counting."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem</h3>
<p>Take a long URL and return a short one (<code>sho.rt/aB3xY9z</code>). Anyone who opens the short URL is redirected to the long one, quickly and for years. The owner sees how many people clicked, from where, and when. Behind the toy framing are three hard parts, and a deep interviewer will go after all three: <strong>minting unique, short, non-sequential codes</strong>, <strong>serving a read path where a single link can suddenly take most of the traffic</strong>, and <strong>counting clicks at 100× the link-write rate without slowing redirects down</strong>.</p>

<h3>Functional requirements</h3>
<ul>
  <li><strong>Create:</strong> <code>POST</code> a long URL, get a short code. Optional custom alias (<code>sho.rt/summer-sale</code>) and optional expiry.</li>
  <li><strong>Redirect:</strong> <code>GET /{code}</code> returns a redirect to the long URL, 404 for unknown codes, 410 for expired or disabled ones.</li>
  <li><strong>Analytics:</strong> per-link clicks over time, by country, referrer and device; unique visitors.</li>
  <li><strong>Manage:</strong> list, disable and delete your links. Editing the destination is a clarifying question (below), because it changes the caching story.</li>
  <li><strong>Abuse:</strong> rate-limit creation, block known-malicious destinations, take links down quickly.</li>
</ul>

<h3>Non-functional requirements</h3>
<table>
  <thead><tr><th>Requirement</th><th>Target</th><th>Why this target</th></tr></thead>
  <tbody>
    <tr><td>Redirect latency</td><td>p99 under ~20-50 ms at the origin (excluding the user's network)</td><td>A redirect is pure overhead in front of the page the user actually wants</td></tr>
    <tr><td>Redirect availability</td><td>99.99% (~4 min/month)</td><td>Links are printed, emailed and embedded; a dead redirect breaks someone else's product</td></tr>
    <tr><td>Create availability</td><td>99.9%</td><td>A failed create is retried by the user or the API client; far less costly than a dead redirect</td></tr>
    <tr><td>Durability of links</td><td>A link, once returned to the user, is never lost (RPO ≈ 0)</td><td>The short URL may already be on a billboard by the time a failover happens</td></tr>
    <tr><td>Analytics freshness</td><td>Within ~1 minute on the dashboard; corrected totals within a day</td><td>Users watch campaigns live, but nobody needs per-second accuracy</td></tr>
    <tr><td>Analytics accuracy</td><td>Approximate is fine, unless clicks are billed (ask)</td><td>Decides whether you need end-to-end dedupe or can drop events under pressure</td></tr>
  </tbody>
</table>
<p>The read path gets the strictest targets and the write path the loosest. That asymmetry, plus 100:1, is why the redirect and create services are separate and scale and fail independently.</p>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>How many links per month, and what read:write?</td><td>100M/month, 100:1 (assumed below)</td><td>One DB, one Redis, no sharding. At 10× storage forces sharding; at 100× writes do too (see Examples)</td></tr>
    <tr><td>Can the destination be edited after creation?</td><td>Yes</td><td>No 301s, ever. Every cache layer needs invalidation, and TTLs bound how long a wrong destination is served</td></tr>
    <tr><td>Same long URL twice: same code or a new one?</td><td>Same code, per user</td><td>A unique index on <code>(owner_id, url_hash)</code>; never dedupe across users (one user's delete or analytics would affect another's)</td></tr>
    <tr><td>Custom aliases?</td><td>Yes</td><td>Aliases share the code namespace and its unique constraint; a reserved-word list (<code>api</code>, <code>login</code>, <code>admin</code>); a stricter rate limit, because aliases can be squatted</td></tr>
    <tr><td>Do links expire? Can codes be reused?</td><td>Optional expiry; no reuse</td><td>An <code>expires_at</code> column checked on read (410 Gone); a sweeper for cleanup. Reuse buys nothing at 0.2% fill and is a security hole</td></tr>
    <tr><td>Are clicks billed or shown in a contract?</td><td>Yes</td><td>At-least-once delivery with dedupe by event id, plus a nightly batch reconciliation. If no, drop-on-overload is acceptable</td></tr>
    <tr><td>Must links be unguessable (private documents)?</td><td>Yes</td><td>7 characters is not enough: about 1 random guess in 600 hits a live code. Use long random tokens (~128 bits) or require auth. See Pitfalls</td></tr>
    <tr><td>Global users? Branded domains?</td><td>Yes</td><td>Multi-region reads, region-tagged code generation; <code>(domain, code)</code> as the key plus automated TLS certificates (see Examples)</td></tr>
  </tbody>
</table>

<div class="callout note"><div class="callout-title">Scale it down first</div>
<p>On a small product (one Postgres on a single VM behind a CDN) the whole shortener is one table, a unique index and a cache. Everything below exists because of a specific number; be ready to name it for each box.</p></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<h3>Assumptions</h3>
<p>These match Drill 4 in <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: 100M new links/month, read:write 100:1, ~500 B per stored row (long URL averaging a couple of hundred bytes, plus code, owner, timestamps, status, and index overhead), 5-year retention, peak ≈ 3× average. A month is ~2.5 × 10⁶ s, a day ~10⁵ s.</p>

<h3>The numbers, each with its decision</h3>
<pre><code class="language-text">Writes:     10⁸ ÷ 2.5 × 10⁶ s ≈ 40/s avg  →  ~120/s peak
Reads:      40 × 100 = 4K redirects/s avg  →  ~12K/s peak  (≈ 350M/day)
Storage:    10⁸ × 500 B = 50 GB/month → 600 GB/yr → 3 TB in 5 yr
            (× 3 copies ≈ 9 TB)
Keyspace:   6 × 10⁹ codes in 5 yr
            62⁶ ≈ 5.7 × 10¹⁰ → ~10% full    62⁷ ≈ 3.5 × 10¹² → ~0.2% full
Cache:      20% of a month's links = 2 × 10⁷ × 500 B ≈ 10 GB
Clicks:     350M events/day ≈ 4K/s avg, ~12K/s peak, ~200 B each
            → 70 GB/day raw ≈ 25 TB/yr before compression
Bandwidth:  12K × ~500 B response ≈ 6 MB/s ≈ 50 Mbps at peak (ignore)
App boxes:  12K/s ÷ ~2-5K/s per box → 3-6 boxes; run ~6 across 3 AZs
Kafka:      12K/s × 200 B ≈ 2.4 MB/s peak vs ~10 MB/s per partition</code></pre>

<table>
  <thead><tr><th>Number</th><th>What it decides</th></tr></thead>
  <tbody>
    <tr><td>~120 writes/s peak</td><td>Far below the ~5K simple writes/s planning number for one Postgres primary. <strong>No sharding for writes.</strong> We can also afford a synchronous replica on every create (a few ms more), which buys RPO ≈ 0 for links.</td></tr>
    <tr><td>~12K redirects/s peak</td><td>About 12% of one Redis node (~100K ops/s). <strong>One Redis primary + replica, cache-aside.</strong> A cold cache sends ~12K/s to Postgres, inside the ~10-50K simple reads/s range of one box <em>only if</em> its disk can serve the index misses: NVMe or provisioned IOPS, with replicas sharing the load (a default cloud network volume's IOPS cap can be exceeded; see <a href="#/topic/bsd-bb-storage">Storage Engines</a>). Given that, Redis needs no persistence: it is an accelerator, not a source of truth.</td></tr>
    <tr><td>3 TB in 5 years</td><td>Fits one node. The <code>code</code> index reaches a few hundred GB by year 5 and lives mostly on SSD: random (or permuted) codes scatter even recent links across every leaf, so there is no hot "recent" part, and a lookup that misses the buffer cache costs ~1-2 random reads (~100-200 µs on NVMe). Redis and L1 keep hot lookups off disk. (A bigint counter primary key, with the code derived from it, would restore append locality for inserts.) <strong>Shard only when a node passes a few TB</strong>, which happens at ~10× (Examples).</td></tr>
    <tr><td>6 × 10⁹ codes</td><td><strong>7 characters.</strong> At ~0.2% fill, a random code collides on about 1 insert in 600, so "random + unique constraint + retry" is cheap. At 6 characters, ~10% fill means 1 in 10 inserts retries, and rising.</td></tr>
    <tr><td>~10 GB hot set</td><td>One Redis node; a few-hundred-MB L1 per box for the hottest codes.</td></tr>
    <tr><td>4K click events/s avg (100× link writes)</td><td><strong>The biggest write stream in the system.</strong> It goes to Kafka and a columnar store, never into the link table, and never synchronously in the redirect.</td></tr>
    <tr><td>~25 TB/yr raw click data</td><td>Columnar compression (typically several ×) brings it to a few TB/yr on disk. Keep raw events for a fixed window (say 13 months) and rollups forever.</td></tr>
  </tbody>
</table>

<div class="callout warn"><div class="callout-title">Sensitivity: which assumption would change the shape?</div>
<p>The read:write ratio and the skew. If one campaign link takes 30% of all traffic, averages are meaningless: a single code at 100K+ req/s is a hot-key problem whatever the totals are. The second is billing: if clicks are money, the analytics pipeline needs end-to-end exactly-once <em>effects</em>, which is a much bigger design than "approximate counts".</p></div>

<h3>API</h3>
<pre><code class="language-text">POST /v1/links                       (auth: API key or session)
  Idempotency-Key: 7f3c...            (retries return the same link)
  { "long_url": "https://example.com/very/long?utm=...",
    "custom_alias": "summer-sale",    (optional)
    "expires_at": "2027-01-01T00:00:00Z" }   (optional)
  → 201 { "code": "aB3xY9z", "short_url": "https://sho.rt/aB3xY9z" }
  → 409 alias taken · 422 invalid / blocked URL · 429 rate limited

GET /{code}                          (public, no auth, the hot path)
  → 302 Location: https://example.com/...    (or 301/307/308, see below)
    Cache-Control: private, max-age=0     (default; hot codes: see DD 2)
  → 404 unknown · 410 expired or disabled

GET /v1/links/{code}/stats?from=..&amp;to=..&amp;granularity=hour
  → { "total": 18234, "unique_est": 9120,
      "series": [...], "by_country": {...}, "by_referrer": {...} }

PATCH  /v1/links/{code}   { "status": "disabled" }  (or long_url, if editable)
DELETE /v1/links/{code}</code></pre>
<ul>
  <li><strong>Idempotency-Key on create:</strong> a mobile client that times out and retries must not mint two codes (quota, duplicate links in the user's list). Store the key with the response for ~24 h; see <a href="#/topic/bsd-bb-transactions">Distributed Transactions, Time &amp; IDs</a> for the pattern.</li>
  <li><strong>The redirect is a different service</strong> on a different hostname (<code>sho.rt</code> vs <code>api.sho.rt</code>): no auth, no cookies, a minimal handler, its own scaling and its own rate limits.</li>
  <li><strong>Which status code:</strong> 301 and 308 are permanent and <em>heuristically cacheable</em> under HTTP caching rules, and without explicit cache headers browsers keep them indefinitely: that browser never asks again, so you lose its repeat clicks and any chance to fix or take down the link for it. 302 and 307 are not cached unless you add freshness headers. Default to <strong>302</strong> (or 307, which also preserves the method). If a customer wants 301, send it with <code>Cache-Control: private, max-age=60-90</code>: permanent semantics, browser caching bounded to a minute or so (large shorteners are commonly observed doing roughly this). The SEO argument for 301 is weaker than folklore: Google says 30x redirects don't lose PageRank.</li>
</ul>

<h3>Data model</h3>
<pre><code class="language-text">-- Postgres: the source of truth
CREATE TABLE links (
  code        varchar(16) PRIMARY KEY,   -- 7 chars generated; aliases longer
  long_url    text        NOT NULL,      -- validated, max ~2-8 KB
  url_hash    bytea       NOT NULL,      -- sha-256(long_url), for dedupe
  owner_id    bigint,                    -- null for anonymous creates
  is_custom   boolean     NOT NULL DEFAULT false,
  status      smallint    NOT NULL DEFAULT 1,  -- 1 active, 2 disabled, 3 flagged
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz
);
-- "same URL, same user, same code" (only if the product wants dedupe)
CREATE UNIQUE INDEX links_owner_url ON links (owner_id, url_hash)
  WHERE owner_id IS NOT NULL AND is_custom = false;
CREATE INDEX links_owner_created ON links (owner_id, created_at DESC);

-- Only if using range-leased counters (Deep dive 1)
CREATE TABLE id_blocks (name text PRIMARY KEY, next_value bigint NOT NULL);

-- Columnar store (e.g. ClickHouse): raw clicks + rollups
click_events(event_id, code, ts, country, referrer_domain,
             device_class, ua_family, visitor_hash, is_bot)
clicks_by_code_hour(code, hour, clicks, human_clicks, uniques_sketch)</code></pre>
<ul>
  <li><strong>Why the code is the primary key</strong> and not a separate bigint id: the redirect looks up by code and nothing else, so the code is the only index on the hot path, and later it is the natural shard key.</li>
  <li><strong>Why clicks are not a column on <code>links</code></strong>: a viral link would turn that one row into a lock hotspot, and every click would be a WAL write on the source-of-truth database. Counts live in the analytics store.</li>
  <li><strong>Store choice:</strong> a key-value store (DynamoDB, Cassandra) also works and shards itself. Postgres wins on day one for the unique constraint, the owner index and familiarity. See <a href="#/topic/bsd-bb-storage">Storage Engines</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level design</h3>
<div class="diagram"><pre>
   create: POST api.sho.rt/v1/links       redirect: GET sho.rt/aB3xY9z
              │                                     │
              ▼                                     ▼
     ┌─────────────────┐                  ┌───────────────────┐
     │ LB + API gateway│                  │ CDN (edge TTL for │
     │ auth, rate limit│                  │ hot codes, opt.)  │
     └────────┬────────┘                  └─────────┬─────────┘
              ▼                                     ▼
     ┌─────────────────┐                  ┌───────────────────┐
     │ Create service  │                  │ Redirect service  │
     │ validate URL    │                  │ L1 LRU, 1-5 s TTL │
     │ safety check    │                  │ singleflight      │
     │ mint code       │                  └──┬──────────┬─────┘
     └──┬──────────┬───┘           miss      │          │ click event
        │ INSERT   │ invalidate   ┌──────────┘          │ (async,
        ▼          ▼              ▼                     │  buffered)
  ┌───────────┐  ┌──────────────────┐                   ▼
  │ Postgres  │  │ Redis (primary + │           ┌───────────────┐
  │ primary   │  │ replica), ~10 GB │           │ Kafka: clicks │
  │ + sync    │  └────────┬─────────┘           └───────┬───────┘
  │ replica   │◄──────────┘ miss                        ▼
  │ + async   │                               ┌──────────────────┐
  │ replicas  │                               │ Stream job:      │
  └───────────┘                               │ bot filter,      │
                                              │ dedupe, rollups  │
                                              └────────┬─────────┘
                                                       ▼
                                              ┌──────────────────┐
                                              │ Columnar store   │
                                              │ raw + rollups    │
                                              └──────────────────┘
</pre></div>
<p><strong>Create path:</strong> validate and normalise the URL, check it against a blocklist and reputation service, mint a code, <code>INSERT</code> (committed on the primary and the synchronous standby), return. <strong>Redirect path:</strong> L1 → Redis → Postgres replica, respond, then drop a click event into an in-memory buffer. <strong>Analytics path:</strong> buffer → Kafka → stream job → columnar store → dashboard API.</p>

<h3>Deep dive 1: Code generation and the keyspace</h3>
<p>Four requirements pull against each other: codes must be <strong>unique</strong>, <strong>short</strong> (7 characters), <strong>not sequential</strong> (sequential codes let anyone walk every link and reveal your volume), and cheap to mint without a coordination hop per request.</p>
<table>
  <thead><tr><th>Scheme</th><th>How</th><th>Strength</th><th>Where it breaks</th></tr></thead>
  <tbody>
    <tr><td>Hash the URL</td><td>sha-256(long_url) → integer mod 62⁷ → 7 base62 chars</td><td>Deterministic; free dedupe</td><td>Collides anyway: at n = 6 × 10⁹ codes in N = 3.5 × 10¹², expected colliding pairs ≈ n² ÷ 2N ≈ 5 × 10⁶, so you still need a collision path (salt and rehash). Dedupes <em>globally</em>: two users share one code, one analytics series and one delete button</td></tr>
    <tr><td>Random + unique constraint</td><td>A uniform integer in [0, 62⁷) from a CSPRNG (or 7 independent picks); <code>INSERT ... ON CONFLICT DO NOTHING</code>; retry on 0 rows</td><td>No coordination, no allocator to run, unpredictable</td><td>Retry rate equals the fill fraction: ~0.2% at year 5. Fine until ~10% fill. Multi-region with separate databases can't check uniqueness globally</td></tr>
    <tr><td>Global counter + base62</td><td>DB sequence → base62</td><td>Zero collisions, dense</td><td>Sequential: enumerable, and leaks your volume. (With one Postgres, <code>nextval</code> sits in the same INSERT, so cost is not the issue)</td></tr>
    <tr><td>Range-leased counter + keyed permutation</td><td>Each create server leases a block of 10K counter values; each value goes through a secret-keyed bijection before base62</td><td>Zero collisions, no per-request coordination, non-sequential, multi-region safe with region bits</td><td>An allocator table to run; a crashed server wastes its block (harmless)</td></tr>
  </tbody>
</table>

<p><strong>Pick for day one: random + unique constraint.</strong> The arithmetic is the argument. The chance a new random code hits an existing one is just the fill fraction f. At year 5, f ≈ 6 × 10⁹ ÷ 3.5 × 10¹² ≈ 0.17%, so one insert in ~600 retries once, and two retries in a row is ~3 in a million. Over five years that is ~5 × 10⁶ total retries, the same number as the hash scheme's collisions (it is the same birthday arithmetic), except here a retry is one extra insert, not a correctness problem.</p>
<pre><code class="language-text">loop up to 5 times:
    code = base62(uniform CSPRNG integer in [0, 62⁷)), left-padded to 7
    INSERT INTO links (code, long_url, ...) VALUES (...)
        ON CONFLICT (code) DO NOTHING RETURNING code
    if a row came back: return code
raise (and alert: 5 straight collisions means the keyspace is too full
       or the random source is broken)</code></pre>
<p>Two details interviewers probe: <strong>never SELECT-then-INSERT</strong> (two creates can pick the same code in between; the unique index is the atomic check), and <strong>use a CSPRNG</strong> (seeded PRNGs on many servers can correlate, and the 0.2% figure assumes uniform randomness).</p>

<p><strong>When to switch: range-leased counter + keyed permutation.</strong> Do it if (a) writes become multi-region with no single database to enforce uniqueness, or (b) the keyspace passes ~10% full (the 100× scenario reaches ~17%).</p>
<ul>
  <li><strong>Leasing:</strong> <code>UPDATE id_blocks SET next_value = next_value + 10000 WHERE name = 'links' RETURNING next_value</code>. At 120 creates/s the whole fleet burns a block every ~80 s, so the allocator sees about one write a minute. A crashed server wastes at most 10K values out of ~10¹². See range allocation in <a href="#/topic/bsd-bb-transactions">Transactions, Time &amp; IDs</a>.</li>
  <li><strong>The permutation:</strong> run the counter through a small Feistel network over 40 bits (two 20-bit halves, ~4 rounds, round function = a keyed hash such as HMAC truncated to 20 bits). A Feistel network is a bijection whatever the round function is, so distinct counters always give distinct outputs: <strong>zero collisions with no lookup</strong>. The output is below 2⁴⁰ ≈ 1.1 × 10¹², which is less than 62⁷ ≈ 3.5 × 10¹², so every value fits in 7 base62 characters (left-pad). 1.1 × 10¹² values is ~180× the 5-year need.</li>
  <li><strong>Multi-region:</strong> give each region its own counter range (or reserve the top bits of the 40 for the region), so regions never collide and never talk to each other to create a link.</li>
</ul>
<div class="callout warn"><div class="callout-title">Non-sequential is not the same as secret</div>
<p>Whatever the scheme, 6 × 10⁹ live codes in 3.5 × 10¹² slots means about 1 random guess in 600 lands on a real link. A scanner making a million guesses finds ~1,700 live links. Shortened URLs are public by nature. Rate-limit 404s per client, and tell customers that a link to a private document needs its own access control or a long token (~22 base62 characters for ~128 bits).</p></div>

<h3>Deep dive 2: The redirect hot path and hot links</h3>
<p>Average load is easy: 12K/s at peak is 12% of one Redis node. The hard case is skew. A link in a celebrity's post, a TV ad's QR code or a push notification to millions can take 100K-1M req/s <em>on one code</em> within seconds. No partitioning scheme spreads one key (see the hot-key section of <a href="#/topic/bsd-bb-partitioning">Partitioning &amp; Consistent Hashing</a>): in a Redis cluster the code hashes to one slot on one shard, and that shard tops out around ~100K ops/s.</p>
<p><strong>The layers, and what each one absorbs:</strong></p>
<table>
  <thead><tr><th>Layer</th><th>Holds</th><th>TTL</th><th>Absorbs</th><th>Cost</th></tr></thead>
  <tbody>
    <tr><td>In-process L1 (LRU per redirect box)</td><td>Hottest ~10K-100K codes, a few hundred MB</td><td>1-5 s</td><td>A hot code costs Redis 1 read per box per TTL. 50 boxes at 1-s TTL = 50 reads/s, whatever the click rate</td><td>A takedown lags by up to the TTL on each box</td></tr>
    <tr><td>Redis</td><td>~10 GB working set</td><td>Long (days) + LRU eviction, deleted on change</td><td>The long tail</td><td>One shard per key; failover blip</td></tr>
    <tr><td>Postgres replicas</td><td>Everything</td><td>n/a</td><td>Misses (a few % at steady state); all of it on a cold cache</td><td>Replica lag on brand-new links</td></tr>
    <tr><td>CDN edge</td><td>Hot codes' redirect responses</td><td>Edge TTL 30-300 s</td><td>Takes 1M req/s off the origin entirely</td><td>Clicks no longer reach the origin; purge needed on takedown</td></tr>
  </tbody>
</table>

<p><strong>Why long Redis TTLs are safe here:</strong> a link is immutable unless it is disabled or (if allowed) edited. So the only reason for any TTL is to <em>bound takedown latency</em> if an invalidation is lost. On disable or edit: write Postgres, delete the Redis key, publish an invalidation on a pub/sub channel that every redirect box listens to (to clear L1), and purge the CDN URL. The TTLs are the safety net, not the mechanism. See <a href="#/topic/be-caching">Caching</a> for cache-aside basics.</p>

<p><strong>Stampede when a hot entry expires.</strong> At 200K req/s on one code, an L1 expiry means every in-flight request on every box misses at once. Two fixes together: <strong>singleflight</strong> per box (one fetch per key per box; other requests wait on it), and <strong>refresh-ahead</strong> (if an entry is within 20% of its TTL and was hit recently, refresh it in the background while serving the old value).</p>

<p><strong>The CDN option, and its price.</strong> At 1M req/s on one code, even the L1 is not enough: at ~5K req/s per box, the redirect fleet itself would need ~200 boxes. Caching the 302 at the edge removes that. The default <code>private</code> forbids shared caches, so <code>s-maxage</code> alone does nothing. For hot codes switch to <code>Cache-Control: public, max-age=0, s-maxage=60</code>, or keep <code>private</code> for browsers and add <code>CDN-Cache-Control: max-age=60</code> (RFC 9213; only on CDNs that honour it). Either way the browser stays uncached, so each click still reaches the edge. The price: the origin no longer sees those clicks. Recover them from CDN log streaming (delay of seconds to minutes depending on the provider) or a small edge function that emits the event. Often edge caching is enabled only for codes over a hot threshold. The CDN concepts are in <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>.</p>

<p><strong>The opposite of hot: garbage codes.</strong> Scanners request random codes. Each one misses L1 and Redis and hits Postgres. Two defences: a <strong>negative cache</strong> (cache "not found" for a short time) and a <strong>404 rate limit</strong> per client IP (see <a href="#/topic/bsd-case-rate-limiter">Distributed Rate Limiter</a>). A Bloom filter of all codes also works (~7 GB at 1% false positives for 6 × 10⁹ codes; see <a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>) but must be updated on every create, so start with the negative cache. (Trap in Pitfalls: a create must delete the negative entry for its code.)</p>

<p><strong>Brand-new links and replica lag.</strong> A user creates a link and clicks it 50 ms later. The redirect reads a replica that has not received the row yet: 404. Fixes: the create service writes the new mapping into Redis as part of the create (write-through for new links), and on any replica miss the redirect retries against the primary before returning 404. Primary reads on misses are cheap because misses are rare, except under a scan, which the 404 rate limit handles. This is read-your-writes from <a href="#/topic/bsd-bb-consistency">Consistency Models</a>, applied to another user's read.</p>

<h3>Deep dive 3: The click analytics pipeline</h3>
<p>The redirect does three things: look up, respond, record. The first two are on the user's critical path; the third must not be. The rules:</p>
<ol>
  <li><strong>Never block the redirect on analytics.</strong> The handler appends an event to an in-memory ring buffer and returns. A background producer batches (linger ~50-100 ms) and sends to Kafka asynchronously.</li>
  <li><strong>Bounded buffer, explicit overflow policy.</strong> If Kafka is down, buffer up to a fixed size (say ~200 MB, about 1M events of ~200 B per box), then spill to local disk or drop with a <code>clicks_dropped</code> counter. Never let the buffer grow until the process runs out of memory and takes redirects down with it. Redirects (99.99%) outrank analytics.</li>
  <li><strong>Each event gets an id at the redirect</strong> (UUIDv7: time-ordered, minted locally). Producer retries and consumer replays create duplicates under at-least-once delivery; the id is what lets the sink remove them.</li>
</ol>
<pre><code class="language-text">event ≈ 200 B: event_id, code, ts, country (GeoIP at the edge),
               referrer_domain, ua_family, device_class,
               visitor_hash = hash(ip_prefix + ua + daily salt), is_bot

redirect ──► ring buffer ──► Kafka "clicks" ──► stream job ──► columnar DB
   (µs)       (bounded)       (~12-32 parts)    (1-min windows)  raw + rollups
                                                      │
                                       nightly batch ─┘ (recompute from raw)</code></pre>

<p><strong>The hot partition.</strong> If you key Kafka messages by <code>code</code> (natural for per-code aggregation), a viral link sends all its events to one partition. At 1M clicks/s × 200 B = 200 MB/s, that is ~20× the ~10 MB/s planning number for a partition, and one consumer falls hopelessly behind while the others idle. Two fixes:</p>
<ul>
  <li><strong>Key by event_id</strong> (spread evenly) and aggregate in two stages: each consumer pre-aggregates per (code, minute) for its partitions, then a second small stage merges the partial counts. Partial counts are tiny.</li>
  <li><strong>Pre-aggregate in the producer</strong> for hot codes: each redirect box keeps a per-second counter for codes over a threshold and emits one summary message per code per second instead of one event per click. 200 boxes × 1 message/s replaces 1M messages/s. You keep only a sample of per-click detail for that code during the spike.</li>
</ul>

<p><strong>Counting correctly.</strong></p>
<ul>
  <li><strong>Duplicates:</strong> the stream job dedupes by event_id within its window. The raw store may dedupe on merge (ClickHouse's ReplacingMergeTree collapses only rows with the same sorting key within a partition, and only eventually during background merges, so event_id must be in ORDER BY and exact queries need <code>FINAL</code> or a GROUP BY). The nightly batch recomputes rollups from deduplicated raw events and overwrites the streaming numbers.</li>
  <li><strong>Late events:</strong> a box that buffered events through a Kafka outage delivers them minutes late. Window by event time with allowed lateness, and let the nightly recompute catch anything later.</li>
  <li><strong>Bots and previews:</strong> chat link-preview fetchers and email security scanners "click" every link. Flag them (<code>is_bot</code>) by user agent, IP range, HEAD requests and timing, and report human and total clicks separately (Ladder 3).</li>
  <li><strong>Unique visitors:</strong> a HyperLogLog per (code, day), ~0.81% standard error, 12 KB dense in Redis and far smaller sparse, mergeable across days; or approximate distincts in the columnar store. See <a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>.</li>
</ul>
<p>Kafka specifics (partitions, consumer groups, offsets) are in <a href="#/topic/be-kafka">Kafka</a>; event-driven patterns in <a href="#/topic/be-event-driven">Event-Driven Architecture</a>.</p>

<h3>Deep dive 4: Link lifecycle: durability, expiry, takedown and abuse</h3>
<p><strong>Durability.</strong> A short link is a promise that outlives the request: once it is printed on packaging, losing the row breaks it for years. So the create is acknowledged only after the row is committed on the primary <em>and</em> a synchronous standby (Postgres <code>synchronous_commit</code> with <code>synchronous_standby_names = 'ANY 1 (s1, s2)'</code>, PG 10+). At 120 writes/s the extra few milliseconds cost nothing, and an async failover can no longer lose a link that was already handed out. Replication trade-offs are in <a href="#/topic/bsd-bb-replication">Replication &amp; Quorums</a>.</p>
<p><strong>Expiry.</strong> Check <code>expires_at</code> on read (the cached value carries it) and return 410. A background sweeper marks expired rows and evicts their cache entries. Do not depend on the sweeper for correctness, because it runs late.</p>
<p><strong>Never reuse codes.</strong> At 0.2% fill reuse saves nothing, and it would send old flyers and bookmarks to a new owner's destination: a ready-made phishing tool.</p>
<p><strong>Abuse.</strong> Shorteners are a favourite way to hide phishing and malware URLs. Layers:</p>
<ul>
  <li><strong>At create:</strong> URL validation (scheme allowlist: http and https only, no <code>javascript:</code> or <code>data:</code>), a blocklist and reputation lookup (for example a Safe Browsing-style API), and per-account and per-IP create limits.</li>
  <li><strong>After create:</strong> destinations change after you check them (a clean domain is bought by an attacker next month), so re-scan active links periodically, prioritised by click volume.</li>
  <li><strong>Takedown:</strong> set <code>status = disabled</code>, delete the Redis key, broadcast the L1 invalidation, purge the CDN. The worst-case time until no user is redirected = the slowest of those, bounded by the L1 TTL (seconds) and the edge TTL. That bound is why the edge TTL is minutes, not hours.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>Baseline (1×)</h3>
<p>One Postgres primary + synchronous standby + 1-2 async read replicas; one Redis primary + replica; ~6 redirect boxes and ~2-3 create boxes across 3 AZs; Kafka with ~12-32 partitions for clicks; a small columnar cluster. Every number from the estimate has headroom of 5× or more.</p>

<h3>10×: 1B links/month, ~120K redirects/s peak</h3>
<pre><code class="language-text">Writes:   ~400/s avg, ~1.2K/s peak      (still under ~5K/s per primary)
Reads:    ~40K/s avg, ~120K/s peak
Storage:  ~6 TB/yr → ~30 TB in 5 yr      (~90 TB with 3 copies)
Keyspace: 6 × 10¹⁰ in 5 yr → ~1.7% of 62⁷
Clicks:   ~40K/s avg, ~120K/s peak → ~25 MB/s at peak
Cache:    ~100 GB hot set</code></pre>
<table>
  <thead><tr><th>What breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td><strong>Postgres storage</strong></td><td>30 TB on one node: backups, restores, replica rebuilds and vacuum all take too long, even though write rate is fine</td><td>Shard by <code>hash(code)</code>. Code is the only lookup key, so every redirect touches exactly one shard. ~8-16 shards at a few TB each. Or move links to a managed key-value store that shards itself. "List my links" becomes a separate index (owner_id → codes), maintained async</td></tr>
    <tr><td><strong>Redis</strong></td><td>120K ops/s and ~100 GB exceed one node</td><td>Redis Cluster with ~4-8 shards, each with a replica. Hot codes are still one shard each, which is what the L1 is for</td></tr>
    <tr><td><strong>Redirect fleet</strong></td><td>~120K/s ÷ ~5K/s per box</td><td>~25-50 boxes behind the LB; stateless, autoscaled on CPU and p99</td></tr>
    <tr><td><strong>Click pipeline</strong></td><td>~25 MB/s, plus hot partitions</td><td>~64+ partitions, key by event_id, two-stage aggregation; columnar cluster grows to several nodes; producer-side pre-aggregation for hot codes becomes standard</td></tr>
  </tbody>
</table>
<p>Code generation does not change: at 1.7% fill, random codes retry on fewer than 1 insert in 50, and because a code always hashes to the same shard, the per-shard unique constraint is a global one.</p>

<h3>100×: 10B links/month, ~1.2M redirects/s peak</h3>
<pre><code class="language-text">Writes:   ~4K/s avg, ~12K/s peak        (over ~5K/s per primary)
Reads:    ~400K/s avg, ~1.2M/s peak
Storage:  ~60 TB/yr → ~300 TB in 5 yr
Keyspace: 6 × 10¹¹ in 5 yr → ~17% of 62⁷
Clicks:   ~400K/s avg, ~1.2M/s peak → ~250 MB/s at peak</code></pre>
<ul>
  <li><strong>Storage drives the shard count:</strong> ~300 TB at ~3 TB per shard is ~100 shards. Writes (12K/s peak) then come to ~120/s per shard, trivial.</li>
  <li><strong>Keyspace:</strong> at 17% fill, random codes retry on one insert in six, and the rate keeps rising. Switch to range-leased counter + keyed permutation (zero collisions; a 40-bit counter, ~1.1 × 10¹², leaves only ~1.8× headroom over 6 × 10¹¹, so widen it), or move to 8 characters (62⁸ ≈ 2.2 × 10¹⁴, ~0.3% full). Existing 7-character codes stay valid; the code length is not part of the key.</li>
  <li><strong>Reads:</strong> the CDN becomes the default for the whole redirect path, not just hot codes, and the origin goes multi-region. Analytics must come from edge logs or edge functions for cached responses.</li>
  <li><strong>Clicks:</strong> ~250 MB/s at peak: producer pre-aggregation for hot codes is mandatory, and analytics is now the most expensive part of the system.</li>
</ul>

<h3>Variant A: "Now make it global"</h3>
<ul>
  <li><strong>Reads:</strong> anycast or latency-based DNS to the nearest region; each region has its own redirect fleet, Redis and read replicas of the link store. Cross-continent RTT (100-200 ms) must never sit in a redirect.</li>
  <li><strong>Writes:</strong> one home region at first (creates are rare and latency-tolerant), async-replicated out; if creates must be local, give each region its own counter range.</li>
  <li><strong>The new-link problem gets worse:</strong> cross-region lag is ~100 ms to seconds, so on a local miss the redirect asks the home region before answering 404. Misses are rare, so the cross-region cost is too. Takedown must purge every region.</li>
</ul>

<h3>Variant B: "Branded domains and editable destinations"</h3>
<ul>
  <li><strong>Key becomes <code>(domain, code)</code>:</strong> <code>go.brand.com/sale</code> and <code>sho.rt/sale</code> are different links. The redirect reads the Host header first. Shard by hash of (domain, code).</li>
  <li><strong>TLS for thousands of customer domains:</strong> ACME issuance, on-demand certificates at the edge (SNI) and renewal monitoring: its own subsystem.</li>
  <li><strong>Editable destinations:</strong> 301/308 are now forbidden (a browser would keep the old destination forever), every cache layer is invalidated on edit, and destination changes need an audit log.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<h3>Failure modes</h3>
<table>
  <thead><tr><th>Failure</th><th>Effect</th><th>Mitigation</th></tr></thead>
  <tbody>
    <tr><td>Redis primary dies</td><td>Seconds of misses until failover; all of them hit Postgres</td><td>Sized for it, if the DB tier is on NVMe or provisioned IOPS: 12K/s of mostly-disk index lookups spread over primary and replicas. Singleflight stops one hot code from becoming thousands of identical DB queries</td></tr>
    <tr><td>Postgres primary dies</td><td>Creates fail until failover (~tens of seconds with an automated manager); redirects keep working from replicas and cache</td><td>Synchronous standby, so no acknowledged link is lost. Creates return 503 and clients retry with the same Idempotency-Key</td></tr>
    <tr><td>Kafka unavailable</td><td>Click events pile up in the redirect boxes</td><td>Bounded buffer → spill to disk or drop and count. Redirects unaffected</td></tr>
  </tbody>
</table>

<h3>Edge cases worth naming</h3>
<ul>
  <li><strong>Redirect loops:</strong> a short link pointing at another short link (yours or another shortener's), possibly back to itself. Resolve your own domains at create time and reject self-references; cap chain depth.</li>
  <li><strong>URL normalisation:</strong> <code>HTTP://Example.com/a</code> and <code>http://example.com/a</code> are the same; <code>/a?x=1&amp;y=2</code> and <code>/a?y=2&amp;x=1</code> may or may not be. Normalise scheme and host case only, before hashing for dedupe; never rewrite the path or query.</li>
  <li><strong>Case:</strong> base62 is case-sensitive, so a code typed from a poster in lowercase 404s or hits someone else's link. For hand-typed codes use base32 without ambiguous characters, one character longer.</li>
  <li><strong>Bots counted as clicks:</strong> email scanners can make a campaign look like 100% click-through within a second of sending. Report human and total separately.</li>
</ul>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>Synchronous click counter in the redirect:</strong> <code>UPDATE links SET clicks = clicks + 1</code> on every redirect. It turns a read path into a write path, puts every click on the source-of-truth database, and a viral link becomes a single-row lock queue. Clicks go to the event stream.</li>
  <li><strong>Check-then-insert for uniqueness:</strong> <code>SELECT</code> to see if a code exists, then <code>INSERT</code>. Two concurrent creates both see "free". The unique index must be the check.</li>
  <li><strong>The negative-cache trap:</strong> a scanner requests <code>aB3xY9z</code>, gets a 404, and the redirect caches "not found" for 60 s. Ten seconds later a user creates exactly that code (random codes can land anywhere) and their brand-new link 404s for 50 seconds. Fix: the create path deletes the negative entry for its code, and negative entries get a short TTL.</li>
  <li><strong>301 with no cache headers:</strong> the browser caches it indefinitely, so you can never change, disable or count that user's repeat clicks again. Ship 302, or a 301 with a short <code>max-age</code>.</li>
  <li><strong>Unbounded analytics buffer:</strong> Kafka is down for ten minutes, the in-memory queue grows, the redirect process runs out of memory, and analytics has now taken down redirects.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: Code generation</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you generate the short code?</div><div class="qa-answer">
<p>"From the keyspace: 6 × 10⁹ codes in five years is ~10% of 62⁶ but ~0.2% of 62⁷, so 7 characters. I generate 7 random base62 characters from a cryptographically secure source and insert with <code>ON CONFLICT DO NOTHING</code> under the primary key on code. If no row comes back I retry with a new code. The chance of a collision is the fill fraction, so about 1 insert in 600 retries once at year five. No allocator, no coordination, and the codes aren't sequential."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just hash the long URL? Then the same URL always gets the same code.</div><div class="qa-answer">
<p>"Two reasons. Truncating a hash to 7 base62 characters keeps about 42 bits, and the birthday arithmetic says that with 6 × 10⁹ links in 3.5 × 10¹² slots you expect around n² ÷ 2N ≈ 5 million colliding pairs. So I'd still need a collision path, salting and rehashing, and then it's not deterministic any more. Second, it dedupes globally: two customers shortening the same URL would share one code, one analytics series and one delete button. If the product wants dedupe, I do it per owner with a unique index on (owner_id, sha-256 of the URL), and the code is still random."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Suppose collisions must be zero, with no retry path at all. How do you do it without making codes sequential?</div><div class="qa-answer">
<p>"A counter run through a secret-keyed bijection. Each create server leases a block of 10,000 counter values with one <code>UPDATE ... RETURNING</code> on an allocator row, and mints locally. Each counter value goes through a small Feistel network over 40 bits: two 20-bit halves, four rounds, with HMAC truncated to 20 bits as the round function. Feistel is a permutation whatever the round function is, so distinct inputs give distinct outputs: zero collisions without any lookup. The output is below 2⁴⁰, about 1.1 × 10¹², which fits in 7 base62 characters, and it's about 180 times the five-year need. Without the key, consecutive counters look unrelated."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · What if the allocator database is down, or a create server crashes holding a block?</div><div class="qa-answer">
<p>"A crash wastes at most 10,000 values out of 10¹², which doesn't matter; I never try to return them. For the allocator: at 120 creates a second the whole fleet takes a block every ~80 seconds, so if each server leases its next block when the current one is half used, it has minutes of runway before an allocator outage hurts. If it's down longer, creates fail and clients retry; redirects don't care. The allocator row lives in the same Postgres as the links, so it fails over with it. The thing I must never do is hand the same block out twice, and the single-row <code>UPDATE ... RETURNING</code> is atomic, so it can't, unless failover loses an acknowledged update, which the synchronous standby prevents."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now writes are in three regions with no shared database, at 100× volume. What changes?</div><div class="qa-answer">
<p>"Two things. Uniqueness can't come from one unique index any more, so random codes are out: two regions could mint the same code and neither would know. With the counter scheme I partition the counter space by region: either separate ranges or two of the 40 bits for the region before the permutation. Then regions mint independently forever. Second, volume: 100× is 6 × 10¹¹ codes in five years, 17% of 62⁷. The permuted counter doesn't care about fill, but 2⁴⁰ is only about 1.1 × 10¹², so with region bits taken out I'd widen the permutation to 41-42 bits and cycle-walk outputs that land above 62⁷, or move to 8 characters. Existing 7-character codes keep working; the redirect looks up whatever string it gets."</p>
</div></div>

<h3>Ladder 2: A link goes viral</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A link is in a celebrity's post and gets 200K requests a second. What happens in your design?</div><div class="qa-answer">
<p>"Redis is the first problem: the code hashes to one slot on one shard, which tops out around 100K ops a second, so more shards don't help. That's why the redirect boxes have an in-process LRU with a 1-5 second TTL. With 40 boxes and a 1-second TTL, Redis sees about 40 reads a second for that code whatever the click rate is. The boxes themselves need about 200K ÷ 5K ≈ 40 boxes' worth of capacity, so autoscaling has to keep up, which is the next risk."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · The spike goes from zero to 200K in 30 seconds. Autoscaling takes minutes. Now what?</div><div class="qa-answer">
<p>"Then the CDN has to take it, because the origin can't grow that fast. I'd cache redirect responses at the edge with an edge TTL of a minute or so, by switching hot codes from <code>private</code> to <code>public, max-age=0, s-maxage=60</code> (or adding <code>CDN-Cache-Control</code> where the CDN honours it), so the browser stays uncached. Either for all codes, or, to keep clicks visible at the origin, only for codes that cross a hot threshold, detected by a top-K over the click stream or a per-box rate counter. Once the edge serves it, the origin sees a handful of revalidations a minute per PoP."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The CDN now serves most of those clicks. What did you just break?</div><div class="qa-answer">
<p>"Two things. Analytics: those requests never reach my redirect boxes, so they never produce click events. I recover them from CDN real-time log streaming, or a small edge function that emits the event, and feed those into the same Kafka topic with the same event schema, so the rollups don't care where a click came from. And takedown: if that viral link turns out to be phishing, disabling it in Postgres does nothing at the edge until the edge TTL runs out. So disabling a link also calls the CDN purge API, and the edge TTL stays at minutes so a failed purge has a bound."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · The L1 entry for that code expires on all 40 boxes at the same moment. What happens?</div><div class="qa-answer">
<p>"Each box has thousands of requests in flight for that code, and all of them miss together. Without protection that's tens of thousands of identical Redis reads, then the same against Postgres if Redis is slow: a stampede. Two fixes. Singleflight per box: the first miss fetches, the rest wait on that fetch, so 40 boxes means 40 Redis reads. And refresh-ahead: if an entry is close to expiry and was hit recently, refresh it in the background and keep serving the current value. Because links basically never change, serving a value one second old is harmless. I'd also add a little random jitter to TTLs so boxes don't expire in sync."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now it's 2M requests a second and the click events for that one code are flooding Kafka. Walk me through it.</div><div class="qa-answer">
<p>"If I key events by code, that's 2M × 200 bytes ≈ 400 MB/s into one partition, about 40 times what I'd plan per partition, and one consumer drowns. First, most of those clicks are now edge-served, so their events come from CDN logs, already batched. Second, for the ones still hitting the origin, the redirect boxes pre-aggregate: for any code above a threshold, they emit one 'code X, N clicks this second, plus a sample of referrers and countries' message instead of one per click. That turns millions of messages a second into a few hundred. Third, events that are not pre-aggregated are keyed by event_id, so they spread across partitions, and the stream job aggregates in two stages: per-partition partial counts, then a merge. The cost is per-click detail during the spike; I keep a sample, which is enough for the dashboard."</p>
</div></div>

<h3>Ladder 3: Counting clicks</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you count clicks without slowing down redirects?</div><div class="qa-answer">
<p>"The redirect never waits for analytics. The handler writes a ~200-byte event into an in-memory ring buffer and returns the 302. A background producer batches every ~50-100 ms and sends to Kafka asynchronously. A stream job reads the topic, filters bots, dedupes and rolls up per code per minute into a columnar store, which the dashboard reads. That's 4K events a second on average, 100 times the link writes, which is exactly why it doesn't go near the link table."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Kafka is down for ten minutes. What happens to the redirects and the clicks?</div><div class="qa-answer">
<p>"Redirects are unaffected; that's the reason for the buffer. The buffer is bounded, say ~200 MB, about a million 200-byte events per box. Ten minutes at peak is 12K/s × 600 s ≈ 7M events across ~6 boxes, so a bit over a million per box: right at the limit. Past the limit I spill to local disk, and if the disk fills I drop and increment a <code>clicks_dropped</code> metric. What I never do is let it grow without a bound, because then the process runs out of memory and analytics has taken down the redirect. When Kafka comes back the backlog drains, and the stream job's windows have to accept late events by event time."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The customer pays per click. Your pipeline is at-least-once. How do you avoid double-billing?</div><div class="qa-answer">
<p>"Every event gets an id at the redirect, a UUIDv7 minted locally, so a retried send or a replayed partition carries the same id. The stream job dedupes by id within its window, which covers most duplicates, and it is fast but approximate. For billing, the source is the nightly batch: it recomputes counts from the raw events, deduplicated by event_id across the whole day, and those numbers overwrite the streaming ones. So the dashboard shows a fast approximate number, and the invoice uses the batch number. Kafka's idempotent producer helps with producer retries, but dedupe has to happen at the sink; I wouldn't claim exactly-once delivery end to end."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · A customer says 40% of their 'clicks' happened within one second of their email going out. What's going on?</div><div class="qa-answer">
<p>"Those are almost certainly machines: email security gateways that open every link in incoming mail to check it, and link-preview fetchers in chat apps. They aren't duplicates, so event-id dedupe doesn't catch them. I'd classify at the stream job: known scanner user agents and IP ranges, HEAD requests, no Accept-Language, and timing relative to delivery. I'd mark them <code>is_bot</code> rather than delete them and report 'human clicks' and 'total requests' separately. For billing, the contract has to say which one is billed."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · They also want unique visitors per link per day, for every link. How, at this scale?</div><div class="qa-answer">
<p>"An exact set per link per day would hold every visitor id for every active link, which is far too much memory. A HyperLogLog per (code, day) gives about 0.81% standard error with Redis's 12 KB dense layout, and the many links with a few visitors stay in the much smaller sparse form. HLLs merge losslessly, so a week is the union of seven daily ones. The visitor id is a hash of a truncated IP plus user agent with a salt that rotates daily, so the same person on the same day counts once, but you can't follow them across days. Alternatively the columnar store computes approximate distinct counts at query time from the raw events, which avoids keeping sketches at all. Either way the dashboard says 'about', because 0.81% is one standard deviation, not a cap."</p>
</div></div>

<h3>Ladder 4: Storage and growth</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Why one Postgres? Wouldn't a NoSQL store scale better?</div><div class="qa-answer">
<p>"It would scale further, but I don't need it yet. 120 writes a second at peak against a planning number of ~5K per primary, and 3 TB in five years, is one node with a synchronous standby. Postgres gives me the unique constraint that makes random codes safe, an owner index for 'list my links', and a team that already runs it. I'd move or shard at the point a number says so, and I can say which number: storage at about 10×."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · You're at 10×: 30 TB. How do you shard, and how do you get there without downtime?</div><div class="qa-answer">
<p>"Shard by hash of code: the redirect looks up only by code, so every redirect hits one shard, and random codes spread evenly. A code always hashes to the same shard, so the per-shard unique constraint is a global one. 'List my links' becomes a secondary index from owner to codes, maintained asynchronously. To migrate: dual-write, backfill in batches, verify per range, switch reads behind a flag with the old store as fallback on miss, then stop old writes. I'd use many logical shards (say 256) on a few physical nodes, so later growth moves whole logical shards instead of rehashing. The mechanics are in <a href="#/topic/bsd-bb-partitioning">Partitioning</a>."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · A shard's primary fails mid-day. What do users see?</div><div class="qa-answer">
<p>"Redirects mostly see nothing: hot codes are in L1 and Redis, and misses go to that shard's replicas. Creates whose codes hash to that shard fail for the failover window, tens of seconds with an automated manager, and clients retry with the same Idempotency-Key; with random codes the retry probably lands on a different shard anyway. No acknowledged link is lost, because a create is acknowledged only after the synchronous standby has it, and the failover promotes that standby."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Why insist on a synchronous standby? Async is faster, and you lose at most a second.</div><div class="qa-answer">
<p>"Because what we'd lose is links we already returned to users, who may have printed them. A second of async lag at 120 creates a second is ~100 links that exist on flyers and in emails and 404 forever. Synchronous commit to one standby costs a same-AZ or cross-AZ round trip, a few milliseconds, on a path that runs 120 times a second and that no user is waiting on with a stopwatch. The real cost is availability: if the standby is down, the primary blocks commits. So I run two candidate standbys and require any one of them (Postgres <code>ANY 1</code>, PG 10+), so one standby failing doesn't stop creates."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 100×, the links store is 300 TB, but 95% of links get no clicks after their first month. What would you do?</div><div class="qa-answer">
<p>"Tier by age and activity. Recent and active links stay in the primary store on SSD with their full index. Links with no clicks for, say, 90 days move to a cheaper tier: a compact key-value table on cheaper storage, or even sorted files in object storage with an index of code ranges. The redirect checks hot store, then cold, and a cold hit promotes the link back. A cold redirect taking 10-50 ms instead of a few ms is fine for a link nobody clicked in months, and it stops 285 TB of rarely-read data paying SSD-and-RAM prices. I would not delete those links, because 'not clicked in 90 days' is not 'never clicked again'; a printed QR code can wake up years later."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">1. 301 or 302? Defend it.</div><div class="qa-answer">
<p>"302 by default. 301 and 308 without explicit cache headers are cached indefinitely by browsers, so I lose that user's repeat clicks and any chance to fix or take down the link for them. 302/307 aren't cached without freshness headers. If someone wants 301, I send it with <code>Cache-Control: private, max-age=60-90</code>: permanent semantics, browser caching bounded to about a minute. And the SEO case is weak anyway: Google says 30x redirects don't lose PageRank."</p>
</div></div>

<div class="qa-block"><div class="qa-question">2. How do custom aliases fit in?</div><div class="qa-answer">
<p>"Same table, same unique constraint, so an alias and a generated code can never both own a string. A reserved-word list stops aliases like 'api' or 'login', and a profanity and trademark filter if the product needs it. Aliases get a stricter rate limit than random codes because they're squattable. I'd require them to be at least 8 characters or contain a hyphen, so a generated 7-character code almost never collides with one, and if it does, the insert fails and the generator just takes another code."</p>
</div></div>

<div class="qa-block"><div class="qa-question">3. How do you stop the service from being used to hide phishing links?</div><div class="qa-answer">
<p>"Layers, as in Deep dive 4: http/https only, a reputation lookup and create rate limits at create time; periodic re-scans weighted by clicks, because destinations turn bad later; a takedown that hits the row, Redis, every L1 and the CDN within about a minute; a warning interstitial for flagged-but-unconfirmed links; and no code reuse, so old links can't be hijacked. None of it sits on the redirect path except a status check on the cached row."</p>
</div></div>

<div class="qa-block"><div class="qa-question">4. Is Redis a single point of failure?</div><div class="qa-answer">
<p>"No, by design, with one condition. 12K redirects a second at peak is inside what Postgres serves for simple key lookups, shared across replicas, but with random codes most of those lookups miss the buffer cache and need 1-2 random disk reads each, so it holds only on NVMe or provisioned IOPS, not a default network volume. Given that, if Redis disappears, redirects get slower, not broken. That's also why Redis runs without persistence: on restart it warms from traffic. The protection I do need is singleflight, so that during the cold period one hot code doesn't turn into thousands of identical database queries."</p>
</div></div>

<div class="qa-block"><div class="qa-question">5. How would you rate-limit link creation?</div><div class="qa-answer">
<p>"Token buckets per API key and per IP at the gateway, backed by Redis so limits hold across nodes, with tiers (anonymous lowest). Plus a stricter 404-per-IP limit on the redirect side against code scanners. Full design: <a href="#/topic/bsd-case-rate-limiter">Distributed Rate Limiter</a>."</p>
</div></div>

<div class="qa-block"><div class="qa-question">6. How would you test that the hot-link protection actually works?</div><div class="qa-answer">
<p>"Skewed load (~50% on one code plus a Zipf tail), ramped from zero in 30 seconds. Redis ops on that code's shard should stay flat as clicks rise. Then expire L1 everywhere at once, restart Redis mid-spike, and time a takedown during the spike."</p>
</div></div>

<div class="qa-block"><div class="qa-question">7. What do you monitor?</div><div class="qa-answer">
<p>"Redirects: rate, p99, 404/410 rates (a 404 jump is a scanner or a broken campaign), hit ratios, top-K codes. Creates: errors and the conflict-retry rate (rising means the keyspace is filling or the random source is broken). Pipeline: produced vs consumed, consumer lag in seconds, <code>clicks_dropped</code>, bot share. Redirect SLOs are strict; the analytics freshness SLO is separate and looser."</p>
</div></div>

<div class="qa-block"><div class="qa-question">8. FDE scenario: an enterprise customer says your dashboard shows 35% fewer clicks than their web analytics shows visits from your links. Walk me through it.</div><div class="qa-answer">
<p>"First I'd pin down definitions, because these numbers are often measuring different things. Their analytics counts page loads that ran their JavaScript, attributed by UTM tags or referrer; I count redirects. So I'd ask for a specific link, a time window and their raw numbers. Then I'd work through, in order:</p>
<ol>
  <li><strong>Our pipeline:</strong> is <code>clicks_dropped</code> non-zero for that window, was there consumer lag or a Kafka incident, did the nightly batch run? If events were dropped, that's our bug and I'd say so.</li>
  <li><strong>Edge-cached redirects:</strong> was that code hot enough to be served from the CDN? If the edge logs weren't wired into the pipeline for that period, those clicks never reached us.</li>
  <li><strong>Bot filtering:</strong> are we reporting human clicks while they compare to total? Check both of our numbers.</li>
  <li><strong>Their side over-counting:</strong> UTM tags copied onto other links, the same URL shared directly without our short link, or one click producing several page views.</li>
  <li><strong>Browser caching:</strong> if the link was created as a 301, repeat visitors' browsers skip us entirely; that alone can explain a large gap.</li>
</ol>
<p>I'd reproduce with a test link they click a known number of times, compare raw events to their hits, and send them a short written explanation with the cause and the fix. If it's a definition mismatch, the fix is often adding 'total requests' next to 'human clicks' on the dashboard."</p>
</div></div>

` },

  ]
});
