window.PREP_SITE.registerTopic({
  id: "bsd-case-chat",
  module: 'backend-sd',
  title: "Chat (WhatsApp / Slack)",
  estimatedReadTime: "55 min",
  tags: ["system-design","case","chat","whatsapp","slack","websockets","delivery-guarantees","ordering","presence","multi-device","sequencer","cassandra","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Designing a chat app like WhatsApp is mostly about keeping millions of <strong>long-lived connections</strong> open and getting every message to every device, in order, exactly once on screen. Users connect to a gateway tier over sockets. Each message gets a sequence number per conversation, is stored durably, and is pushed to recipients, or waits for them if they are offline.</p>
  <p class="interview-say-why"><span>Why it matters</span> It's the standard question for real-time systems, because it forces you to talk about ordering, delivery guarantees and offline sync.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how messages stay in order and avoid duplicates, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>A socket gateway tier sized by connections (~3 × 10⁸ device sockets from 100-200M online users, ~3,000 boxes at a planning 100K each), a per-conversation sequencer that gives every message a dense <code>seq</code> so all members see one order, a durable per-conversation log plus a per-user inbox of pointers so any device can resync from a cursor, and at-least-once delivery made "exactly once on screen" by a client-generated message id.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Connections are the binding constraint, not QPS.</strong> 1M msg/s average is easy to absorb; holding ~3 × 10⁸ long-lived TLS sockets is not. That is why there is a dedicated gateway tier and an in-memory <em>session registry</em> (device → gateway, ~30 GB).</li>
    <li><strong>Ask "do we keep history on the server?" first.</strong> Store-and-forward (delete on delivery) is a ~2 TB working set; full history is ~7 PB/yr raw, ~22 PB/yr with 3 copies. A ~10,000× difference after a year.</li>
    <li><strong>Order = a server-assigned, dense per-conversation <code>seq</code></strong>, from a single writer per conversation (the leader of a replicated sequencer shard). Never order by timestamps from different machines.</li>
    <li><strong>Delivery is an ack chain:</strong> sender → server ack only after the durable commit (one tick), device ack moves the delivery cursor (two ticks), read is a cursor too ("read up to seq N"), not per-message rows.</li>
    <li><strong>Dedupe key = <code>client_msg_id</code></strong>, a UUID generated on the device before the first send. Retries return the same <code>seq</code>. Clients dedupe incoming by <code>(conv_id, seq)</code>.</li>
    <li><strong>Sync = cursor, not "push and pray".</strong> Each device keeps one inbox cursor; reconnect = "give me inbox entries after N", then fetch the bodies. A dense seq lets a client <em>detect</em> a gap and fill it.</li>
    <li><strong>Presence is the hidden QPS monster:</strong> heartbeats from ~3 × 10⁸ sockets are 5-10M/s. Keep heartbeats at the gateway, write presence only on state <em>transitions</em>, and push it only to people looking at that chat right now.</li>
    <li><strong>Big groups change the fan-out:</strong> push pointers into each member's inbox for normal groups (WhatsApp caps groups at 1,024 since late 2022); switch to fan-out on read for huge Slack-style channels.</li>
    <li><strong>Media never goes through the chat path:</strong> presigned upload to object storage, the message carries a reference. Media bytes are ~50× text bytes.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing "client → WebSocket server → Kafka → DB" and calling ordering solved because "Kafka is ordered". Kafka orders a <em>partition</em>, not a conversation, offsets are gappy so a client can't spot a missing message, and nothing in that picture says what happens when the recipient's socket dies after the bytes were written but before the device acked them. The interviewer will walk you down exactly that path.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Before QPS I'll count sockets: 10-20% of a billion DAU online is 100-200 million users, and with ~1.5 devices each that is ~3 × 10⁸ sockets, which at a planning 100K per box is ~3,000 gateway servers. That, not the 1M messages a second, shapes the architecture."</div>
  <div class="revision-say">"Each conversation has exactly one sequencer at a time, the leader of a Raft-replicated shard, so its seq is dense and every member sees the same order. Only if a single conversation outgrows one leader, like a live-event channel, do I relax to per-sender order."</div>
  <div class="revision-say">"Delivery is at-least-once with a client-generated message id. The server acks the sender only after the message is durable, devices ack a cursor, and on reconnect a device asks for everything after its cursor, so a lost push is a delay, not a lost message."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Functional requirements</h3>
<ul>
  <li><strong>1:1 and group messaging</strong> (text, with media as attachments by reference).</li>
  <li><strong>Delivery states:</strong> sent (server has it), delivered (a recipient device has it), read.</li>
  <li><strong>Offline delivery:</strong> messages to an offline user wait and arrive when they come back; a push notification wakes the device.</li>
  <li><strong>Multi-device:</strong> phone, desktop and web all see the same conversations, the same order, the same read state.</li>
  <li><strong>Presence:</strong> online / last seen, and "typing…".</li>
  <li><strong>History:</strong> scroll back in a conversation (how far is a product decision, see below).</li>
  <li>Out of scope unless asked: voice/video calls, stories, payments, bots. End-to-end encryption is a <em>variant</em> (it changes several decisions; see Examples).</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Never lose an acknowledged message.</strong> Once the sender sees one tick, the message survives any single machine or AZ failure.</li>
  <li><strong>No visible duplicates</strong> despite retries, and <strong>the same order for every member and device</strong> in a conversation.</li>
  <li><strong>Low latency:</strong> send-to-deliver p99 well under a second when both sides are online in the same region (a typical target is a few hundred ms).</li>
  <li><strong>High availability</strong> for sending: a regional dependency hiccup should delay delivery, not reject sends.</li>
  <li><strong>Mobile reality:</strong> flaky networks, sockets killed when the app is backgrounded (iOS especially), batteries that punish chatty heartbeats.</li>
</ul>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Do we keep message history on the server?</td><td>No (WhatsApp-style store-and-forward) vs yes (Slack / Messenger / Telegram)</td><td>Storage swings ~10,000× after a year (2 TB working set vs ~22 PB/yr with replicas). "No" means a queue per device and delete on ack; "yes" means a partitioned log with hot and cold tiers, plus search.</td></tr>
    <tr><td>How big can a group get?</td><td>~1K (WhatsApp: 1,024 since late 2022) vs 100K+ (Slack/Discord channels)</td><td>Up to ~1K: fan-out on write (a pointer into every member's inbox). 100K+: fan-out on read, presence and typing switched off or summarised, receipts aggregated.</td></tr>
    <tr><td>Is it end-to-end encrypted?</td><td>Yes</td><td>The server stores ciphertext only: no server-side search, no server-side link previews, the sender encrypts once <em>per recipient device</em>, and history sync between a user's devices goes device-to-device.</td></tr>
    <tr><td>How many devices per user, and must new devices see old history?</td><td>One phone (classic WhatsApp) vs many, with history</td><td>Many devices means per-device delivery cursors and a per-user inbox; "history on new device" needs server history or a device-to-device transfer.</td></tr>
    <tr><td>What ordering do users need?</td><td>Same order for everyone in a chat</td><td>Per-conversation sequencer. Global order across chats is never needed; don't pay for it.</td></tr>
    <tr><td>Edits, deletes, reactions, threads?</td><td>Yes</td><td>Model them as new events in the same conversation log that reference a target seq, so they are ordered and synced by the same machinery.</td></tr>
    <tr><td>Global user base?</td><td>Yes</td><td>Users homed in a region; a conversation has a home region where its sequencer lives; cross-region hop for members elsewhere (see Examples).</td></tr>
    <tr><td>Compliance: retention, legal hold, export?</td><td>Enterprise (Slack)</td><td>Server-side history is mandatory, retention policies per workspace, deletes become tombstones plus audited purges, and E2E is usually off.</td></tr>
  </tbody>
</table>

<div class="callout insight"><p>This case is two products wearing one name. <strong>WhatsApp</strong> optimises for delivery to devices (the server is a relay, history lives on phones). <strong>Slack</strong> optimises for a shared, searchable record (the server is the system of record). Say which one you are designing in the first two minutes; this page designs the history-keeping version and shows where store-and-forward differs.</p></div>

<h3>Why this is hard</h3>
<ol>
  <li><strong>Long-lived connections.</strong> Hundreds of millions of stateful sockets, each pinned to one box. Every deploy, crash or AZ loss turns into a reconnect storm.</li>
  <li><strong>Two-sided acknowledgements over unreliable links.</strong> Any hop can fail after doing its work but before reporting it, so every hop must be retryable and every retry must be harmless.</li>
  <li><strong>Agreement on order</strong> between many senders, many devices and a server that is itself many machines.</li>
  <li><strong>State that is everywhere:</strong> presence, typing and read state are tiny, very frequent, and fan out to many viewers.</li>
</ol>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Estimation</h3>
<p>Same assumptions as Drill 2 in <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: <strong>1B DAU, 100B messages/day</strong> (the order of magnitude WhatsApp publicly cited around 2020), <strong>~200 B</strong> per stored text message, <strong>10-20% of DAU online at peak</strong>, 5% of messages carrying ~200 KB of media. Added here: ~3 recipient users per message on average (most chats are 1:1, groups pull it up), ~1.5 active devices per user.</p>
<div class="diagram"><pre>
Sends:        10^11/day ÷ 10^5 s   = 1M msg/s avg  → ~3M/s peak
              (assumed: a per-time-zone midnight spike on New Year's
              Eve, minutes long, maybe 5-10× that; known datum: NYE
              2019 was ~100B messages in the day, ~1.5× a normal day)
Inbox writes: 1M × ~3 recipients   = 3M/s avg      → ~9M/s peak
Device pushes: 3M × ~1.5 devices   ≈ 5M/s avg      → ~15M/s peak
Online users: 10^9 × 10-20%        = 1-2 × 10^8   (as in Drill 2)
Sockets:      × ~1.5 devices       ≈ 1.5-3 × 10^8 → plan 3 × 10^8
Gateways:     3 × 10^8 ÷ ~10^5/box ≈ 3,000 boxes  (~300-600 if tuned
              to 0.5-1M per box). Drill 2's ~2,000 counts one socket
              per online user; per device it is ~1.5× that.
Per gateway:  15M pushes/s ÷ 3,000 ≈ 5K msg/s  (CPU is not the limit)
Heartbeats:   3 × 10^8 ÷ 30-60 s   ≈ 5-10M/s fleet-wide (above sends)
Registry:     3 × 10^8 devices × ~100 B ≈ 30 GB in memory (Drill 2's
              20 GB is per user)
              lookups ≈ device pushes ≈ 15M/s peak ÷ 100K per Redis
              ≈ 150 instances, sized by ops, not by memory
Text in:      1M/s × 200 B = 200 MB/s (≈ 1.6 Gbps) avg
Text out:     × ~5 deliveries ≈ 1 GB/s (≈ 8 Gbps) + framing and TLS
Media:        5 × 10^4/s × 200 KB = 10 GB/s (≈ 80 Gbps) in, more out
History:      10^11 × 200 B = 20 TB/day → ~7 PB/yr → × 3 ≈ 22 PB/yr
Hot tier:     30 days × 20 TB × 3 copies ≈ 1.8 PB → ~450-900 nodes
              at 2-4 TB usable each
Write load:   3M/s peak × RF 3 = 9M replica writes/s
              ÷ ~10-50K per node ≈ 180-900 nodes
Inbox load:   9M/s peak × RF 3 = 27M replica writes/s
              ÷ ~10-50K per node ≈ 540-2,700 nodes (bigger than the
              message store!) → RF 2 + per-user batching (2-3× fewer
              ops) ≈ 6-9M/s ≈ 120-900 nodes
Sequencer:    3M/s ÷ ~20-50K per Raft group ≈ 60-150 groups (assumed)
Tail cache:   last hour = 3.6 × 10^9 msgs × 200 B ≈ 720 GB
Store-and-forward instead: ~10% undelivered for ~1 day ≈ 2 TB
</pre></div>

<h3>What each number decides</h3>
<table>
  <thead><tr><th>Number</th><th>Decision it forces</th></tr></thead>
  <tbody>
    <tr><td>~3 × 10⁸ concurrent sockets</td><td>A separate <strong>gateway tier</strong> that only terminates TLS, holds sockets and forwards frames. It is sized by connections and memory (100K sockets × ~10-50 KB ≈ 1-5 GB per box), deployed and scaled independently of chat logic, and drained slowly on deploys.</td></tr>
    <tr><td>~5K msg/s per gateway</td><td>Gateways are stateless apart from their sockets: no business logic, no DB calls in the frame path. Message handling lives in a stateless chat service behind them.</td></tr>
    <tr><td>15M registry lookups/s at peak</td><td>The registry is sized by <em>operations</em>: shard it (~150 Redis instances plus replicas), batch lookups per fan-out (one MGET for a whole group), and cache "device → gateway" in the router with invalidation on reconnect.</td></tr>
    <tr><td>5-10M heartbeats/s</td><td>Heartbeats terminate at the gateway and are <strong>never</strong> written to a store. Presence is written only on online and offline transitions (~0.6M/s average, ~2M/s peak).</td></tr>
    <tr><td>3M sends/s peak</td><td>Sequencing is sharded. Per Raft group I assume ~20-50K batched appends/s: <em>my planning assumption, not on the estimation sheet</em>; etcd-class Raft groups benchmark in the tens of K writes/s, and batching raises it at the cost of latency. That gives ~60-150 groups minimum; run ~1,000 so each failover pauses only ~0.1% of conversations.</td></tr>
    <tr><td>9M inbox writes/s at peak, ~30-50 B each</td><td>Inbox entries are pointers, not message copies. Bytes are small (~400 MB/s) but operations are many: at RF 3 that is 27M replica writes/s, ~540-2,700 LSM nodes, larger than the message store. So the inbox is a <strong>separate cluster</strong>, sharded by user, with RF 2 (or an in-memory tier in front of an LSM) because every inbox can be rebuilt from the conversation log, and with per-user batching (a burst of group messages to one user becomes one write).</td></tr>
    <tr><td>~22 PB/yr if all history is kept</td><td>Wide-column LSM store (Cassandra/ScyllaDB) for the <strong>hot 30 days</strong> only; older months compacted into compressed per-conversation blobs in object storage. Write load and hot storage both point at "several hundred nodes" for the message store; the inbox cluster, after RF 2 and batching, is of the same order.</td></tr>
    <tr><td>~720 GB for the last hour</td><td>A tail cache (Redis, a few dozen nodes with replicas) serves reconnect sync, which almost always wants only the last minutes to hours. The store is only hit for scroll-back.</td></tr>
    <tr><td>80 Gbps of media vs ~8 Gbps of text</td><td>Media is uploaded straight to object storage with a presigned URL and served by a CDN. The chat path carries a reference only.</td></tr>
  </tbody>
</table>

<div class="callout warn"><p><strong>Don't size the chat tier by QPS alone.</strong> 3M sends/s spread over a stateless service is a few hundred app servers, which is unremarkable. The two numbers that drive the architecture are the <strong>socket count</strong> (gateway tier, registry, reconnect storms) and the <strong>history retention</strong> (storage tiering). Say both out loud.</p></div>

<h3>API</h3>
<p>One long-lived bidirectional connection per device for real-time traffic (WebSocket, or an MQTT-style binary protocol on mobile; see <a href="#/topic/api-websockets">WebSockets</a> and <a href="#/topic/be-mqtt">MQTT</a>), plus plain HTTPS for bulk and cold paths.</p>
<pre><code class="language-text">Socket frames (client → server)
  SEND      {client_msg_id, conv_id, body | ciphertext, media_ref?, reply_to_seq?}
  ACK       {conv_id, up_to_seq}            // "delivered up to here" (per device)
  READ      {conv_id, up_to_seq}            // read cursor, synced to my other devices
  SYNC      {inbox_cursor}                  // on every (re)connect
  TYPING    {conv_id, on|off}               // ephemeral, never stored
  SUB_PRES  {user_ids[]}                    // only for the chat on screen

Socket frames (server → client)
  SENT      {client_msg_id, conv_id, seq, server_ts}    // one tick
  MSG       {conv_id, seq, sender, device, body, ...}
  RECEIPT   {conv_id, user_id, delivered_up_to, read_up_to}
  INBOX     {entries: [(inbox_seq, conv_id, seq)], next_cursor}
  PRESENCE  {user_id, online | last_seen}

HTTPS
  POST /v1/media                     → presigned upload URL + media_ref
  GET  /v1/conversations/{id}/messages?before_seq=&amp;limit=50   // scroll-back
  POST /v1/conversations             // create group, add/remove members
  POST /v1/devices                   // register device, push token, keys</code></pre>
<p><strong>Why <code>client_msg_id</code> is generated on the device:</strong> it is created before the first attempt and reused on every retry, so the server can recognise a retry even when its first <code>SENT</code> was lost. A server-generated id cannot do that.</p>

<h3>Data model</h3>
<pre><code class="language-text">messages            -- wide-column, hot 30 days, then archived
  PRIMARY KEY ((conv_id, bucket), seq)  CLUSTERING ORDER BY (seq DESC)
  msg_id, sender_id, sender_device, client_msg_id, kind (text|media|edit|
  delete|reaction|member_change), body_or_ciphertext, media_ref,
  target_seq (for edit/delete/reaction), server_ts
  bucket = seq / 10,000 (or a time window) so no partition grows forever

conversations       -- small, strongly consistent (Postgres or the sequencer)
  conv_id PK, type (dm|group|channel), head_seq, member_count,
  fanout_mode (write|read), home_region, created_at

members             -- per conversation, and the reverse index per user
  (conv_id, user_id) → role, joined_seq, left_seq
  (user_id, conv_id) → last_read_seq, muted, pinned

inbox               -- per-user pointer log, TTL ~30 days, own cluster
  PRIMARY KEY ((user_id), inbox_seq)
  conv_id, seq, kind                     -- ~30-50 B per entry
  single writer per user (inbox shard owned by user hash): inbox_seq is
  a per-user counter committed together with the entry; idempotent on
  (user, conv, seq)

devices
  (user_id, device_id) → inbox_cursor, push_token, platform, last_seen,
  identity_key (if E2E)

registry  (Redis, TTL refreshed by the gateway)
  device_id → gateway_id, conn_epoch

presence  (Redis)
  user_id → online | last_seen_ts</code></pre>
<p>Why these shapes: "latest 50 messages of a chat" is one sorted slice of one partition (<a href="#/topic/bsd-bb-storage">Storage Engines</a>, <a href="#/topic/bsd-bb-partitioning">Partitioning</a>); the bucket stops a busy group from becoming one unbounded partition; <code>seq</code> as the clustering key makes ordering and gap detection the same thing. Membership changes are <em>also</em> messages in the log (<code>member_change</code>), so "Alice was removed" is ordered relative to the messages around it. Read state is a <strong>cursor per member</strong>, never a row per message per member.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
 Phone / Desktop / Web
   │  TLS socket (WebSocket or MQTT-style)     HTTPS: media, history
   ▼                                            │
 ┌──────────────────────┐  L4 LB, any gateway   ▼
 │  Gateway tier        │  (~3,000 boxes)    ┌──────────┐   ┌──────┐
 │  sockets, heartbeats │                    │ Media API│──▶│ S3 / │
 └───┬───────────▲──────┘                    └──────────┘   │ CDN  │
     │ frames    │ push to device                           └──────┘
     ▼           │
 ┌──────────────────────┐  device → gateway  ┌──────────────────┐
 │  Chat service        │◀──────────────────▶│ Session registry │
 │  (stateless)         │                    │ (Redis, sharded) │
 └───┬───────────┬──────┘                    └──────────────────┘
     │ append    │ fan-out (pointers)
     ▼           ▼
 ┌──────────────────┐   ┌──────────────┐     ┌──────────────────┐
 │ Sequencer shards │   │ Inbox store  │     │ Presence (Redis) │
 │ Raft group per   │   │ per user,TTL │     │ transitions only │
 │ conv-id range    │   └──────────────┘     └──────────────────┘
 └───┬──────────────┘
     │ committed (conv, seq, msg)
     ▼
 ┌──────────────────┐   ┌──────────────┐     ┌──────────────────┐
 │ Message store    │   │ Tail cache   │     │ Event stream     │
 │ Cassandra/Scylla │   │ last ~1 h    │     │ push, search,    │
 │ hot 30 d → S3    │   └──────────────┘     │ analytics        │
 └──────────────────┘                        └────────┬─────────┘
                                                      ▼
                                              APNs / FCM pushes
</pre></div>
<p><strong>Happy path for one message.</strong> (1) Alice's phone sends <code>SEND{client_msg_id}</code> to its gateway. (2) The chat service routes it to the sequencer shard that owns the conversation. (3) The shard leader checks the dedupe map and commits the message to a majority of its replicas; the state machine assigns <code>seq = head + 1</code> as it applies the entry. (4) Only now does Alice get <code>SENT{seq}</code> (one tick). (5) A fan-out worker, reading the shard's committed log in order, writes the message to the store and tail cache and appends an inbox pointer for each member. (6) For each member device, the router looks up the registry and pushes <code>MSG</code> through that device's gateway; offline devices get an APNs/FCM push instead. (7) Bob's device acks; Alice sees two ticks.</p>
<p>Steps 5-7 are asynchronous after the commit, and step 5 must not be fire-and-forget: <code>SYNC</code> reads the inbox, so a pointer that was never written is a message Bob doesn't see until a full resync. So fan-out is a <strong>durable consumer of the committed sequencer log</strong> (the outbox / CDC pattern, <a href="#/topic/bsd-bb-transactions">Transactions, Time &amp; IDs</a>):</p>
<ul>
  <li>Each sequencer shard keeps a <strong>fan-out checkpoint</strong>, the log index up to which every inbox and store write is acknowledged, advanced only after those writes succeed.</li>
  <li>A crashed or replaced worker <strong>replays from the checkpoint</strong>. Some writes happen twice.</li>
  <li>Inbox writes are <strong>idempotent, keyed by (user, conv, seq)</strong>: the inbox writer remembers the highest seq it has appended per (user, conv) (fan-out of one conversation is in seq order), so a replayed entry is dropped instead of getting a new inbox_seq.</li>
</ul>
<p>Socket pushes (step 6) need no checkpoint: if one is lost, the next <code>SYNC</code> finds the pointer.</p>

<h3>Deep dive 1: Delivery guarantees, the ack chain</h3>
<p>"Never lose a message" and "never show a duplicate" pull in opposite directions over a network that can drop any packet. The answer is at-least-once on every hop, with idempotency at each receiver (exactly-once <em>effect</em>, as in <a href="#/topic/bsd-bb-transactions">Transactions, Time &amp; IDs</a>).</p>
<div class="diagram"><pre>
 Sender device        Server                         Recipient device
 ─────────────        ──────                         ────────────────
 store locally,
 status = pending
 SEND(cid=u1) ───────▶ dedupe(conv,u1)? new:
                       seq=42, commit to majority
 ◀─────────── SENT(42)                               (one tick)
 (lost? retry with                MSG(conv,42) ──────▶ upsert by (conv,42)
  the same cid=u1;                                    render
  server answers 42)  ◀──────────────── ACK(conv, up_to=42)
                       delivered cursor[dev]=42
 ◀──── RECEIPT(delivered_up_to=42)                    (two ticks)
                       ◀──────────────── READ(conv, up_to=42)
 ◀──── RECEIPT(read_up_to=42)                         (blue ticks)
</pre></div>
<ul>
  <li><strong>Hop 1, sender to server.</strong> The phone writes the message to its local DB as <em>pending</em> before sending, so a crash or kill doesn't lose it. It retries until it gets <code>SENT</code>. The sequencer keeps a dedupe map <code>(conv_id, client_msg_id) → seq</code> for ~24-48 h (longer than any realistic client retry window), so a retry returns the original seq instead of creating message 43.</li>
  <li><strong>When to ack.</strong> <code>SENT</code> goes out only after the majority commit. Acking after "put it on a queue in memory" is the classic way to lose acknowledged messages on a crash.</li>
  <li><strong>Hop 2, server to recipient.</strong> A push down a socket is a best-effort <em>hint</em>. The truth is the per-device delivered cursor, which moves only when the device sends <code>ACK</code>. If the gateway dies after writing bytes but before the ack, the cursor never moved, so the next <code>SYNC</code> redelivers. The device upserts by <code>(conv_id, seq)</code>, so the redelivery is invisible.</li>
  <li><strong>Acks are cursors, not per-message.</strong> "Delivered up to 42" covers 40, 41 and 42 in one frame. Devices batch acks (every ~100-500 ms or N messages), which cuts the receipt traffic by an order of magnitude on busy chats.</li>
  <li><strong>Offline recipients.</strong> Nothing special: their inbox already has the pointer. A push notification (collapsed per conversation; see <a href="#/topic/bsd-case-notifications">Notification System</a>) wakes the app, which connects and syncs. A lost push notification only delays delivery.</li>
  <li><strong>Store-and-forward variant.</strong> If the server doesn't keep history, the per-device queue entry is deleted when that device acks; with several devices, the message body is deleted when the <em>last</em> device acks or a TTL (e.g. 30 days) expires.</li>
</ul>
<div class="callout insight"><p>The pattern to name: <strong>durable log + cursors + idempotent apply</strong>. Every real-time push is an optimisation on top of a pull-based sync that is correct on its own. If you can say "turn the socket push off and the system is slower but still correct", the design is right.</p></div>

<h3>Deep dive 2: Ordering, one sequencer per conversation</h3>
<p><strong>What we promise:</strong> every member and every device sees the messages of one conversation in the <em>same</em> order, and a sender's own messages appear in the order they were sent. We do <strong>not</strong> promise any order across conversations, and we don't promise that the order matches wall-clock send time to the millisecond. (Causal and total order explained in <a href="#/topic/bsd-bb-consistency">Consistency Models</a>.)</p>
<p><strong>Why not timestamps?</strong> Two senders on different gateways stamp with different clocks that drift and get stepped by NTP; client clocks are worse (users set them wrong). Sorting by timestamp gives different members different orders the moment two messages land within the skew window, and reorders a message when a late one arrives with an earlier stamp.</p>
<table>
  <thead><tr><th>How to assign order</th><th>Gives</th><th>Cost / failure mode</th></tr></thead>
  <tbody>
    <tr><td>Server timestamp</td><td>Rough order</td><td>Skew between servers reorders near-simultaneous messages; ties; no gap detection.</td></tr>
    <tr><td>Snowflake / time-ordered IDs</td><td>Unique, roughly time-ordered, no coordination</td><td>Still only roughly ordered across generators; gappy, so a client can't tell "missing" from "never existed".</td></tr>
    <tr><td>Kafka partition keyed by conv_id</td><td>Total order inside the partition</td><td>Offsets are per partition (shared by many chats), so per-chat ids are gappy; a consumer must still derive a per-chat seq.</td></tr>
    <tr><td>Redis <code>INCR</code> per conversation</td><td>Dense, fast</td><td>Async replica failover can hand out the same seq twice. Fine as a cache, not as the source of truth.</td></tr>
    <tr><td>Conditional write (Cassandra LWT, Dynamo condition)</td><td>Dense, correct</td><td>A Paxos round per message in Cassandra (several round trips). Too slow and too contended for busy groups at 3M/s.</td></tr>
    <tr><td><strong>Single writer per conversation: leader of a Raft-replicated shard</strong></td><td>Dense, correct, cheap per message (in-memory increment + batched majority commit)</td><td>Failover pause of ~1-few s for the conversations in that shard; one conversation is capped by one leader.</td></tr>
  </tbody>
</table>
<p><strong>The chosen design.</strong> Conversations are hashed into ~1,000 sequencer shards. Each shard is a Raft group of 3 replicas in 3 AZs (<a href="#/topic/bsd-bb-consensus">Consensus &amp; Coordination</a>). The leader appends messages to the Raft log; group commit batches many per fsync and per round trip, so per-message cost is small (my planning figure is ~20-50K appends/s per group, an assumption). The <strong>state machine assigns seq deterministically as it applies each committed entry</strong> (per-conversation head + 1), so every replica computes the same seq and a new leader simply continues from its log. A message is "sent" once a majority has it. The Raft <em>term</em> is the fencing token: a deposed leader can't commit anything, so two leaders can never hand out the same seq. (Slack has described a similar idea: stateful channel servers, each owning a set of channels via consistent hashing.)</p>
<ul>
  <li><strong>Sender order.</strong> A client pipelines sends but tags them with a per-device counter; the sequencer refuses to commit device message n+1 before n has a seq (it buffers briefly or asks for a resend). Otherwise two retried sends can swap places.</li>
  <li><strong>Gap detection.</strong> Because seq is dense, a device that holds 40 and receives 42 knows 41 exists and fetches it before showing 42 (or shows 42 with a placeholder for a moment). Gappy IDs only allow "give me everything after X".</li>
  <li><strong>Membership races.</strong> "Bob removed" is message 50. Messages 51+ are not fanned out to Bob, and anything with seq &lt; 50 still is. Because both go through the same sequencer, there is no window where Bob sees a message sent after his removal.</li>
</ul>

<h3>Deep dive 3: Presence at ~3 × 10⁸ sockets</h3>
<p>Presence looks trivial ("a boolean per user") and is the easiest part of this system to get wrong at scale, because its write rate and fan-out are larger than the messages themselves.</p>
<div class="diagram"><pre>
 Naive: heartbeat → write presence → push to all contacts
   writes:  3 × 10^8 sockets ÷ 30 s     ≈ 10M writes/s
   fan-out: transitions 0.6-2M/s × ~200 contacts ≈ 120-400M pushes/s
            (10× the message traffic, for a green dot)

 Better: gateway owns liveness; store only transitions;
         push only to people viewing that chat
   heartbeats: absorbed in gateway memory, never stored
   writes:  ~30 sessions/user/day × 2 transitions (on + off) × 10^9
            ÷ 10^5 ≈ 0.6M/s avg (~2M/s peak) → ~20 Redis shards
   fan-out: subscribers = devices with that chat open (~0-3 each)
</pre></div>
<ul>
  <li><strong>Liveness is local to the gateway.</strong> It already knows when a socket closes or misses heartbeats. Heartbeat interval is a trade-off between battery and how fast a dead socket is noticed, and must beat carrier NAT idle timeouts (often minutes, sometimes shorter): commonly 30 s to a few minutes, adaptive per network.</li>
  <li><strong>Debounce transitions.</strong> A phone on a train drops and reconnects every few seconds. Write "offline" only after a grace period (~10-30 s) with no new connection, so contacts don't see a flickering dot and the presence store isn't hammered.</li>
  <li><strong>Subscribe on view.</strong> When Alice opens her chat with Bob, her device sends <code>SUB_PRES{bob}</code>; the presence service pushes Bob's changes to her until she leaves the screen. The chat list shows "last seen" lazily, fetched on scroll, not pushed.</li>
  <li><strong>Last seen</strong> is a timestamp written on the offline transition, subject to privacy settings (nobody / contacts / everyone), evaluated at read time.</li>
  <li><strong>Typing</strong> is ephemeral: relayed through the gateways to subscribers, never stored, rate-limited (e.g. one "typing" frame per few seconds), auto-expires on the client after ~5 s without a refresh. In a group with 100K members it is simply not sent.</li>
  <li><strong>Gateway death.</strong> When a gateway dies, its sessions' registry entries expire by TTL and presence for those users flips to offline after the grace period. If the TTL is long (say 5 min), users look online for 5 min after a crash; if it is very short, the registry is rewritten constantly. Typical: TTL ~2-3 heartbeats, refreshed in batches.</li>
</ul>

<h3>Deep dive 4: Multi-device sync and the reconnect storm</h3>
<p>Each device is an independent replica of the user's conversations that may be offline for seconds or for weeks. The server's job is to tell it, cheaply, exactly what changed.</p>
<div class="diagram"><pre>
 inbox(user=bob)   inbox_seq:  101   102   103   104   105
                   (conv,seq): (A,7) (G,42)(A,8) (G,43)(R,9)
                                            ▲                 ▲
 bob's laptop  cursor = 103 ────────────────┘                 │
 bob's phone   cursor = 105 ──────────────────────────────────┘

 laptop reconnects: SYNC{103}
   → server: inbox entries after 103 → (G,43),(R,9)
   → group by conversation, fetch bodies from tail cache / store
   → laptop applies, ACKs, cursor = 105
 cursor only ever moves to the inbox's committed high-water mark
 laptop offline for 6 weeks (> inbox TTL of 30 days):
   → cursor too old → "full resync": list conversations + head_seq,
     fetch the latest page of each, lazily back-fill on scroll
</pre></div>
<ul>
  <li><strong>One cursor per device</strong> instead of one per conversation: a device in 500 conversations sends one integer on reconnect, not 500 pairs.</li>
  <li><strong>Who assigns inbox_seq.</strong> Fan-out from ~1,000 sequencer shards hits the same user concurrently. A shared non-atomic counter, or an entry 104 becoming visible before 103 is written, makes a cursor skip 103 for good, and a crashed allocation leaves a hole. So each user's inbox has a <strong>single writer</strong> (the inbox shard that owns the user's hash), which assigns <code>inbox_seq</code> from a per-user counter in the same commit as the entry, in order. A reader therefore never sees 104 without 103. Backstop: on reconnect the device also sends a cheap digest (or the server compares <code>head_seq</code> with the device's last seq for recently active conversations), and any difference is fetched as a conversation gap.</li>
  <li><strong>Read state syncs the same way.</strong> <code>READ{conv, up_to}</code> from the phone updates <code>members.last_read_seq</code> and appends a <code>read_marker</code> entry to Bob's own inbox, so the laptop clears its unread badge. The unread count can't be <code>head_seq - last_read_seq</code>, because edits, reactions and member changes also consume seqs; keep a per-conversation counter of visible messages (kind = message) and store each member's read position in that count, so unread = visible_count - read_count, computed, not stored per message.</li>
  <li><strong>The sender's other devices</strong> get the message too: the fan-out targets all members' devices, including the sender's, except the one that sent it.</li>
  <li><strong>E2E multi-device.</strong> With end-to-end encryption the server can't fan out one ciphertext: in 1:1 chats the sender encrypts pairwise for each recipient <em>device</em> (WhatsApp's multi-device design works this way); groups use Sender Keys (one encryption per message, with the sender's key distributed pairwise to each device). Either way the device list is part of the protocol, and a newly linked device gets old history from another of the user's devices, not from the server.</li>
</ul>
<p><strong>Reconnect storms.</strong> A gateway deploy, a crash or an AZ loss turns quiet sockets into a burst of TLS handshakes, registry writes and syncs.</p>
<div class="diagram"><pre>
 AZ loss: 1/3 of 3 × 10^8 sockets ≈ 10^8 reconnects
   all within ~10 s:  ~10M handshakes + syncs per second   → melts
   jittered over 5-10 min: 10^8 ÷ 300-600 s ≈ 170-330K/s → absorbable
 Gateway deploy: drain 1 box (10^5 sockets) over ~5-10 min
   ≈ 170-330 reconnects/s per draining box; roll a few % of the
   fleet at a time
</pre></div>
<ul>
  <li><strong>Clients:</strong> exponential backoff with full jitter, a randomised first delay, TLS session resumption (much cheaper than a full handshake), and a resume token so the gateway can skip a full re-auth.</li>
  <li><strong>Servers:</strong> admission control at the gateway (accept rate cap, answer "retry after N s" rather than accepting and timing out), sync served from the tail cache, and a sync budget (first page of changed conversations only, bodies fetched lazily).</li>
  <li><strong>Deploys:</strong> send a "reconnect to another gateway after a random delay" frame, then drain slowly. Never kill all of a box's sockets at once. A reconnect must work on <em>any</em> gateway, so no durable state lives on one (sticky sessions and connection limits: <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>).</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Scaling 10× (10M sends/s average)</h3>
<p>A realistic 10× is mostly <strong>more messages per user</strong> (bots, bigger groups, richer events), not 10× the users: there aren't 10B people. So sockets grow modestly while everything sized by messages grows 10×. The sequencer, the inbox and storage break first; gateways do not.</p>
<table>
  <thead><tr><th>What breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td><strong>Inbox writes</strong></td><td>~90M/s at peak; even with RF 2 and batching, thousands of nodes.</td><td>Raise the fan-out-on-read threshold so medium groups stop writing per-member pointers; batch harder per user; keep the inbox in an in-memory tier with a short TTL, rebuilt from conversation logs on a miss.</td></tr>
    <tr><td><strong>Session registry ops</strong></td><td>~150M lookups/s at peak: ~1,500 Redis instances just for routing.</td><td>Remove the lookup from the hot path: route each device to a gateway <em>chosen by hash</em> of its id (consistent hashing over gateways), so the router computes the gateway rather than looking it up; the registry is only a fallback during rebalancing.</td></tr>
    <tr><td><strong>Hot storage</strong></td><td>18 PB for 30 days hot; thousands of LSM nodes, compaction debt.</td><td>Shrink the hot window (7 days), archive faster, compress per-conversation blocks; or move to store-and-forward if the product allows.</td></tr>
    <tr><td><strong>Sequencer shards</strong></td><td>30M sends/s peak.</td><td>~1,000 shards just about fit (30K/s each, inside my assumed 20-50K); go to ~5-10K shards to keep the failover blast radius small. Split shards by conv-id range, as in <a href="#/topic/bsd-bb-partitioning">Partitioning</a>.</td></tr>
  </tbody>
</table>

<h3>Scaling 100× (or one region can no longer hold it)</h3>
<p>Gateways only become the problem if users and devices grow too. Then the fix is density (epoll or Erlang/BEAM-style servers, small per-connection buffers, raised fd limits, 0.5-1M sockets per box; WhatsApp's Erlang servers famously reported ~2M connections per box in 2012) and regions:</p>
<ul>
  <li><strong>Regions become the unit.</strong> Users are homed in a region (their gateway, inbox and devices). Each conversation has a <strong>home region</strong> where its sequencer leader lives (usually the creator's, moved if most members are elsewhere). A member in another region sends via their local gateway, which forwards to the home sequencer: +1 cross-region RTT (~100-200 ms) on send for that member, nothing extra for others in the home region.</li>
  <li><strong>Why not multi-leader per conversation?</strong> Two regions assigning seq concurrently means two orders, which breaks the core promise. Single-home per conversation keeps one total order; the cost is latency for remote members and a manual or automatic re-homing on regional failure (<a href="#/topic/bsd-bb-replication">Replication</a>).</li>
  <li><strong>Region failure:</strong> conversations homed there pause sends until their sequencer is re-homed (Raft groups spanning regions avoid that at the price of cross-region commit latency on every message; most designs keep groups in-region and accept a failover of minutes for a full region loss).</li>
  <li><strong>Presence and typing stay regional;</strong> cross-region subscriptions are relayed between regional presence services.</li>
</ul>

<h3>Variant: "Now make it Slack"</h3>
<ul>
  <li><strong>History forever + search + compliance:</strong> the server is the system of record; messages go through the event stream into a search index partitioned by workspace; retention and legal hold per workspace.</li>
  <li><strong>Channels with 50-100K+ members:</strong> fan-out on read. A message bumps the channel head; clients learn about it from a lightweight "channel X has new activity" event to <em>online members who have the workspace open</em>, and fetch the messages themselves. Unread counts are computed from head_seq vs each member's read cursor.</li>
  <li><strong>Tenancy:</strong> workspace id becomes the outer shard key: isolation and data residency, plus a hot-tenant problem.</li>
</ul>

<h3>Variant: "Now add edits, deletes and reactions"</h3>
<ul>
  <li>Each is a <strong>new event in the conversation log</strong> with its own seq and a <code>target_seq</code>. Clients apply it to the target in their local DB. Sync and ordering need no new machinery: a device that missed the edit gets it as just another entry after its cursor.</li>
  <li>"Delete for everyone" is a tombstone event plus an async purge of the original body from the store and archives; a time limit on it is a product rule, enforced by the sequencer at commit time.</li>
  <li>Reactions are high-volume and low-value: coalesce ("👍 count changed") and don't put them in recipients' inboxes as separate notifications.</li>
</ul>

<h3>Variant: "Now it's end-to-end encrypted"</h3>
<ul>
  <li>The server routes and orders opaque ciphertext; <code>client_msg_id</code>, <code>conv_id</code> and seq remain plaintext metadata, so dedupe, ordering and sync all still work.</li>
  <li>1:1 fan-out is pairwise, one ciphertext per recipient device. Groups default to <strong>Sender Keys</strong>: the sender encrypts each message once with its sender key, which was distributed pairwise to every member device (~1,500 for 1,000 members on 1.5 devices) and is re-sent only when membership or devices change.</li>
  <li>Lost: server-side search, server-side link previews, server-side history for a new device (it comes device-to-device or from an encrypted backup).</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<ul>
  <li><strong>Sender kills the app mid-send.</strong> The message must be in the device's local DB as pending <em>before</em> the first network attempt; on restart it is resent with the same <code>client_msg_id</code>.</li>
  <li><strong>Retry arrives after the dedupe window.</strong> A phone offline for 3 days with a pending message, a 24 h dedupe map: the retry creates a duplicate. Size the window to the client's max retry age, or have the client mark very old pending messages as failed and ask the user.</li>
  <li><strong>Recipient gateway dies after writing to the socket.</strong> The device may or may not have the message. The delivered cursor didn't move, so it is redelivered on sync; device dedupes by <code>(conv, seq)</code>.</li>
  <li><strong>Removed member races a send.</strong> Handled only if the membership change goes through the same sequencer as the messages. If membership lives in a separate DB checked at fan-out time, a message sequenced before the removal can be dropped for the removed member, or one sequenced after it can leak.</li>
  <li><strong>Hot conversation.</strong> A live-event group at 20-50K msg/s saturates one sequencer leader. Options: cap send rate per conversation (slow mode), batch commits harder, or relax to per-sender order with a merge on the client.</li>
  <li><strong>Mobile background limits.</strong> iOS suspends the socket shortly after the app goes to background; a push notification is the only way in. Pushes are collapsed per conversation and can be dropped by the OS, so the app must always sync on foreground.</li>
  <li><strong>New Year's Eve.</strong> Assume a sharp spike at midnight in each time zone (I plan for maybe 5-10× peak for minutes; the known datum is NYE 2019 at ~100B messages in the day, ~1.5× a normal day then). Pre-scale gateways and the store, rehearse it, and have a degrade switch (pause typing, presence pushes and receipts before message delivery).</li>
</ul>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>Ordering by <code>created_at</code>.</strong> Different servers, different clocks; different members end up with different orders.</li>
  <li><strong>Acking the sender before the message is durable.</strong> "Put on in-memory queue, return OK" loses acknowledged messages on every crash.</li>
  <li><strong>Treating the socket push as delivery.</strong> Without a device ack and a cursor, any dropped connection silently loses messages.</li>
  <li><strong>Writing presence on every heartbeat.</strong> Millions of writes/s for a value that changes a few times per session.</li>
  <li><strong>Broadcasting presence to every contact.</strong> Fan-out larger than the message traffic. Subscribe on view instead.</li>
  <li><strong>Read receipts as rows per message per member.</strong> A 1,000-member group with 1,000 messages a day is 10⁶ receipt rows a day for one group. Use a read cursor per member.</li>
  <li><strong>Kafka partition keyed by sender or by user.</strong> Two senders in one group land in different partitions and get no relative order. Key by conversation if you use a log for ordering at all.</li>
  <li><strong>One unbounded partition per conversation</strong> in the message store. A busy group's partition grows forever and becomes a compaction and read hotspot. Bucket the key.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Thread 1: Delivery guarantees</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you guarantee a message is never lost?</div><div class="qa-answer">Every hop is at-least-once and every receiver is idempotent. The sender's device persists the message locally as pending and retries with the same <code>client_msg_id</code> until it gets <code>SENT</code>. The server sends <code>SENT</code> only after a majority of the sequencer's replicas have the message, so one tick means "survives a machine or AZ loss". Delivery to devices is tracked by a per-device cursor that moves only on the device's ack, and every reconnect syncs from that cursor. Socket pushes are just a fast path.</div></div>
<div class="qa-block"><div class="qa-question">L2 · The sequencer commits seq 42 and then crashes before sending SENT. What happens?</div><div class="qa-answer">The sender times out and retries with the same <code>client_msg_id</code>. The retry reaches the new leader, whose dedupe map is part of the replicated state (it is rebuilt from the Raft log), so it finds <code>(conv, client_msg_id) → 42</code> and answers <code>SENT(42)</code>. No second message. Meanwhile, recipients may already have 42 from the async fan-out. That's fine: the sender's device shows it as sent as soon as the retry is answered.</div></div>
<div class="qa-block"><div class="qa-question">L3 · And if the crash happens before the majority commit, after the leader appended locally?</div><div class="qa-answer">Then the entry may or may not survive the election: Raft keeps it only if it reached a majority (or the new leader happens to have it). If it didn't survive, seq 42 is reassigned to whatever the new leader commits next, and the sender's retry gets a fresh seq, maybe 43. Nobody ever saw the old 42, because nothing is fanned out before commit, and the sender never got <code>SENT</code>. So "uncommitted" is indistinguishable from "never sent", which is exactly the property we want.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Seq 42 is committed and Alice has her tick, but the fan-out worker dies before writing Bob's inbox pointer. Is the message lost?</div><div class="qa-answer">Not if fan-out is a durable consumer of the committed log rather than a best-effort step after the commit. Each sequencer shard keeps a fan-out checkpoint: the log index up to which every store and inbox write has been acknowledged. The worker dies at 42, the replacement replays from the checkpoint, say 40, and rewrites 40-42. The inbox writes for 40 and 41 are duplicates, so they must be idempotent: keyed by (user, conv, seq), and the inbox writer drops anything at or below the highest seq it already appended for that (user, conv). Without the checkpoint, <code>SYNC</code> would never see 42 because it reads the inbox; Bob would get it only from a full resync, possibly 30 days later. It's the outbox pattern with the Raft log as the outbox (<a href="#/topic/bsd-bb-transactions">Transactions</a>).</div></div>
<div class="qa-block"><div class="qa-question">L5 · The dedupe map holds every client_msg_id for 24-48 h. How big is that, and what if a retry comes after it expires?</div><div class="qa-answer">At 10¹¹ messages a day, 48 h is 2 × 10¹¹ entries; at ~40 B each (16 B id + seq + overhead) that is ~8 TB across ~1,000 shards, ~8 GB per shard, so it lives on disk (an LSM/RocksDB-style state machine) with a Bloom filter in front, not in RAM (<a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>). For retries after the window, the client is the backstop: a pending message older than the window is not retried automatically; the user is asked. A cheaper alternative is to scope dedupe to "the last N client ids per device", since a device's retries are always of its most recent unsent messages.</div></div>

<h3>Thread 2: Ordering</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">In a group chat, how do you make sure every member sees messages in the same order?</div><div class="qa-answer">A single sequencer per conversation assigns a dense, monotonically increasing <code>seq</code> at commit time, and every client renders by seq. The sequencer is the leader of a Raft-replicated shard that owns a hash range of conversation ids. One writer means one order; Raft means the writer can fail over without forking it. Order across conversations isn't promised and isn't needed.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just sort by the server timestamp? It's simpler.</div><div class="qa-answer">Because messages for one group arrive on different gateways and chat-service boxes whose clocks differ by anything from sub-millisecond to tens of ms (more after an NTP step or a VM pause). Two messages sent 5 ms apart can be stamped in the wrong order, and if each member's device sorts as messages arrive, members end up with different orders. Timestamps also can't tell a device that it is missing a message. A dense seq does both: same order everywhere, and "I have 40 and 42, so 41 is missing".</div></div>
<div class="qa-block"><div class="qa-question">L3 · The leader of a sequencer shard dies. What do users see, and for how long?</div><div class="qa-answer">Sends to the ~0.1% of conversations in that shard stall for the election: Raft election timeouts are typically hundreds of ms to a second or two, plus detection, so roughly 1-3 s. Clients see their message stay at "pending" and retry. No message is lost (committed entries survive on the majority), and no seq is reused: seq is assigned by the state machine as it applies the log, so the new leader continues from its log, which contains every committed entry, not from a separately tracked commit index. The other 999 shards are unaffected, which is why I run ~1,000 shards rather than the minimum ~100.</div></div>
<div class="qa-block"><div class="qa-question">L4 · What about a zombie: the old leader is paused for 10 s by GC, wakes up and thinks it's still leader?</div><div class="qa-answer">It can assign seq numbers in memory, but it can't <em>commit</em> them: committing needs a majority, and the followers have moved to a higher term and reject its appends. So nothing it does is acknowledged or fanned out. The term is the fencing token. This is the reason to use a consensus-replicated sequencer rather than "a Redis INCR plus a lease": a lease alone relies on bounded pauses and clock drift, and an async-replicated Redis can hand out the same seq twice after failover (<a href="#/topic/bsd-bb-consensus">Consensus</a>).</div></div>
<div class="qa-block"><div class="qa-question">L5 · One conversation is a live-event group at 50K messages/s. One leader can't keep up. Now what?</div><div class="qa-answer">First, question the product: nobody can read 50K messages/s, so slow mode (one message per user per N seconds) and sampling the display are the honest fixes. If it must take everything, give up the single total order for that conversation: split it into k sub-streams by sender hash, each with its own dense seq, and let clients merge by (server_ts, sub-stream, seq). Each sender's own messages stay in order; across senders the order is "close enough" and can differ slightly between viewers, which is acceptable in a firehose chat and not in a 5-person group. It's a per-conversation mode flag, not a system-wide change.</div></div>

<h3>Thread 3: Presence</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you show "online" and "last seen" for a billion users?</div><div class="qa-answer">The gateway already knows whether a device's socket is alive, from socket close and missed heartbeats. It reports only <em>transitions</em> (online → offline after a short grace period) to a sharded presence store in Redis, which keeps <code>user → online | last_seen</code>. Viewers don't get presence for all contacts pushed to them; a device subscribes to the presence of the people in the chat currently on screen, and the chat list fetches last-seen lazily.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not write presence on each heartbeat with a TTL? That's the textbook answer.</div><div class="qa-answer">Do the arithmetic: 3 × 10⁸ sockets with a 30 s heartbeat is ~10M writes/s, about three times the peak message rate, to maintain a value that changes a few dozen times per user per day. Transition-only writes are ~30 sessions × 2 transitions (online and offline) × 10⁹ users ÷ 10⁵ s ≈ 0.6M/s average, ~2M/s peak: ~20 Redis shards at ~100K ops/s each. The TTL idea survives only as a safety net for gateway death, refreshed in batches per gateway rather than per user.</div></div>
<div class="qa-block"><div class="qa-question">L3 · A gateway with 100K users crashes. What does presence show?</div><div class="qa-answer">Those users' presence still says online until something notices. Two mechanisms: the gateway holds a lease (a heartbeat of its own to the presence service); when the lease lapses, the presence service marks all of that gateway's users offline in one batch, after the grace period. Meanwhile most of those devices reconnect to another gateway within seconds, which re-asserts "online". With a grace period of ~10-30 s, most users never visibly blink. The ones that don't come back get last_seen = the gateway's last lease renewal, a slight under-report, which is fine.</div></div>
<div class="qa-block"><div class="qa-question">L4 · A user has the phone online and the laptop offline. What is their presence?</div><div class="qa-answer">Presence is per user, derived from per-device state: online if <em>any</em> device is online and in the foreground (a backgrounded app with a lingering socket shouldn't count). So the store keeps a small per-user set of device states and the user-level value is computed on change. Last-seen is the latest time any device was online. Typing is per device but shown per user.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Product wants "N members online" on a 100K-member channel, live.</div><div class="qa-answer">Exact per-member subscriptions would be 100K subscriptions per viewer; don't. Keep an approximate online count per channel: each presence transition for a member updates per-channel counters, but that's 100K members × transitions per channel, so instead compute it periodically: every ~10-30 s, a job intersects the channel's member set with the online set (or uses a HyperLogLog per channel of online members per window) and publishes one number to viewers. Show it as "~12K online"; nobody needs it exact or instant. That's the general rule for big rooms: aggregate, sample and delay.</div></div>

<h3>Thread 4: Multi-device sync and reconnects</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A user has a phone, a laptop and a web tab. How do all three stay in sync?</div><div class="qa-answer">Each device is a replica with one cursor into the user's inbox, a per-user log of pointers <code>(conv_id, seq)</code> written by fan-out. On every connect the device sends <code>SYNC{cursor}</code>, gets the entries after it, fetches the message bodies (tail cache first, store for older), applies them idempotently by <code>(conv, seq)</code> and acks a new cursor. Read state travels the same way: reading on the phone appends a read marker to the user's own inbox, so the laptop's badge clears.</div></div>
<div class="qa-block"><div class="qa-question">L2 · The laptop was off for six weeks and the inbox TTL is 30 days.</div><div class="qa-answer">Its cursor is older than the oldest inbox entry, which the server detects (cursor &lt; inbox low-water mark), so it answers "full resync". The laptop then fetches the conversation list with each <code>head_seq</code> and its own last known seq, downloads the latest page for each changed conversation, and back-fills older pages only when the user scrolls. It costs more than an incremental sync, but it's rare and bounded, and it's correct because the conversation log, not the inbox, is the source of truth.</div></div>
<div class="qa-block"><div class="qa-question">L3 · We deploy the gateway fleet. What happens to ~3 × 10⁸ sockets?</div><div class="qa-answer">Roll a few percent of boxes at a time. Each draining box sends its clients a "reconnect elsewhere after a random 0-N s delay" frame and then drains over ~5-10 minutes: 10⁵ sockets ÷ ~300-600 s ≈ 170-330 reconnects/s per box. The reconnecting device lands on any gateway via the L4 LB, resumes TLS, presents a resume token, re-registers in the registry with a new connection epoch, and syncs from its cursor. Nothing is lost because nothing durable lived on the old gateway.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Now an entire AZ disappears without warning. A third of the sockets drop at once.</div><div class="qa-answer">That's ~10⁸ devices. If they all reconnect within 10 s, that's ~10M handshakes and syncs per second, which melts the surviving gateways, the registry and the tail cache. Defences in layers: clients back off with full jitter starting from a random delay, spreading reconnects over 5-10 minutes (10⁸ ÷ 300-600 s ≈ 170-330K/s, which is absorbable); gateways cap accept rate and return "retry after" instead of accepting and stalling; TLS resumption cuts handshake CPU; sync returns only the first page of changes. And capacity: running at ~60-65% socket utilisation per AZ is what lets two AZs absorb the third.</div></div>
<div class="qa-block"><div class="qa-question">L5 · The registry still points some devices at gateways in the dead AZ. Messages get routed into a black hole. How do you stop that?</div><div class="qa-answer">Registry entries carry a gateway id and a connection epoch, with a TTL refreshed by the gateway in batches. When a gateway is declared dead (health checks, lease loss), the router stops routing to it immediately and treats its devices as offline: no socket push, just the inbox pointer and possibly a push notification. When the device reconnects elsewhere it writes a higher connection epoch, so a late write from the dead gateway can't overwrite the new entry. Even if a push does go into the void, nothing is lost: the delivered cursor didn't move, so the next sync delivers it. The registry is a routing hint, never the record of delivery.</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">WebSocket, long polling, SSE or MQTT for the client connection?</div><div class="qa-answer">Chat is bidirectional and chatty, so a persistent bidirectional connection: WebSocket for web and desktop, and on mobile either WebSocket or an MQTT-style binary protocol with small headers and built-in keepalive (Facebook Messenger famously used MQTT, ~2011). Long polling is the fallback for hostile proxies; SSE is server-to-client only, so sends would be separate HTTP requests. Whatever the transport, the protocol on top (seq, cursors, acks) is what gives correctness. Details: <a href="#/topic/api-websockets">WebSockets</a>, <a href="#/topic/api-realtime">Real-time APIs</a>.</div></div>
<div class="qa-block"><div class="qa-question">Why a wide-column store for messages rather than Postgres?</div><div class="qa-answer">The access pattern is "append to a conversation, read the latest slice of one conversation", at ~3M writes/s peak and petabytes per year. That is exactly a partition key plus a clustering key on an LSM store, which scales writes by adding nodes. Postgres at a planning ~5K simple writes/s per primary (ceiling ~20K) would need hundreds of shards plus our own routing to do the same. Postgres is still the right home for small, relational, strongly consistent data: users, groups, membership metadata, workspace settings. (<a href="#/topic/bsd-bb-storage">Storage Engines</a>)</div></div>
<div class="qa-block"><div class="qa-question">Why not use Kafka as the message store and ordering layer?</div><div class="qa-answer">You can use a Kafka partition keyed by conversation as the sequencer, and it gives total order within the partition plus producer fencing. But offsets are per partition, shared by thousands of chats, so they are gappy per chat; you still need a consumer to assign dense per-chat seqs, and that consumer is the single writer I described anyway. Kafka also isn't built for "read the latest 50 messages of conversation X" or long retention per key. I'd use Kafka downstream of the commit, for push notifications, search indexing and analytics (<a href="#/topic/be-kafka">Kafka Deep</a>), not as the system of record for conversations.</div></div>
<div class="qa-block"><div class="qa-question">How do read receipts work in a 500-member group without exploding?</div><div class="qa-answer">Each member has one <code>last_read_seq</code> per conversation, updated by a cursor frame. "Read by" for a specific message is computed on demand when someone opens message info: members whose cursor ≥ that seq. The sender gets aggregated updates ("read by 37"), throttled, not one receipt per reader per message. That is N rows per group rather than N × M.</div></div>
<div class="qa-block"><div class="qa-question">How do push notifications fit in?</div><div class="qa-answer">A consumer on the event stream, after commit, checks whether each recipient device is online (registry); for offline ones it sends an APNs/FCM push, collapsed per conversation (collapse id / collapse key) so ten messages make one notification, and respects mute settings. With E2E, the payload is either a content-free "new message" or an encrypted blob the app's notification extension decrypts. The push is a wake-up signal only; the app always syncs. The full design is in <a href="#/topic/bsd-case-notifications">Notification System</a>.</div></div>
<div class="qa-block"><div class="qa-question">Where does media go, and what does the message contain?</div><div class="qa-answer">The client asks the media API for a presigned upload URL, uploads directly to object storage (resumable for large files), and sends a message whose body is a <code>media_ref</code> plus a thumbnail and dimensions (and with E2E, the decryption key, since the stored blob is encrypted). Recipients download through a CDN. It keeps ~80 Gbps of media off the chat tier and lets the small message frame be delivered instantly while the download happens in the background.</div></div>
<div class="qa-block"><div class="qa-question">Which metrics and SLOs would you run this on?</div><div class="qa-answer">Send-to-SENT latency p99 (sequencer health), send-to-delivered latency p50/p99 for online recipients (end-to-end pipeline), the fraction of messages delivered via socket vs only via sync (if sync rises, pushes are failing silently), dedupe hit rate (rises with network trouble), sync size per reconnect, socket count and reconnect rate per gateway, sequencer shard failovers, and registry miss rate. Alert on the delivered-latency SLO, not on CPU.</div></div>
<div class="qa-block"><div class="qa-question">FDE scenario: an enterprise customer says "messages on the web client sometimes show up out of order, and occasionally one is missing until a refresh." Walk me through it.</div><div class="qa-answer">First, scope it: web only, or mobile too? One workspace or all? Specific channels (big ones)? Since when, and did a deploy go out? Get a conversation id and the seqs involved. Then form hypotheses that fit "out of order plus missing until refresh", which smells like the client ignoring seq gaps. (1) The web client renders messages in arrival order, or by timestamp, instead of by seq: arrival order differs whenever two messages are pushed via different paths (socket push vs sync response). (2) It doesn't detect gaps: it got 40 and 42, rendered both, and only a full reload fetched 41. (3) Server side, a push was dropped (e.g. a gateway in that customer's region restarting) and the client didn't resync on reconnect. Verify with data, not guesses: server logs show seqs 40-42 committed and pushed to which gateway; the client's sync logs show what cursor it reconnected with. If the server is fine, the fix is client-side: sort by seq, buffer on a gap and fetch the missing range, and always <code>SYNC</code> after a reconnect. Then add the "delivered via sync only" metric per client version so the next regression is caught before a customer reports it.</div></div>
` }

  ]
});
