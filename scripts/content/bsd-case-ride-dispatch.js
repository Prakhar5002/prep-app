window.PREP_SITE.registerTopic({
  id: "bsd-case-ride-dispatch",
  module: 'backend-sd',
  title: "Ride Dispatch (Uber)",
  estimatedReadTime: "55 min",
  tags: ["system-design","case-study","uber","ride-hailing","dispatch","geospatial","h3","location-ingest","surge-pricing","fencing","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Ride dispatch, like Uber, matches a rider to a nearby driver. Drivers send their location every few seconds, and that goes into an <strong>in-memory geo index</strong> split into map cells, so finding nearby drivers is fast. A dispatcher picks the best driver by pickup time, and a conditional database update makes sure one driver can't get two trips.</p>
  <p class="interview-say-why"><span>Why it matters</span> It's a good example of a write-heavy, real-time system where the live location data is disposable but the trip assignment must be exact.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how the geo index works and how we avoid double-assigning a driver, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Driver pings (~250K/s at peak) go once into Kafka and are folded into a per-region in-memory H3 index that is soft state, rebuildable from the next few pings; one dispatcher per region, holding a lease with an epoch, matches riders to drivers ranked by ETA; and the only thing that can make a driver "yours" is a conditional update in the region's Postgres, backed by a partial unique index so a driver can never hold two active trips.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Numbers (same as Drill 6 in <a href="#/topic/bsd-estimation">Estimation</a>):</strong> 1M drivers online at peak, a ping every 4 s, ~100 B → 250K writes/s peak (~100K/s average), 25 MB/s, live state ~100 MB, history ~1 TB/day (~350 TB/yr raw). 20M trips/day → ~200/s average, ~600/s peak, ~1-2K nearby-driver searches/s.</li>
    <li><strong>Write-heavy, tiny state:</strong> the geo index takes ~5-10× more writes than reads, and the whole live state fits in RAM on one box. So it is sharded for ops/s and blast radius, not memory, and it is never a durable table.</li>
    <li><strong>Geo index:</strong> H3 resolution 9 cell → driver set, plus a driver hash. A driver moving at ~36 km/h changes res-9 cell only about every ~9th ping, so most pings are a single in-place overwrite. Search = rider cell + gridDisk(k), filter by true distance and freshness, rank the top ~10-20 by ETA (see <a href="#/topic/bsd-bb-probabilistic">Probabilistic &amp; Geo</a>).</li>
    <li><strong>No double assignment, in layers:</strong> soft reservation by CAS in the index (efficiency), one dispatcher per region with a fencing epoch, then the commit: <code>UPDATE … WHERE state='offered' AND offer_id=$o</code> plus <code>UNIQUE (driver_id) WHERE state IN (active states)</code> as the backstop.</li>
    <li><strong>Offer expiry is checked lazily against the database clock</strong>, so a crashed timer delays a re-offer but can't create two drivers for one rider.</li>
    <li><strong>Region (metro) is the shard key for everything hot:</strong> index, dispatcher, trip DB, surge. A driver is homed to one region and rehomed only while idle, so an accept is a single-shard transaction.</li>
    <li><strong>Surge:</strong> a stream job counts supply and demand per H3 res-7 zone every ~30-60 s, smooths in space and time, and the rider's price is fixed by a signed quote, never re-read at request time.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Treating "reserve the driver in Redis with SETNX" as the guarantee against double assignment. Redis replicates asynchronously and a paused dispatcher can outlive its lock, so two riders can both be told "your driver is on the way". The lock is an optimisation; the guarantee must sit in the store of record (conditional update + unique index). The second trap is writing every ping to a database: 250K writes/s is ~50 Postgres primaries at the ~5K writes/s planning number, for data that is worthless after ten seconds.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Live location is soft state. If an index shard dies I rebuild it from the next one or two ping intervals, a few seconds if the apps reconnect promptly, instead of replicating 250K writes a second synchronously."</div>
  <div class="revision-say">"I reserve the driver in the index so I don't send two offers to one person, but the decision is the conditional update in Postgres. Even with two dispatchers alive, only one accept can commit, provided the driver and the trip live on the same regional shard, which homing guarantees."</div>
  <div class="revision-say">"The surge multiplier the rider agreed to travels inside a signed quote, so a recomputation two seconds later can't change their price."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Functional requirements</h3>
<ul>
  <li><strong>Drivers</strong> go online/offline and stream their location while online; they receive ride offers and accept or decline within a window (~10-15 s).</li>
  <li><strong>Riders</strong> see nearby cars, get a price quote (with surge), request a ride, see the matched driver approach in near-real time, and can cancel.</li>
  <li><strong>Dispatch</strong> matches each request to a good driver (low pickup ETA), never gives one driver two concurrent rides, and never gives one rider two drivers.</li>
  <li><strong>Trip lifecycle:</strong> matching (a new request is created directly in this state) → offered → assigned → arrived → in progress → completed → paid (or cancelled at most steps).</li>
  <li><strong>Surge pricing</strong> per area, recomputed every minute or so.</li>
  <li><strong>History</strong> of pings and trip traces for fares, receipts, disputes, ETA models and analytics.</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Freshness:</strong> the index reflects a driver's position within one or two ping intervals (≤ ~10 s).</li>
  <li><strong>Match latency:</strong> request → first offer sent in ~1-3 s (including any batching window).</li>
  <li><strong>Correctness:</strong> no double assignment, ever, including during failover. This is the one hard invariant.</li>
  <li><strong>Availability:</strong> a region's dispatch can pause for seconds during failover but must not lose an accepted request; the rest of the world is unaffected (regional blast radius).</li>
  <li><strong>Durability split:</strong> trips and payments are durable and replicated; current location is not (it is replaced every 4 s anyway); trip traces are durable because fares depend on them.</li>
</ul>

<h3>Clarifying questions and how each answer changes the design</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>How many drivers online at peak, and how often do they ping?</td><td>1M at 4 s (our baseline)</td><td>250K writes/s into memory, Kafka for history. At 1 s pings or 4M drivers it becomes ~1M/s: adaptive intervals and sub-region shards move from "later" to "now".</td></tr>
    <tr><td>Greedy nearest driver, or best overall match?</td><td>Best overall (lower total ETA)</td><td>Batched matching per region every ~1-2 s, an ETA matrix per batch, a single owner per region. Greedy needs no batch window but wastes supply when demand is dense.</td></tr>
    <tr><td>Is price fixed at request time?</td><td>Yes (upfront pricing)</td><td>Signed quote token carrying fare and surge version; surge never read on the request path. If "metered", the trace becomes billing-critical and must be durable end to end.</td></tr>
    <tr><td>Shared rides / delivery?</td><td>Pool or Eats in scope</td><td>A driver may hold several active jobs: the "one active trip" unique index becomes a capacity check (seats, pickup windows), and matching becomes route insertion. See the variants.</td></tr>
    <tr><td>Single country or global?</td><td>Global</td><td>Each metro's hot path lives in a cloud region near it; cross-region replication only for durable trip data; no global geo index.</td></tr>
    <tr><td>Do drivers' apps have reliable connectivity?</td><td>No (tunnels, rural)</td><td>Apps buffer pings and the trip trace locally, upload on reconnect; freshness filter hides stale drivers; fare uses the uploaded trace plus map-matched gap fill.</td></tr>
    <tr><td>Airports / venues with queues?</td><td>Yes</td><td>A FIFO driver queue per geofenced lot overrides "nearest" for those pickups: a different selection policy, same commit path.</td></tr>
  </tbody>
</table>
<div class="callout info"><strong>Scope to state out loud:</strong> payments (link <a href="#/topic/bsd-case-payments">Payments case</a>), the routing/ETA engine internals and fraud are out; I treat ETA as a service with a matrix API and a latency budget.</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<h3>Assumptions</h3>
<p>Drill 6 figures: <strong>1M drivers online at peak, one ~100 B ping every 4 s, ~20M trips/day</strong>. Planning assumptions added here (label them as assumptions in the interview): ~60% of online drivers are on a trip at peak; average trip ~20 min; ~8 state writes per trip; ~2-3M riders with the app open at peak; 50M app opens/day each refreshing the nearby-cars view ~12 times; ~1.5-2 offers per trip.</p>

<h3>Estimation, with the decision each number forces</h3>
<table>
  <thead><tr><th>Quantity</th><th>Math</th><th>Result</th><th>Decision</th></tr></thead>
  <tbody>
    <tr><td>Ping writes</td><td>10⁶ ÷ 4 s</td><td><strong>250K/s peak</strong>, ~100K/s avg</td><td>Not a database job: ~50 primaries at ~5K writes/s each. In-memory index, overwrite in place.</td></tr>
    <tr><td>Ingest bytes</td><td>250K × 100 B</td><td>25 MB/s payload (≤ ~100 MB/s on the wire if TLS + framing cost 2-4×, an assumption)</td><td>Under 1 Gbps: bandwidth is not the constraint; connections and ops/s are.</td></tr>
    <tr><td>Live state</td><td>10⁶ × 100 B</td><td>~100 MB raw, ~0.3-0.5 GB with Redis overhead (assumption)</td><td>Fits one box's RAM; shard only for ops and blast radius.</td></tr>
    <tr><td>Index ops</td><td>250K pings × ~1-2 op-equivalents (one script; cell change on ~10-15%)</td><td>~250-500K ops/s</td><td>÷ ~100K ops/s per Redis instance = 3-5 bare; <strong>~10 primaries + replicas</strong> after headroom, skew and losing one. Pipeline per shard.</td></tr>
    <tr><td>Searches (dispatch)</td><td>600 trips/s peak × retries and radius expansion</td><td>~1-2K/s</td><td>Cheap per query (37-169 set reads); writes still dominate the index ~5-10× even with previews. The headroom in the ~10 primaries above covers these reads and the Lua script cost.</td></tr>
    <tr><td>Nearby-cars preview</td><td>5 × 10⁷ × 12 ÷ 10⁵</td><td>6K/s avg → ~20K/s peak</td><td>Don't hit the index per request: per-res-8-cell snapshot rebuilt every ~2-5 s, served from cache.</td></tr>
    <tr><td>Trips</td><td>2 × 10⁷ ÷ 10⁵</td><td>200/s avg → ~600/s peak</td><td>Matching compute is small; per-region single owner is affordable (largest metro ≈ 10% ≈ 60/s).</td></tr>
    <tr><td>Quotes</td><td>2 × 10⁷ trips × ~5 quotes each (assumption) ÷ 10⁵</td><td>~1K/s avg → ~3K/s peak</td><td>Signed, self-contained tokens: no lookup on the request path, and the quote tier keeps working with no database. (The rate alone would fit a table easily.)</td></tr>
    <tr><td>Trip-state commits</td><td>2 × 10⁷ × 8 ÷ 10⁵</td><td>1.6K/s avg → ~5K/s peak globally</td><td>Spread over ~10-20 regional Postgres shards: a few hundred/s each. Regional sharding is for locality and blast radius, not write throughput.</td></tr>
    <tr><td>Matching in flight</td><td>Little's law: 600/s × ~15 s</td><td>~9K trips matching at once; ~8K outstanding offers</td><td>Pending work is in the DB (state='matching'), so a dispatcher crash loses nothing.</td></tr>
    <tr><td>Ping history</td><td>10⁵/s × 100 B × 10⁵ s</td><td>~1 TB/day, ~350 TB/yr raw (~1 PB with 3 copies)</td><td>Kafka → columnar files in object storage (compressed ~5-10×, assumption), downsample idle pings after ~30 days.</td></tr>
    <tr><td>Kafka</td><td>25 MB/s ÷ ~10 MB/s per partition</td><td>≥ 3 partitions; retention 3 days ≈ 1 TB/day × RF 3 × 3 ≈ 9 TB</td><td>Use 64-256 partitions anyway, for consumer parallelism; the key includes driver_id, so a big region's keys spread over many partitions.</td></tr>
    <tr><td>Trip traces</td><td>2 × 10⁷ × ~300 points × ~50 B</td><td>~300 GB/day (~110 TB/yr, ×3 replicas)</td><td>Storage, not writes, sizes this store: 90 days hot (~27 TB raw, ~80 TB replicated → tens of wide-column nodes), older to object storage.</td></tr>
    <tr><td>Trace writes</td><td>~150K on-trip pings/s ÷ 15 per 1-minute chunk</td><td>~10K row writes/s</td><td>Chunked rows, not one row per ping: a handful of nodes' write capacity at ~10K writes/s per node.</td></tr>
    <tr><td>Connections</td><td>1M drivers + 2-3M riders</td><td>~3-4M sockets</td><td>÷ ~100K per box (plan) → 30-40, <strong>~50-60 gateways</strong> with headroom; a session registry maps user → gateway.</td></tr>
    <tr><td>Rider tracking</td><td>~150K on-trip pings/s relayed 1:1</td><td>~150K pushes/s, ~30 MB/s</td><td>Relay via the session registry; no fan-out problem, unlike chat groups.</td></tr>
    <tr><td>ETA lookups</td><td>1-2K searches/s × top ~10-20</td><td>~20-40K origin-destination pairs/s</td><td>Batch as matrix calls; only the top candidates by straight-line distance get an ETA.</td></tr>
    <tr><td>Trip rows</td><td>2 × 10⁷ × ~2 KB</td><td>~40 GB/day, ~15 TB/yr</td><td>Keep ~90 days hot (~3.6 TB across shards), archive the rest to the warehouse.</td></tr>
  </tbody>
</table>
<div class="callout insight"><strong>The headline:</strong> the system is sized by <em>writes into memory</em> and by <em>connections</em>, while the correctness-critical database sees only ~5K commits/s. Sizing it on reads (searches, previews) would miss the 250K/s that actually shapes it.</div>

<h3>API</h3>
<pre><code class="language-text">Driver (persistent WebSocket or MQTT connection)
  → location {lat, lon, heading, speed, accuracy, device_ts, seq, status}
  ← offer    {offer_id, trip_id, pickup, pickup_eta, fare, expires_at}
  POST /v1/driver/status          {online | offline}
  POST /v1/offers/{offer_id}/accept   (idempotent: same offer_id = same result)
  POST /v1/offers/{offer_id}/decline
  POST /v1/trips/{id}/arrived | /start | /end   {trace_upload_ref?}

Rider
  GET  /v1/nearby?lat=&amp;lon=&amp;product=      cached per-cell snapshot
  POST /v1/quotes {pickup, dropoff, product}
       → {quote_token: signed {quote_id, fare, surge, surge_version,
                               pickup_zone, expires_at}}
  POST /v1/trips  {quote_token}   Idempotency-Key: &lt;uuid&gt;
       (server verifies signature + expiry; quote_id inside for audit)
       → 202 {trip_id, state: "matching"}
  GET  /v1/trips/{id}  (+ push over the rider's socket)
  POST /v1/trips/{id}/cancel</code></pre>
<p>Accept is keyed by <code>offer_id</code>, not trip id, so a late accept for an old offer can be told apart from the current one. Trip creation carries an idempotency key (see <a href="#/topic/be-resilience">Resilience</a>) because riders double-tap and mobile networks retry.</p>

<h3>Data model</h3>
<pre><code class="language-text">-- In memory, per region shard (Redis or an in-process index)
drv:{driver_id}  hash  {lat, lon, cell9, ts_recv, seq, status,
                        product, home_region, offer_id, offer_exp}
cell:{h3_r9}:{product}  set of available driver_ids
cell8:{h3_r8}:{product} same at res 8 (changes ~every 90 s per driver)
supply:{h3_r7}          counter (for surge)

-- Postgres, one cluster per region (sync standby in-region)
trips(trip_id PK, region, rider_id, state, quote_id, fare,
      offer_id, offered_driver_id, offer_expires_at,
      driver_id, dispatch_epoch, version, created_at, updated_at)
CREATE UNIQUE INDEX one_active_trip_per_driver ON trips(driver_id)
  WHERE state IN ('assigned','arrived','in_progress');
CREATE UNIQUE INDEX one_active_trip_per_rider ON trips(rider_id)
  WHERE state IN ('matching','offered','assigned','arrived','in_progress');
drivers(driver_id PK, home_region, status, current_trip_id,
        open_offer_id, offer_expires_at, version)
dispatch_owner(region PK, epoch, holder)       -- fencing check
outbox(id PK, aggregate_id, event, payload, created_at)

-- Durable history
Kafka: pings (key = region:driver_id), trip-events
trace_chunks(trip_id, minute, points blob)  -- wide-column, TTL ~90 d
object storage: pings/date=/region=/hour= columnar files</code></pre>
<p>Partitioning follows <a href="#/topic/bsd-bb-partitioning">Partitioning</a>: everything hot is keyed by <strong>region</strong>, so a request, its candidates and its commit live together; history is keyed by time for scans.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level architecture (one region; every metro has its own copy)</h3>
<div class="diagram"><pre>
 Driver app (ping 4 s, seq)                Rider app (quote, request)
        | WS / MQTT                                | HTTPS + WS
        v                                          v
 +------------------+   offers, pushes    +--------------------+
 | Gateways ~50-60  |&lt;--------------------| Trip API (region-  |
 | session registry |                     | routed), quotes    |
 +------------------+                     +--------------------+
        | produce (acks=all)                 | insert   ^ status
        v                                    v          |
 +---------------------+            +----------------------------+
 | Kafka: pings        |            | Trip DB (Postgres, region) |
 | key region:driver   |            | trips, drivers, outbox,    |
 +---------------------+            | dispatch_owner (epoch)     |
   |        |       |               +----------------------------+
   v        v       v                    ^ conditional  | outbox
 Index    Trace   Surge job              | commits      v relay
 updater  sink    (per H3 r7)       +----------------------------+
   |        |       |               | Dispatcher: 1 owner/region |
   |        v       v               | etcd lease + epoch, batch  |
   |   wide-col  zone -&gt; mult       | every 1-2 s, ETA matrix    |
   |   + object  snapshot           +----------------------------+
   v                                     | search    | CAS reserve
 +--------------------------------------------------------------+
 | Geo index, region shard: cell:{r9} sets + drv:{id} hashes    |
 +--------------------------------------------------------------+
</pre></div>
<p>Pings are written once (to Kafka); the index, the trace store and surge are independent consumers. Trip state is written once (to Postgres); everything downstream comes from its outbox. There is no request path that writes two stores and hopes both succeed.</p>

<h3>Deep dive 1: Location ingest at 250K pings/s, and the path to ~1M/s</h3>
<p><strong>One write, three consumers.</strong> The gateway validates and produces each ping to Kafka with <code>acks=all</code>, keyed by <code>region:driver_id</code> so one driver's pings stay ordered in one partition. Three consumer groups read it: the <strong>index updater</strong> (hot state), the <strong>trace sink</strong> (fares, disputes, history) and the <strong>surge job</strong>. Separate groups mean a slow history sink can lag for an hour without making the map stale. Kafka on the hot path costs a few ms to tens of ms of batching (linger), which is small against a 4 s ping interval. See <a href="#/topic/be-kafka">Kafka Deep</a>.</p>
<div class="callout warn"><strong>Why not "write Redis, then fire-and-forget to Kafka"?</strong> That is a dual write: a gateway crash between the two leaves the map updated and the trace missing. It is defensible <em>only if</em> history is analytics-only. Here the trace drives fares, so the durable log comes first and the map is derived from it.</div>
<p><strong>The update is an idempotent overwrite.</strong> Kafka delivery is at-least-once and apps retry, so the updater applies a ping only if its <code>seq</code> is higher than the stored one (one Lua script: compare seq, HSET the hash, and only if <code>cell9</code> changed, SREM from the old cell set and SADD to the new). Duplicates and reordered pings become no-ops. Ordering uses the device sequence; <strong>freshness uses the server receive time</strong>, because device clocks drift and some are wrong by minutes.</p>
<p><strong>Why most pings are cheap.</strong> A res-9 hexagon is ~350-400 m across (edge ~175-200 m). At ~10 m/s a car crosses one about every ~35-40 s, i.e. every ~9th ping at a 4 s interval. So ~85-90% of pings touch only the driver hash; ~10-15% also move set membership. That is where the "~1-2 op-equivalents per ping" in the estimate comes from.</p>
<p><strong>Staleness without a timer.</strong> A driver whose app dies stops pinging but stays in its cell set. Search filters out any driver whose <code>ts_recv</code> is older than ~15 s, so a ghost is invisible from the moment it goes stale; a sweeper removes ghosts every ~30 s purely to keep sets small. Correctness never depends on the sweeper (the same lazy-expiry idea as <a href="#/topic/bsd-case-ticket-booking">Ticket Booking</a>'s holds).</p>
<p><strong>Index loss is a rebuild, not a restore.</strong> Each shard has an async replica for fast failover. If both are lost, the updater rewinds its Kafka offset by ~30 s and replays: the newest ping per driver is all it needs, and every driver online in that window (all of them, given 4 s pings) is restored in seconds. Only if the replay is unavailable is the shard empty until drivers' next pings land: ~4-8 s with healthy connections, ~10-30 s if they must reconnect with backoff. Soft reservations in the index are lost in a rebuild, which is harmless because the database conditions are the guard. Matching in that region pauses briefly; no trip is lost, because pending requests are in Postgres.</p>
<p><strong>Getting to ~1M pings/s</strong> (4M drivers at 4 s, or 1M at 1 s, or couriers added): Kafka is fine (≤ ~100 MB/s → tens of partitions). What breaks is <strong>the biggest metro's index shard</strong>: at 10% of traffic it goes from ~25K to ~100K updates/s, one Redis instance's ceiling. Fixes, in order: pipeline batches per shard (Redis can reach far more ops/s pipelined); split the metro into sub-regions by H3 res-5/6 parent with a shard each; make the interval <strong>adaptive</strong> (idle drivers every 10-30 s, moving drivers every 4 s, on-trip every 2-4 s), which is a product knob that cuts writes by ~2× before any hardware. Beyond that, move the index into the dispatcher process itself (no network hop per ping); Uber described an in-memory, sharded supply index in its 2015-16 talks (built on S2 cells at the time; H3 was open-sourced only in 2018), but treat that as historical, not as its current design.</p>

<h3>Deep dive 2: Geo indexing — rings, resolutions and ranking by ETA</h3>
<p>Drivers are indexed at <strong>H3 resolution 9</strong> (and counted at res 7 for surge). A search for drivers within radius r takes the rider's cell plus <code>gridDisk(k)</code>, which holds <strong>1 + 3k(k+1)</strong> cells, with k ≈ r ÷ centre spacing. That k is approximate: for a hard coverage guarantee, round up and add one ring (res 9 k = 8 → 217 cells; res 8 k = 4 → 61 cells). Using the figures from <a href="#/topic/bsd-bb-probabilistic">Probabilistic &amp; Geo</a>:</p>
<table>
  <thead><tr><th>Index</th><th>Centre spacing / cell</th><th>r = 2 km needs</th><th>Reads per search</th></tr></thead>
  <tbody>
    <tr><td>H3 res 9</td><td>~300 m</td><td>k ≈ 7</td><td>169 cells</td></tr>
    <tr><td>H3 res 8</td><td>~800 m</td><td>k ≈ 3</td><td>37 cells</td></tr>
    <tr><td>Geohash</td><td>length 5 ≈ 4.9 × 4.9 km</td><td>longest length with min cell side ≥ r → length 5 (length 6 is only ~1.2 × 0.6 km)</td><td>9 prefix ranges, then filter a bigger area</td></tr>
  </tbody>
</table>
<p><strong>Search is expanding:</strong> start at res 9 with k = 2-3 (19-37 cells, roughly 0.6-1 km), which in a dense city already returns dozens of drivers; widen k only if fewer than N candidates come back; switch to the res-8 view (a second set membership per driver, updated on the rarer res-8 crossings) for wide suburban searches. That is the honest reason for two resolutions: fine cells keep dense-city candidate lists short, coarse cells keep wide searches to dozens of reads. The cell reads are pipelined, so a 37-cell search is one round trip, and 1-2K searches/s is ~40-80K set reads/s across the region shards.</p>
<p><strong>After the cells:</strong> drop drivers outside r by haversine distance, stale by ts_recv, wrong product, or already reserved; take the top ~10-20 by straight-line distance; ask the ETA service for a matrix; rank by <strong>pickup ETA</strong>. Straight-line distance lies across rivers, highways and one-way grids, which is why the ETA call exists; it is also why only the top ~20 get one (~20-40K pairs/s overall instead of hundreds of thousands).</p>
<div class="callout note"><strong>Redis GEO is a fine first answer.</strong> GEOADD stores a 52-bit geohash as a sorted-set score and GEOSEARCH (Redis 6.2+) scans the neighbouring ranges and filters by distance. One sorted set per metro works at today's numbers. It runs out of road when one metro's key needs more than one instance's write rate (it is one key, so it can't be split across Redis Cluster slots), and H3 gives even rings for the surge and heat-map work anyway. Say both, pick one, give the reason.</div>
<p><strong>Hot cells.</strong> A stadium emptying puts ~5,000 requests and a few hundred drivers into a handful of res-9 cells. The index copes (the cells are just bigger sets); what breaks is greedy matching, which grabs the nearest driver for whoever asked first. That is the case for batched matching (Deep dive 3), a cap on candidates per search, and a geofenced pickup zone with a FIFO queue, the same policy as airports.</p>

<h3>Deep dive 3: Matching and the "one driver, one ride" guarantee</h3>
<p><strong>Who decides.</strong> Each region has exactly one active dispatcher, chosen by an etcd lease (TTL ~10 s, renewed every ~3 s). Single ownership makes batching simple (one process sees all requests and all drivers of its region) and removes most races. But a lease only means "probably the leader" (<a href="#/topic/bsd-bb-consensus">Consensus &amp; Coordination</a>): a GC pause can outlive it. So every write the dispatcher makes carries its <strong>epoch</strong>, and the trip DB checks it.</p>
<p><strong>The matching loop</strong> (every ~1-2 s per region, or immediately when demand is sparse):</p>
<ol>
  <li>Read requests in state <code>matching</code> (from its in-memory queue, rebuilt from the DB on takeover).</li>
  <li>For each, gather candidates (Deep dive 2), get an ETA matrix for requests × candidates, and solve the assignment: greedy by ETA is fine when sparse; when dense, a min-cost bipartite match lowers total pickup time. Uber has said publicly that it batches matches; the window length and algorithm are product choices, not facts to quote.</li>
  <li><strong>Soft reserve</strong> each chosen driver in the index with a CAS: set <code>offer_id</code> only if status is available and no unexpired offer exists. This stops two offers reaching one driver's screen. It is an efficiency lock, not the guarantee.</li>
  <li><strong>Commit the offer</strong> in Postgres, fenced, in one transaction that also marks the driver's open offer:
<pre><code class="language-sql">BEGIN;
SELECT epoch FROM dispatch_owner WHERE region=$r FOR SHARE;
-- blocks a concurrent takeover; if epoch != $e -&gt; ROLLBACK
UPDATE trips t
   SET state='offered', offer_id=$o, offered_driver_id=$d,
       offer_expires_at = now() + interval '15 seconds',
       dispatch_epoch = $e
  FROM dispatch_owner o
 WHERE t.trip_id = $t AND t.state = 'matching'
   AND o.region = t.region AND o.epoch = $e;   -- stale owner: 0 rows
UPDATE drivers SET open_offer_id=$o,
       offer_expires_at = now() + interval '15 seconds'
 WHERE driver_id=$d AND home_region=$r AND current_trip_id IS NULL
   AND (open_offer_id IS NULL OR offer_expires_at &lt; now());
-- either update hits 0 rows -&gt; ROLLBACK
COMMIT;</code></pre>
  The FOR SHARE lock on the owner row means a takeover's epoch bump waits for in-flight offer transactions and then makes later ones fail, so "stale owner: 0 rows" holds literally. The epoch itself can be the etcd lease key's createRevision, which is monotonic.</li>
  <li>Push the offer to the driver's gateway. If the push is lost, nothing breaks: the offer times out and the trip goes back to matching; the driver app also fetches its pending offer on reconnect.</li>
</ol>
<p><strong>The accept is the real decision</strong>, one transaction on the region shard:</p>
<pre><code class="language-sql">BEGIN;
UPDATE trips SET state='assigned', driver_id=$d, version=version+1
 WHERE trip_id=$t AND state='offered' AND offer_id=$o
   AND offered_driver_id=$d AND offer_expires_at &gt; now();  -- DB clock
UPDATE drivers SET current_trip_id=$t, open_offer_id=NULL,
       version=version+1
 WHERE driver_id=$d AND home_region=$r      -- still homed here
   AND open_offer_id=$o AND current_trip_id IS NULL;
-- either update hits 0 rows -&gt; ROLLBACK, reply "offer no longer valid"
INSERT INTO outbox(...) VALUES ('trip_assigned', ...);
COMMIT;</code></pre>
<ul>
  <li><strong>Late accept:</strong> the offer expired or was replaced by a re-offer (new <code>offer_id</code>), so 0 rows. The expiry is compared with <code>now()</code> on the database, so a crashed timer or a skewed app clock can't stretch it.</li>
  <li><strong>Rider cancelled during the accept:</strong> cancel is <code>UPDATE … WHERE state IN ('matching','offered')</code>; row locks serialise the two, and exactly one of "assigned" or "cancelled" wins.</li>
  <li><strong>Two dispatchers alive</strong> (old one paused, new one took over and bumped the epoch in <code>dispatch_owner</code> with a CAS): the old one's offer writes match 0 rows. Even if fencing were missing, the accept would still be safe, because both conditions above are on the rows themselves.</li>
  <li><strong>Backstop:</strong> the partial unique index <code>one_active_trip_per_driver</code> makes a second active trip for a driver impossible even if application code has a bug.</li>
</ul>
<p><strong>Same-shard rule.</strong> Both rows must be in one Postgres to be in one transaction. So a driver is <strong>homed</strong> to exactly one region; the dispatcher only offers to drivers homed in the trip's region; and a driver drifting across a region border is rehomed only while idle, with a CAS on A's row that requires no trip <em>and</em> no unexpired offer (<code>UPDATE drivers SET home_region='B' WHERE driver_id=$d AND home_region='A' AND current_trip_id IS NULL AND (open_offer_id IS NULL OR offer_expires_at &lt; now()) AND version=$v</code>), followed by an insert in B. A's row stays behind as a tombstone pointing at B, and the accept requires <code>home_region</code> to be this region, so a stale region-A offer accepted after the move hits 0 rows instead of creating a second assignment on B's shard. Regions are whole metros, so border cases are rare.</p>
<p><strong>Downstream effects come from the outbox</strong> (<a href="#/topic/be-event-driven">Event-driven &amp; outbox</a>): mark the driver on-trip in the index, notify the rider, start tracking. If the relay is down, the driver's own next ping carries <code>status=on_trip</code> and corrects the index anyway; a dispatcher that still sees the driver as available would only produce an offer that the accept rejects.</p>

<h3>Deep dive 4: Surge pricing and regional sharding</h3>
<p><strong>Zones.</strong> H3 res 7 (~5 km² per hexagon). A 1,500 km² metro (assumption) has ~300 zones, so even a global fleet is on the order of 10⁵ zones: the output is tiny. The input is the ping stream plus requests and app opens.</p>
<p><strong>Computation</strong>, in a stream job keyed by zone, every ~30-60 s:</p>
<ul>
  <li>Supply = available drivers whose latest cell is in the zone (counted from the index updater's cell changes, not by counting pings, which would weight drivers by ping rate).</li>
  <li>Demand = requests plus quote views in the last few minutes (quotes are a leading signal; requests lag because surge already discouraged some riders).</li>
  <li>Raw ratio → multiplier via a pricing curve; then <strong>smooth</strong> over the zone and its gridDisk(1) neighbours (7 cells) and over time (EWMA), apply <strong>hysteresis</strong> (step down slower than up, minimum hold time) and a cap. Without smoothing, surge pulls drivers into a zone, the ratio collapses, surge drops, drivers leave: an oscillation driven by your own feedback loop.</li>
  <li>Publish a versioned snapshot per region (zone → multiplier, version). The quote service reads it from memory.</li>
</ul>
<p><strong>Price consistency:</strong> the quote is a signed token {fare, surge, surge_version, pickup zone, expires_at ~2-5 min}. The client sends the whole signed token with the trip request; the server verifies signature and expiry and stores the fare and quote_id on the trip, so the rider pays what they saw even if surge changed a second later. Quotes are stateless (no table) for availability, not load: there is no lookup on the request path, and quoting keeps working when the trip DB is degraded. ~1-3K quotes/s would fit a table easily.</p>
<p><strong>Failure mode:</strong> if the surge job lags or dies, the quote service keeps the last snapshot <em>for a bounded time</em> (say 5 min), then decays toward 1.0× or a configured cap, and alerts. Fail-static forever is wrong: a stale 3.0× from a concert that ended an hour ago is a customer-trust incident.</p>
<p><strong>Regional sharding ties it together.</strong> Region (metro, split into H3 res-5/6 sub-regions if one outgrows a shard) is the key for the index shard, the dispatcher lease, the Postgres cluster, the surge job's partitions and the gateway routing. A request touches one region end to end, a failure takes out one metro, and growth means adding regions. Each metro's stack runs in the cloud region nearest it; only durable data (trips, payments) replicates across cloud regions, asynchronously, per <a href="#/topic/bsd-bb-replication">Replication</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>At 10× (2.5M pings/s, 200M trips/day)</h3>
<table>
  <thead><tr><th>What breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Largest metro's index shard</td><td>~10% of 2.5M/s = 250K updates/s on one shard, ~2.5× one Redis instance</td><td>Sub-region shards by H3 res-5/6 parent; searches near a sub-region edge fan out to 2-3 shards; pipelined batches</td></tr>
    <tr><td>Gateways</td><td>30-40M sockets ÷ ~100K → 300-400 boxes</td><td>Tune toward several hundred K per box; MQTT keep-alives tuned for mobile (see <a href="#/topic/be-mqtt">MQTT</a>)</td></tr>
    <tr><td>History</td><td>~3.5 PB/yr raw</td><td>Adaptive intervals at the source; downsample idle pings; trace detail kept only for trips</td></tr>
    <tr><td>Trip DB</td><td>~50K commits/s peak globally, a big metro ~5K/s</td><td>A metro reaches the per-primary planning number: split that metro's trip shard by sub-region (same homing rule) or hash by trip id inside it with drivers co-located by home sub-region</td></tr>
    <tr><td>ETA service</td><td>~200-400K pairs/s</td><td>Cache ETAs between res-8 cell pairs for ~30-60 s; exact ETA only for the final top few</td></tr>
  </tbody>
</table>

<h3>At 100× (25M pings/s)</h3>
<ul>
  <li><strong>Network ops per ping become the bill.</strong> 25M/s through Kafka and then Redis is hundreds of brokers and hundreds of index primaries. Move the index into the dispatcher processes (each owns its sub-regions' drivers in RAM), and route pings by sub-region straight to the owner, with Kafka kept for the durable trace path.</li>
  <li><strong>Send less:</strong> dead-reckoning on the device (send only when the predicted position drifts by more than ~X m) cuts pings several-fold for drivers on straight roads.</li>
  <li><strong>Surge and matching stay regional</strong>, so they scale by adding regions; there is no global component on the hot path to outgrow.</li>
</ul>

<h3>Variant: "now it's food delivery"</h3>
<p>Three parties (eater, restaurant, courier) and a <strong>timing</strong> problem: dispatch should land the courier when the food is ready, not now. Couriers can carry 2-3 orders, so "one active trip per driver" becomes a capacity and route-insertion check (does adding this pickup keep every promised delivery time?). The commit pattern survives: a conditional update on the courier's job list with a version, plus a CHECK on capacity.</p>

<h3>Variant: "now make it pooled rides"</h3>
<p>Matching becomes "insert this rider into an existing route with spare seats, within each passenger's detour limit". The candidate set includes on-trip drivers heading the right way, so the index needs status = on_trip_pool with remaining seats and route. The unique index becomes a seat count with <code>CHECK (seats_taken &lt;= capacity)</code>, updated conditionally.</p>

<h3>Variant: "Design Yelp / nearby restaurants"</h3>
<p>Same geo question, opposite workload: static, read-heavy points. A precomputed S2/geohash index in a database (or an in-memory quadtree) plus caching; the soft-state machinery here is overkill.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<h3>GPS noise and urban canyons</h3>
<p>Downtown, a stationary phone can jump 50-100 m between fixes. Drop fixes with poor reported accuracy, snap to the road network for display and fares, and don't move a driver between cells on a single noisy jump (require a consistent move). Otherwise drivers flicker in and out of searches.</p>
<h3>Out-of-order and duplicate pings</h3>
<p>Retries and reconnects replay old pings. Apply by device <code>seq</code> (last-writer-wins on seq), never by arrival order. A reinstall resets seq: carry a session id with it and accept a new session's seq from 1.</p>
<h3>Device clock skew</h3>
<p>Some phones are minutes off. Use device seq for ordering, server receive time for freshness and expiry, and the DB clock for offer validity.</p>
<h3>App backgrounded or offline</h3>
<p>The driver looks online but stops pinging. Freshness filter at read time hides them within ~15 s; after ~1-2 min without pings, mark offline and stop offering. Mid-trip, keep the trip alive and rely on the app's buffered trace when it reconnects.</p>
<h3>Rider cancels as the driver accepts</h3>
<p>Both are conditional updates on the same trip row; the row lock orders them and exactly one wins. The loser gets a clear response ("rider cancelled" / "already assigned").</p>
<h3>Region border and airport trips</h3>
<p>A trip from metro A to an airport in B stays on A's shard (the pickup region); the driver rehomes to B when idle after drop-off. Searches near a border can see only one region's drivers for a few seconds: accepted, and tunable by drawing borders through low-density areas.</p>
<h3>Stadium or concert ends</h3>
<p>Thousands of requests in a few cells within a minute. Greedy dispatch burns drivers on the first askers; surge spikes and oscillates. Batch matching, geofenced pickup zones, surge smoothing and a cap.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<h3>One TTL on the whole geo key</h3>
<p>Calling <code>EXPIRE drivers:available 30</code> after every GEOADD refreshes the TTL for the <em>entire</em> set on every ping, so stale members never expire and the whole set would vanish only if every driver stopped. Redis has no per-member TTL in a sorted set: store a timestamp per driver and filter or sweep by it.</p>
<h3>Redis reservation treated as the assignment</h3>
<p>A SETNX on the driver with a TTL, then "done". Async replication can lose it on failover, and a paused dispatcher can act after it expires. Keep it as the soft reservation; commit in Postgres with conditions and the unique index.</p>
<h3>Unprotected dual writes</h3>
<p>Writing the trip row and then calling "mark driver busy" in Redis, or writing Redis then Kafka from the gateway. A crash between them leaves the two disagreeing. One store of record per fact; derive the other from the outbox or the log.</p>
<h3>Timer-driven expiry as the correctness check</h3>
<p>"A job releases expired offers" means a crashed job leaves a trip stuck in offered and, worse, lets a late accept succeed. Put the expiry in the accept's WHERE clause against the DB clock; the timer only speeds up the re-offer.</p>
<h3>Every ping into Postgres or PostGIS</h3>
<p>250K writes/s with WAL and index maintenance for data that's stale in seconds. PostGIS is right for static geometry (zones, geofences), not for a moving fleet.</p>
<h3>Global geo index, or fan-out to all shards</h3>
<p>A search should touch one region shard (two or three at an edge). A design that queries every shard per request multiplies searches by the shard count.</p>
<h3>Ranking by straight-line distance</h3>
<p>The nearest driver across a river is 15 minutes away. Rank by ETA, but only for the top few, or the ETA service becomes the bottleneck.</p>
<h3>Reading surge at request time</h3>
<p>The rider saw 1.5×, the job recomputed, the trip charges 2.0×. Price from the quote token.</p>
<h3>Kafka keyed only by region</h3>
<p>The biggest metro becomes one hot partition and one slow consumer. Key by <code>region:driver_id</code> and give big regions more partitions.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: One driver, two riders</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you make sure a driver is never assigned two rides at once?</div><div class="qa-answer">
<p>"Three layers. The dispatcher soft-reserves the driver in the index with a CAS so it doesn't send two offers to one phone. The offer is committed in the region's Postgres, fenced by the dispatcher's epoch. The accept is one transaction: the trip moves from offered to assigned only if the offer id matches and hasn't expired by the DB clock, and the driver row moves only if it has no current trip. If either update hits zero rows, it rolls back. A partial unique index on trips(driver_id) for active states is the backstop."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just take a Redis lock on the driver and skip the database part?</div><div class="qa-answer">
<p>"Two reasons. Redis replicates asynchronously, so if the primary acknowledges my SETNX and dies before the replica gets it, the promoted replica has no lock and another dispatcher can take it. And even without failover, a lock with a TTL can expire while its holder is paused in GC; the holder wakes up and acts on a lock it no longer has. A lock can't check the moment the write lands. So the lock saves wasted offers, and the database conditions decide."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · You have one dispatcher per region. It pauses for 20 s, its lease expires, a new one takes over. What happens to the old one's in-flight work?</div><div class="qa-answer">
<p>"The new owner gets the lease from etcd, then bumps <code>dispatch_owner.epoch</code> for the region with a CAS before doing anything. It rebuilds its queue from trips in matching or offered state. When the old one wakes and writes an offer, its UPDATE joins on <code>dispatch_owner.epoch = $old</code> and matches zero rows, so it can't offer. If it had already pushed an offer to a driver before pausing, that offer row is real and valid; the new owner sees state offered with an unexpired offer and leaves it alone until it expires or is answered. Nothing is lost: pending work lives in the DB, not in the old process's memory."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · The driver accepts at second 16 of a 15-second offer, and the dispatcher already re-offered the trip to someone else. Who gets it?</div><div class="qa-answer">
<p>"The re-offer was itself a conditional update that replaced <code>offer_id</code> on the trip. The late accept carries the old offer id, so <code>WHERE offer_id = $old</code> matches nothing and it rolls back; the first driver sees 'offer expired'. Even if the dispatcher hadn't re-offered yet, <code>offer_expires_at &gt; now()</code> fails, using the database's clock, not the phone's. Two accepts can't race on one valid offer, because an offer names one driver; and a retried accept from the same driver is idempotent on the offer id. The cost is a slightly annoyed driver; the invariant never depends on timing."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · The driver's row and the trip's row are on different shards. Now what?</div><div class="qa-answer">
<p>"I design so that can't happen in the normal path: a driver is homed to one region, the dispatcher only offers to drivers homed in the trip's region, and rehoming is a CAS on the old region's driver row that only succeeds when the driver has no trip and no unexpired offer, which is why the open offer is recorded on the driver row and not only on the trip. The old row stays as a tombstone, and the accept requires <code>home_region</code> = this region, so a stale offer from the old region can't be accepted after the move. If the business insists on cross-region offers, I'd make the driver's shard the point of exclusivity: insert into <code>driver_assignments(driver_id PK, trip_id)</code> there first, then update the trip on its shard, driven by an outbox so a crash in between retries forward; a trip update that fails releases the assignment by the same outbox. That's a saga with a short window where the driver is reserved for a trip that will fail, which is acceptable; the alternative, two-phase commit across shards on the hot path, isn't worth it (see <a href="#/topic/bsd-bb-transactions">Transactions</a>)."</p>
</div></div>

<h3>Ladder 2: The ping firehose</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A million drivers send their location every 4 seconds. Where do those writes go?</div><div class="qa-answer">
<p>"250K writes a second at peak, about 25 MB/s. Each ping goes to Kafka once, keyed by region and driver. An updater folds it into an in-memory index per region: a driver hash and an H3 res-9 cell set, overwritten in place, applied only if its sequence number is newer. Separate consumers write trip traces and feed surge. The live state is ~100 MB, so memory isn't the issue; ops per second are, about ~10 Redis primaries after headroom."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not PostGIS? It does spatial queries well.</div><div class="qa-answer">
<p>"It does, but this is a write problem. 250K writes a second with WAL and GiST index updates is around fifty primaries at the planning number of ~5K writes/s each, all to store values that are useless ten seconds later. Durability buys nothing for current location: if I lose it, the next ping replaces it. PostGIS stays for static geometry like zones and geofences."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · An index shard and its replica both die. What does the rider see, and how do you recover?</div><div class="qa-answer">
<p>"Riders in that region see 'finding drivers' for a few seconds; requests are already persisted as matching, so none are lost. Recovery: a fresh shard comes up, the updater rewinds its offset ~30 s and replays, which restores every online driver, since each pinged within the last 4 s. Only if the replay itself is unavailable is the shard empty until the next pings, 4-8 s with healthy connections, longer if apps reconnect. Soft reservations are lost in the rebuild, which is harmless: the database conditions still guard every offer and accept. I'd alert on 'drivers online in region' dropping by more than X% as the signal."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Volume goes to ~1M pings/s. What breaks first?</div><div class="qa-answer">
<p>"Not Kafka: 100 MB/s is tens of partitions. The biggest metro's index shard goes first, since it carries ~10% of traffic, ~100K updates/s, one instance's ceiling. I'd pipeline per shard, then split the metro into sub-regions by H3 res-5/6 parent, each its own shard and dispatcher, with searches near a sub-region edge reading two or three shards. Before buying hardware I'd make intervals adaptive: idle drivers every 15-30 s, moving every 4 s."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Fares are computed from the GPS trace. A gateway crashes with pings in its buffer. Is the fare wrong?</div><div class="qa-answer">
<p>"Not if the trace has two sources. The gateway only acknowledges a ping after Kafka acks it with acks=all, so the app knows which pings weren't confirmed and resends them. The driver app also keeps the full trip trace locally and uploads it at trip end; the fare service reconciles the streamed trace with the upload, and fills any remaining gap by routing between the last good points."</p>
</div></div>

<h3>Ladder 3: Finding the nearest driver</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A rider at a point wants drivers within 2 km. Walk me through the query.</div><div class="qa-answer">
<p>"Compute the rider's H3 res-9 cell, read the cell sets for gridDisk(k) around it with one pipelined round trip, starting small, say k = 3 for 37 cells, and widening if I get fewer than ~20 candidates. Filter by true distance, freshness (received in the last ~15 s), product and 'not reserved'. Take the top ~20 by distance and ask the ETA service for pickup times. Rank by ETA."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · How many cells is a full 2 km at res 9, and why not a coarser grid?</div><div class="qa-answer">
<p>"Cells in gridDisk(k) are 1 + 3k(k+1). Res-9 centres are ~300 m apart, so 2 km is k ≈ 7, 169 cells. At res 8, ~800 m apart, k ≈ 3, 37 cells. Those k values are approximate; if I need a guarantee that nothing within 2 km is missed, I round up and add a ring: k = 8 (217 cells) or k = 4 (61). Coarse cells mean fewer reads but more drivers per cell to filter downtown. So I keep both memberships and pick by density: res 9 for dense-city short searches, res 8 for wide suburban ones. With geohash the rule is different: the smallest cell side must be at least r so the 3×3 block covers the circle, which forces length 5 for 2 km, a ~5 km cell."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Why rank by ETA, and doesn't that blow up the ETA service?</div><div class="qa-answer">
<p>"Straight-line distance ignores rivers, highways and one-way streets; the closest car may be ten minutes further. ETA costs a routing query, so I cap it: only the top ~20 by distance get one, batched as a matrix. That's ~20-40K pairs/s at 1-2K searches/s. At 10× I'd cache ETAs between res-8 cell pairs for ~30-60 s and compute exact ones only for the final few."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · A stadium empties: 5,000 requests and 300 drivers in a few cells within a minute. Does greedy nearest still work?</div><div class="qa-answer">
<p>"It works badly. Greedy gives the closest driver to whoever asked first, even if that driver is the only one near someone else. With a 1-2 s batch I solve requests × drivers together to minimise total pickup ETA. I'd also geofence a pickup zone with a FIFO queue so drivers aren't circling, cap candidates per search so one query doesn't drag in all 300, and let surge (smoothed) bring in more supply. Demand exceeds supply by ~17×, so the honest product answer is a queue with an estimated wait, not a faster algorithm."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Why not a longer batch window to get even better matches?</div><div class="qa-answer">
<p>"Every second in the window is a second every rider waits before an offer goes out, and drivers keep moving, so the ETA matrix goes stale. The gain from a bigger batch is only large when the area is dense: in a sparse suburb there's nothing to optimise. So the window adapts per region: near zero when sparse, ~1-2 s when dense, chosen by measuring total pickup time against time-to-offer. And the batch owner is a single process per region, which is why the lease and epoch matter: two owners would batch the same drivers."</p>
</div></div>

<h3>Ladder 4: Surge pricing</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you compute surge?</div><div class="qa-answer">
<p>"A stream job keyed by H3 res-7 zone (~5 km²) computes supply, available drivers whose current cell is in the zone, and demand, requests plus quote views, every ~30-60 s. The ratio goes through a pricing curve, gets smoothed with the 6 neighbouring zones and over time, and is published as a versioned snapshot per region that the quote service holds in memory."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why smooth? Isn't the raw ratio the truth?</div><div class="qa-answer">
<p>"The raw ratio reacts to my own price. High surge pulls drivers in and pushes riders away, the ratio collapses, surge drops, drivers leave, and it oscillates. Spatial smoothing stops one zone flickering against its neighbours; an EWMA plus hysteresis (rise fast, fall slowly, minimum hold) damps the loop."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · A rider is shown 1.5×, taps request, and is charged 2.0×. How do you prevent that?</div><div class="qa-answer">
<p>"The quote is a signed token holding fare, surge, surge version and an expiry of a few minutes. The trip request carries the whole token, the server verifies the signature and expiry, and the trip row stores the quoted fare and the quote id from inside it. Surge is never re-read at request time. If the quote expired, the app gets a new one and shows it before requesting. Being stateless means no lookup on the request path and a quote tier that doesn't need the database to be up."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · The surge job dies. What do quotes use?</div><div class="qa-answer">
<p>"The last snapshot, but only for a bounded time, say 5 minutes, then decay toward 1.0× or a configured cap, with an alert. Fail-static forever risks charging 3.0× an hour after the concert ended; dropping to 1.0× instantly risks under-pricing at the peak. Bounded staleness then decay is the middle. Quotes keep working the whole time, because surge is off the request's critical path."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · The job isn't dead but is 3 minutes behind because one metro's partition is hot. What do you change?</div><div class="qa-answer">
<p>"First, lag is a metric with its own alert, and the snapshot carries its computation time, so the quote service treats '3 minutes old' like 'dead'. Then the fix: the raw pings topic is keyed region:driver_id and spreads fine, but the job's own re-keyed stage (per-region aggregates keyed by region) puts the big metro on one partition and one consumer. Re-key that stage by zone or by sub-region so the big metro spreads over many partitions, and pre-aggregate supply counts in the index updater so the job reads counts, not 250K raw pings a second."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">Why a persistent connection for drivers instead of HTTP POSTs every 4 s?</div><div class="qa-answer">
<p>The same connection carries offers down to the driver, which must arrive in about a second; polling for offers would multiply requests. A persistent socket (WebSocket, or MQTT with its keep-alive and QoS levels, see <a href="#/topic/be-mqtt">MQTT</a>) also avoids a TLS handshake per ping. Cost: ~3-4M sockets → ~50-60 gateways at ~100K per box, and a session registry so the dispatcher can find a driver's gateway, the same pattern as <a href="#/topic/bsd-case-chat">Chat</a>.</p>
</div></div>
<div class="qa-block"><div class="qa-question">Redis GEO, H3 cell sets, PostGIS or a quadtree: which and when?</div><div class="qa-answer">
<p>Redis GEO (one sorted set per metro, GEOSEARCH from 6.2) is the quickest correct answer at today's numbers. H3 cell sets shard more finely, give even rings for surge and heat maps, and let a metro split across shards. PostGIS for static geometry (zones, geofences), not 250K moving writes/s. A quadtree adapts to density but is awkward to update for moving points and to shard; it suits static POIs.</p>
</div></div>
<div class="qa-block"><div class="qa-question">How does a driver go offline if the app is killed?</div><div class="qa-answer">
<p>No explicit event arrives. Searches ignore drivers whose last receive time is older than ~15 s; a sweeper marks drivers offline after ~1-2 min without pings and removes them from cell sets. Never rely on a key-level TTL on the shared set.</p>
</div></div>
<div class="qa-block"><div class="qa-question">The rider double-taps "Request". How many trips are created?</div><div class="qa-answer">
<p>One. The client sends an idempotency key; the server stores it with the trip and returns the same trip on a replay. If the client generated two different keys, the partial unique index <code>one_active_trip_per_rider</code> rejects the second insert and the API returns the existing trip.</p>
</div></div>
<div class="qa-block"><div class="qa-question">A whole cloud region hosting several metros goes down mid-afternoon. What happens to trips in progress?</div><div class="qa-answer">
<p>The metros fail over to a standby region. The geo index is rebuilt from the next pings once apps reconnect there, so it's back within tens of seconds. Trip data replicated asynchronously may miss the last few seconds of commits (RPO of seconds); the driver and rider apps both hold the current trip state and re-assert it on reconnect, so an in-progress trip continues and the server reconciles. Uber has described this app-as-replica approach publicly; treat it as their published design, not a standard. Trip ends during the outage are queued on the device and replayed with idempotency keys.</p>
</div></div>
<div class="qa-block"><div class="qa-question">How do you guarantee the rider is charged once at the end of a trip?</div><div class="qa-answer">
<p>The "trip completed" transition writes an outbox row in the same transaction. A relay publishes it; the payments service charges with idempotency key = trip_id, so redelivery is harmless. If the relay crashes, the row is still there and is sent on restart: no lost charges, no double charges. Details in <a href="#/topic/bsd-case-payments">Payments case</a>.</p>
</div></div>
<div class="qa-block"><div class="qa-question">Why shard by region rather than by hash of driver id?</div><div class="qa-answer">
<p>A search asks "drivers near this point", so it would hit every hash shard. Region keying keeps a search, its candidates, the dispatcher and the commit on one shard. The cost is skew (the biggest metro is a hot shard), handled by splitting big metros into sub-regions, per <a href="#/topic/bsd-bb-partitioning">Partitioning</a>.</p>
</div></div>
<div class="qa-block"><div class="qa-question">How would you prove in production that no driver ever has two active trips?</div><div class="qa-answer">
<p>The unique index makes it impossible in the store of record, so the first check is that the index exists and is valid (a failed CREATE INDEX CONCURRENTLY leaves an INVALID index behind that must be dropped and rebuilt). Add an invariant job that queries for drivers with more than one active trip and for drivers on-trip in the index but free in the DB (or the reverse), counting divergences as a metric.</p>
</div></div>
<div class="qa-block"><div class="qa-question">Airport pickups use a queue, not nearest. How does that fit?</div><div class="qa-answer">
<p>A geofence around the waiting lot; drivers entering it join a FIFO list per product (one row each, position by entry time). For pickups inside the airport geofence, the dispatcher's selection policy takes the queue head instead of running the nearest search. The offer and accept path is unchanged, so the same guarantees apply.</p>
</div></div>
<div class="qa-block"><div class="qa-question">FDE: an operations team says "in one city, the app shows 8 cars nearby, but requests fail with 'no drivers available' for minutes." Walk me through it.</div><div class="qa-answer">
<p><strong>Name the mismatch:</strong> the preview and dispatch read different things. The preview is a per-cell snapshot; dispatch filters by freshness and reservation. So the question is which filter rejects the drivers the map shows.</p>
<ul>
  <li><strong>Freshness:</strong> check the index updater's consumer lag for that region. If a consumer holding that region's keys is stuck or overloaded, ts_recv ages past 15 s, dispatch filters everyone out, while the snapshot (built from the same stale data without the freshness filter) still shows cars. Lag metric per partition answers this in a minute.</li>
  <li><strong>Reservations:</strong> count drivers with an unexpired <code>offer_id</code> in the index. If offers are pushed but the push path is broken, every driver sits reserved for 15 s, gets released, is reserved again: available on the map, never dispatchable. Compare offers created vs offers answered.</li>
  <li><strong>Dispatcher ownership:</strong> look for lease flapping (two owners bumping the epoch back and forth). Each takeover rebuilds the queue and the old owner's writes fail on the epoch: lots of fenced 0-row updates in the logs.</li>
  <li><strong>Product mismatch:</strong> the map shows all products; the request is for one with no supply.</li>
</ul>
<p><strong>Fix by cause</strong>, then the structural one: build the preview with the same freshness filter as dispatch, alert on per-region updater lag and on offer response rate, and show riders "drivers busy" rather than ghost cars. <strong>To the customer:</strong> "The map was showing drivers whose last location was too old to dispatch. We've aligned the map with dispatch and added an alarm on that delay."</p>
</div></div>
<div class="qa-block"><div class="qa-question">What is consistent and what is eventually consistent in this design?</div><div class="qa-answer">
<p>Strong (linearizable per row, on one primary): trip state, driver assignment, offer validity, dispatch ownership epoch. Eventual: driver positions (seconds), the index's view of driver status (corrected by the outbox and the next ping), surge (a minute), nearby-cars previews (a few seconds), history. The rule from <a href="#/topic/bsd-bb-consistency">Consistency</a>: spend strong consistency only where a stale read creates an irreversible outcome, here a second assignment or a wrong charge.</p>
</div></div>
` }

  ]
});
