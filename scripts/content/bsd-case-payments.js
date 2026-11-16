window.PREP_SITE.registerTopic({
  id: "bsd-case-payments",
  module: 'backend-sd',
  title: "Payment System",
  estimatedReadTime: "55 min",
  tags: ["system-design","case","payments","ledger","double-entry","idempotency","psp","webhooks","reconciliation","outbox","saga","exactly-once","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A payment system moves money through outside providers like Stripe or a bank, so <strong>correctness matters more than speed</strong>. You record the intent first, then call the provider, and track each payment through clear states. Every money movement is written as a balanced ledger entry, and a unique idempotency key stops a retry from charging twice.</p>
  <p class="interview-say-why"><span>Why it matters</span> Mistakes cost real money, so interviewers use it to test idempotency, timeouts, and reconciliation thinking.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into idempotency and how we handle a timeout from the provider, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>A payment service that records intent before it calls the PSP, drives each payment through a guarded state machine keyed by an end-to-end idempotency key, posts every money movement as a balanced, immutable double-entry journal in the same local transaction as the state change (sharded by merchant so that transaction never leaves one shard), and treats PSP responses and webhooks as at-least-once hints that a sweeper and a daily three-way reconciliation prove correct.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Correctness, not throughput, is the hard part.</strong> 100M payments/day is only ~1K/s average (5-10K/s peak), but ~10 row writes each make 50-100K writes/s at peak, which is 10-20 Postgres primaries at the ~5K/s planning number before headroom: shard by merchant.</li>
    <li><strong>A timeout is UNKNOWN, never FAILED.</strong> With a 200 ms-2 s PSP call, ~10,000 payments are in flight at peak (Little's law). Any of them can time out after the card was charged. Resolve it by retrieving the PSP's object (by its id, or by our attempt id sent as a reference); never retry with a new key.</li>
    <li><strong>Idempotency is three keys deep:</strong> the client's <code>Idempotency-Key</code> (stored in the payment's shard, same transaction as the payment row), our attempt id passed to the PSP as <em>its</em> idempotency key, and the PSP's event id deduped in an inbox.</li>
    <li><strong>Ledger invariants:</strong> every journal has Σ debits = Σ credits per currency; entries are append-only (corrections are reversing journals); a balance equals the sum of its entries; the trial balance of each shard is zero.</li>
    <li><strong>Keep each journal on one shard</strong> by splitting busy accounts (fee revenue, PSP receivable, a huge merchant) into per-shard sub-accounts. Only then is "debit = credit" a local ACID guarantee.</li>
    <li><strong>Exactly-once charging is an effect, not a delivery:</strong> at-least-once everywhere, plus a dedupe key checked in the same transaction as each effect. See <a href="#/topic/bsd-bb-transactions">Transactions</a>.</li>
    <li><strong>Events leave through an outbox</strong> (or CDC) and are read in commit order, never by <code>created_at</code> or "id &gt; last_seen".</li>
    <li><strong>Reconciliation is part of the design, not ops:</strong> ledger vs PSP settlement file vs bank statement, every day, with breaks parked in a suspense account and aged.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing "API → call Stripe → on success write the DB → publish to Kafka". That is two dual writes. The process can die after the card was charged and before the row exists (money taken, no record), or after the row and before the event (merchant never told). Then the interviewer asks "the call timed out, did you charge them?", and the candidate who marks it FAILED and lets the user retry has just double-charged a customer.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I commit the payment and the attempt row before I call the PSP, and I pass my attempt id as the PSP's idempotency key. If the call times out the payment goes to UNKNOWN, and a recovery job fetches the PSP's object by its id or by the attempt id I sent as a reference. Re-sending with the same key is only a fallback for a request that never got any response, and only inside the PSP's key window."</div>
  <div class="revision-say">"Money moves only as balanced journals posted in the same transaction as the state change. I shard by merchant and split house accounts per shard so every journal is local; only if money must move between two shards do I use a saga with a clearing account, and I alert when out minus in doesn't net to zero per transfer within the SLA."</div>
  <div class="revision-say">"Webhooks and responses are at-least-once and can arrive in any order, so every transition is a guarded update: <code>WHERE status IN (allowed)</code>. Whichever path wins posts the ledger once; the loser is a no-op. Reconciliation against the settlement file is what proves it."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem</h3>
<p>Design the payment platform of a marketplace (think Stripe Connect): buyers pay, we call external <strong>PSPs/acquirers</strong> (Stripe, Adyen, a bank) to move the money, we hold funds on behalf of merchants, take a fee, and pay merchants out. We never touch raw card numbers. The hard part: every step crosses a boundary we don't control (PSP, bank, merchant endpoint), and a mistake costs real money, not a stale feed.</p>

<h3>Functional requirements</h3>
<ul>
  <li><strong>Create a payment</strong> (authorize, then capture automatically or later), with partial capture and void.</li>
  <li><strong>Refunds</strong> (full and partial) and <strong>disputes/chargebacks</strong> arriving weeks later.</li>
  <li><strong>Ledger:</strong> merchant balances (pending, available), our fees, money owed to and by each PSP.</li>
  <li><strong>Payouts</strong> to merchant bank accounts on a schedule.</li>
  <li><strong>Notify merchants</strong> via signed webhooks; let them query status.</li>
  <li><strong>Reconciliation</strong> against PSP settlement reports and bank statements.</li>
  <li>Out of scope unless asked: fraud scoring (a call in the path, owned by another team), subscriptions/invoicing (a client of this system), the checkout UI.</li>
</ul>

<h3>Non-functional requirements</h3>
<table>
  <thead><tr><th>Requirement</th><th>Target</th><th>Why this target</th></tr></thead>
  <tbody>
    <tr><td>No double charge, no lost charge</td><td>Zero, by construction, plus detection within a day</td><td>The one requirement that shapes everything: idempotency, state machine, reconciliation</td></tr>
    <tr><td>Durability of an acknowledged payment</td><td>RPO = 0</td><td>Synchronous replication to a standby in another AZ before we answer the client</td></tr>
    <tr><td>Availability of create/capture</td><td>99.99% (~53 min/yr) for our part</td><td>Needs automatic DB failover and PSP failover; the PSP's own availability is outside our SLO</td></tr>
    <tr><td>Latency</td><td>Our overhead p99 &lt; ~100 ms; end to end dominated by the PSP (200 ms-2 s)</td><td>Card auth is slow anyway; we must not add to it, and must not hold DB locks across it</td></tr>
    <tr><td>Consistency</td><td>Strong for payment state and ledger; eventual (seconds) for dashboards, analytics, merchant webhooks</td><td>Money needs serializable invariants per journal; reporting can lag (<a href="#/topic/bsd-bb-consistency">Consistency</a>)</td></tr>
    <tr><td>Auditability</td><td>Immutable history, 7-10 years</td><td>Regulators and auditors; drives storage tiering</td></tr>
  </tbody>
</table>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Are we a merchant calling one PSP, or a platform holding funds for many merchants?</td><td>Platform (assumed)</td><td>We need a real double-entry ledger, payouts and per-merchant balances. A single merchant with one PSP can often skip the ledger and rely on the PSP's records plus reconciliation.</td></tr>
    <tr><td>Volume and peak shape?</td><td>100M/day, peaks 5-10× on sales (assumed, as in Drill 5)</td><td>50-100K row writes/s at peak: sharding from day one. At 1M/day (~12/s) one Postgres primary with a sync standby is the whole design.</td></tr>
    <tr><td>Payment methods: cards only, or bank transfers / UPI / wallets?</td><td>Cards + async methods</td><td>Async methods (bank transfer, UPI collect) finish minutes later: the state machine needs a long-lived PENDING and webhooks become the main path, not a backup.</td></tr>
    <tr><td>Auth-and-capture or one-step sale?</td><td>Both</td><td>Two-step needs AUTHORIZED state, capture/void APIs, and an expiry sweeper (an auth hold lapses after ~2-5 days for in-person or merchant-initiated Visa payments and about a week for many online ones; varies by network and merchant category).</td></tr>
    <tr><td>Multiple PSPs?</td><td>Yes, for cost and failover</td><td>Routing layer, per-PSP adapters, and the rule that a payment with an UNKNOWN attempt can't be retried on another PSP.</td></tr>
    <tr><td>Multi-currency? FX?</td><td>Yes</td><td>Amounts as integer minor units with currency; journals balance <em>per currency</em>; FX goes through per-currency FX clearing accounts.</td></tr>
    <tr><td>Do we see card numbers?</td><td>No (PSP tokenization)</td><td>Keeps us out of most PCI DSS scope: we store tokens only. Storing PANs would mean a separate vault with its own compliance boundary.</td></tr>
    <tr><td>Regions / data residency?</td><td>Some countries require local storage</td><td>Home-region per merchant; no multi-master money (see Examples).</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<h3>Assumptions</h3>
<p>These match Drill 5 in <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: 100M payments/day, peak 5-10× average, ~10 row writes per payment, ~500 B per row, 7-10 year retention, PSP call 200 ms-2 s. The ~10 writes are my planning split: idempotency row 1, payment insert 1, state updates ~2, attempt row 1, capture journal + ~3 entries ~4, outbox rows ~2 (rounding to 10). My extra planning assumptions, labelled as such: ~3 API reads per payment, ~3 outbound events per payment, ~1 KB per event, 0.1-1% of PSP calls time out or return 5xx at peak.</p>

<h3>The numbers, each with its decision</h3>
<pre><code class="language-text">Payments:   10⁸ ÷ 10⁵ s ≈ 1K/s avg → 5-10K/s peak
Row writes: × 10 → ~10K/s avg, 50-100K/s peak
Primaries:  50-100K ÷ ~5K plan = 10-20 busy → ~32 at 30-60% load
Reads:      × 3 → ~3K/s avg, 15-30K/s peak
API boxes:  peak ≈ 10K writes + 30K reads = 40K req/s
            ÷ ~1-5K per box → 8-40 → run ~30-40 across 3 AZs
In flight:  10K/s × ~1 s PSP call ≈ 10,000 open PSP calls
Unknowns:   0.1-1% × 5-10K/s ≈ 5-100/s to resolve by status query
Storage:    10⁸ × 10 × 500 B = 500 GB/day → ~180 TB/yr
            × 3 copies ≈ 550 TB/yr → several PB over 7-10 yr
Hot tier:   90-180 days × 500 GB ≈ 45-90 TB raw ÷ 32 ≈ 1.5-3 TB/shard
Idem keys:  10⁸/day × ~1 KB (with response) ≈ 100 GB/day, kept 24-48 h
Events:     × 3 → 3K/s avg, 15-30K/s peak × 1 KB ≈ 15-30 MB/s peak
            Kafka 7 days: 3 MB/s × 10⁵ s ≈ 300 GB/day → ~2 TB (× 3 ≈ 6 TB)
Recon file: ~10⁸ settlement lines/day × ~200 B ≈ 20 GB/day
Bandwidth:  ~10K/s × 1-2 KB ≈ 10-20 MB/s in (ignore)</code></pre>

<table>
  <thead><tr><th>Number</th><th>What it decides</th></tr></thead>
  <tbody>
    <tr><td>5-10K payments/s peak</td><td>Modest for app servers. The design is driven by what happens per payment, not by request count.</td></tr>
    <tr><td>50-100K row writes/s peak</td><td>Beyond one primary (plan ~5K simple writes/s, ceiling ~20K; our transactions are multi-row, so plan conservatively). <strong>Shard by merchant</strong>, so a payment, its attempts, its journal and its outbox rows commit in one local ACID transaction. ~32 primaries on 64-256 logical shards leaves room to rebalance. Sharding by payment id would spread writes perfectly but split a merchant's ledger across every shard. That trade is revisited for huge merchants in Deep dive 2.</td></tr>
    <tr><td>RPO 0</td><td>Each primary has a <strong>synchronous standby</strong> (<a href="#/topic/bsd-bb-replication">Replication</a>) in another AZ (adds ~1-3 ms per commit in-region) plus an async replica for reads. Commit latency feeds directly into the hot-row ceiling below.</td></tr>
    <tr><td>15-30K reads/s peak</td><td>Write-dominated system: caching buys little. Status reads after a write go to the primary (read-your-writes); dashboards and listings go to replicas; reports go to the warehouse via CDC.</td></tr>
    <tr><td>10,000 in-flight PSP calls</td><td><strong>Never hold a DB transaction or lock across the PSP call.</strong> Use async HTTP clients (thousands of open calls per box), per-PSP connection pools and concurrency caps, and a circuit breaker per PSP.</td></tr>
    <tr><td>5-100 unknown outcomes/s</td><td>Unknowns are routine, not exceptional: ~10⁵-10⁶ a day at average load (1-10/s). A recovery worker with its own rate budget against the PSP status API is a first-class component.</td></tr>
    <tr><td>~180 TB/yr raw, PB over a decade</td><td><strong>Tier it:</strong> keep 3-6 months hot in Postgres (~1.5-3 TB per shard is fine on NVMe), detach monthly partitions to Parquet on object storage with write-once retention for audit, query via Trino/Athena. Period-close balance snapshots keep the balance checker off archived data.</td></tr>
    <tr><td>100-200 GB of live idempotency keys</td><td>~3-6 GB per shard: <strong>keep them in the payment's shard</strong>, same transaction as the payment row, in an unpartitioned table expired by batched deletes after 48 h (day partitions would put the day in the PK, so a retry across midnight would make a second payment). Redis is not used here: it can't commit atomically with the payment.</td></tr>
    <tr><td>15-30 MB/s of events</td><td>3 partitions would carry the bytes at ~10 MB/s each, but consumers do DB writes and HTTP calls, so <strong>64 partitions keyed by merchant id</strong> for consumer parallelism and per-merchant order. Outbox backlog if Kafka is down for an hour: 15-30K/s × 3,600 s ≈ 50-110M rows ≈ 50-110 GB, ~2-3.5 GB per shard: survivable.</td></tr>
    <tr><td>~20 GB/day of settlement lines</td><td>A daily sort-merge join by PSP reference is minutes on a small batch cluster. Add intraday matching from PSP reports so breaks surface within hours.</td></tr>
  </tbody>
</table>

<h3>API</h3>
<pre><code class="language-text">POST /v1/payments                     Idempotency-Key: 5f1c-...
  { merchant_id, amount: 10000, currency: "USD",      (minor units)
    payment_method: "pm_tok_...", capture: "automatic"|"manual" }
  → 201 { id: "pay_...", status: "succeeded"|"authorized"|"failed"
          |"requires_action"|"processing" }
  → 202 + status "processing" when the PSP outcome is not known yet

POST /v1/payments/{id}/capture   { amount }   (partial allowed)
POST /v1/payments/{id}/cancel                 (void an authorization)
POST /v1/refunds                 { payment_id, amount }
GET  /v1/payments/{id}           GET /v1/balance    GET /v1/payouts

Inbound:  POST /psp/{psp}/webhooks   (signature-verified, 2xx after
          the raw event is stored)
Outbound: merchant webhooks payment.succeeded, refund.succeeded, ...
          signed, at-least-once, each with a stable event id</code></pre>
<p>Every mutating call takes an <code>Idempotency-Key</code>. Same key + same body returns the stored response; same key + different body is rejected (422 in the IETF Idempotency-Key draft; Stripe returns 400 <code>idempotency_error</code>); same key while the first call is still running returns 409 (or waits briefly). Details of the idempotency table: <a href="#/topic/bsd-bb-transactions">Transactions</a>, Q7.</p>

<h3>Data model (Postgres, every table sharded by merchant_id)</h3>
<pre><code class="language-sql">payments(merchant_id, id, amount_minor BIGINT, currency CHAR(3),
         status, captured_minor, refunded_minor, version INT,
         created_at, PRIMARY KEY (merchant_id, id))
idempotency_keys(merchant_id, key, request_hash, state, payment_id,
         response JSONB, created_at, PRIMARY KEY (merchant_id, key))
         -- unpartitioned: a day-partitioned PK must include the day,
         -- so a retry across midnight would create a 2nd payment.
         -- Rows expire after 48 h via batched deletes.
payment_attempts(id, payment_id, psp, op, psp_idem_key UNIQUE,
         psp_ref, outcome, sent_at, resolved_at)
         -- outcome: PENDING | SUCCEEDED | DECLINED | UNKNOWN
accounts(id, owner_id, type, normal_side, currency, shard)
         -- type: asset | liability | revenue | expense
journals(id, merchant_id, kind, ref_id, created_at)
ledger_entries(id, journal_id, account_id, side CHAR(1),
         amount_minor BIGINT CHECK (amount_minor &gt; 0), currency)
         -- INSERT only; no UPDATE/DELETE grant for anyone
account_balances(account_id, bucket SMALLINT, balance_minor, version,
         PRIMARY KEY (account_id, bucket))
psp_event_inbox(psp, event_id, payload, received_at, processed_at,
         PRIMARY KEY (psp, event_id))
outbox(id, merchant_id, event_type, payload, created_at)</code></pre>
<p>Why these shapes: <code>amount_minor</code> is an integer in the currency's minor unit (cents; JPY has none; some currencies have three decimals), never a float. Side + positive amount makes "Σ debits = Σ credits" a direct check. <code>account_balances</code> is a derived cache of the entries, updated in the same transaction, with buckets for hot accounts (Deep dive 2).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level design</h3>
<div class="diagram"><pre>
 Merchant / checkout                         PSPs (Stripe, Adyen, bank)
      | POST /payments + Idempotency-Key          ^ call        |
      v                                           | (async,     | webhooks
 +-------------+   +--------------------------+   |  key =      v
 | API gateway |--&gt;| Payment service          |---+  attempt) +----------+
 | auth, rate  |   | idempotency, state       |               | Webhook  |
 | limits      |   | machine, PSP router      |&lt;--+           | ingest   |
 +-------------+   +------------+-------------+   |           +----+-----+
                                | local txn       |                |
                                v per step        | Recovery       |
       +------------------------------------------+-+ sweeper      |
       | Payments DB: N shards by merchant_id       | (UNKNOWN,    |
       | payments, attempts, idempotency_keys,      |  stale)      |
       | journals + ledger_entries, balances,       |&lt;-------------+
       | psp_event_inbox, outbox                    |  inbox dedupe
       | sync standby per shard (RPO 0)             |
       +----------------------+---------------------+
                              | CDC / outbox relay (WAL order)
                              v
                     +-----------------+--&gt; merchant webhook sender
                     | Kafka, 64 parts |--&gt; balance views, dashboards
                     | key=merchant_id |--&gt; warehouse / audit archive
                     +-----------------+--&gt; recon matcher (intraday)

 Daily: PSP settlement files + bank statements --&gt; Reconciliation
        3-way match; breaks --&gt; suspense account + ops queue
</pre></div>
<p>Every arrow into the DB is a local transaction on one shard; every arrow out is at-least-once with a deduping receiver. The PSP call, between two transactions, is the only step that can leave us not knowing what happened.</p>

<h3>Deep dive 1: The payment state machine and the unknown outcome</h3>
<p>A PSP call can't be inside our database transaction, so a payment is a short saga of local transactions around one external call (sagas and pivots: <a href="#/topic/bsd-bb-transactions">Transactions</a>; orchestration code: <a href="#/topic/be-queues">Queues &amp; Streaming</a>).</p>
<div class="diagram"><pre>
 CREATED --&gt; PROCESSING --+--&gt; AUTHORIZED --&gt; CAPTURED --&gt; (refunds)
                          |        |  void/expiry
                          |        +--&gt; CANCELLED
                          +--&gt; DECLINED            (terminal)
                          +--&gt; UNKNOWN --resolve--&gt; one of the above
</pre></div>
<ol>
  <li><strong>Txn 1 (intent):</strong> insert the idempotency row (state IN_PROGRESS), the payment (PROCESSING) and an attempt row with <code>psp_idem_key = attempt.id</code>, outcome PENDING. Commit. If the client retries now, the unique key returns 409 or the stored response; no second payment.</li>
  <li><strong>Call the PSP</strong> with our attempt id as the PSP's idempotency key and in its metadata, so a webhook can find us even before we know the PSP's own reference.</li>
  <li><strong>Txn 2 (outcome):</strong> a guarded transition, the ledger journal if money moved, the outbox event and the idempotency response, all in one transaction:
<pre><code class="language-sql">UPDATE payments SET status = 'CAPTURED', version = version + 1
 WHERE merchant_id = $m AND id = $p
   AND status IN ('PROCESSING', 'UNKNOWN');
-- 1 row: post journal, write outbox + idempotency response, commit
-- 0 rows: another path (webhook, sweeper) already won: no-op</code></pre></li>
</ol>
<p><strong>The timeout case.</strong> If the PSP call times out, returns a 5xx, or our process dies mid-call, we do not know whether the card was charged. Mark the attempt UNKNOWN and the payment UNKNOWN, and answer the client 202 "processing". Then the recovery sweeper picks up every attempt that is UNKNOWN, or PENDING for longer than ~1 minute (the crash case), and <strong>retrieves the PSP's object</strong>: by the PSP's id if we got one, else by our attempt id sent as metadata or merchant reference (whether you can look up by your own reference depends on the PSP; Stripe, for one, has no lookup by idempotency key). Re-sending with the same key is only a fallback for a request that may never have reached execution (timeout or connection error before any response). Under Stripe API v1, once execution starts the first response is saved, a 500 included, and every retry with that key replays it, so a replayed 5xx means "still unknown, go fetch the object". Two rules:</p>
<ul>
  <li><strong>Never mark FAILED on a timeout,</strong> and never retry with a fresh key: either turns "slow" into "charged twice".</li>
  <li><strong>The PSP's idempotency window is finite</strong> (about 24 hours on Stripe API v1). The sweeper must resolve well inside it; anything older goes to a human queue and reconciliation, never to an automatic retry.</li>
</ul>
<p>Decline vs error matters for retries: a hard decline (insufficient funds, stolen card) is terminal; a connection error before any response may be re-sent with the same key; a PSP 5xx is UNKNOWN, resolved by fetching the object; a 3-D Secure challenge parks the payment in REQUIRES_ACTION until the customer returns.</p>

<h3>Deep dive 2: The double-entry ledger, sharded</h3>
<p>Every money movement is a <strong>journal</strong> of two or more entries. A $100.00 capture with a 2.9% + 30¢ fee ($3.20):</p>
<pre><code class="language-text">Journal J1 (capture pay_42), shard 17, currency USD
  DR  psp_receivable:stripe@17        10000   (asset: Stripe owes us)
  CR  merchant_payable:M@17            9680   (liability: we owe M)
  CR  fee_revenue@17                    320   (revenue)
      Σ DR = 10000 = Σ CR  ✓

Settlement, T+1 or T+2 (Stripe pays us 10000 minus its cost 200):
  DR  bank_cash@17 9800, DR psp_fee_expense@17 200
  CR  psp_receivable:stripe@17 10000

Refund 2500 (fee not returned): DR merchant_payable:M 2500,
                                CR psp_receivable:stripe 2500</code></pre>
<p><strong>Invariants, precisely:</strong></p>
<ol>
  <li><strong>Balanced journal:</strong> for each journal and each currency, Σ debit amounts = Σ credit amounts. Cross-currency movements go through an FX clearing account in each currency, so each currency balances on its own.</li>
  <li><strong>Immutability:</strong> entries are never updated or deleted. A mistake is fixed by a reversing journal plus a correct one, so history explains every balance.</li>
  <li><strong>Balance = Σ entries</strong> (debits minus credits for debit-normal accounts, the reverse for credit-normal ones). Any stored balance is a cache that must equal that sum. In practice balance = closing balance at the last period close + Σ entries since, so archived partitions never need re-reading.</li>
  <li><strong>Trial balance:</strong> across all accounts on a shard, Σ debits = Σ credits, so the whole ledger sums to zero per currency. This follows from 1, and checking it catches bugs that bypassed 1.</li>
  <li><strong>Business constraints</strong> where the product needs them, e.g. a wallet balance never below zero. These are not accounting rules; they are checked with a guarded update in the posting transaction.</li>
</ol>
<p><strong>Enforcement:</strong> one posting function is the only writer; the DB role has INSERT but no UPDATE/DELETE on entries; a Postgres <code>CONSTRAINT TRIGGER ... DEFERRABLE INITIALLY DEFERRED</code> checks each journal's sums at commit; the same transaction updates <code>account_balances</code>. A continuous checker recomputes the period-close snapshot + Σ entries since vs balances and the trial balance per shard (on a replica, at a snapshot) and pages on any non-zero.</p>
<p><strong>Keeping each journal on one shard.</strong> J1 touches the merchant, fee revenue and Stripe's receivable. If fee revenue were one global account, every payment would be a cross-shard transaction and that row would take 5-10K updates/s. So house accounts are <strong>per-shard sub-accounts</strong> (<code>fee_revenue@17</code>), where @17 is the <em>logical</em> shard (64-256 of them), so each row sees ~20-150 updates/s at peak; the global figure is a sum over shards, which reporting computes. Then every capture, refund and settlement journal is a local ACID transaction, which is the point of sharding by merchant.</p>
<p><strong>Hot accounts.</strong> A balance row is locked from its UPDATE until commit, ~1-5 ms with a sync standby, so one row tops out around <strong>200-1,000 updates/s</strong> (planning estimate). A merchant with 10% of peak volume does 500-1,000 captures/s: at or over that ceiling, and 5-10K row writes/s on its shard, at or past the ~5K plan. Two fixes, both preserving invariant 3:</p>
<ul>
  <li><strong>Balance buckets:</strong> the account's balance is 16 rows; a posting picks a bucket by hash(payment_id); the balance is the sum of the buckets. Contention drops 16×. Payouts lock all buckets in bucket order (no deadlocks), which is fine because payouts are rare. The house accounts on a hot merchant's shard need buckets too, or no running balance at all: nothing checks a limit on <code>fee_revenue</code>, so it can be computed from entries.</li>
  <li><strong>Salting the shard key</strong> for the few largest merchants: <code>(merchant_id, hash(payment_id) mod K)</code> spreads them over K shards, each with its own <code>merchant_payable:M@shard</code>. The merchant's balance is the sum of K sub-accounts; each shard pays out its own sub-account. Buckets fix the row, not the shard: only salting moves this merchant's 5-10K writes/s off one primary.</li>
</ul>
<p>Money that must cross shards (a transfer between two merchants on different shards) is a saga through clearing accounts; see Ladder 2.</p>

<h3>Deep dive 3: PSP webhooks, the sweeper and reconciliation</h3>
<p>The PSP tells us outcomes three ways, each incomplete on its own:</p>
<table>
  <thead><tr><th>Channel</th><th>Guarantee</th><th>Failure mode</th><th>Our handling</th></tr></thead>
  <tbody>
    <tr><td>Synchronous response</td><td>None if it times out</td><td>Lost on timeout or crash</td><td>UNKNOWN + sweeper</td></tr>
    <tr><td>Webhook</td><td>At-least-once, any order (Stripe retries failed deliveries with backoff for up to about 3 days)</td><td>Duplicates, out of order, delayed hours, forged</td><td>Verify HMAC signature + timestamp; insert into <code>psp_event_inbox</code> (PK = event id) and return 2xx; process from the inbox</td></tr>
    <tr><td>Status API (polling)</td><td>Authoritative now</td><td>Rate-limited</td><td>Sweeper for non-terminal payments older than N minutes</td></tr>
    <tr><td>Settlement report (daily file)</td><td>Authoritative for money moved, with fees</td><td>Late (T+1)</td><td>Reconciliation</td></tr>
  </tbody>
</table>
<p><strong>Webhook processing.</strong> The HTTP handler only verifies and stores; a worker processes inbox rows where <code>processed_at IS NULL</code> and marks them processed in the same transaction as the effect. A crash before that commit leaves the row unprocessed and it is retried; a crash after is harmless. A duplicate delivery hits the primary key and is acked without work. Out-of-order events are handled by the guarded state machine: an event that isn't applicable yet (a refund event before we know the capture) is parked and retried, or we fetch the current object from the PSP and apply that instead. Treat the webhook as a hint to look, not a command.</p>
<p><strong>Three-way reconciliation, daily.</strong></p>
<ol>
  <li><strong>Ledger vs PSP settlement file</strong>, per transaction, joined on PSP reference: present on both sides, same amount, same currency, same fee.</li>
  <li><strong>PSP payout vs bank statement</strong>, per payout: Σ settled transactions − fees − reserves = the amount that landed in our bank.</li>
  <li><strong>Internal consistency:</strong> trial balance zero, clearing and suspense accounts aged.</li>
</ol>
<p>Every mismatch is a <strong>break</strong> with a type: missing on our side (we have FAILED, the PSP captured: usually a timeout mis-handled), missing on theirs (we think captured, they don't), amount/fee mismatch, or a duplicate. Known types get automatic fixes posted as correcting journals; unmatched money sits in a <strong>suspense account</strong> so the books still balance while ops investigate, and its age is a top-level metric.</p>

<h3>Deep dive 4: Exactly-once effect, hop by hop</h3>
<p>No hop delivers exactly once; each effect happens once because a dedupe key is checked in the same transaction as the effect (<a href="#/topic/bsd-bb-transactions">Transactions</a> §9; consumer patterns: <a href="#/topic/be-event-driven">Event-Driven</a>).</p>
<table>
  <thead><tr><th>Hop</th><th>Delivery</th><th>Dedupe key, stored with the effect</th></tr></thead>
  <tbody>
    <tr><td>Client → our API</td><td>At-least-once (client retries)</td><td><code>(merchant_id, Idempotency-Key)</code> unique, in Txn 1</td></tr>
    <tr><td>Us → PSP</td><td>At-least-once (re-send only if no response arrived)</td><td>Our attempt id as the PSP's idempotency key, within its window; outcome found by fetching the object</td></tr>
    <tr><td>PSP → us (webhook)</td><td>At-least-once</td><td><code>(psp, event_id)</code> inbox PK, plus the guarded transition</td></tr>
    <tr><td>State change → ledger</td><td>Same transaction</td><td>None needed: the journal commits with the transition or not at all</td></tr>
    <tr><td>DB → Kafka</td><td>At-least-once (outbox relay or CDC can republish after a crash)</td><td>Event id = outbox row id</td></tr>
    <tr><td>Kafka → merchant webhook</td><td>At-least-once, retried with backoff</td><td>Merchant dedupes on our event id (documented contract)</td></tr>
    <tr><td>Kafka → internal consumers</td><td>At-least-once</td><td>Consumer writes <code>(event_id)</code> or <code>(partition, offset)</code> in the same DB transaction as its effect, and commits the Kafka offset only after</td></tr>
  </tbody>
</table>
<p>Two design choices keep the money path short. First, the ledger is posted <em>inside</em> the state-change transaction, not by a downstream consumer, so no crash window exists between "payment captured" and "ledger knows". Second, consumers read in <strong>commit order</strong>: CDC from the WAL, or one outbox relay per shard selecting unsent rows (several SKIP LOCKED workers can reorder one merchant's events), never "WHERE id &gt; last_seen" or by <code>created_at</code>, because ids and timestamps are fixed before commit and a late committer would be skipped forever. Outbound merchant webhooks get a <strong>queue per merchant</strong> (or per-merchant concurrency caps) so one merchant's endpoint timing out for 10 s can't hold thousands of sender slots for everyone else.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>Baseline (1×)</h3>
<p>100M payments/day, 5-10K/s peak, ~32 Postgres primaries with sync standbys, 64-256 logical shards, ~30-40 API boxes, Kafka with 64 partitions, daily reconciliation batch.</p>

<h3>10×: 1B payments/day, 50-100K/s peak</h3>
<p>Row writes become 0.5-1M/s at peak: 100-200 primaries at the ~5K plan before headroom, ~200-400 with it. What breaks, in order:</p>
<ol>
  <li><strong>Hot accounts first.</strong> A top merchant now captures 5-10K/s, far past one balance row (200-1,000/s) and one shard. Bucketing and salted shards from Deep dive 2 become mandatory, and payouts read K sub-accounts.</li>
  <li><strong>PSP limits.</strong> Little's law gives 50-100K open PSP calls at peak. PSPs rate-limit per account, so we need multiple PSP accounts/PSPs, a router that respects per-PSP budgets, and a sweeper whose status-query budget is reserved separately so recovery isn't starved by new traffic.</li>
  <li><strong>Per-row ledger writes.</strong> Option: batch postings. Fees and settlement journals are already aggregate; captures can be written as a batch of journals per transaction (group commit), moving each primary toward the ~20K ceiling.</li>
  <li><strong>Reconciliation window.</strong> ~200 GB/day of settlement lines: run per shard and continuously (match as report chunks arrive), not as one nightly join.</li>
  <li><strong>Resharding.</strong> Move logical shards between primaries: copy, catch up from WAL, brief write freeze, flip the routing table (<a href="#/topic/bsd-bb-partitioning">Partitioning</a>).</li>
</ol>

<h3>100×: 10B payments/day, 0.5-1M/s peak</h3>
<p>For perspective, Visa reports on the order of a few hundred billion transactions a year and UPI was around 20B a month in 2025, both well under 10B a day; this size means micro-payments, ad billing or telecom charging. Row writes would be 5-10M/s, ~1,000-2,000 primaries at the plan number, so the design changes shape:</p>
<ul>
  <li><strong>Aggregate before posting.</strong> Keep an immutable per-payment event log (append-only, cheap, on an LSM store or Kafka with long retention) and post net ledger journals per merchant per short window (e.g. per second). Invariants hold per journal; drill-down goes from journal to the event log.</li>
  <li><strong>A purpose-built ledger engine</strong> (TigerBeetle-style: fixed-size records, batched consensus, debits/credits as primitives) or distributed SQL (Spanner, CockroachDB) where cross-shard journals are needed often, accepting their commit latency.</li>
  <li><strong>Cells:</strong> independent stacks of shards + payment service + Kafka, each owning a set of merchants, so a bad deploy or a hot merchant hurts one cell.</li>
</ul>

<h3>Variant A: "Now it's a wallet with P2P transfers"</h3>
<p>Users hold balances and send to each other. Two changes. (1) <strong>Non-negative balances</strong> become a hard rule: the debit is <code>UPDATE account_balances SET balance_minor = balance_minor - $a WHERE account_id = $x AND balance_minor &gt;= $a</code>, and 0 rows means insufficient funds, in the same transaction as the journal. (2) Sender and receiver live on different shards, so a transfer is a two-step saga: shard A posts DR alice / CR transfers_out_clearing@A and an outbox row; a consumer on shard B posts DR transfers_in_clearing@B / CR bob, deduped by transfer id. Each journal balances locally; globally, the clearing accounts net to zero once both legs land. If B's leg fails (account frozen), a reversing journal on A compensates. Alert on any transfer whose clearing balance is older than the SLA.</p>

<h3>Variant B: "Now make it multi-region"</h3>
<p>Money is not multi-master: there is no correct merge for two regions that both spent the last $10. So each merchant/account has a <strong>home region</strong> that alone writes its shard, replicated synchronously in-region (RPO 0) and asynchronously cross-region for DR. Region failover is a deliberate promotion with a short write pause per shard; async lag means the last seconds may be missing, so the failed-over region marks in-flight payments UNKNOWN and the sweeper plus reconciliation repair them. Cross-region RPO 0 needs synchronous cross-region commits (tens of ms each, Spanner-style), usually reserved for the ledger. Data residency falls out of the same home-region mapping.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<h3>Failure modes</h3>
<ul>
  <li><strong>PSP outage or brown-out.</strong> With a 2 s timeout at 10K/s, up to ~20K calls are open. Circuit-break per PSP within seconds; new payments may go elsewhere, but a payment with an UNKNOWN attempt stays pinned to its PSP until resolved, or it can be charged on both.</li>
  <li><strong>Shard primary failover.</strong> With a sync standby nothing acknowledged is lost, but in-doubt client requests time out: their retries carry the same Idempotency-Key and find the committed row, or none, on the new primary.</li>
  <li><strong>Kafka down.</strong> The outbox absorbs it (~50-110 GB/hour across shards at peak); merchant webhooks lag, payments don't stop. Alert on outbox age.</li>
  <li><strong>Retry storm on recovery.</strong> The sweeper, client retries and webhook redeliveries all land at once when a PSP returns. Give the sweeper a fixed rate budget, with jittered backoff everywhere (<a href="#/topic/be-resilience">Resilience</a>).</li>
  <li><strong>A merchant's webhook endpoint is down for a day.</strong> Per-merchant queue grows; others are unaffected. Retry with backoff for a bounded period (e.g. days), then mark failed and let the merchant re-fetch by API.</li>
</ul>
<h3>Edge cases worth naming</h3>
<ul>
  <li><strong>Auth expiry:</strong> a manual-capture auth lapses after ~2-5 days (in person / merchant-initiated on Visa) to about a week for many online cards; capturing late fails or re-auths. A sweeper voids or alerts before expiry.</li>
  <li><strong>Partial capture then refunds:</strong> refunds ≤ captured − already refunded, checked with a guarded update on the payment row.</li>
  <li><strong>Chargeback after payout:</strong> the merchant's balance goes negative. Allowed by policy, recovered from future payouts or a reserve; the ledger must allow it for that account type.</li>
  <li><strong>Currency exponents and fee rounding:</strong> JPY has no minor unit, some currencies have three decimals; percentage fees produce fractions. Pick one rounding rule and allocate remainders so journals still balance to the unit.</li>
  <li><strong>Settlement day boundaries:</strong> the PSP's cut-off is in its own timezone; a payment at 23:59 may settle a day later than you expect. Reconcile on the PSP's settlement date, not your <code>created_at</code> date.</li>
  <li><strong>Same event, two paths:</strong> the webhook and the synchronous response report the same capture milliseconds apart. Only the guarded transition stops a double posting.</li>
</ul>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>Calling the PSP before writing anything.</strong> A crash after the charge leaves money taken and no record. Write intent first.</li>
  <li><strong>Marking FAILED on timeout</strong> and letting the user retry: the classic double charge.</li>
  <li><strong>A new idempotency key per retry</strong>, generated inside the retry loop instead of once per logical operation.</li>
  <li><strong>Idempotency keys in Redis</strong> with the payment in Postgres: a Redis loss or an eviction under memory pressure, or a crash between the two writes, lets a duplicate through. Keep the key in the same transaction as the effect.</li>
  <li><strong>Floats for money</strong>, or a balance column updated in place with no entries behind it: no audit trail and no way to find the drift.</li>
  <li><strong>Holding a DB transaction open across the PSP call:</strong> 10,000 in-flight calls become 10,000 open transactions and locked rows.</li>
  <li><strong>"Save, then publish to Kafka":</strong> a dual write. Use the outbox or CDC.</li>
  <li><strong>A consumer that commits its Kafka offset before its DB effect</strong> (auto-commit): a crash in between silently drops that event. Commit offsets after the effect, and dedupe.</li>
  <li><strong>Paging ledger rows by <code>created_at</code> or "id &gt; last_seen"</strong> for exports: late committers are skipped and the export drifts from the ledger.</li>
  <li><strong>Reconciliation that compares counts or daily totals only:</strong> one missing $100 and one extra $100 cancel out. Match per transaction.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: The PSP call timed out</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Your call to the PSP times out after 10 seconds. Did you charge the customer?</div><div class="qa-answer">I don't know, and the design must admit that. The PSP may have charged and its response got lost, or never received the request. I mark the attempt and the payment UNKNOWN, answer the client 202 "processing", and don't release the idempotency key as failed. Because the attempt row with its PSP idempotency key was committed before the call, I can later retrieve the PSP's object by that attempt id (sent as metadata/reference) and learn the truth. If the call died before any response, re-sending with key X is also safe: the PSP executes it once or replays the saved result.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Who resolves it, and how does it find the UNKNOWN payments if the process that made the call crashed?</div><div class="qa-answer">A recovery sweeper, independent of the request path. It doesn't rely on the crashed process remembering anything: it queries each shard for attempts with outcome UNKNOWN, or PENDING with <code>sent_at</code> older than ~1 minute (a crash mid-call leaves PENDING, not UNKNOWN), using <code>FOR UPDATE SKIP LOCKED</code> so several sweepers share the work. For each it queries the PSP, then applies the result with the same guarded transition the request path uses, so if a webhook got there first the sweeper's update matches 0 rows and does nothing.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The PSP has no object matching your attempt reference. Can you now retry with a new key?</div><div class="qa-answer">Not yet. "Not found" can mean the request never arrived, is still executing, or the PSP's search lags (search indexes are often eventually consistent). If our call failed before any response, re-send with the <em>same</em> key: if the original never executed, this one runs once; if it did, the PSP replays the saved response (or reports a conflict while it's in progress). If the original got a 5xx, a re-send just replays that 5xx (Stripe API v1), so keep fetching the object instead. The key lives only for the PSP's window (about 24 hours on Stripe API v1), so the sweeper must finish well inside it. After it, an unresolved attempt goes to a human queue and reconciliation; an automatic retry then could double charge.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Meanwhile the merchant's server retries POST /payments with the same Idempotency-Key. What do you return?</div><div class="qa-answer">The idempotency row exists and is still IN_PROGRESS (the payment is UNKNOWN), so I return the current state, 202 with status "processing", or 409 if the request is literally concurrent. I don't start a second attempt: the idempotency row points to the payment, and only the sweeper or a webhook moves it on. When it resolves, the stored response becomes the final one, so later retries get the definitive answer, and the merchant also gets a payment.succeeded or payment.failed webhook. If the body differs from the original, 422: key reuse is a client bug.</div></div>
<div class="qa-block"><div class="qa-question">L5 · The PSP degrades for 5 minutes at peak. How many unknowns, and how long to clear them?</div><div class="qa-answer">At 10K/s with ~1 s latency there are ~10,000 calls open when it starts (Little's law). If the breaker trips after 5-10 s of elevated errors, another 50-100K requests were sent in that window, so ~60-110K UNKNOWN payments. While it's open, new payments either fail fast or route to a second PSP; that's safe because they have no attempt at the first. Unknowns stay pinned to the first PSP. If its status API allows ~500-1,000 queries/s for us (an assumption to check in the contract), clearing 60-110K takes ~1-4 minutes after recovery, well inside the 24-hour key window. The sweeper needs its own rate budget so it doesn't compete with live traffic.</div></div>

<h3>Ladder 2: Keeping the ledger balanced</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you guarantee the ledger always balances?</div><div class="qa-answer">By making unbalanced writes impossible, then checking anyway. Money moves only through one posting function that writes a journal of entries with Σ debits = Σ credits per currency, in one local transaction together with the payment's state change. Entries are insert-only (no UPDATE/DELETE grant), so corrections are reversing journals. A deferred constraint trigger re-checks each journal's sums at commit, and the same transaction updates the cached balances. A continuous checker recomputes, per shard and at a snapshot, that the trial balance is zero and that each cached balance equals the sum of its entries.</div></div>
<div class="qa-block"><div class="qa-question">L2 · A capture touches the merchant, fee revenue and the PSP receivable. Fee revenue is one account for the whole company. How is that one local transaction?</div><div class="qa-answer">It isn't one account physically. House accounts are split into per-shard sub-accounts, <code>fee_revenue@17</code>, <code>psp_receivable:stripe@17</code>, so every journal created by a payment on shard 17 touches only shard-17 rows. Company-wide fee revenue is the sum of the sub-accounts, computed in reporting. This also removes a hot spot: one global fee row would take 5-10K updates/s at peak, 5-50× what one locked row can do (~200-1,000/s).</div></div>
<div class="qa-block"><div class="qa-question">L3 · One merchant does 10% of all volume. What breaks?</div><div class="qa-answer">Two things. Its balance row: each posting locks it until commit, ~1-5 ms with a sync standby, so a single row manages roughly 200-1,000 updates/s, and this merchant needs 500-1,000 captures/s at peak. And its shard: 10% of 50-100K is 5-10K row writes/s on one primary, past the ~5K plan. Fixes: split the balance into 16 buckets chosen by hash(payment_id) so contention drops 16×, and salt this merchant's shard key, <code>(merchant_id, hash(payment_id) mod K)</code>, so its payments spread over K shards, each with its own <code>merchant_payable:M@shard</code>. Its shard's <code>fee_revenue@s</code> and <code>psp_receivable@s</code> rows are just as hot, so bucket them too or keep no running balance for revenue. Buckets fix rows, not the shard; only salting moves the writes off one primary.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Now a payout must not exceed the merchant's available balance, which lives in 16 buckets on K shards. How?</div><div class="qa-answer">Pay out per shard. Each shard's payout job locks that shard's buckets for the merchant in bucket order (consistent order avoids deadlocks), sums them, and posts DR merchant_payable:M@shard / CR payout_clearing@shard for the available amount, all in one transaction. The payout file to the bank aggregates the K results by merchant. Locking 16 rows is fine because payouts happen daily, not per payment. The non-negative rule is a business constraint checked there. Refunds and chargebacks can still push a merchant negative, and that's policy (recover from future payouts or a reserve), not a ledger error.</div></div>
<div class="qa-block"><div class="qa-question">L5 · A split payment moves money from merchant A (shard 3) to merchant B (shard 9). Why not 2PC, and how do you prove nothing was lost?</div><div class="qa-answer">2PC blocks: if the coordinator dies after "prepare", both shards hold locks on hot balance rows until it recovers. Instead a saga: shard 3 posts DR payable:A / CR interbank_out@3 plus an outbox row; a deduped consumer posts DR interbank_in@9 / CR payable:B on shard 9, keyed by transfer id. Each journal balances locally, so the books always balance. The proof is the clearing accounts: Σ out@all minus Σ in@all equals the transfers still in flight, and each transfer appears in exactly one of "both legs posted" or "one leg posted, younger than SLA". An age report on the clearing accounts pages on anything older.</div></div>

<h3>Ladder 3: Webhooks and reconciliation</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Walk me through handling a PSP webhook.</div><div class="qa-answer">Verify the HMAC signature and the timestamp tolerance (reject forgeries and replays), insert the raw event into <code>psp_event_inbox</code> keyed by (psp, event_id), return 2xx. Nothing else happens in the HTTP handler, so it is fast and never times out into a PSP retry storm. A worker then processes unprocessed inbox rows: it maps the event to our payment via the attempt id we put in metadata, applies a guarded state transition plus ledger and outbox, and sets <code>processed_at</code>, all in one transaction. A duplicate delivery conflicts on the primary key and is acked without work.</div></div>
<div class="qa-block"><div class="qa-question">L2 · The "succeeded" webhook arrives before your own synchronous call returns. What happens?</div><div class="qa-answer">It works because intent was committed first. The attempt row with our attempt id exists before the call is sent, so the webhook worker finds it, moves the payment PROCESSING → CAPTURED and posts the journal. A moment later the request thread gets the PSP's response and runs the same guarded UPDATE <code>WHERE status IN ('PROCESSING','UNKNOWN')</code>: 0 rows. It reads the current state and returns it to the client. Same outcome, one journal, whichever path wins. If I wrote the attempt row only after the response, the webhook would find nothing and be parked or dropped.</div></div>
<div class="qa-block"><div class="qa-question">L3 · A refund.succeeded event arrives before the capture event. Now what?</div><div class="qa-answer">The guarded transition refuses it: refunding requires CAPTURED. Two options. Park it and retry with backoff, since the capture event is usually close behind. Or, better, treat the webhook as a hint and fetch the authoritative objects from the PSP API (the payment and its refunds), then apply the transitions in their natural order. Either way I never assume delivery order matches event order: PSPs generally don't guarantee it, and their retries reorder things further.</div></div>
<div class="qa-block"><div class="qa-question">L4 · The PSP's webhook delivery breaks for 6 hours and nobody notices. What's the damage?</div><div class="qa-answer">Small, if webhooks aren't load-bearing. Cards mostly resolve from the synchronous response, and the sweeper polls any non-terminal payment older than N minutes, so async methods still progress. What we'd miss is events only the webhook carries promptly: disputes, late async failures, refunds started in the PSP dashboard. Those arrive when the PSP redelivers (Stripe retries for up to about 3 days) and in the next settlement file. Detection: alert when webhook volume from a PSP drops far below its usual ratio to our call volume.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Reconciliation shows a capture in the PSP's settlement file for a payment we have as FAILED. What do you do, automatically and at scale?</div><div class="qa-answer">Classify it: "PSP captured, we say FAILED" is a known break type, and the usual cause is a timeout handled as failure. Automatic part: fetch the PSP object to confirm; post a correcting journal (DR psp_receivable / CR merchant_payable and fee) so our books match reality; then apply the business rule, which is usually an automatic refund if the order was already cancelled,, plus an event to the merchant. Until classified, the money sits in a suspense account. At scale, break rate per type is a metric: one a day is noise, a hundred is a bug, and this type points at the timeout path.</div></div>

<h3>Ladder 4: Exactly-once</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Can you guarantee a customer is charged exactly once?</div><div class="qa-answer">I can guarantee the effect, not the delivery. Every hop retries, so every hop is at-least-once: client to us, us to the PSP, PSP webhooks to us, our events to consumers. Each effect is made idempotent by a key checked atomically with it: the client's Idempotency-Key in the payment's transaction, our attempt id as the PSP's key, the event id in our inbox, guarded state transitions. The one gap no key closes is a PSP that loses its own idempotency record, or a retry after its window; reconciliation is the backstop for that.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Your "payment captured" event goes to Kafka. How do you avoid publishing events for payments that rolled back, or losing events for payments that committed?</div><div class="qa-answer">Outbox: the event row is inserted in the same transaction as the capture, so it exists if and only if the capture committed. A relay publishes it: either CDC reading the WAL (Debezium), or one poller per shard selecting unsent rows (parallel <code>SKIP LOCKED</code> workers could reorder a merchant's events). Both can publish and then crash before recording progress, so they republish: at-least-once, and the event id is the outbox row id so consumers can dedupe. Never "save, then send" from application code; that's the dual write the outbox removes.</div></div>
<div class="qa-block"><div class="qa-question">L3 · A consumer that updates merchant analytics crashes after writing to its DB but before committing the Kafka offset. What happens?</div><div class="qa-answer">It restarts from the last committed offset and sees the event again. If it dedupes, nothing breaks: it writes <code>event_id</code> (or partition + offset) into a processed table in the same DB transaction as its update, and on redelivery the insert conflicts and it skips. The opposite order, committing the offset first, is worse: a crash then loses the event. Kafka's transactions don't fix this, because they make consume-produce atomic only within Kafka; a Postgres write in the middle isn't part of them.</div></div>
<div class="qa-block"><div class="qa-question">L4 · How long do you keep those dedupe keys?</div><div class="qa-answer">At least as long as anything can redeliver. Kafka retention is 7 days; a DLQ replay tool that re-drives month-old messages would double-apply them past any shorter window, so cap DLQ replay at the dedupe window or rely on the versioned upsert below. At ~3 events per payment, 7 days is ~2 × 10⁹ keys; at ~50 B each that's ~100 GB across the consumer's DB, fine on disk, expired by batched deletes. Better still, make the effect naturally idempotent, like an upsert keyed by payment id with a version check that ignores older versions. Then retention stops mattering.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Finance's ledger export pages rows with "WHERE id &gt; last_seen" every minute, and its totals drift from the ledger by a few payments a day. Why?</div><div class="qa-answer">ids (and <code>created_at</code>) are assigned when a row is inserted, not when its transaction commits. Transaction T1 takes entry id 1041, T2 takes 1042 and commits first; the export reads up to 1042 and moves its cursor past 1041, which commits a millisecond later and is never read. A few a day matches long or retried transactions at peak. Fix: export via CDC in WAL/LSN order, or have the poller re-scan a lag window behind its cursor and dedupe, or assign a per-shard posting sequence under a lock at commit. Then prove it with the reconciliation: export totals vs ledger trial balance per shard per day.</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">1. Why not wrap the PSP call and the DB write in one distributed transaction?</div><div class="qa-answer">The PSP doesn't take part in our transaction protocol: there's no prepare/commit on a card charge, only an API call that may or may not have happened. So the PSP call is the pivot of a small saga: commit intent, call with an idempotency key, commit outcome, and recover unknowns by asking. Refund is the compensation if a later step fails.</div></div>
<div class="qa-block"><div class="qa-question">2. Why Postgres for the ledger and not Cassandra or DynamoDB?</div><div class="qa-answer">The core invariant is multi-row: a journal's entries and balance updates must commit together, with constraints and guarded updates. A relational DB gives that per shard with ACID transactions, unique constraints for idempotency, and deferred constraint triggers. A Dynamo-style store would need its transaction API for each journal (DynamoDB TransactWriteItems: up to 100 items / 4 MB, at 2× write capacity) and loses ad-hoc SQL for reconciliation. Use LSM/append stores for the event log and archives, where writes are single-row (<a href="#/topic/bsd-bb-storage">Storage Engines</a>).</div></div>
<div class="qa-block"><div class="qa-question">3. Authorize vs capture: why two steps, and what can go wrong?</div><div class="qa-answer">Authorization reserves funds on the card; capture actually moves them. Merchants that ship later (or adjust amounts, like tips or hotels) authorize at checkout and capture when they fulfil. In the ledger, authorization usually posts nothing (or only a memo), because no money moved; capture posts the journal. Risks: an auth lapses after ~2-5 days (in person / merchant-initiated on Visa) to about a week, so a sweeper voids or alerts first; capturing more than authorized is rejected; forgetting to void leaves a hold on the customer's card.</div></div>
<div class="qa-block"><div class="qa-question">4. How do you model refunds and chargebacks?</div><div class="qa-answer">Both are new journals, never edits. A refund is a payment-like flow with its own idempotency key, attempt row and guarded check (refund ≤ captured − refunded), posting DR merchant_payable / CR psp_receivable. A chargeback is started by the bank via the PSP (webhook + report): post the disputed amount and fee against the merchant, possibly making the balance negative, and open a dispute record with deadlines for evidence. If the merchant wins, a reversing journal returns the funds.</div></div>
<div class="qa-block"><div class="qa-question">5. How do you route between two PSPs and fail over safely?</div><div class="qa-answer">A router picks a PSP per payment by cost, method, country and health. Failover is safe only for payments with no attempt at the failing PSP. A payment whose attempt there is UNKNOWN can't be retried elsewhere until resolved, because the first charge may have gone through. In practice: the breaker opens, new payments go to PSP B, unknowns stay with A and the sweeper resolves them when A recovers. If one must move, first void or refund at A, and only after confirmation try B.</div></div>
<div class="qa-block"><div class="qa-question">6. How do you keep card data out of your systems?</div><div class="qa-answer">The checkout uses the PSP's hosted fields or SDK, so the card number goes straight from the browser or app to the PSP, which returns a token. We store and send only tokens, which keeps most of our stack out of PCI DSS scope. If we must store PANs (say, to route between PSPs ourselves), they go into a separate minimal vault with its own network boundary and HSM/KMS keys; everything else still handles tokens.</div></div>
<div class="qa-block"><div class="qa-question">7. The user wants their data deleted (GDPR), but you keep payments for 7-10 years. How?</div><div class="qa-answer">Financial records are kept under a legal-obligation basis, so the ledger and amounts stay. What we can do is separate identity from money: personal data (name, email, address) lives in a profile store referenced by id, which we erase or pseudonymize; ledger rows hold only ids and amounts. Deleting the profile makes old records non-identifying without rewriting immutable history.</div></div>
<div class="qa-block"><div class="qa-question">8. How do you test that money is correct?</div><div class="qa-answer">Property tests on the posting function (any sequence of operations keeps every invariant); fault injection in staging, killing the service between Txn 1, the PSP call and Txn 2, with PSP sandboxes set to time out or send duplicate and reordered webhooks; then assert the invariants and that reconciliation is clean. In production, the continuous trial-balance checker and daily reconciliation are the test.</div></div>
<div class="qa-block"><div class="qa-question">9. Floats, rounding and currencies: what's the rule?</div><div class="qa-answer">Integer minor units plus an ISO currency code, with the exponent from a currency table (USD 2, JPY 0, some 3). Never floats. Fees are computed with one documented rounding rule, and remainders are allocated (for example, the last split takes the residue) so a journal still balances to the unit. FX conversions record rate, source and both amounts, and go through FX clearing accounts so each currency balances on its own.</div></div>
<div class="qa-block"><div class="qa-question">10. FDE scenario: a merchant says "some customers were charged but our orders show failed". Walk me through it.</div><div class="qa-answer">First, scope it: which payment ids, time window, PSP and method; is it one merchant or many? Pull our status and attempt outcomes, and fetch the PSP's objects by our attempt references. The likely shape is our FAILED (or the merchant's own timeout) vs the PSP's CAPTURED: a timeout treated as failure, by us or by an integration giving up before our 202. Check for a PSP latency spike in that window, and whether the merchant retries with a new Idempotency-Key (which also creates duplicate charges). The reconciliation report should already list this break type; if not, reconciliation has a gap. Fix forward: correcting journals, then refunds or fulfilment per the merchant's choice; make our timeout path write UNKNOWN, check the sweeper runs inside the PSP's key window, tell the merchant to reuse keys and trust payment.succeeded over their own timeout, and alert on that break type.</div></div>
` },

  ]
});
