window.PREP_SITE.registerTopic({
  id: "bsd-case-notifications",
  module: 'backend-sd',
  title: "Notification System",
  estimatedReadTime: "55 min",
  tags: ["system-design","case","notifications","push","apns","fcm","email","sms","fan-out","campaigns","idempotency","outbox","priority-isolation","rate-limiting","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A notification system sends push, email and SMS to users reliably and at scale. The key design choice is <strong>two separate paths</strong>. A fast transactional path handles things like OTPs within seconds. A bulk path handles campaigns sent to millions of users, paced and batched so it never blocks the urgent messages.</p>
  <p class="interview-say-why"><span>Why it matters</span> It shows you can separate workloads with different latency needs, and handle retries and duplicates safely.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how we avoid duplicate sends and respect user preferences, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Two pipelines that share providers but nothing else: a transactional path (outbox → per-priority Kafka topic → policy → sender, ~15K notifications/s peak, seconds of latency) and a bulk path (campaign planner → partitioned scan of tokens + preferences → batches of 1,000 → paced senders, 250K sends/s for a 100M-user blast). Delivery is at-least-once with per-delivery idempotency keys; duplicates that slip through at the provider boundary are hidden by collapse ids.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>The blast sizes the send tier; the OTP sets the latency SLO.</strong> 1.5 × 10⁸ device tokens in 10 minutes is ~250K sends/s, ~11× the transactional peak. Put both on one queue and every OTP waits behind 150K bulk batches.</li>
    <li><strong>Read the audience with a scan, not lookups.</strong> 30 GB of tokens read sequentially from a replica is ~50 MB/s over 10 minutes. one lookup per user (10⁸ users, ~167K/s) would need 4-17 replicas.</li>
    <li><strong>The provider is usually the bottleneck, not your servers.</strong> APNs limits per device and shows overload as 503s and latency, FCM has a per-project quota, SES has a send rate, and SMS has per-number throughput plus real cost. Pace to the provider and reserve part of its budget for transactional traffic.</li>
    <li><strong>Exactly-once at the provider is impossible.</strong> Between "APNs said 200" and "we recorded it" there is a window you cannot close. Narrow it with an inflight/sent marker per delivery, and make the leftover duplicates harmless with <code>apns-collapse-id</code> / FCM <code>collapse_key</code>.</li>
    <li><strong>"Accepted" is not "delivered".</strong> A 200 from APNs/FCM means the carrier took it. Delivery needs a client receipt, and "seen" needs an open event.</li>
    <li><strong>No dual writes.</strong> The producing service writes the business row and an outbox row in one transaction; a relay publishes; every consumer dedupes on a deterministic notification id.</li>
    <li><strong>Policy runs at send time:</strong> preferences, quiet hours in the user's time zone, frequency caps (atomic Redis counters) and deadlines. Critical messages (OTP, security) skip quiet hours and caps; other triggered messages respect quiet hours (deferred or sent silently); caps apply to marketing only.</li>
    <li><strong>The biggest write stream is delivery outcomes</strong> (~250-300K events/s during a blast). They go to Kafka, then object storage plus per-campaign counters. Only transactional deliveries get rows in an LSM delivery log (~55K writes/s peak). Never one Postgres row per delivery.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing "service → queue → workers → APNs/FCM/SES/Twilio" and stopping. That picture has one queue, so a blast starves OTPs. It looks up 150M users one by one. It treats 200 OK as delivered. It retries <code>410 Unregistered</code> forever. It has no answer for "a worker died after sending 600 of 1,000". The interviewer walks down exactly those paths.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Before I draw boxes: a 100M-user push in 10 minutes is ~1.5 × 10⁸ tokens, so ~250K sends/s. That's ~11× our transactional peak, so the bulk path gets its own topics, sender pool and a reserved slice of the provider quota, or OTPs queue behind it."</div>
  <div class="revision-say">"Delivery is at-least-once. Each delivery has a deterministic id and an inflight-then-sent marker, so a redelivered batch skips what's already out. The only duplicates left are crashes mid-request, and the collapse id makes the phone show those as one notification."</div>
  <div class="revision-say">"I'd fall back from push to SMS only if the message is critical and no client receipt arrives within a measured timeout, because SMS costs real money per message and attracts pumping fraud."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Functional requirements</h3>
<ul>
  <li><strong>Send</strong> a notification to a user (or a list of users) on one or more channels: mobile push (APNs, FCM), email, SMS, in-app.</li>
  <li><strong>Two kinds of traffic:</strong> <em>transactional / triggered</em> (OTP, "order shipped", "payment failed", "X replied to you") and <em>campaigns</em> (one message to a segment of up to 100M users, now or at a scheduled time, optionally "9 am in each user's local time").</li>
  <li><strong>Templates</strong> per channel and locale, with per-user variables.</li>
  <li><strong>User control:</strong> opt in/out per category and channel, quiet hours, frequency caps for marketing, unsubscribe links.</li>
  <li><strong>Device registry:</strong> register, refresh and prune device tokens.</li>
  <li><strong>Tracking:</strong> per-campaign funnel (targeted → filtered → sent → accepted → received → opened), and for transactional messages a per-user answer to "did it go out?".</li>
  <li><strong>Operations:</strong> cancel a campaign mid-flight, pause a channel, replay the DLQ.</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Never lose an accepted transactional notification.</strong> Once the API returns 202, it survives a worker, broker or AZ failure.</li>
  <li><strong>Few duplicates, and none that the user sees</strong> in the normal case. A double "payment failed" alert is a support ticket.</li>
  <li><strong>Latency:</strong> transactional p99 from request to provider-accepted within a few seconds (OTPs are useless after a few minutes). Campaigns are judged on finishing inside their window.</li>
  <li><strong>Isolation:</strong> a campaign must not slow down transactional traffic. In a multi-tenant platform, one tenant must not slow down another.</li>
  <li><strong>Provider-friendly:</strong> stay within quotas, back off on throttling, keep sender reputation (email) and token hygiene (push).</li>
  <li><strong>Compliance:</strong> honor opt-outs quickly, keep PII and OTP codes out of logs, and handle data deletion requests.</li>
</ul>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Biggest campaign, and in what window?</td><td>100M users in 10 min vs 1M users in an hour</td><td>250K sends/s needs a separate bulk path, a scanned audience and provider quota planning. 280/s is one worker and a cron job.</td></tr>
    <tr><td>Which channels?</td><td>Push only vs push + email + SMS</td><td>Each channel adds its own provider limits and failure semantics: bounces and reputation for email, cost, fraud and per-number throughput for SMS.</td></tr>
    <tr><td>How bad is a duplicate? How bad is a miss?</td><td>Marketing: a miss is fine. OTP or payment: neither is fine.</td><td>At-least-once with dedupe everywhere. For critical messages, client receipts and a fallback channel. For marketing, batch-level checkpoints may be enough at 10× scale.</td></tr>
    <tr><td>Is the content personalized per user?</td><td>Same text for everyone vs "Hi Priya, your cart has 3 items"</td><td>Identical content can use FCM topics or broadcast-style fan-out at the provider. Per-user content needs per-device requests and per-user policy checks.</td></tr>
    <tr><td>Do we need per-user delivery history?</td><td>Support must answer "did the OTP go out?" vs aggregate stats are enough</td><td>Per-delivery rows for transactional messages (an LSM store, 30-day TTL). Campaigns get aggregates plus an object-storage event log.</td></tr>
    <tr><td>Is there an in-app inbox with unread counts?</td><td>Yes vs push only</td><td>Adds a per-user feed store and an unread counter, closer to a news feed (see Variants).</td></tr>
    <tr><td>One app, or a platform for many apps (Braze / OneSignal style)?</td><td>Multi-tenant</td><td>Per-tenant quotas, credentials and fair queueing. Noisy neighbours become the main problem at 100×.</td></tr>
    <tr><td>Global users? Data residency?</td><td>Yes</td><td>Local-time scheduling, per-region senders, user data pinned to a home region.</td></tr>
  </tbody>
</table>

<h3>Why this is harder than it looks</h3>
<p>The traffic is bimodal (a steady trickle plus a short, enormous blast), the last hop goes to third parties you can't make transactional, and the most important messages (OTPs) are the smallest share of the volume. So the design is mostly isolation, pacing, and making at-least-once look like exactly-once to the user. The class-level design (Strategy per channel, retry policy, templates) is in <a href="#/topic/lld-notification">LLD: Notification Service</a>; the client side (tokens, payloads, permissions) is in <a href="#/topic/mprod-push">Push Notifications</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Estimation</h3>
<p>The blast numbers are Drill 7 in <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: <strong>100M users in 10 minutes, 1.5 devices per user, ~200 B per token record, 1K-5K sends/s per sender worker, 10% tap within 10 minutes</strong>. These are my <em>planning assumptions</em> for the rest of the system: 100M DAU, ~200M installs with a token (~3 × 10⁸ tokens), 5 triggered notifications per DAU per day at 1.5 deliveries each, up to 2 blasts a day, 5 × 10⁷ emails a day at ~50 KB, ~2 × 10⁶ SMS a day (mostly OTPs), 10⁵ s per day, peak = 3 × average.</p>
<div class="diagram"><pre>
TRANSACTIONAL
Requests:    100M DAU × 5/day = 5 × 10^8/day ÷ 10^5 s = 5K/s avg
             → ~15K/s peak (× 3)
Deliveries:  × 1.5 devices/channels ≈ 7.5K/s avg → ~22K/s peak

BULK (Drill 7)
Tokens:      10^8 users × 1.5 = 1.5 × 10^8 tokens × 200 B = 30 GB
Send rate:   1.5 × 10^8 ÷ 600 s ≈ 250K sends/s  (~11× tx peak)
Senders:     250K ÷ 1-5K per worker ≈ 50-250 workers
Batches:     1,000 tokens each → 150K queue messages (250/s)
Scan:        30 GB ÷ 600 s = 50 MB/s from one replica
Click spike: 10^7 taps ÷ 600 s ≈ 17K req/s on the landing API

STORES
Token table: 3 × 10^8 × 200 B = 60 GB raw, ~120 GB with indexes
Token writes: ~1 launch check/DAU/day ≈ 1K/s avg, ~3K/s peak,
             most are no-op compares
Redis ops:   blast: 2 dedupe ops × 250K + ~170K cap checks
             ≈ 700K ops/s ÷ ~100K per instance → ≥ 7 unpipelined;
             pipelining is why 10-15 is comfortable
Redis mem:   dedupe keys kept for a 2 h redelivery window:
             blast 1.5 × 10^8 + tx (22K/s × 7,200 s ≈ 1.6 × 10^8)
             ≈ 3 × 10^8 keys × ~80 B ≈ 25 GB; caps 10^8 × 60 B ≈ 6 GB

BIGGEST WRITE STREAM: delivery outcomes
Blast:       ~250K results/s + tx ~55K/s ≈ 300K events/s
             × ~150 B ≈ 45 MB/s into Kafka → ≥ 5 partitions by
             throughput; sink to object storage in big files
Tx log:      7.5 × 10^8 deliveries/day × ~300 B = 225 GB/day
             × 30 days ≈ 7 TB × RF 3 ≈ 20 TB → 5-10 nodes at 2-4 TB
             writes: 22K/s × ~2.5 (insert + status updates) = 55K/s
             × RF 3 = 165K/s ÷ 10K plan (Estimation) ≈ 17 nodes
             (4-17 across 10-50K per node, per Storage Engines)
Campaign log: 1.5 × 10^8 × 2/day × 150 B = 45 GB/day → ~16 TB/yr

KAFKA total peak: tx 15 MB/s + bulk 50 MB/s + events 45 MB/s
             ≈ 110 MB/s; × RF 3 ≈ 330 MB/s across brokers
BANDWIDTH:   250K pushes/s × ~1-2 KB on the wire ≈ 2-4 Gbps out
             email 5 × 10^7 × 50 KB = 2.5 TB/day ≈ 25 MB/s avg
</pre></div>

<h3>What each number decides</h3>
<table>
  <thead><tr><th>Number</th><th>Decision</th></tr></thead>
  <tbody>
    <tr><td>250K sends/s vs ~22K deliveries/s transactional</td><td>Two paths with separate topics, separate sender pools and a reserved share of provider quota. Sizing for the average (~10K/s) would fail at exactly the moment marketing presses send.</td></tr>
    <tr><td>50-250 senders</td><td>Senders are stateless and autoscaled on topic lag. The bulk topic needs ≥ 256 partitions so every sender has work: Kafka's parallelism is per partition, even though 50 MB/s alone needs only ~5.</td></tr>
    <tr><td>30 GB scan at 50 MB/s</td><td>The audience is read by a partitioned scan of a replica, joined with preferences in the same pass. One query per user is 10⁸ ÷ 600 s ≈ 167K lookups/s, which needs 4-17 replicas at 10-50K reads/s each.</td></tr>
    <tr><td>120 GB token table, ~3K writes/s peak</td><td>One Postgres primary plus replicas, hash-partitioned by <code>user_id</code> into 64 partitions so scan workers split the work. Writes stay under the ~5K/s plan number because the client only sends a token when it changes or once a day.</td></tr>
    <tr><td>~700K Redis ops/s at blast peak</td><td>10-15 Redis primaries, sized by operations, not memory (~30 GB fits on far fewer). Pipeline one round trip per batch of 1,000. At 10× this becomes the cost to cut (see Examples).</td></tr>
    <tr><td>~300K outcome events/s</td><td>This is the write stream that rules out "one row per delivery in Postgres" (60× the ~5K/s plan number). Outcomes go to Kafka; campaigns go to object storage plus counters; only transactional deliveries get rows.</td></tr>
    <tr><td>55K writes/s and ~20 TB for the tx log</td><td>An LSM store (Cassandra / DynamoDB) partitioned by <code>user_id</code>, with a 30-day TTL. ~17 nodes at Estimation's 10K writes/s plan number (4-17 across the 10-50K range); storage needs 5-10.</td></tr>
    <tr><td>~110 MB/s into Kafka at peak (~330 MB/s with RF 3)</td><td>A small cluster of 3-6 brokers. Partition counts are set by consumer parallelism (≥ 256 for bulk), not by bytes.</td></tr>
    <tr><td>17K taps/s in a burst</td><td>Pre-warm the CDN and cache for the landing content, deep-link to cacheable pages, and spread the send with jitter. Otherwise the blast becomes a self-inflicted outage of the main app.</td></tr>
    <tr><td>2 × 10⁶ SMS/day</td><td>Throughput is trivial (~20/s avg). Cost and fraud drive SMS design: per-destination limits, OTP-only use and country-aware routing.</td></tr>
  </tbody>
</table>

<h3>API</h3>
<div class="diagram"><pre>
POST /v1/notifications                    (transactional, from services)
  { idempotency_key, user_id, category, template_id, vars,
    priority: "critical"|"high"|"normal", channels?, deadline? }
  → 202 { notification_id }    // id = UUIDv5(source, idempotency_key)

POST /v1/campaigns                        (from the campaign console)
  { segment_id, template_id, schedule: { at | local_time, tz_window },
    send_window_s, max_rate?, collapse_id, expires_at }
  → 201 { campaign_id }
POST /v1/campaigns/{id}/cancel            → 202 (stops within seconds)
GET  /v1/campaigns/{id}/stats             → funnel counters per minute

PUT  /v1/users/{id}/devices/{device_id}   (app launch, on token change)
  { platform, provider, token, env: "sandbox"|"prod", app_version,
    locale, tz }
PUT  /v1/users/{id}/preferences  { category, channel, enabled, quiet }
POST /v1/receipts { notification_id, device_id, event: received|opened }

Provider callbacks (signed): /hooks/email (bounce, complaint),
                             /hooks/sms (delivery receipts)
</pre></div>
<p><strong>202, not 200</strong>: accepted and durable, not sent. <code>notification_id</code> derives from the idempotency key. The API sets <code>idem:{id}</code> to <code>pending</code> (SET NX, ~60 s TTL), publishes, flips it to <code>done</code> (24 h) only after the Kafka ack, and DELs it if the publish fails. So a retry never gets a hollow 202; a retry while <code>pending</code> gets 409 + Retry-After.</p>

<h3>Data model</h3>
<table>
  <thead><tr><th>Store</th><th>Key / shape</th><th>Why there</th></tr></thead>
  <tbody>
    <tr><td><code>device_token</code> (Postgres, 64 hash partitions; <a href="#/topic/bsd-bb-partitioning">Partitioning</a>)</td><td>PK (user_id, device_id); provider, token, env, app_version, locale, tz, updated_at, last_ok_at, status</td><td>120 GB, low write rate, needs constraints. One row per <em>installation</em> (device_id), so a reinstall replaces the row instead of adding a second live token.</td></tr>
    <tr><td><code>user_pref</code> (Postgres, same partitioning)</td><td>(user_id, category, channel) → enabled, version; quiet_start, quiet_end; tz</td><td>Sparse: only overrides are stored, defaults live in code. Co-partitioned with tokens so one scan joins them.</td></tr>
    <tr><td><code>campaign</code>, <code>campaign_shard</code> (Postgres)</td><td>campaign: segment, template_version, window, rate, status, version. shard: (campaign_id, shard_id) → hash range, checkpoint_user_id, emitted, state</td><td>Tiny and strongly consistent. This is where pause, cancel and resume-from-checkpoint live.</td></tr>
    <tr><td><code>delivery</code> (Cassandra, TTL 30 d)</td><td>partition (user_id, yyyymm), clustering (created_at desc, delivery_id); channel, device_id, status, provider_msg_id, attempts, last_error</td><td>Transactional only: "did the OTP go out?" is a single-partition read. 55K writes/s is LSM territory (<a href="#/topic/bsd-bb-storage">Storage Engines</a>).</td></tr>
    <tr><td>Redis cluster</td><td><code>dlv:{delivery_id}</code> inflight/sent (TTL 2 h); <code>idem:{notification_id}</code>; <code>cap:{user}:{cat}:{day}</code>; deferred sends as per-shard ZSETs by release time</td><td>Hot, short-lived, atomic per key. Everything here can be lost with bounded harm (stated per key in the deep dives).</td></tr>
    <tr><td>Kafka topics</td><td><code>notify.tx.{critical,high,normal}</code> keyed by user_id; <code>notify.bulk</code> keyed by batch_id; <code>delivery.events</code>; <code>pref.optouts</code> (compacted)</td><td>Durable, replayable hand-off between stages, with per-priority isolation.</td></tr>
    <tr><td>Object storage</td><td>Parquet files of campaign outcomes, partitioned by campaign and hour</td><td>45 GB/day at the cost of storage, queryable for "did user X get campaign Y?" in minutes.</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
 order/auth/social svcs                     campaign console
 tx{ row + OUTBOX row }                     (segment, schedule)
        | relay (CDC)                              |
        v                                          v
 +----------------+                     +----------------------+
 | Notify API     |                     | Campaign planner     |
 | dedupe on id   |                     | 1,000 hash shards,   |
 +-------+--------+                     | checkpoints in PG    |
         |                              +----------+-----------+
         v                                         | scan tokens+prefs
 [notify.tx.critical|high|normal]                  | (PG replica)
         |                                         v
         |                                   [notify.bulk]
         v                                         v
 +----------------------+             +-------------------------+
 | tx policy workers    |             | bulk policy + pacer     |
 | prefs (cache), quiet |             | caps (Redis, pipelined) |
 | hours, deadline,     |             | opt-out set, kill check |
 | render, fan-out      |             | global + per-provider   |
 +----------+-----------+             | token buckets           |
            |                         +------------+------------+
            v                                      v
  tx sender pool (reserved quota)     bulk sender pool (the rest)
   push | email | sms                  push | email
     \      |      /                        |
      v     v     v                         v
   APNs/FCM  SES/ESP  SMS gw  <---- shared provider quotas ---->
            |                               |
            +---------------+---------------+
                            v
                   [delivery.events] --+--> delivery log (Cassandra, tx)
                                       +--> object storage (campaigns)
                                       +--> counters per campaign/min
                                       +--> token cleanup (410 etc.)
</pre></div>
<p><strong>Transactional:</strong> order + outbox row in one transaction → CDC relay → <code>notify.tx.high</code> keyed by user_id → policy (prefs, deadline, render, fan-out) → tx senders. <strong>Bulk:</strong> planner → shard scans → batches of 1,000 → paced bulk senders. They share only the providers, and even that budget is split.</p>

<h3>Deep dive 1: The 100M-user blast (audience scan, shards, checkpoints, pacing)</h3>
<p><strong>Plan.</strong> When a campaign starts, the planner writes 1,000 <code>campaign_shard</code> rows. Each owns a hash range of user_id (~100K users, ~150K tokens) and starts with an empty checkpoint. Shards are leased to scan workers through the database (<code>UPDATE … WHERE state='ready' … RETURNING</code>, or <code>SKIP LOCKED</code>), so a dead worker's shard is re-leased when its lease expires.</p>
<p><strong>Scan.</strong> Each scan worker reads its range from a Postgres replica in user_id order, joining <code>device_token</code> with <code>user_pref</code> (same partition key, so the join is local). It drops opted-out users and invalid tokens right there and emits a message of up to 1,000 deliveries with a deterministic <code>batch_id = (campaign, shard, first_user_id)</code>. After Kafka acks the message (acks=all), it advances the shard checkpoint to the last user_id in the batch. If the worker crashes, the next lease resumes from the checkpoint; the batch that was published but not checkpointed is published again with the same batch_id, and the senders treat it as a duplicate.</p>
<div class="callout insight"><strong>Why the checkpoint goes after the publish:</strong> checkpoint first and crash before publishing, and that batch is silently skipped (a miss). Publish first and crash before the checkpoint, and it is published twice (a duplicate the senders already dedupe). Always order the steps so that a crash produces a duplicate, never a gap.</div>
<p><strong>Pacing.</strong> Target rate R = audience ÷ window (250K/s here). A pacer in each sender takes tokens from a global budget split across three limits: the campaign's R, the per-provider budget (quota minus the transactional reservation), and an adaptive limit that halves on <em>project-level</em> signals (FCM QUOTA_EXCEEDED, 503s, rising APNs latency, HTTP/2 <code>MAX_CONCURRENT_STREAMS</code> pressure or GOAWAY) and grows ~10% every few seconds when clean (AIMD, like TCP congestion control). A per-token 429 means "retry that token later", not "slow everyone". The distributed token bucket itself is <a href="#/topic/bsd-case-rate-limiter">Rate Limiter</a>; a simpler, good-enough version gives each of N senders R ÷ N locally and recomputes N from the consumer group membership.</p>
<p><strong>Send.</strong> A bulk sender takes one batch, pipelines one Redis round trip for the 1,000 dedupe markers and cap checks, then sends up to a few hundred HTTP/2 requests concurrently over a small pool of connections to APNs/FCM. It writes outcomes to <code>delivery.events</code>, and commits the Kafka offset only when every delivery in the batch has a final result (sent, permanently failed, or handed to the retry topic).</p>
<p><strong>Control.</strong> Every batch re-reads the campaign status (cached for ~2 s), so cancel takes effect within seconds of being pressed. Pushes already accepted by APNs cannot be recalled. Pause works the same way, and resume continues from the shard checkpoints.</p>
<p><strong>Second-order effects:</strong> 10% of 10⁸ users tapping inside the window is ~17K req/s at the landing API. Pre-warm caches, deep-link to CDN-cacheable content, or stretch the window: over 30 minutes the tap rate drops to roughly a third. The window is a product choice, not a law.</p>
<div class="callout warn"><strong>Provider quotas are part of the estimate (version-specific; check current docs).</strong> FCM's HTTP v1 API has a per-project quota of 600K messages per minute (Firebase docs; per-minute, raisable), ~10K/s. If half of the 1.5 × 10⁸ tokens are Android, a 10-minute blast needs ~125K/s to FCM, about 12× that default. APNs publishes no aggregate rate; its 429 TooManyRequests is per device token, so overload shows as 503s, latency and HTTP/2 stream limits. FCM also limits per device (240/min; collapsible bursts of ~20). So the first step of the blast design is a quota conversation or a longer window, not more workers.</div>

<h3>Deep dive 2: Delivery semantics at a boundary you can't make transactional</h3>
<p>The chain has four hops, each of which can fail independently: producer → our system, our stages, our sender → provider, and provider → device.</p>
<ol>
  <li><strong>Producer to us: outbox.</strong> If the order service commits and then calls our API, a crash in between loses the notification. If it calls first, a rolled-back order still notifies. So it writes an outbox row in the same transaction and a relay (CDC on the WAL, or a poller) publishes it, at least once (<a href="#/topic/bsd-bb-transactions">Transactions</a>, <a href="#/topic/be-event-driven">Event-Driven</a>). The outbox write rate equals the business write rate, so it adds nothing new to size.</li>
  <li><strong>Between our stages: durable consumers.</strong> Kafka with RF 3, <code>min.insync.replicas=2</code> and <code>acks=all</code>; consumers commit offsets <em>after</em> their side effect, so a crash replays rather than skips. Every write they make is idempotent: <code>notification_id = UUIDv5(source, idempotency_key)</code>, <code>delivery_id = hash(notification_id, device_id, channel)</code>, delivery-log rows are upserts on delivery_id, and the API's <code>idem</code> key is marked done only after the Kafka ack. An upsert alone doesn't stop a second <em>send</em>: on the tx path (~22K/s) the sender, on a <code>dlv:</code> miss, reads the delivery row and skips if it is SENT (a single-partition read; use <code>INSERT … IF NOT EXISTS</code> if you need a strict claim). The row lives 30 days, so size that TTL ≥ the longest relay replay horizon; replays older than it can duplicate.</li>
  <li><strong>Sender to provider: the window you can't close.</strong> Before the request, the sender does <code>SET dlv:{id} inflight NX EX 300</code>. If NX fails and the value is <code>sent</code>, it skips. After a 200, it sets <code>sent</code> with a 2 h TTL. After a 5xx, or a timeout it will retry, it sets the marker to <code>retry</code>, so the retry isn't blocked for 5 minutes. A crash after the provider accepts but before <code>sent</code> is recorded leaves an inflight marker; the redelivered batch parks that delivery on a retry topic with a delay longer than the inflight TTL, and then sends it again. That can duplicate, and nothing can prevent it: APNs and FCM don't document dedupe on a client-supplied id, and there is no transaction spanning their system and yours. The leftover duplicates are bounded by in-flight requests per crash (hundreds), not by batch size.</li>
  <li><strong>Provider to device: store-and-forward with limits.</strong> If the device is offline, APNs keeps only the most recent notification per app per device (per Apple's docs), and FCM keeps a bounded number of pending messages per device and expires them by TTL. A 200 therefore means "accepted", not "received". Receipts come from the app (a Notification Service Extension on iOS for mutable-content alerts, or <code>onMessageReceived</code> on Android) and are best effort.</li>
</ol>
<div class="callout info"><strong>Make duplicates harmless:</strong> set <code>apns-collapse-id</code> (APNs, up to 64 bytes) or FCM <code>collapse_key</code> to the notification or campaign id. A second copy then <em>replaces</em> the first on the device instead of stacking. On iOS, the app cannot simply drop a duplicate alert from its extension without a special Apple entitlement, so collapse ids are the practical dedupe for visible pushes. For in-app and email, dedupe on notification_id at render or receive time.</div>
<p><strong>Retries by error class, never blindly:</strong></p>
<table>
  <thead><tr><th>Provider response</th><th>Meaning</th><th>Action</th></tr></thead>
  <tbody>
    <tr><td>APNs 410 Unregistered / FCM UNREGISTERED</td><td>Token no longer valid (uninstall, or the token rotated)</td><td>Never retry. Mark the token dead, but only if the token's <code>updated_at</code> is older than the provider's "invalid since" time (APNs includes a timestamp), so a freshly re-registered token isn't deleted.</td></tr>
    <tr><td>APNs 400 BadDeviceToken</td><td>Often an environment mismatch (a sandbox token sent to production)</td><td>Don't mass-delete. Check the env column, and alert if the rate jumps (see the FDE question).</td></tr>
    <tr><td>APNs 429 TooManyRequests; FCM per-device limit</td><td>Too many to <em>this token</em></td><td>Retry that token later with jitter. Don't slow the pacer.</td></tr>
    <tr><td>FCM QUOTA_EXCEEDED (project)</td><td>Project throttled</td><td>Back off with jitter (<a href="#/topic/be-resilience">Resilience</a>), respect <code>Retry-After</code>, lower the bulk pacer. Tx keeps its share.</td></tr>
    <tr><td>5xx / UNAVAILABLE / timeout</td><td>Transient</td><td>Retry with exponential backoff and jitter, at most until the deadline, then send to the DLQ with the reason.</td></tr>
    <tr><td>403 / auth errors</td><td>Our credentials (expired certificate, bad JWT)</td><td>Stop the channel, page a human. Retrying 150M times won't fix a certificate.</td></tr>
  </tbody>
</table>

<h3>Deep dive 3: Priority isolation (OTPs during a blast)</h3>
<p>A FIFO queue is the wrong primitive for mixed priorities: an OTP enqueued behind 150K bulk batches waits for all of them. Isolation has to happen at every shared resource, not just the topic:</p>
<ul>
  <li><strong>Topics:</strong> <code>notify.tx.critical</code> (OTP, security), <code>.high</code> (order, payment), <code>.normal</code> (social), and <code>notify.bulk</code>. Retries go to per-priority retry topics, so a storm of bulk retries never sits in front of an OTP retry.</li>
  <li><strong>Workers:</strong> separate consumer groups and deployments, autoscaled on their own lag. Tx senders: ~22K/s peak ÷ 1-5K per worker ≈ 5-22, so run ~10-50 for 2× headroom, which is small next to 50-250 bulk senders.</li>
  <li><strong>Provider budget:</strong> the expensive part to share. Reserve ~2× the transactional peak (~45K/s of push) and give bulk <code>quota − measured tx usage − margin</code>. On project-level throttling (QUOTA_EXCEEDED, 503s, latency), only the bulk pacer halves; tx keeps its slice. If providers allow it, use separate credentials (for example, a separate SMS sender pool for OTPs).</li>
  <li><strong>Redis:</strong> the bulk path's ~700K ops/s can saturate a shared cluster, so the tx dedupe keys live on a separate small cluster. Tx messages skip caps, so they make no cap calls.</li>
  <li><strong>Deadlines:</strong> an OTP valid for 5 minutes (assumption) that is already 4 minutes old is worse than useless. Policy workers drop anything past <code>deadline − expected send latency</code> and record EXPIRED. Senders set <code>apns-expiration</code> / FCM <code>ttl</code> to the deadline, so the provider drops it too instead of delivering it hours later when the phone reconnects.</li>
</ul>
<p>Ordering matters only per user ("shipped" before "delivered"). Keying tx topics by user_id preserves it, but retries can reorder, so each notification carries a per-entity version and a later state's collapse id replaces the earlier one.</p>

<h3>Deep dive 4: Policy at send time (preferences, quiet hours, caps, opt-out races)</h3>
<p><strong>Where policy runs.</strong> Policy runs at send time, not at enqueue time, because a scheduled campaign may wait hours and preferences change in between. Transactional messages read preferences through a cache (sparse overrides, ~10% of users × a few hundred bytes ≈ a few GB, invalidated by preference-change events). Bulk messages get preferences from the scan join, plus an opt-out patch (below). The class rule: <strong>critical</strong> (OTP, security) skips quiet hours and caps; <strong>other triggered</strong> messages respect quiet hours (deferred, or sent silently); <strong>caps</strong> apply to marketing only (as in <a href="#/topic/lld-notification">LLD</a>).</p>
<p><strong>Quiet hours</strong> are evaluated in the user's time zone, which the client reports. A non-critical push that lands in quiet hours is <em>deferred</em>, not dropped. Deferred sends go into per-shard Redis sorted sets scored by release time. Timer workers <code>ZRANGEBYSCORE</code> due entries, publish them, and <code>ZREM</code> only after the Kafka ack; a crash in between re-publishes, which delivery_id dedupes. Release is <strong>jittered</strong>: 30M users at exactly 08:00 is 500K/s for a minute; over an hour it is ~8K/s. Size: 30M × ~300 B ≈ 9 GB, AOF survives a restart but not an async-replica failover, so either accept losing a few deferred marketing sends, or use a Cassandra table bucketed by release minute. On release, the policy is re-checked: an expired campaign is dropped.</p>
<p><strong>Frequency caps</strong> (for example, ≤ 3 marketing pushes a day) need an atomic check-and-increment. GET-then-INCR across two workers lets both pass. A Lua script on <code>cap:{user}:{cat}:{day}</code> does both in one step, with a TTL ending at the user's local midnight. One script call is pipelined per batch.</p>
<p><strong>Opt-out during an in-flight blast.</strong> The scan read the preference row minutes ago. Opt-outs are rare (assume ~10⁵ a day), so every preference change is also published to a compacted <code>pref.optouts</code> topic. Each bulk sender keeps an in-memory set of opt-outs since the campaign started and checks it before every send. That honors an opt-out within seconds for a few MB of memory. (Email rules are looser, days not seconds; seconds is our choice.)</p>
<div class="callout note"><strong>Failure policy differs by class:</strong> if the cap store is unavailable, <em>marketing fails closed</em> (pause or defer, don't send uncapped) and <em>transactional fails open</em> (it never depended on caps). Write that rule down: it's the answer to "Redis is down, what happens?".</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Scaling 10×: 1B-user blast, ~150K tx requests/s peak</h3>
<table>
  <thead><tr><th>What breaks first</th><th>Number</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td><strong>Provider quotas</strong></td><td>1.5 × 10⁹ tokens ÷ 600 s = 2.5M sends/s</td><td>No amount of your own hardware fixes this. Negotiate quota, stretch the window, and send in local-time waves (9 am per time zone spreads one blast over ~24 hourly waves). For identical, non-personalized content, use FCM topic messaging so Google does the fan-out (you lose per-user caps and per-user text).</td></tr>
    <tr><td>Redis dedupe ops</td><td>~7M ops/s → ~70-100 primaries</td><td>Drop per-delivery markers for marketing; keep one per-batch marker (~2.5K ops/s at 10×, ~250/s at 1×) plus shard checkpoints. Duplicates are bounded by one batch per crash and hidden by collapse ids. Per-delivery markers stay for transactional.</td></tr>
    <tr><td>Audience scan</td><td>300 GB in 10 min = 500 MB/s</td><td>Pre-materialize audiences: an hourly snapshot of tokens + preferences as Parquet in object storage, split into shard files. Scans then never touch the OLTP database, and the opt-out set covers changes since the snapshot.</td></tr>
    <tr><td>Click spike</td><td>~170K req/s</td><td>Landing content must be static and CDN-served. Pace waves against the measured spike instead of only the send rate.</td></tr>
    <tr><td>Tx delivery log</td><td>~550K writes/s, ~200 TB with RF 3</td><td>~50-170 Cassandra nodes (1.65M replica writes/s ÷ 10K plan ≈ 165, 33-165 across 10-50K; 200 TB ÷ 2-4 TB ≈ 50-100), or cut retention to 7 days and move older rows to object storage. Ask whether support really needs 30 days online.</td></tr>
  </tbody>
</table>

<h3>Scaling 100×: become a platform (cells and tenants)</h3>
<p>A single consumer app rarely reaches 100× (that would be more users than the world has). 100× happens when you are a <strong>notification platform</strong> serving thousands of apps (OneSignal / Braze shape). What breaks is <strong>fairness</strong>. One tenant's 50M blast fills every shared queue. Fixes, building on the 10× design:</p>
<ul>
  <li><strong>Cells:</strong> independent stacks (Kafka, Redis, senders, delivery log), each serving a subset of tenants. A tenant is pinned to a cell, and big tenants get their own.</li>
  <li><strong>Per-tenant fair queueing</strong> within a cell: per-tenant sub-queues with weighted round-robin, plus shuffle sharding onto sender groups (detail in Thread 3, L5).</li>
  <li><strong>Provider quotas become per tenant.</strong> Each app has its own APNs key and FCM project, so quotas isolate naturally, but you store, rotate and health-check thousands of credentials.</li>
  <li><strong>Per-tenant rate limits</strong> at the API and per-tenant SMS spend caps.</li>
</ul>

<h3>Variant: "Add an in-app notification inbox with an unread badge"</h3>
<p>Now notifications are also <em>stored and read</em>, which makes this half a news feed (<a href="#/topic/bsd-case-news-feed">News Feed</a>). Each user gets a feed partition (user_id, time desc) in an LSM store with TTL. With 5 × 10⁸ triggered notifications a day at ~500 B, that's ~250 GB/day and ~22 TB raw for 90 days, more with RF 3. Campaign messages are <em>not</em> copied into 100M inboxes; they are stored once and merged at read time (fan-out on read, the celebrity trick). The unread count is a per-user counter (or a "last-read cursor" compared with the newest timestamp, which avoids counter drift). Read state syncs across devices as a cursor, like chat read receipts (<a href="#/topic/bsd-case-chat">Chat</a>). If the inbox is the source of truth, the push becomes a wake-up hint and a lost push only delays the badge.</p>

<h3>Variant: "Batch them: 'Priya and 12 others liked your photo'"</h3>
<p>A <strong>coalescing window</strong> per (user, entity, type): the first event starts a 2-5 minute timer, later events update an aggregate, the timer sends one notification. Keyed state in Flink / Kafka Streams, or a Redis hash plus a timer ZSET. Costs: first-event latency and withdrawn likes. A collapse id per (entity, type) replaces the earlier push.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `
<div class="pitfalls-part">🕳️ Edge cases</div>
<ul>
  <li><strong>Token rotation and reinstalls.</strong> A reinstall gives a new token while the old one may still be accepted for a while, so the user gets two pushes. Key tokens by installation id (device_id) and replace on re-register, never append.</li>
  <li><strong>Sandbox vs production tokens.</strong> Debug and TestFlight-style builds can register sandbox APNs tokens. Sending them to the production endpoint fails with BadDeviceToken. Store <code>env</code> and route by it.</li>
  <li><strong>Notifications disabled but token valid.</strong> On Android 13+ (POST_NOTIFICATIONS) and on iOS, the user can deny display while the provider still returns 200. Count these as "accepted, not seen" and report opt-in rates separately.</li>
  <li><strong>Payload limits.</strong> APNs payloads max out around 4 KB (PayloadTooLarge). Send an id and let the app fetch.</li>
  <li><strong>SMS segments.</strong> One emoji switches GSM-7 (160 chars per segment) to UCS-2 (70 chars), which can triple the segment count and the bill.</li>
</ul>
<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>Dual write</strong> from the business service: commit, then call the notification API. One crash loses it; reversed, rollbacks notify.</li>
  <li><strong>One queue for everything</strong>, so OTPs wait behind a campaign. Isolate topics, pools, provider budget and Redis.</li>
  <li><strong>Per-user lookups for a blast</strong>: 150M random reads instead of one partitioned scan.</li>
  <li><strong>Marking "sent" before sending</strong>: at-most-once disguised as dedupe. A crash between marker and request loses the message.</li>
  <li><strong>Treating 200 as delivered</strong> and building a "delivered %" dashboard on it.</li>
  <li><strong>Retrying permanent errors</strong> (410, 400) or retrying transient ones without jitter.</li>
  <li><strong>Mass-deleting tokens on BadDeviceToken</strong> after an environment or certificate misconfiguration: you delete your reachable audience. Put a circuit breaker on the token-deletion rate.</li>
  <li><strong>A row per delivery in the Postgres primary</strong>: 250K inserts/s against a ~5K/s plan number.</li>
  <li><strong>Frequency caps on OTPs</strong>, or a fail-open cap check for marketing when Redis is down.</li>
  <li><strong>Unbounded dedupe TTLs</strong> ("keep every delivery id forever"). Size the TTL to the redelivery window (here 2 h) and say what happens after it.</li>
  <li><strong>No kill switch</strong> for a wrong template going to 100M users.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Thread 1: The 100M-user blast</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Marketing wants one push to 100M users in 10 minutes. Walk me through it.</div><div class="qa-answer">At 1.5 devices per user that's 1.5 × 10⁸ tokens, ~250K sends/s, so 50-250 senders at 1-5K/s each. The planner splits the audience into ~1,000 hash-range shards with checkpoints in Postgres. Scan workers read tokens joined with preferences from a replica (30 GB, ~50 MB/s) and publish batches of 1,000 (150K messages) to a bulk topic with ≥ 256 partitions. Paced senders send over HTTP/2, limited by the campaign rate, the provider budget minus the transactional reservation, and an adaptive limit driven by project-level throttling. Every batch re-checks the campaign status, so cancel works within seconds. I'd also pre-warm for ~17K taps/s and check FCM's quota before promising 10 minutes.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why scan? Just look up each user's tokens by id.</div><div class="qa-answer">One query per user is ~167K lookups/s, which needs 4-17 replicas at 10-50K reads/s each, all competing with the transactional path for the same database. A scan reads 30 GB sequentially in user_id order at ~50 MB/s, which one replica handles easily. Because preferences are co-partitioned by user_id, the same pass does the join for free. The cost is a slightly stale snapshot: late token registrations are missed (fine for marketing) and late opt-outs are caught by the opt-out stream.</div></div>
<div class="qa-block"><div class="qa-question">L3 · A sender dies after sending 600 of a 1,000-token batch. What happens?</div><div class="qa-answer">It never committed the Kafka offset, so after the consumer session times out (seconds to tens of seconds) the batch goes to another sender. That sender pipelines a check of the 1,000 <code>dlv:</code> markers. The 600 marked <code>sent</code> are skipped. Those with no marker are sent normally. The few hundred marked <code>inflight</code> are ambiguous: the dead sender may or may not have got a 200 for them. They go to a delayed retry topic with a delay longer than the 5-minute inflight TTL, and are then sent if still unmarked. Result: no message lost, and duplicates bounded by one sender's in-flight concurrency, not by the batch.</div></div>
<div class="qa-block"><div class="qa-question">L4 · So you can still double-send. Why not make the send exactly-once?</div><div class="qa-answer">Because the last hop is a third-party API with no transaction I can join and no documented dedupe on an id I supply. Whatever I record (before or after the call), a crash between "APNs accepted" and "I recorded" leaves me unable to know. That's the two-generals problem, not an engineering gap. So I do two things. I narrow the window to in-flight requests, and I make the duplicate harmless: the campaign id goes into <code>apns-collapse-id</code> / <code>collapse_key</code>, so a second copy replaces the first in the notification centre. The user sees one notification; my "sent" count may be off by a few hundred per crash, which the stats tolerate.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now it's 1B users. What changes?</div><div class="qa-answer">2.5M sends/s, and the first thing to break is the providers, not my fleet. FCM's default quota is more than 100× short for the Android half. So: a quota negotiation, local-time waves (how much they cut the peak depends on how the audience is spread across zones: a single-country app gains little), and FCM topics for identical content. On my side, Redis markers would cost ~7M ops/s (~70-100 primaries), so marketing keeps only a per-batch marker (one batch of duplicates per crash, hidden by collapse ids); transactional keeps per-delivery markers. The 300 GB scan moves off Postgres to hourly Parquet snapshots. The ~170K/s click spike makes the landing page a static CDN asset. Senders just scale out.</div></div>

<h3>Thread 2: Never losing a transactional notification</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">"Your order has shipped" must never be lost. How do you guarantee that?</div><div class="qa-answer">At-least-once at every hop, with idempotent receivers. The order service writes an outbox row in the same transaction as the status change. A CDC relay publishes it to <code>notify.tx.high</code> (RF 3, acks=all). Consumers commit offsets only after their side effects. Every id is deterministic: notification_id from (source, event id), delivery_id from (notification, device, channel). Senders retry transient errors with backoff until the deadline, then DLQ with an alert. Each delivery has a row in the delivery log, so "did it go out?" has an answer.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why the outbox? The order service can just call your API after it commits.</div><div class="qa-answer">That's a dual write. If the process dies after the commit and before the call, the order shipped and nobody is told, and nothing will ever retry it because no record of the intent exists. Calling before the commit is worse: a rollback still notifies. The outbox makes the intent part of the same atomic commit, and the relay turns it into at-least-once publishing. The outbox rate equals the order write rate, so it adds no new scaling problem.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The relay crashes after publishing but before marking the row done, so the event is published twice. Now what?</div><div class="qa-answer">Both copies carry the same source event id, so both map to the same notification_id. The API's <code>idem:{id}</code> is <code>done</code> (set only after the first copy's Kafka ack), so the second is a no-op. If that key was lost (Redis failover) or expired, the copy produces the same delivery_ids: the sender finds <code>dlv:</code> = <code>sent</code>, or on a miss reads the delivery row, sees SENT and skips. That row lives 30 days, so replays within that horizon can't double-send; older ones can, so the TTL is sized ≥ the relay's replay horizon.</div></div>
<div class="qa-block"><div class="qa-question">L4 · APNs returned 200. Has the user been notified?</div><div class="qa-answer">No. 200 means APNs accepted it. Offline, APNs keeps only the latest notification per app per device, FCM a bounded number with TTL, and notifications may be turned off. "Received" needs a client receipt: the iOS Notification Service Extension (for mutable-content alerts) or Android's message handler calls <code>/v1/receipts</code>. "Seen" needs an open event. Receipts are best effort too, so a missing receipt means "unknown", not "failed".</div></div>
<div class="qa-block"><div class="qa-question">L5 · For "payment failed", product wants an SMS if the push isn't received within 2 minutes. Design it, with the risks.</div><div class="qa-answer">At send time, schedule a durable timer (a delayed message keyed by delivery_id, due at T + 2 min). A receipt sets the delivery row to RECEIVED. When the timer fires, do a conditional update: <code>status SENT → FALLBACK</code> only if it is not RECEIVED (a Cassandra lightweight transaction; Paxos makes it a few round trips, which is fine for this small fraction). Only the winner sends the SMS, so a racing receipt and timer can't both win. Pick 2 minutes from the measured p95 receipt latency, not a guess. Risks: lost receipts cause double notifications and SMS cost, so cap fallbacks per user per day. SMS pumping fraud on any endpoint that triggers SMS, so add per-destination-prefix limits. Quiet hours: classify "payment failed" as critical (skips them) or not (deferred or silent), explicitly.</div></div>

<h3>Thread 3: Priority isolation</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A campaign is running and OTPs are arriving 4 minutes late. What's going on?</div><div class="qa-answer">They share something with the blast: on one FIFO topic an OTP waits behind up to 150K bulk batches. Fix: separate topics per priority (critical, high, normal, bulk), separate consumer groups and sender pools, per-priority retry topics, and a deadline on every OTP so stale ones are dropped instead of delivered late.</div></div>
<div class="qa-block"><div class="qa-question">L2 · You split the topics and pools, but OTPs are still slow during blasts. What else is shared?</div><div class="qa-answer">Everything below the queue. Check, in order: the <strong>provider budget</strong> (bulk is eating the FCM/APNs quota, and provider throttling (QUOTA_EXCEEDED, 503s) is slowing both pools); the <strong>Redis cluster</strong> (700K ops/s from bulk saturates the instances the tx dedupe keys live on); <strong>egress</strong> (NAT gateway ports or bandwidth shared by both pools); <strong>Kafka brokers</strong> (bulk partitions' disk and network on the same brokers); <strong>policy workers</strong> if they're shared; and the <strong>preference cache</strong>. Each one needs its own share or its own instance.</div></div>
<div class="qa-block"><div class="qa-question">L3 · How much provider budget do you reserve, and how does the bulk pacer know about it?</div><div class="qa-answer">Reserve ~2× the measured transactional peak (~45K/s of push here). The bulk pacer's limit is <code>min(campaign R, quota − tx usage over the last ~10 s − margin)</code>, with tx usage published by the tx senders as a metric. On project-level throttling (QUOTA_EXCEEDED, 503s, latency) only bulk backs off: halve, then add ~10% every few seconds when clean (AIMD). If tx traffic exceeds its reservation (an incident storm), bulk shrinks automatically because the formula subtracts actual usage.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Some OTPs are still 3 minutes old by the time they're sent. Should you send them?</div><div class="qa-answer">Not if they'll be useless on arrival. Each OTP carries a deadline (assume 5 minutes of validity). Policy workers and senders drop anything past <code>deadline − expected send latency</code>, record EXPIRED, and the client's "resend code" path creates a fresh one. Senders also set <code>apns-expiration</code> / FCM <code>ttl</code> to the deadline, so an offline phone doesn't get a dead code an hour later. Stale OTPs are harmful: users fail, retry, and multiply OTP traffic exactly when the system is struggling.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now you're a platform with 5,000 tenant apps, and one tenant's 50M blast slows everyone's OTPs. Fix it.</div><div class="qa-answer">Per-priority isolation is no longer enough, because the noisy traffic is in every tenant's priority lanes. Add per-tenant fairness within each lane: tenant-hashed sub-queues with weighted round-robin, so a 50M backlog gets its fair share of senders and no more. Shuffle-shard tenants onto sender groups, so one tenant can only saturate the few groups it maps to and almost no other tenant shares all of them. Per-tenant rate limits at the API. Provider quotas are already per tenant (separate APNs keys and FCM projects), so the remaining shared resource is our compute. The largest tenants move to their own cell.</div></div>

<h3>Thread 4: Preferences, quiet hours and caps</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you enforce preferences, quiet hours and frequency caps?</div><div class="qa-answer">As a policy step at send time, not enqueue time, because scheduled sends wait and preferences change. Critical messages (OTP, security) skip quiet hours and caps; other triggered messages read preferences through a cache and respect quiet hours (deferred or sent silently), but not caps. Marketing gets preferences from the scan, quiet hours in the user's own time zone (deferring, not dropping), a frequency cap from an atomic Redis counter, and a final check against a live opt-out set before each send.</div></div>
<div class="qa-block"><div class="qa-question">L2 · 30M users in one time zone are in quiet hours when a campaign starts. Where do those sends wait, and what happens at 8 am?</div><div class="qa-answer">In a deferral store: per-shard Redis sorted sets scored by release time (~30M × 300 B ≈ 9 GB; AOF, but an async-replica failover can lose recent entries, acceptable for marketing), or a Cassandra table bucketed by release minute. Timer workers ZRANGEBYSCORE due entries, publish them to policy (which re-checks expiry and preferences) and ZREM after the ack, so a crash duplicates (deduped by delivery_id) rather than loses. Release is jittered. Releasing all 30M at exactly 08:00 is 500K/s in one minute (twice the whole blast rate); spread over an hour it's ~8K/s. The jitter window is a product choice, but "everyone at 08:00:00" never is.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The cap is 3 marketing pushes a day, but some users got 5. How?</div><div class="qa-answer">A read-then-write race: two senders each GET the counter as 2, both send, and both INCR. It happens whenever one user appears in two concurrent campaigns or a batch is retried. Fix: one Lua script that checks and increments atomically on <code>cap:{user}:{cat}:{day}</code>, with the TTL set to the user's local midnight. Redis runs a script without interleaving other commands on that shard, and the key lives on exactly one shard. Call it once per batch with a pipelined script over all 1,000 users, and if the cap is hit, skip that user's send.</div></div>
<div class="qa-block"><div class="qa-question">L4 · A Redis primary fails over and the last second of increments is lost. Now what?</div><div class="qa-answer">Redis replication is asynchronous, so a failover can lose recently acked writes (<a href="#/topic/bsd-bb-replication">Replication</a>). Some users may get one push over the cap. For a marketing cap that's a soft limit, and I'd accept it and say so. If the limit is legal or contractual (some SMS rules, for example), I wouldn't use Redis as the only record: either use <code>WAIT</code> for a replica ack on those keys (fewer losses, still not a guarantee), or keep the counter in a durable store. During the failover itself, marketing fails closed: the pacer sees errors and pauses rather than sending uncapped. Transactional never touched the counter, so it's unaffected.</div></div>
<div class="qa-block"><div class="qa-question">L5 · A user taps "unsubscribe" while the 100M blast is mid-flight. Their row was scanned 4 minutes ago. How fast can you honor it?</div><div class="qa-answer">Seconds. Every preference change is also published to a compacted <code>pref.optouts</code> topic. Each bulk sender subscribes and keeps an in-memory set of opt-outs since the campaign's scan started. At ~10⁵ a day that's a few MB, so a plain hash set does it; a Bloom filter (<a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>) only pays off at millions. The sender checks it per delivery before sending. The remaining gap is propagation delay plus any request already in flight. For email, the legal bar is much looser (CAN-SPAM allows 10 business days; Gmail/Yahoo's 2024 rules expect about 2 days for one-click unsubscribe), but users judge us by the next push. Deleted users (GDPR) go through the same stream.</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">Kafka or SQS between the stages?</div><div class="qa-answer">At this scale, Kafka: ~110 MB/s at peak, replay after a bad deploy, per-key ordering for tx (by user_id), and partitions that line up with sender parallelism. SQS is a fine answer at small scale: per-message visibility timeouts and DLQs come built in, and you don't run brokers (<a href="#/topic/cloud-sqs">SQS</a>). But standard queues don't order messages, and FIFO queues have throughput limits per message group, so check the current numbers. Either way: commit after side effects, idempotent writes (<a href="#/topic/be-queues">Queues</a>, <a href="#/topic/be-kafka">Kafka Deep</a>).</div></div>
<div class="qa-block"><div class="qa-question">How do you handle invalid tokens without destroying your audience?</div><div class="qa-answer">Beyond the 410 rules in Deep dive 2: put a circuit breaker on the deletion rate: if the hourly rate jumps 10× above baseline, stop deleting and page someone, because that pattern is a misconfiguration, not a wave of uninstalls.</div></div>
<div class="qa-block"><div class="qa-question">What's different about email at scale?</div><div class="qa-answer">Throughput is easy (~25 MB/s here). Deliverability is the hard part. You need SPF, DKIM and DMARC; a suppression list built from hard bounces and spam complaints, checked before every send; per-domain throttling (large mailbox providers rate-limit unknown senders); IP and domain warm-up; and separate IPs or subdomains for transactional and marketing mail, so a bad campaign doesn't land password resets in spam. Gmail and Yahoo's 2024 bulk-sender rules require one-click unsubscribe for marketing mail and a low complaint rate: aim under 0.1%, never reach 0.3%.</div></div>
<div class="qa-block"><div class="qa-question">What's different about SMS?</div><div class="qa-answer">Cost and fraud. Each message costs real money, and the price varies by country by an order of magnitude or more. Attackers abuse OTP endpoints to send SMS to premium numbers they profit from ("SMS pumping"), so limit per phone number, per IP and per destination prefix, and alert on traffic to unusual countries. Throughput per sender number depends on the number type and country (from about one per second for some long codes to far more for short codes; check the vendor). US application-to-person traffic also needs registration (10DLC).</div></div>
<div class="qa-block"><div class="qa-question">How do you render templates at 250K/s?</div><div class="qa-answer">Compile each (template, version, locale, channel) once and cache it. Per delivery, only substitute a handful of variables, which costs microseconds. Check size against APNs's ~4 KB at compile time. Locale falls back user locale → language → default. The campaign pins a template version so a mid-send edit doesn't split the audience between two texts. Class-level design: <a href="#/topic/lld-notification">LLD: Notification Service</a>.</div></div>
<div class="qa-block"><div class="qa-question">What do you monitor?</div><div class="qa-answer">Tx: p99 request → provider-accepted per priority (seconds for critical), oldest-message age per topic, DLQ rate. Providers: errors by code, latency, alert on new codes. Campaigns: the per-minute funnel and progress against the window. Tokens: deletion rate. Plus a canary OTP every minute, measuring receipt (<a href="#/topic/be-observability">Observability</a>).</div></div>
<div class="qa-block"><div class="qa-question">How do you implement "send at 9 am in each user's local time"?</div><div class="qa-answer">Group the audience by time zone during the scan and create one release wave per zone. Each wave is a deferred batch set released at that zone's 9:00 plus jitter. This is also the best load-shaping tool you have: one 100M blast becomes ~24-40 waves (some zones have half-hour offsets), and the biggest wave is the largest zone's share of the audience, not all of it. Use zone ids, not offsets, so DST works.</div></div>
<div class="qa-block"><div class="qa-question">Why not use FCM topics for every broadcast?</div><div class="qa-answer">Topics move fan-out to Google, great for identical content (breaking news), but you lose per-user text, caps, quiet hours, dedupe and outcomes. An escape valve, not the main path.</div></div>
<div class="qa-block"><div class="qa-question">Multi-region: active-active?</div><div class="qa-answer">Pin each user to a home region (where their tokens, preferences, caps and dedupe keys live) and process their notifications there. Splitting a user's dedupe and caps across regions would need cross-region coordination per send (<a href="#/topic/bsd-bb-consistency">Consistency</a>). APNs and FCM endpoints are global, so each region sends directly. On a region failure, users are re-homed. Lost dedupe keys mean a small burst of duplicates, hidden by collapse ids.</div></div>
<div class="qa-block"><div class="qa-question">FDE scenario: "Since Tuesday, about 20% of our iOS users stopped getting pushes. Android is fine." Walk me through it.</div><div class="qa-answer">First, scope. Is it all iOS sends or a subset? Which app versions? Is it only sends from one region or sender? What changed Tuesday: a deploy, a certificate or key rotation, an app release? Then the funnel for iOS: are we <em>sending</em> fewer (the targeted count dropped, meaning tokens were deleted or filtered), or are sends <em>failing</em> (error codes), or are they <em>accepted but not received</em> (receipts dropped)? Common culprits: (1) a release whose build points at the wrong APNs environment, so those versions register sandbox tokens and production returns BadDeviceToken. Check BadDeviceToken against app_version, and a ~20% share matching an adoption curve is a strong sign. (2) Our cleanup job deleted those tokens on BadDeviceToken, so they no longer even show up as errors. Check the token deletion rate since Tuesday. (3) An expired certificate (if using certificate auth), a wrong key, or a wrong topic/bundle id after a rename, which shows as 403s. (4) A payload change (a new field pushing payloads over ~4 KB, or <code>content-available</code> without an alert being throttled as background push). Fix the cause, restore deleted tokens from backup or wait for re-registration on next launch, add a deletion-rate breaker, and alert per error code per app version.</div></div>
` },

  ]
});
