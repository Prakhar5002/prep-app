window.PREP_SITE.registerTopic({
  id: "bsd-case-ticket-booking",
  module: 'backend-sd',
  title: "Ticket Booking (BookMyShow)",
  estimatedReadTime: "55 min",
  tags: ["system-design","case-study","ticket-booking","bookmyshow","flash-sale","waiting-room","seat-hold","oversell","inventory","payments","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A ticket booking system, like BookMyShow, must never sell the same seat twice, even when millions of fans hit a sale at once. You <strong>hold a seat briefly</strong> with a conditional database update, and a unique constraint on show and seat is the final safety net. A waiting room at the edge keeps the rush from overwhelming the system.</p>
  <p class="interview-say-why"><span>Why it matters</span> It tests how you handle contention and fairness during a traffic spike, which is a very different problem from raw throughput.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how the seat hold works and what happens if payment fails, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>An edge waiting room that turns a ~10⁶ req/s refresh storm into ~150 admitted shoppers a second, a seat hold that is a conditional UPDATE on one Postgres primary with an expiry checked lazily against the database clock, a unique constraint on (show, seat) as the last line against overselling, and a payment flow that authorises, confirms the seats, then captures, with every external call driven from an outbox so a crash can't lose a refund.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Numbers (same as Drill 13 in <a href="#/topic/bsd-estimation">Estimation</a>):</strong> 100K seats, ~2 per order → 5 × 10⁴ orders in ~10 min ≈ 85 orders/s; 5M fans in minute one, ~20% refreshing once a second → ~10⁶ req/s; normal day 10⁶ bookings ≈ 10/s. The spike is ~100,000× the average, but the <em>write</em> rate is tiny.</li>
    <li><strong>It is a contention and admission problem, not a throughput problem.</strong> At ~330 commits/s during the sale, one primary with a synchronous standby is enough (planning number ~5K simple writes/s). Shard by show_id only at ~100× daily volume.</li>
    <li><strong>Waiting room:</strong> served at the edge; a signed token carries the arrival time; position = arrival vs a "now serving" watermark the controller publishes every ~2 s. Origin sees only admits (~150/s: assumed, derived from demand, 85 orders/s ÷ ~60% who pay, with provider throughput as the ceiling).</li>
    <li><strong>Hold = conditional write:</strong> <code>UPDATE seats SET state='held' … WHERE state='free' OR (state='held' AND held_until &lt; now())</code>, check the row count. For reserved seats, expiry is a permission for someone else to take the seat, not a job that must run; the plain sweeper only tidies the seat map. GA counters and checkout holds do need the sweeper (Deep dives 3 and 4).</li>
    <li><strong>Oversell guard in layers:</strong> conditional update (the real check), lock seats in sorted order (no deadlocks), <code>UNIQUE (show_id, seat_id) WHERE status IN ('pending','valid')</code> on tickets (the backstop). For general admission: a counter with <code>CHECK (sold + held &lt;= capacity)</code>, split into buckets only if one row passes ~1K updates/s.</li>
    <li><strong>Payment timeout:</strong> checkout extends the seats' hold to a hard cap (payment window + grace); before the cap the sweeper resolves the payment with the provider. Confirm is conditional on <em>my</em> hold_id, not on the clock. A late success with seats gone is voided or refunded automatically. An unknown outcome is never released blind: query the provider first.</li>
    <li><strong>Hold TTL is an inventory lever:</strong> with ~30 abandoned holds/s (assumption), a 10-min TTL parks up to ~36K seats, 5 min ~18K (once the sale has run at least one TTL).</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Putting the seat lock in Redis (SETNX with a TTL) and treating it as the truth. Redis replicates asynchronously, so a failover can forget acknowledged locks and two people pay for one seat; and the Redis lock plus the database row is an unprotected dual write. The second trap is sizing for 85 orders/s and forgetting the 10⁶ req/s that arrives first.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"The write rate is trivial, about 85 orders a second. What's hard is ten to the six people refreshing at once and a few thousand seats everyone wants. So the waiting room is the scaling answer, and the database's conditional update is the correctness answer."</div>
  <div class="revision-say">"For reserved seats I don't need a timer to release an ordinary hold. The hold query treats an expired hold as free, using the database's clock, so a crashed sweeper only makes the seat map stale. It can't block a sale or cause an oversell."</div>
  <div class="revision-say">"I authorise the card, confirm the seats conditionally on my hold id, and only then capture. If the seats are gone, I void the authorisation from the outbox, so nobody pays for a seat they didn't get, provided the payment method supports a separate authorise step; otherwise the refund path has to be automatic."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem</h3>
<p>Fans browse events (concerts, films, matches), pick seats on a map or a quantity in a section, hold them for a few minutes, pay, and get tickets. The platform runs two very different workloads on the same tables. On a normal day it is a quiet e-commerce site (~10 bookings/s). When a big tour goes on sale it takes a wave of millions of people in one minute, all after the same few thousand seats. A deep interviewer cares about three things: <strong>never selling a seat twice</strong>, <strong>surviving the spike without falling over or being unfair</strong>, and <strong>never taking money without giving a ticket</strong>.</p>
<p>The class-level design (entities, the overlap rule, a state machine and code for a single-database booking service) is in the LLD twin, <a href="#/topic/lld-booking-system">Case: Meeting Room Booking</a>. This page is the distributed, at-scale version.</p>

<h3>Functional requirements</h3>
<ul>
  <li>Browse and search events and shows; view the seat map with live availability.</li>
  <li>Select specific seats (reserved seating) or a quantity in a tier (general admission).</li>
  <li>Hold selected seats for a bounded time while the user pays; release them on timeout or abandon.</li>
  <li>Pay; on success issue tickets (QR), email and push them.</li>
  <li>For on-sale moments: a virtual queue with a visible position and fair admission.</li>
  <li>Cancel and refund within policy; the seat returns to inventory.</li>
  <li>Limits: e.g. max 6-10 tickets per account per event.</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>No oversell, ever:</strong> one valid ticket per (show, seat); for GA, sold never exceeds capacity. This is the one invariant that needs strong consistency.</li>
  <li><strong>No charge without a ticket:</strong> money and seats must reconcile; any mismatch is fixed automatically (void, refund or re-seat) and visibly.</li>
  <li><strong>Survive a 10⁵× spike</strong> without the origin or the database seeing it.</li>
  <li><strong>Fairness:</strong> arrival order (or a declared lottery) decides, not refresh speed or bots.</li>
  <li><strong>Latency:</strong> seat map &lt; ~300 ms; hold &lt; ~200 ms p99. The seat map may be a second or two stale; the hold result may not.</li>
  <li><strong>Availability:</strong> browsing ~99.9%+; the booking path prefers refusing a hold to accepting one it can't honour.</li>
</ul>

<h3>Clarifying questions, and how each answer changes the design</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>The design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Reserved seating or general admission?</td><td>Reserved</td><td>One row per seat; conditional update per seat; seat map bitmap. Contention is spread across seats.</td></tr>
    <tr><td></td><td>GA (festival, standing)</td><td>One counter per tier: a single hot row. At high admission rates it must be bucketed (Deep dive 3).</td></tr>
    <tr><td>Are there flash sales, and how big?</td><td>Yes, 5M fans for 100K seats</td><td>Edge waiting room, admission control, pre-scaled booking tier. Without one, skip the waiting room.</td></tr>
    <tr><td>Who owns the inventory?</td><td>We do</td><td>Our Postgres is the authority.</td></tr>
    <tr><td></td><td>Cinema / venue box-office system (common for cinema chains)</td><td>Holds are calls to a partner API with its own TTL; we mirror inventory and must handle the partner timing out (Variant B).</td></tr>
    <tr><td>Payment methods?</td><td>Cards with authorise + capture</td><td>Authorise → confirm seats → capture; void if seats are lost.</td></tr>
    <tr><td></td><td>Methods that capture immediately (many wallets, bank transfers)</td><td>Charge happens first, so the automatic refund path is on the critical path and must be durable.</td></tr>
    <tr><td>Single region or global buyers?</td><td>Mostly one country</td><td>One home region.</td></tr>
    <tr><td></td><td>Global tour, buyers everywhere</td><td>Each show still has ONE home region for inventory; edges and read replicas are global (Variant A).</td></tr>
    <tr><td>Hold duration and payment window?</td><td>e.g. 5 min to pick, ~10 min to pay</td><td>Sets how much inventory is parked in holds (estimate below) and the payment-timeout logic.</td></tr>
    <tr><td>Resale / transfers?</td><td>Yes</td><td>Tickets become ownable assets with a transfer log; the unique constraint is on <em>valid</em> tickets only.</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<h3>Assumptions (planning assumptions, say them out loud)</h3>
<ul>
  <li>The flash sale is Drill 13: 100K seats, ~2 tickets per order, sells out in ~10 minutes, 5M fans in the first minute, ~20% of them refreshing once a second.</li>
  <li>Normal volume: ~10⁶ bookings/day (Drill 13). Browsing: ~10M DAU × ~20 API calls (assumption).</li>
  <li>Admitted users: ~80% create a hold; ~60% of admitted users pay (assumption). So ~25% of holds are abandoned or fail payment.</li>
  <li>~50K shows/day (cinema screenings plus events) × ~200 seats average (assumption); inventory is live ~30 days ahead.</li>
</ul>

<h3>The flash sale</h3>
<pre><code class="language-text">Arrivals:    5 × 10⁶ fans in 60 s          ≈ 85K new sessions/s
Refreshing:  20% × 5 × 10⁶ × 1/s           ≈ 10⁶ req/s   (Drill 13)
Orders:      10⁵ seats ÷ 2 = 5 × 10⁴ in 600 s ≈ 85 orders/s
Admit rate:  85 orders/s ÷ 0.6 pay rate    ≈ 150 admits/s (assumed knob)
Admitted:    150/s × 600 s                 ≈ 90K users ≈ 2% of the queue
Queue drain: 5 × 10⁶ ÷ 150/s ≈ 3.3 × 10⁴ s ≈ 9 hours (inventory gone in ~10 min)
Shoppers:    150/s × ~180 s in checkout    ≈ 27K concurrent (Little's law)
Holds:       80% × 150 ≈ 120/s; ~90/s convert, ~30/s abandon
Parked:      30/s × 300 s TTL ≈ 9K holds ≈ 18K seats (600 s TTL: up to ~36K)
Paying:      90/s × ~120 s in payment ≈ 11K holds ≈ 22K seats</code></pre>
<table>
  <thead><tr><th>Number</th><th>Decision it forces</th></tr></thead>
  <tbody>
    <tr><td>~10⁶ req/s of refreshes vs ~85 orders/s</td><td>The spike is ~10⁴× the useful work. It must be answered at the edge (static waiting room, position computed without the origin). 10⁶ ÷ ~5K req/s per app box ≈ 200 boxes just to say "please wait", and every seat-map read would reach the DB.</td></tr>
    <tr><td>Admit rate ~150/s</td><td>A <em>chosen</em> rate, derived from demand (85 ÷ 0.6), with payment-provider throughput as the ceiling, not the DB (the DB could take far more). Token holders who left before their turn push the real arrival rate below 150, so the controller corrects on measured arrivals.</td></tr>
    <tr><td>Queue drain ~9 h vs sell-out ~10 min</td><td>~98% of the queue will not get tickets. The waiting room must show "likely sold out" early (position vs remaining inventory) and close the queue when nothing can come back. Otherwise millions wait hours for nothing.</td></tr>
    <tr><td>~27K concurrent shoppers</td><td>Seat-map polling ~27K ÷ 5 s ≈ 5K req/s → served from a cached bitmap, never from the primary.</td></tr>
    <tr><td>~18K-36K seats parked in abandoned holds (steady state, once the sale has run at least one TTL)</td><td>Hold TTL is a business lever worth up to a third of the venue. Short TTL (~5 min), explicit release on "leave", and the queue stays open while held seats may still return.</td></tr>
  </tbody>
</table>

<h3>Write load on the database during the sale</h3>
<pre><code class="language-text">Holds:     120/s × (1 hold row + 2 seat rows)           ≈ 360 rows/s
Checkout:   90/s × (order + hold + 2 seats)              ≈ 360 rows/s
Confirm:    90/s × (2 seats + 2 tickets + order + 2 outbox) ≈ 630 rows/s
Expiry:     30/s × (hold + 2 seats)                       ≈  90 rows/s
Total:      ≈ 1.5K row writes/s in ≈ 330 commits/s (~16 rows per order)</code></pre>
<p><strong>Decision:</strong> ~330 commits/s is far below the ~5K simple writes/s planning number for one Postgres primary, and ~1.5K rows/s is too. One primary with a synchronous standby carries the whole sale and the rest of the platform (~10/s normal, ~30/s normal peak). The reason to be careful is <em>contention on the same rows</em>, not volume. Don't shard yet.</p>

<h3>Normal-day reads, storage, cache and boxes</h3>
<pre><code class="language-text">Reads:    10⁷ DAU × 20 = 2 × 10⁸/day ÷ 10⁵ ≈ 2K/s avg → ~6K/s peak
R:W:      ~2K reads/s : ~10 bookings/s ≈ 200:1 (flash sale ≈ 10⁴:1)
Orders:   10⁶/day × ~1 KB (order + 2 tickets + payment + outbox)
          = 1 GB/day → ~0.4 TB/yr → ×2 indexes ≈ 0.8 TB → ×3 copies ≈ 2.4 TB/yr
Seats:    5 × 10⁴ shows × 200 seats = 10⁷ rows/day × ~100 B ≈ 1 GB/day
          live window 30 days ≈ 30 GB (fits in RAM)
Seat map: 2 bits/seat; 100K-seat arena = 25 KB; 200-seat screen ≈ 50 B
Cache:    1.5M live shows × ~150 B ≈ 225 MB of bitmaps → one small Redis
Sale bw:  5K/s × 25 KB ≈ 125 MB/s ≈ 1 Gbps (vs 10⁶ × 25 KB = 25 GB/s = 200 Gbps)
Queue:    5 × 10⁶ ÷ 20 s poll ≈ 250K req/s at the edge, ~0 at origin
App tier: ~6K req/s ÷ ~1-2K per box ≈ 5 → run ~10 across zones</code></pre>
<ul>
  <li><strong>Storage</strong> (~2.4 TB/yr on disk) doesn't force sharding for years. Partition <code>orders</code> by month and <code>seat_inventory</code> by show date, so old shows are dropped by detaching a partition rather than by a huge DELETE.</li>
  <li><strong>Live inventory ~30 GB</strong> fits the primary's memory, so hold queries are RAM-speed index lookups.</li>
  <li><strong>The 200 Gbps line</strong> is why the seat map is never served per-request to unadmitted users. Only admitted shoppers see it, as a compact bitmap.</li>
  <li><strong>Cache is small (~225 MB):</strong> its job is shielding the primary from the poll rate, not holding a big dataset.</li>
</ul>

<h3>API</h3>
<pre><code class="language-text">GET  /events/{id}                      → event page (CDN, minutes TTL)
POST /events/{id}/queue                → signed queue token (edge)
GET  /queue/status                     → position, ETA, sold-out hint (edge)
POST /events/{id}/admit                → access token (origin, ~150/s)
GET  /shows/{id}/seatmap?v={version}   → bitmap or 304 (Redis, 1 s fresh)
POST /shows/{id}/holds                 Idempotency-Key
     {seat_ids:[…]} or {tier, qty}     → 201 {hold_id, expires_at} | 409 taken
DELETE /holds/{hold_id}                → release now
POST /holds/{hold_id}/checkout         Idempotency-Key
                                       → {order_id, payment_intent, pay_by}
POST /psp/webhook                      → signed, idempotent by event id
GET  /orders/{id}                      → state; tickets when CONFIRMED
POST /orders/{id}/cancel               → refund + release (policy)</code></pre>
<p>Every booking endpoint requires the access token from <code>/admit</code> during a queued sale. Every write takes an Idempotency-Key, so a mobile retry after a timeout returns the original hold or order instead of making a second one (see <a href="#/topic/be-resilience">Resilience</a>).</p>

<h3>Data model (Postgres)</h3>
<pre><code class="language-sql">shows(show_id PK, event_id, venue_id, starts_at, sale_opens_at,
      home_region, status)
seat_inventory(show_id, seat_id, section, row_label, price_tier,
      state  -- free | held | sold | blocked
      hold_id, held_until, order_id,
      PRIMARY KEY (show_id, seat_id))      -- partitioned by show date
holds(hold_id PK, show_id, user_id, seat_ids[], state,
      -- active | checkout | converted | released | expired
      expires_at, idem_key, created_at,
      UNIQUE (user_id, idem_key))
-- one live hold per user per show:
CREATE UNIQUE INDEX one_live_hold ON holds (user_id, show_id)
      WHERE state IN ('active','checkout');
orders(order_id PK, user_id, show_id, hold_id UNIQUE, state,
      -- pending_payment | paid_pending_capture | confirmed
      -- | seats_lost | payment_failed | refunded | cancelled
      amount, currency, psp_intent_id, created_at)
tickets(ticket_id PK, order_id, show_id, seat_id, status, qr_secret)
      -- pending (not deliverable) | valid | void | refunded
CREATE UNIQUE INDEX one_live_ticket ON tickets (show_id, seat_id)
      WHERE status IN ('pending','valid');  -- the oversell backstop
ga_inventory(show_id, tier, bucket, capacity, held, sold,
      CHECK (held + sold &lt;= capacity))  -- general admission
outbox(id, aggregate_id, kind, payload, created_at, sent_at)</code></pre>
<p>Why these choices: <strong>show_id leads every key</strong>, so one show's seats, holds, orders and tickets can always live on one shard later and the confirm transaction stays single-shard. <strong>The unique index is partial</strong>, so a refunded ticket doesn't block reselling the seat. <strong>held_until lives on the seat row</strong>, so the hold check is one indexed row read with no join.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
  Fans: 5M in minute one, ~10⁶ req/s of refreshes
        │
        ▼
 ┌──────────────── CDN / edge waiting room ─────────────────┐
 │ static pages · mint signed queue tokens (arrival time)   │
 │ position = token arrival vs "now serving" watermark      │
 └─────┬──────────────────────────────────────▲─────────────┘
       │ ~150 admits/s          arrival counts │ watermark
       ▼                                       │ every ~2 s
 ┌──────────────┐  queue depth   ┌─────────────┴────────────┐
 │  Admit API   │ ◄────────────► │  Admission controller    │
 │ access token │  checkout lag  │  rate = downstream budget│
 └─────┬────────┘                └──────────────────────────┘
       ▼
 ┌───────────────────────────────┐  read   ┌─────────────────┐
 │ Booking API (stateless, ~10)  │ ──────► │ Redis: seat-map │
 │ hold · checkout · confirm     │         │ bitmaps, ~1 s   │
 └─────┬───────────────▲─────────┘         └───────▲─────────┘
       │ conditional   │ PSP webhook               │ rebuild
       │ UPDATE        │                           │ per show
       ▼               │                           │
 ┌────────────────────────────────┐ sync ┌──────────────────┐
 │ Postgres primary               │ ───► │ standby (zone 2) │
 │ seat_inventory · holds ·       │      └──────────────────┘
 │ orders · tickets · outbox      │ ──── async replicas: browse
 └─────┬──────────────────────────┘
       │ outbox relay (SKIP LOCKED)   sweepers: map, checkout, GA
       ▼
 ┌─────────────────┐ ┌──────────────────┐ ┌─────────────────┐
 │ PSP: capture,   │ │ ticket issue,    │ │ read model:     │
 │ void, refund    │ │ email, push      │ │ "my tickets"    │
 └─────────────────┘ └──────────────────┘ └─────────────────┘
</pre></div>
<p>Two paths with opposite needs. The <strong>crowd path</strong> (event page, queue, position) is huge, read-only and allowed to be slightly stale, so it lives at the edge (<a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>). The <strong>claim path</strong> (hold, confirm) is small and must be linearizable per seat, so it goes to one leader (<a href="#/topic/bsd-bb-consistency">Consistency</a>). The waiting room is the valve between them.</p>

<h3>Deep dive 1: The flash-sale virtual queue</h3>
<p><strong>Goal:</strong> 5M people arrive, the origin sees ~150/s, and the order is fair. The design has four parts.</p>
<ol>
  <li><strong>Joining is stateless.</strong> At ~85K joins/s, a central database insert per join would be its own hot spot. Instead the edge mints a token: <code>{event_id, user_id, arrival_ms, nonce}</code>, signed with an HMAC key the origin also holds. The token is the queue entry. No origin call.</li>
  <li><strong>Position without the origin.</strong> Edge PoPs report <em>counts</em> of tokens per 100 ms arrival bucket to the admission controller (a few hundred PoPs × 10 buckets/s ≈ a few thousand small messages/s, regardless of crowd size). The controller adds them up and advances a <em>watermark</em> (an arrival time) so that ~150 users per second fall below it. It publishes the watermark to the edge (a key-value at the edge, or a tiny cached JSON) every ~2 s. A status poll computes "people ahead of you ≈ arrivals between watermark and my arrival_ms" from the published bucket histogram, at the edge. Position polls (~250K req/s) never reach the origin.</li>
  <li><strong>Admission.</strong> When the watermark passes my arrival_ms, my next poll redirects to <code>/admit</code>. The origin verifies the signature, checks this user hasn't already been admitted for this event (a Redis SETNX on user+event, a pre-filter, with the access token's single-use id recorded), and issues an access token bound to user, event and expiry (~15 min). The booking API checks it on every call.</li>
  <li><strong>Pre-sale lottery.</strong> Everyone who joins before T0 (the sale time) gets a random arrival_ms inside the pre-sale window. That removes the reward for refreshing at exactly 10:00:00.000 or running bots on low-latency links. After T0, real arrival order applies.</li>
</ol>
<p><strong>Choosing the rate (~150/s).</strong> It is not "what the DB takes". It is the minimum of: payment-provider throughput for this merchant (provider limits are negotiated; assume a few hundred payment calls/s), app-tier capacity, and a contention target. The controller closes the loop: if checkout p99 or PSP error rate rises, it slows the watermark; if checkout queues are empty, it speeds it up. Like any rate limiter it has to fail closed (<a href="#/topic/bsd-case-rate-limiter">Rate Limiter case</a>).</p>
<p><strong>Telling people the truth.</strong> Remaining = free seats + the held seats expected to come back. If my position × ~2 tickets is far beyond that, the page says "very likely to sell out before your turn". The queue closes once sold + converting holds reach capacity; otherwise 4M people wait 9 hours for a sale that ended in 10 minutes.</p>
<div class="callout warn"><div class="callout-title">Bots and token sharing</div>
<p>One queue entry per <em>account</em> (plus a verified phone for big sales), a token bound to the session that minted it, a single-use admit, and a per-account ticket cap enforced in the database.</p></div>

<h3>Deep dive 2: Seat holds with TTL</h3>
<p>A hold says: "these seats are mine until T, unless I pay first". The decisions that matter:</p>
<ul>
  <li><strong>Where the hold lives.</strong> On the seat row in Postgres (<code>state, hold_id, held_until</code>), not in Redis. The hold is a uniqueness fact, and the database is already the arbiter (<a href="#/topic/bsd-bb-consensus">Consensus &amp; Coordination</a>: use the store's conditional write before a lock service). At ~120 holds/s that costs nothing.</li>
  <li><strong>The hold is one transaction:</strong></li>
</ul>
<pre><code class="language-sql">BEGIN;
-- lock in seat_id order, fail fast if someone holds a row lock
SELECT seat_id FROM seat_inventory
 WHERE show_id = $1 AND seat_id = ANY($2)
 ORDER BY seat_id FOR UPDATE NOWAIT;
UPDATE seat_inventory
   SET state = 'held', hold_id = $3, held_until = now() + interval '5 min'
 WHERE show_id = $1 AND seat_id = ANY($2)
   AND (state = 'free' OR (state = 'held' AND held_until &lt; now()));
-- row count must equal array_length($2); otherwise ROLLBACK → 409
INSERT INTO holds (...) VALUES (...);   -- one_live_hold index applies
COMMIT;</code></pre>
<ul>
  <li><strong>Lazy expiry.</strong> The <code>held_until &lt; now()</code> branch is the release mechanism. No background job has to run for an expired hold to become claimable, so a crashed sweeper or a stalled worker cannot hold inventory hostage. The plain sweeper (<code>SELECT … FROM seat_inventory s JOIN holds h USING (hold_id) WHERE s.state='held' AND s.held_until &lt; now() AND h.state='active' … LIMIT 500 FOR UPDATE OF s SKIP LOCKED</code>, several workers, every few seconds) skips checkout holds (Deep dive 4 resolves those) and only flips state to free, marks the hold expired and lets the seat map catch up. Its work list is the table itself, so a crash loses nothing: the next run picks up the same rows. <strong>The exception is general admission:</strong> a GA hold is an increment on a shared counter, with no per-seat row to re-check, so GA expiry needs the sweeper (decrement keyed per hold, idempotent via the hold's state, alerted on lag).</li>
  <li><strong>One clock.</strong> <code>now()</code> is the database's clock. App servers' clocks never decide expiry, so skew between them can't make two servers disagree about whether a hold is alive.</li>
  <li><strong>TTL sizing.</strong> Long enough to pick and start paying (~5 min), short enough not to park inventory: from the estimate, each minute of TTL parks ~30 holds/s × 60 s ≈ 1.8K holds ≈ 3.6K seats. Pair it with explicit release: a "leave" button calls DELETE, and a page-hide beacon is a best-effort hint.</li>
  <li><strong>Hold per user.</strong> The partial unique index <code>one_live_hold</code> stops one account from hoarding seats across ten tabs. A new hold for the same show first releases the old one, in the same transaction.</li>
  <li><strong>Re-hold idempotency.</strong> A retry with the same Idempotency-Key returns the existing hold (unique on (user_id, idem_key)), so a timeout on the client doesn't create a second hold that then blocks the first through <code>one_live_hold</code>.</li>
</ul>

<h3>Deep dive 3: The oversell guard</h3>
<p>Overselling happens when "is it free?" and "make it mine" are two steps someone else can get between. The guard is layered so a bug in one layer doesn't sell a seat twice.</p>
<table>
  <thead><tr><th>Layer</th><th>What it guarantees</th><th>Why it's there</th></tr></thead>
  <tbody>
    <tr><td>Conditional UPDATE on the primary</td><td>Exactly one hold wins each seat</td><td>Under Postgres READ COMMITTED, a blocked UPDATE re-checks its WHERE clause against the row version the winner committed, so the loser sees state='held' and matches 0 rows. Never check on a replica (<a href="#/topic/bsd-bb-replication">Replication</a>).</td></tr>
    <tr><td>Row-count check + sorted <code>FOR UPDATE NOWAIT</code></td><td>Multi-seat holds are all-or-nothing, without deadlocks or queues</td><td>All-or-nothing comes from checking the row count and rolling back. NOWAIT never waits, so it can't deadlock; sorted order is what prevents deadlocks if you use the waiting variant (otherwise Postgres aborts one after <code>deadlock_timeout</code>, 1 s by default). NOWAIT can return a false 409 when the lock holder is about to fail, so do one quick retry, or use a short <code>lock_timeout</code> (~50-100 ms) instead.</td></tr>
    <tr><td>Confirm conditional on hold_id</td><td>Only the holder's payment can sell the seat</td><td><code>UPDATE … SET state='sold', held_until = NULL WHERE hold_id = $mine AND state = 'held'</code>. Not conditional on the clock: an expired hold that nobody re-took is still mine to confirm; a re-taken one has a new hold_id. If the sweeper already freed the seat, the row count is short and the late-success path (Deep dive 4, step 4) applies.</td></tr>
    <tr><td>Partial unique index on tickets</td><td>Even with a bug above, two live (pending or valid) tickets for one seat can't commit</td><td>The backstop. If it fires, page someone: a layer above is broken.</td></tr>
    <tr><td>Nightly reconciliation</td><td>sold seats = live tickets; valid tickets = captured payments</td><td>A <code>pending</code> ticket without a capture is normal while young; it's a mismatch only once it's older than the capture window (minutes). Catches drift between our DB and the provider's ledger (<a href="#/topic/bsd-case-payments">Payments case</a>).</td></tr>
  </tbody>
</table>
<p><strong>General admission is different:</strong> there are no seat ids, just a counter. <code>UPDATE ga_inventory SET held = held + $n WHERE show_id=$1 AND tier=$2 AND bucket=$3 AND held + sold + $n &lt;= capacity</code>. Every buyer hits the same row. A single hot row sustains roughly ~200-1K updates/s under contention (rough; Drill 12 plans with ~1K). At ~120 holds/s that's fine. Expiry here is not lazy: the sweeper must decrement <code>held</code> for each expired GA hold exactly once (Deep dive 2). If admission rose to several hundred/s or more for one GA tier, split it into N buckets, each with its own slice of capacity (sum of slices = capacity, so no oversell is possible), pick a random bucket and fall back to others when it's empty, and rebalance unsold slices near the end.</p>
<p><strong>Why not SERIALIZABLE everywhere?</strong> Also correct, but in a flash sale most transactions conflict and the retries add load at the worst moment. The conditional update gives this one invariant the same guarantee with a targeted row lock (<a href="#/topic/bsd-bb-transactions">Transactions</a>).</p>

<h3>Deep dive 4: Payment-timeout release</h3>
<p>The hardest correctness corner: a hold expires while the user's payment is still in flight. The flow that keeps money and seats consistent:</p>
<ol>
  <li><strong>Checkout</strong> (one DB transaction): verify the hold is mine and live, set the seats' <code>held_until</code> to a <strong>hard cap</strong> (payment window ~10 min + grace ~5 min) and the hold's <code>expires_at</code> to the end of the payment window, hold → checkout, insert order <code>pending_payment</code>. The plain sweeper ignores checkout holds. <em>After</em> commit, create the payment intent with the provider using <code>order_id</code> as its idempotency key and, where the provider supports an expiry shorter than the hold, set one. Many don't (Stripe PaymentIntents don't expire on their own; Checkout Sessions take 30 min-24 h), so we cancel the intent ourselves when the window ends and treat a failed cancel as possibly paid. If we crash between commit and the provider call, the client's retry (same Idempotency-Key) returns the same order and re-creates the intent with the same provider key: no duplicate.</li>
  <li><strong>Authorised</strong> (signed webhook, deduped by provider event id): one transaction confirms seats conditionally on hold_id, inserts tickets as <code>pending</code> (not deliverable), order → <code>paid_pending_capture</code>, and writes an outbox row <code>capture</code>. When the capture succeeds, the relay's transaction marks the tickets <code>valid</code>, the order <code>confirmed</code>, and inserts the <code>issue_tickets</code> outbox row. If the capture fails for good (e.g. the authorisation lapsed), one transaction sets the order to <code>payment_failed</code>, voids the tickets, releases the seats and queues a "payment failed, seats released" notification. If the row count is short (seats lost), order → seats_lost and the outbox row is <code>void_or_refund</code>. The DB write and the provider call are never a bare dual write: the outbox relay performs the provider call, retrying with the same provider idempotency key until it succeeds (<a href="#/topic/be-event-driven">Event-driven &amp; outbox</a>). Provider keys don't live forever (about 24 hours on Stripe API v1, see <a href="#/topic/bsd-case-payments">Payments</a>), so a retry older than that first reads the provider's state instead of re-sending.</li>
  <li><strong>Window passes with no webhook:</strong> a checkout sweeper picks holds whose <code>expires_at</code> has passed but whose seats are still before the cap, and resolves each one with the provider before releasing anything. Paid → run step 2 (confirm, then capture). Not paid → cancel the intent (so a late success is refused), then release. Cancel failed or provider unreachable → treat it as possibly paid and extend up to the hard cap. At the cap the seats become claimable through lazy expiry, and the order is marked <code>needs_reconcile</code>.</li>
  <li><strong>Late success after release</strong> (e.g. a payment that lands after the cap, or an intent that couldn't be cancelled): try to re-hold the same seats; if they're free, confirm. If not, the outbox refunds automatically and the user is told. The reconciler polls every <code>needs_reconcile</code> order until it reaches a terminal state.</li>
</ol>
<div class="callout insight"><div class="callout-title">Authorise → confirm → capture</div>
<p>Capturing only after the seats are confirmed means a seat loss costs a void (the cardholder usually sees a pending amount disappear) instead of a refund. That only works for methods with a separate authorise step; for methods that capture immediately, step 4 is the normal failure path and must be just as automatic.</p></div>
<h3>The seat map</h3>
<p>For hot shows, a per-show refresher reads the seat rows about once a second (an index scan of ~100K rows takes tens of ms), encodes 2 bits per seat and writes a versioned bitmap to Redis. Clients poll with <code>?v=</code> and get a 304 when nothing changed. It can be ~1-2 s stale on purpose: the hold is the real check. Cold shows use cache-on-read with a short TTL.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>10×: a 50M-fan on-sale (and 10M bookings/day)</h3>
<table>
  <thead><tr><th>What grows</th><th>What breaks first</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Refreshes: 10⁷ req/s</td><td>Nothing at origin if the queue is truly edge-only. The edge provider's capacity and cost are now the limit</td><td>Pre-agree capacity with the CDN; serve a static page with a long TTL and a small polling script with jittered intervals</td></tr>
    <tr><td>Joins: 5 × 10⁷ ÷ 60 s ≈ 830K/s</td><td>Any per-join central write (a Redis ZADD per user, a DB row)</td><td>Already stateless: signed tokens + per-PoP bucket counts. The controller ingests counts, not users</td></tr>
    <tr><td>Fans per ticket: ~500 : 1 (~1,000 : 1 per order)</td><td>Product, not tech: ~99.9% of fans won't get an order</td><td>Pre-registration + lottery days before ("verified fan" style), then a smaller queue per allocated slot</td></tr>
    <tr><td>Booking path</td><td>Unchanged: admit rate is our knob</td><td>Keep ~150/s, or raise it only as far as the payment provider allows</td></tr>
    <tr><td>Daily bookings: 10⁷/day ≈ 100/s avg, ~300/s peak</td><td>~300 × 16 ≈ 5K row writes/s, ~1K commits/s: near the rows planning number, fine on commits</td><td>Still one primary with group commit. Start the show_id shard directory now, while it's cheap</td></tr>
      </tbody>
</table>

<h3>100×: 10⁸ bookings/day and many on-sales at once</h3>
<pre><code class="language-text">Orders:  10⁸ ÷ 10⁵ ≈ 1K/s avg → ~3K/s peak
Writes:  3K × ~16 rows ≈ 50K row writes/s; ~3-4 commits/order ≈ 10K commits/s
Limit:   ~5K simple writes/s planning per primary (ceiling ~20K)
Shards:  ~10 by show_id → ~1K commits/s each (~5K rows/s, batched ~5 per commit)</code></pre>
<ul>
  <li><strong>What breaks first:</strong> the single primary's commit rate and WAL volume, and failover time grows with it. Shard by <code>show_id</code> through a directory (show → shard), not a plain hash, so ops can move a show onto a dedicated shard <em>before</em> its on-sale (<a href="#/topic/bsd-bb-partitioning">Partitioning</a>). A sale is still single-shard: seats, holds, orders and tickets for a show co-locate, so confirm stays a local transaction.</li>
  <li><strong>Cross-show queries</strong> ("my tickets", per-user caps across shows) can't be answered by one shard any more. Build a user-partitioned read model from the outbox / CDC. Per-user caps across a tour need a small per-user counter checked in the same request, accepting that it is eventually consistent with the shard, or a reservation on the user's home shard before the seat hold.</li>
  <li><strong>Hot GA tiers:</strong> if any tier gets &gt;~1K holds/s, bucket the counter (Deep dive 3).</li>
  <li><strong>The admission controller</strong> now runs one watermark per event; make it a small replicated service whose state (watermarks, counts) can be rebuilt from the edge counts. If it stalls, the watermark freezes: the safe failure.</li>
</ul>

<h3>Variant A: "Now make it global"</h3>
<p>Each show has one <strong>home region</strong> (the venue's), where its inventory leader lives with a synchronous standby in another zone. Event pages, queue and seat maps are served from the edge and from async replicas everywhere. A buyer in another continent pays one cross-region round trip (~100-200 ms) on hold and confirm, which is fine for a purchase. Multi-leader inventory is a non-starter: two leaders can both accept the last seat. Cross-region failover of a home region is a manual decision with a stated RPO (<a href="#/topic/bsd-bb-replication">Replication</a>).</p>

<h3>Variant B: inventory owned by the cinema (BookMyShow-style)</h3>
<p>For many cinema chains the cinema's box-office system owns the seats and the aggregator is a channel. A hold becomes a partner API call with the partner's TTL, and confirm becomes a commit call. Our TTL must be shorter than theirs, and every call is idempotent by our hold_id. A partner timeout leaves an <em>unknown</em> lock, so we query and then release. The seat map is a short-TTL mirror, refreshed on every 409. We capture only after the partner commits, and a daily reconciliation against the partner's sales report catches drift.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>Payment succeeds one second after the hold expired</h3>
<p>If nobody re-took the seat, the confirm (conditional on hold_id, not on time) still succeeds. If someone did, the order goes to seats_lost and the outbox voids or refunds. Checkout extends the hold to cover the payment window precisely so this case is rare.</p>

<h3>Duplicate and out-of-order webhooks</h3>
<p>Delivery is at least once and not always in order. Dedupe by provider event id, only move the state machine forward, and when events disagree, trust the provider's "retrieve intent" response.</p>

<h3>Double-click on Pay, two tabs, app retry</h3>
<p>Same Idempotency-Key → same order and same provider intent. Two tabs with different keys hit <code>one_live_hold</code> and <code>hold_id UNIQUE</code> on orders, so the second fails cleanly.</p>

<h3>Group bookings and orphan seats</h3>
<p>A group of 6 needs adjacent seats; partial success is useless, so holds are all-or-nothing. Many venues forbid leaving a single empty seat between holds; check that rule in the same transaction, using the locked rows.</p>

<h3>Failover mid-sale</h3>
<p>With a synchronous standby, every acknowledged hold and order survives promotion. Requests in flight fail; clients retry with the same Idempotency-Key and get the original result or a fresh attempt. With async replication, acknowledged holds can vanish and the same seat can be held twice. Here, that's the difference between "a few errors" and "an oversell".</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Check on a replica, write on the primary</h3>
<p>"SELECT state FROM replica; if free, UPDATE primary" oversells whenever replica lag is longer than the gap between two buyers, which in a flash sale is always. The check and the write are one conditional statement on the leader.</p>

<h3>Redis SETNX as the source of truth</h3>
<p>Async replication loses acknowledged locks on failover, a GC pause can outlive the TTL, and keeping Redis and the DB in step is a dual write with no transaction. Redis is fine as a <em>pre-filter</em> (reject obvious losers before they reach the DB) only if the DB's conditional update still decides.</p>

<h3>Transaction open across the payment call</h3>
<p>Holds row locks for the provider's latency (seconds, sometimes ~30 s on timeout) and exhausts the connection pool. Commit, call, then a new transaction.</p>

<h3>Capture first, "we'll refund manually"</h3>
<p>A refund that depends on someone noticing is a refund that gets lost. Every money-moving action is an outbox row with a terminal state that someone is paged on if it doesn't reach one.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: Two people, one seat</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Two users click seat A12 within the same millisecond. What happens?</div><div class="qa-answer">
<p>"Both requests reach the primary and run the hold transaction. The first to lock the row wins: its conditional UPDATE matches <code>state='free'</code>, sets held, commits. The second, using NOWAIT, fails immediately on the row lock and gets a 409 'just taken'. If it hadn't used NOWAIT it would wait, and after the winner commits Postgres re-checks its WHERE clause against the new row version, sees 'held', and updates 0 rows, so the transaction rolls back. Either way exactly one hold exists, and the loser's client refreshes the seat map and picks again."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not SELECT the seat, check it in the app, then UPDATE?</div><div class="qa-answer">
<p>"Because between the SELECT and the UPDATE the other transaction can do its own SELECT, and both see 'free'. Under READ COMMITTED nothing stops that; both UPDATEs then succeed if the UPDATE doesn't repeat the condition. The fix is either to put the condition in the UPDATE, which is what I do, or to SELECT … FOR UPDATE first so the read takes the lock. I do both: the sorted FOR UPDATE NOWAIT for multi-seat ordering, and the condition in the UPDATE as the actual check."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · A group of four wants A12-A15, and someone else wants A14-A17 at the same moment. Walk me through it.</div><div class="qa-answer">
<p>"Both lock their seats in seat_id order. The first locks A12, then A13 and A14, then A15. The second tries A14 first, finds it locked and fails with NOWAIT, or with waiting would queue on A14 without holding anything the first one needs. So no deadlock: sorted order means nobody holds a later seat while waiting for an earlier one. The first then updates all four and checks the row count is 4. If one of its seats had been sold, the count would be 3, it rolls back, and the group gets 'some seats were taken' with nothing half-held. All-or-nothing comes free from the transaction."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Same thing, but it's a general-admission tier and admission is 10× higher: ~1.2K holds/s on one counter.</div><div class="qa-answer">
<p>"Now every hold updates the same row, and a single hot row takes roughly 1K updates a second under contention, so lock waits pile up and latency climbs. I'd split the tier into, say, 16 buckets of capacity ÷ 16. A hold picks a random bucket and does the conditional increment there; if that bucket is full it tries others. Each bucket enforces its own cap, and the caps sum to the tier's capacity, so oversell is impossible by construction. The cost is a false 'sold out' when one bucket is empty but others aren't, which the fallback scan fixes, and near the end a rebalancer moves unsold capacity from cold buckets into one, inside one transaction per move."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · The primary dies 4 minutes into the sale. What did buyers lose?</div><div class="qa-answer">
<p>"With a synchronous standby, nothing that was acknowledged: a hold or confirm only returned success after the standby had its WAL. Promotion takes on the order of tens of seconds, depending on the failover tooling. In-flight requests fail; clients retry with the same Idempotency-Key, which finds the original hold if it committed or creates it if not. Holds keep their held_until, so a hold that expired during the outage is claimable on the new primary, and its owner can still confirm if nobody took it. The admission controller sees checkout errors and freezes the watermark, so the queue doesn't pour people into a dead path. What I'd never do is run this on async replication: then an acknowledged hold can disappear and its seat be sold to someone else, and the first buyer finds out at the gate."</p>
</div></div>

<h3>Ladder 2: Five million at 10:00</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">The sale opens at 10:00 and 5M fans arrive in the first minute. Walk me through what your system does.</div><div class="qa-answer">
<p>"That's about 85K new sessions a second and, if 20% refresh once a second, about 10⁶ requests a second, against 85 orders a second of real work. Before 10:00 everyone lands on a static waiting page at the edge and gets a signed token with a random arrival time inside the pre-sale window. At 10:00 the admission controller starts moving a watermark forward at about 150 users a second; whoever's arrival is below it gets redirected to /admit, gets an access token and reaches the seat map. The origin sees ~150 admits a second and ~5K seat-map reads from the ~27K people inside. The other 10⁶ requests a second are answered by the CDN."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · How does each person see their position without the origin?</div><div class="qa-answer">
<p>"Position is arithmetic on two numbers the edge already has: my arrival time from my signed token, and the current watermark plus a histogram of arrivals per 100 ms bucket, which the controller publishes every couple of seconds as one small cached document. People ahead ≈ sum of bucket counts between the watermark and my arrival. ETA ≈ that ÷ the admit rate. 5M users polling every 20 seconds is 250K requests a second, all served from edge compute and a cached document; nothing per-user is stored centrally."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Couldn't someone forge a token with an early arrival time, or share one?</div><div class="qa-answer">
<p>"Forging: the token is HMAC-signed with a key the client doesn't have, so a changed arrival time fails verification at /admit. Sharing: the token is bound to the user id of the logged-in session that minted it, and /admit is single-use per user and event, recorded with SETNX before the access token is issued. A token passed to a bot farm is only usable once, from that account. Multiple accounts per person are the real attack, so big sales add phone verification and a per-account and per-card ticket cap enforced in the database at confirm time, where it can't be bypassed."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · How do you pick 150 a second, and what if the payment provider slows down mid-sale?</div><div class="qa-answer">
<p>"150 comes from demand: we want ~85 orders a second to sell out in about ten minutes, and about 60% of admitted people pay, so 85 ÷ 0.6. The provider's throughput for our merchant account is the ceiling. People who left the queue before their turn still hold tokens, so the real arrival rate at /admit is below 150, and the controller corrects on measured arrivals. It's a starting point, not a constant. The controller watches checkout p99, provider error rate and how many people are inside, and slows the watermark when they degrade, a feedback loop like congestion control. If the provider slows down, admission slows; people inside get longer to pay because the payment window is long enough; and the checkout sweeper extends holds that are stuck in checkout up to their hard cap rather than releasing them, because releasing a seat whose payment might still succeed creates exactly the late-success case."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · The waiting room itself fails during the sale. Then what?</div><div class="qa-answer">
<p>"It has to fail closed. If the edge can't verify tokens or fetch the watermark, it serves the static 'please wait' page from cache rather than passing traffic to the origin. If the controller dies, the watermark stops moving; people wait, nothing breaks. Behind it, the origin enforces the access token on every booking call, plus a global rate limit on /admit, so even a misconfigured edge rule that opened the gates would hit a limiter, not the database. The worst case is a stalled queue and a status page, not 10⁶ requests a second on Postgres."</p>
</div></div>

<h3>Ladder 3: The hold expires during payment</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A user's hold expires while they're on the payment page. What happens?</div><div class="qa-answer">
<p>"Usually it can't: checkout moved the seats' expiry to a hard cap past the payment window, and the checkout sweeper resolves the payment with the provider before the cap. That covers providers whose intents don't expire on their own: we cancel the intent at the end of the window and treat a failed cancel as possibly paid. If the cap passes anyway, the confirm transaction updates seats WHERE hold_id is mine AND state is held. If nobody took the seats, they're still mine and the confirm succeeds; expiry only gives others permission to take them. If someone did, the row count is short, the order becomes seats_lost, and an outbox row voids the authorisation, so the user isn't charged."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just schedule a timer per hold that releases it at expiry?</div><div class="qa-answer">
<p>"A timer is state outside the database that can be lost: a deploy, a crash, a lost delayed message, and the seat is stuck as held. Lazy expiry makes the hold query itself treat expired holds as free, using the database clock, so for reserved seats correctness doesn't depend on any job running. The plain sweeper still exists, but only to update the seat map and mark holds expired. Two things do depend on a job: GA counters, which can't expire lazily, and checkout holds, which need a provider check before release. Both run as idempotent sweeps keyed per hold, alerted on lag. It reads its work from the table with SKIP LOCKED, so several workers share it and a crash loses nothing."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The provider call times out. You don't know if the customer paid.</div><div class="qa-answer">
<p>"Then I don't release the seats. The order stays pending_payment and the hold stays in checkout. When the window passes, the sweeper asks the provider for the intent's status by its id; I created it with order_id as the idempotency key so I can always find it. Paid → confirm as normal. Not paid → cancel the intent first, so a late success is refused, then release. Provider unreachable, or the cancel fails → treat it as possibly paid and keep the seats until the hard cap set at checkout; after that they become claimable and the order is marked needs_reconcile. The cap exists because an outage at the provider shouldn't park the venue indefinitely."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · The provider says paid, but the seats were released and resold. Now what?</div><div class="qa-answer">
<p>"Two options, in order. First, try to re-hold the same seats, or equivalent seats in the same tier and price if the user opted in; if that works, confirm and capture. If not, the order goes to seats_lost and the outbox issues a void or refund with the provider idempotency key derived from the order, and the user gets a clear message. All of that is driven by the reconciler, which keeps polling needs_reconcile orders until each reaches a terminal state, and alerts if any stays non-terminal past, say, an hour."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 100× volume, how do you guarantee no refund is ever lost, even across crashes?</div><div class="qa-answer">
<p>"The refund intent is written in the same transaction as the state change that requires it: order → seats_lost plus an outbox row, one commit. Then it can't be lost; it can only be late. The relay sends with the same provider idempotency key on every retry, so retries can't double-refund, as long as they happen inside the provider's key window (about 24 hours on Stripe); after that it reads the refund's status before re-sending. Each shard has its own outbox and relay, so the volume shards with the data. Finally a daily reconciliation joins our orders, tickets and outbox with the provider's settlement report and flags every order where money and seats disagree past the capture window: captured without valid tickets, valid tickets without capture, or pending tickets that never resolved. The rule I'd state: every money movement has a durable row and a terminal state, and anything non-terminal pages someone."</p>
</div></div>

<h3>Ladder 4: Why not just use Redis?</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Redis does 100K ops a second. Why not put seat holds in Redis with SETNX and a TTL?</div><div class="qa-answer">
<p>"Because I don't need the speed and I can't afford the failure mode. The sale needs ~120 holds a second and ~330 commits a second in total, which one Postgres primary does easily. Redis replicates asynchronously, so after a failover an acknowledged SETNX can be gone and the seat can be held twice. And if the hold is in Redis but the order is in Postgres, every confirm is a write to two systems with no transaction across them. Postgres gives me the hold, the order and the outbox in one commit."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · What if Redis used WAIT, or you used Redlock across five nodes?</div><div class="qa-answer">
<p>"WAIT makes the write reach replicas before replying, but Redis failover still isn't a consensus protocol, so it narrows the window without closing it. Redlock depends on timing assumptions: a process paused longer than the TTL can still think it holds the lock. Making that safe needs a fencing token checked by the storage, which means the database has to check a condition anyway, and then the database is the lock. So I'd rather make the database's conditional write the one source of truth."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · Then where does Redis earn its place?</div><div class="qa-answer">
<p>"In three places, none of them deciding a seat. The seat-map bitmaps, ~5K reads a second during the sale, rebuilt about every second, so the primary never sees map reads. The single-use admit record per user and event. And optionally a pre-filter: reject a hold for a seat the bitmap already shows as sold before it hits the database. If Redis is wrong or gone, the worst case is a wasted DB round trip or a stale map, not an oversell."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Admitted users complain the map shows seats free that then fail with 409. Fix it.</div><div class="qa-answer">
<p>"Some of that is inherent: a one-second-old map in a sale where thousands of people pick seats will show some taken seats as free. I'd measure the 409 rate per hold. If it's high, first push deltas: the refresher publishes changed seat ids every second over SSE, so clients aren't waiting on a 5-second poll. Second, on every 409 return the current state of the requested seats so the client repaints them at once. Third, offer 'best available': the server picks seats in the tier inside the hold transaction, using SKIP LOCKED to step over seats others are locking, so the user never races anyone for a specific seat. That one removes most of the conflict at peak."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 100×, does the single-primary answer still hold?</div><div class="qa-answer">
<p>"Not for the platform: ~3K orders a second at peak is ~10K commits a second, above the ~5K planning number for one primary. But I shard by show_id, not by switching the hold to Redis. Each show's seats, holds, orders and outbox live on one shard, so every hold and confirm is still a local transaction with the same conditional update. About ten shards puts each near 1K commits a second. A mega on-sale gets moved to its own shard beforehand through the shard directory. The thing that changes is cross-show reads, which come from a read model, and per-user caps across shows, which become a small separate check."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">1. Why is the hold TTL a business decision and not just a technical one?</div><div class="qa-answer">
<p>"Because it decides how much inventory is invisible. At ~30 abandoned holds a second, each minute of TTL parks up to ~3.6K seats (once the sale has run for at least the TTL). Too short and real buyers lose seats mid-form. Start at ~5 min to pick plus a separate payment window, measure, tune with the business."</p>
</div></div>
<div class="qa-block"><div class="qa-question">2. How do you implement "best available" seat assignment?</div><div class="qa-answer">
<p>"Inside the hold transaction: rank seats in the tier by a precomputed quality score, then <code>SELECT … WHERE state='free' ORDER BY score LIMIT n FOR UPDATE SKIP LOCKED</code> so concurrent buyers step over each other's locked rows instead of queueing, then the same conditional UPDATE. For groups I need n adjacent seats in one row, so I search per row for a run of n free seats, skipping locked rows. It also removes the 'everyone clicks the same seat' contention."</p>
</div></div>
<div class="qa-block"><div class="qa-question">3. A ticket is cancelled during the on-sale. How does the seat get back to buyers?</div><div class="qa-answer">
<p>"One transaction: ticket status → refunded (so the partial unique index no longer counts it), seat → free, order → cancelled, outbox row → refund. The next seat-map rebuild shows it and the next hold can claim it. The refund goes out through the outbox. Nothing special for the sale: a freed seat is just a free seat."</p>
</div></div>
<div class="qa-block"><div class="qa-question">4. How do you enforce "max 6 tickets per person per event"?</div><div class="qa-answer">
<p>"In the database at hold time and again at confirm, by counting the user's live holds plus live tickets for the event inside the transaction, with the user's row locked so two tabs can't both pass. The queue and UI checks are convenience only. 'Person' rather than 'account' needs identity: verified phone, card fingerprint, and post-sale cancellation of orders that break the rule."</p>
</div></div>
<div class="qa-block"><div class="qa-question">5. How would you load-test this before the real on-sale?</div><div class="qa-answer">
<p>"Separately. Edge path: synthetic 10⁶ req/s at the waiting page and status endpoint, checking origin requests stay near zero. Claim path: a staged sale at 2-3× the planned admit rate with skewed seat choices, a provider sandbox injecting timeouts, and a primary failover mid-run. Pass: zero reconciliation diffs, zero unique-index violations, hold p99 within budget."</p>
</div></div>
<div class="qa-block"><div class="qa-question">6. Which reads can be stale, and by how much?</div><div class="qa-answer">
<p>"Event pages: minutes (CDN). Seat map: ~1-2 s, because the hold re-checks. Queue position: seconds. Order status after paying: none; read from the primary, because that's when people panic and retry. Hold and confirm: linearizable on the primary, which is well under 1% of requests."</p>
</div></div>
<div class="qa-block"><div class="qa-question">7. What would you put on the on-sale dashboard?</div><div class="qa-answer">
<p>"Admit rate vs target, queue depth, holds/s and 409 rate, the hold → checkout → confirmed funnel, seats free/held/sold, checkout p99, provider errors, outbox lag, needs_reconcile count, standby lag. Paging: outbox lag, needs_reconcile growing, any unique-index violation, origin traffic from non-admitted users."</p>
</div></div>
<div class="qa-block"><div class="qa-question">8. FDE scenario: a promoter says fans were charged in last night's sale but got no tickets. Walk me through it.</div><div class="qa-answer">
<p>"First the size and the definition: how many fans, which payment methods, and 'charged' meaning a pending authorisation or a settled capture? A pending auth that drops off a few days later looks like a charge to a fan. Then I'd join three things for the sale window: provider events, our orders and our tickets. I'd bucket every mismatch:</p>
<ol>
  <li><strong>Authorised, order seats_lost, void sent:</strong> working as designed; the pending amount should drop off within the bank's window. Give the promoter a fan-facing explanation.</li>
  <li><strong>Captured, seats_lost, refund row unsent or failing:</strong> our bug or a provider error. Check outbox lag and relay errors, then replay; the idempotency keys make that safe.</li>
  <li><strong>Captured, order still pending_payment:</strong> a missed webhook and a reconciler that didn't catch it. Confirm or refund each one, then find why the reconciler skipped them.</li>
  <li><strong>Capture failed permanently, order payment_failed, tickets voided:</strong> working as designed if the fan got the 'payment failed, seats released' notice and the authorisation dropped off; check that notice was sent.</li>
  <li><strong>Confirmed, tickets valid, fan didn't receive them:</strong> a delivery problem: check the notifications outbox and email bounces, and resend (see <a href="#/topic/bsd-case-notifications">Notifications case</a>).</li>
</ol>
<p>I'd fix the affected fans first, send the promoter a written breakdown by bucket, and add the gap to the reconciliation job so the same mismatch pages us next time instead of a promoter finding it."</p>
</div></div>
` },

  ]
});
