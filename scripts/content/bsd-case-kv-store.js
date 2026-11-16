window.PREP_SITE.registerTopic({
  id: "bsd-case-kv-store",
  module: 'backend-sd',
  title: "Distributed Key-Value Store",
  estimatedReadTime: "60 min",
  tags: ["system-design","case-study","key-value","dynamo","cassandra","consistent-hashing","quorum","replication","lsm","compaction","repair","tombstones","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A distributed key-value store holds data under simple get and put calls, spread across many machines. Keys are hashed onto a ring, each key is copied to <strong>three replicas</strong>, and reads and writes wait for a quorum of them. Dynamo and Cassandra work like this, so there is no single leader and no single point of failure.</p>
  <p class="interview-say-why"><span>Why it matters</span> It's the building block behind sessions, carts and profiles, and it pulls together partitioning, replication and consistency.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into quorums and how replicas repair themselves, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>A Dynamo-style leaderless store: keys hash onto a token ring (16 vnodes per node, one replica per AZ, RF = 3), any node can coordinate, reads and writes wait for a tunable quorum (default LOCAL_QUORUM, so R + W &gt; N), every node runs an LSM engine, and three repair paths (hints, read repair, Merkle anti-entropy) bring replicas back together. For 1M ops/s at peak over 10 TB that is ~165 nodes, sized by memory-served reads plus writes, not by disk.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Numbers (planning assumptions):</strong> 10 TB logical (30 TB at RF 3); 1M ops/s peak = 800K reads + 200K writes; reads need 80 nodes (only if memory-served), writes 30; (80 + 30) × 1.5 for AZ loss → <strong>~165 nodes</strong>, ~200 GB each.</li>
    <li><strong>Pick the family first.</strong> If clients need compare-and-set or linearizable reads on most keys, build per-partition consensus (DynamoDB: Multi-Paxos per partition; TiKV/CockroachDB: Raft). If they need "always writable, tunable", build leaderless (Dynamo, Riak, Cassandra). That clarifying answer changes the whole design.</li>
    <li><strong>R + W &gt; N guarantees overlap only with strict quorums.</strong> Cassandra's quorums are strict (hints don't count except at CL=ANY). Sloppy quorums, where fallback nodes count toward W, belong to Dynamo/Riak and break the overlap. Even strict quorums are not linearizable under LWW with concurrent writes and clock skew, and a partially failed write can be seen and then un-seen unless reads repair synchronously (Cassandra's blocking read repair at QUORUM does).</li>
    <li><strong>A timeout is not a failure.</strong> A QUORUM write that times out may sit on one replica and spread later through repair. Clients treat it as "unknown" and retry idempotently.</li>
    <li><strong>Failures have three time scales:</strong> seconds (speculative retry), minutes to hours (hints, ≤ 3 h window by default in Cassandra, sized below), and longer (Merkle repair). Repair must cover every range within <code>gc_grace_seconds</code> (10 days by default), or deleted data comes back.</li>
    <li><strong>Engine:</strong> an overwrite-heavy, read-heavy table wants leveled compaction (~1.1× space, ~1 file per level read) and pays 10-30× write amp. STCS needs several× space for overwrites. Size the compaction write stream: 6-18 GB/s cluster-wide here (~36-110 MB/s per node), which is why the design uses local NVMe.</li>
    <li><strong>Conflicts:</strong> LWW is fine for blind whole-value puts <em>only if</em> clock skew is small and losing a concurrent write is acceptable. Read-modify-write needs CAS (Cassandra LWT, ~4 round trips; never mixed with plain writes on the same key) or a consensus-backed table.</li>
    <li><strong>Durability on ack:</strong> Cassandra's default commit log sync is periodic (10 s), so an ack precedes fsync. That loses acked data only if every replica loses power inside that window. Use group/batch sync if the clarifying answer is "not even then".</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing a consistent-hash ring, writing "N=3, W=2, R=2, so it's strongly consistent", and stopping. The interviewer then asks what happens when a write times out on one replica, when two clients write at once, or when a node comes back after two weeks. Each answer (partial writes, LWW with clock skew, tombstone resurrection) breaks "strongly consistent". The ring is the easy 10%; failure handling and repair are the system.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Before I draw anything: do callers need compare-and-set? If yes on most keys, I'd run a Raft group per partition, not quorums. If they need 'always accept the write' with per-request consistency, I'll build the Dynamo-style design."</div>
  <div class="revision-say">"R + W &gt; N gives me read-your-writes only if the quorums are strict, the writes don't race, and timestamps behave. A timed-out write can still show up later, so I give clients 'unknown' semantics, not 'failed'."</div>
  <div class="revision-say">"Reads drive the node count: 1.6 million replica reads a second at QUORUM. That works at ~20K reads per node only if the hot set sits in page cache, so I size RAM before disk, then add the write load and AZ-loss headroom."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem</h3>
<p>Build the storage layer that other services put their state into: sessions, carts, user profiles, feature state, device shadows. The interface is tiny (<code>get</code>, <code>put</code>, <code>delete</code>), so the whole interview is the distributed part. This case pulls the building blocks together: <a href="#/topic/bsd-bb-partitioning">partitioning</a> decides where a key lives, <a href="#/topic/bsd-bb-replication">replication</a> keeps copies of it, <a href="#/topic/bsd-bb-consistency">consistency</a> says what a read may return, <a href="#/topic/bsd-bb-consensus">consensus</a> handles membership and compare-and-set, <a href="#/topic/bsd-bb-storage">storage engines</a> decide what one node does with the bytes, and <a href="#/topic/bsd-bb-probabilistic">Bloom filters</a> keep reads off disk.</p>

<h3>Functional requirements</h3>
<ul>
  <li><strong>put(key, value, ttl?)</strong>, <strong>get(key)</strong>, <strong>delete(key)</strong>. Keys up to ~1 KB, values typically ~1 KB with a hard cap (say 1 MB; DynamoDB caps items at 400 KB).</li>
  <li><strong>Per-request consistency level:</strong> ONE, QUORUM / LOCAL_QUORUM, ALL.</li>
  <li><strong>Optional conditional write</strong> (<code>put if version = v</code>), which is slower and goes through a separate path.</li>
  <li><strong>TTL</strong> on keys. <strong>Batch get</strong> of up to ~100 keys.</li>
  <li><strong>Not in v1:</strong> range scans across keys, secondary indexes, multi-key transactions. Each is a clarifying question below.</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Availability:</strong> 99.99% (~53 min/yr). Survive the loss of one AZ with no write unavailability at LOCAL_QUORUM.</li>
  <li><strong>Latency:</strong> p99 under ~10 ms for in-region get/put; p50 around 1-2 ms.</li>
  <li><strong>Durability:</strong> an acknowledged write survives any single-node or single-AZ loss.</li>
  <li><strong>Elasticity:</strong> add or remove nodes online, without rehashing everything.</li>
  <li><strong>Operability:</strong> repair, compaction and streaming are bounded and observable.</li>
</ul>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design becomes</th></tr></thead>
  <tbody>
    <tr><td>Do callers need compare-and-set or linearizable reads?</td><td>Yes, on most keys</td><td>Per-partition consensus (Raft/Multi-Paxos leader per range). Writes go through the leader, CAS is cheap, and a minority side of a partition can't write. See Variant A.</td></tr>
    <tr><td></td><td>Rarely, on a few keys</td><td>Leaderless store (this design) with a Paxos-based conditional-write path for those keys only.</td></tr>
    <tr><td>Point lookups only, or range scans?</td><td>Point only</td><td>Hash partitioning on the key (this design).</td></tr>
    <tr><td></td><td>Scans within one entity</td><td>Composite key: partition key + sort key. Hash the first, keep the second sorted inside the partition (Cassandra clustering, DynamoDB sort key).</td></tr>
    <tr><td></td><td>Global ordered scans</td><td>Range partitioning with automatic splits (Bigtable/CockroachDB style), plus a fix for hot tail ranges on monotonic keys.</td></tr>
    <tr><td>Value sizes?</td><td>~1 KB typical</td><td>As designed.</td></tr>
    <tr><td></td><td>MBs (images, blobs)</td><td>Put blobs in object storage and keep a pointer plus metadata in the KV. Large values ruin compaction, streaming and tail latency.</td></tr>
    <tr><td>Overwrites, appends, or TTL'd events?</td><td>Mostly overwrites, read-heavy</td><td>Leveled compaction.</td></tr>
    <tr><td></td><td>Append-only with TTL</td><td>Time-window compaction: whole files expire, and few tombstones are read.</td></tr>
    <tr><td>Multi-region?</td><td>Read-local only</td><td>RF 3 per region, LOCAL_QUORUM, async cross-region.</td></tr>
    <tr><td></td><td>Write anywhere</td><td>Active-active, which forces a conflict rule (LWW/CRDT) and the clock discussion. See Variant B.</td></tr>
    <tr><td>Is losing acked writes in a power loss across all AZs acceptable?</td><td>Yes</td><td>Periodic commit log fsync: lowest latency.</td></tr>
    <tr><td></td><td>No</td><td>Group/batch fsync before ack, at +~0.5-2 ms of write latency (an order-of-magnitude assumption; depends on the disk).</td></tr>
    <tr><td>Multi-tenant?</td><td>Many teams</td><td>Per-tenant quotas at the coordinator, tables isolated by cell at 10×. A noisy tenant's compaction is everyone's latency.</td></tr>
  </tbody>
</table>

<div class="callout note"><div class="callout-title">Scale it down first</div>
<p>If the answer is "100 GB and 10K ops/s", use Postgres with a primary key or Redis with persistence: one box plus a replica (Postgres plans at ~5K simple writes/s per primary, ceiling ~20K, per <a href="#/topic/bsd-estimation">Estimation</a>). This design is justified only by tens of TB, ~1M ops/s and no single-AZ dependency.</p></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Estimation, API & Data Model", collapsible: true, html: `
<h3>Assumptions (planning numbers, state them out loud)</h3>
<p>These are assumptions, not facts about any real system: 10¹⁰ live keys, ~50 B key + ~1 KB value ≈ <strong>1 KB/record</strong>. Peak <strong>1M ops/s</strong>, reads:writes = <strong>4:1</strong>. Average ≈ peak ÷ 3. Most writes <strong>overwrite</strong> existing keys, so the live set grows only ~3 TB/yr. ~5% of writes are deletes. One region, <strong>3 AZs, RF = 3</strong> (one replica per AZ), default LOCAL_QUORUM. Per-node ballparks come from <a href="#/topic/bsd-estimation">Estimation</a>: a Cassandra-class node does ~10K-50K writes/s (its revision card plans ~10K) and ~5K-20K reads/s, at the low end when reads hit disk. A node spends one budget on both, so read and write node counts add.</p>

<h3>The numbers, each with its decision</h3>
<pre><code class="language-text">Ops:        peak 1M/s = 800K reads + 200K writes
            avg ≈ 330K/s ≈ 3 × 10¹⁰ ops/day (10⁵ s/day)
Storage:    10¹⁰ × 1 KB = 10 TB logical; × 3 RF = 30 TB
            leveled space amp ~1.1 → ~33 TB on disk; +~10 TB/yr (3 TB × 3.3)
Writes:     200K/s × 3 replicas = 600K replica writes/s
            ÷ ~20K writes/node  → 30 nodes (writes alone)
Reads:      800K/s × 2 replicas (QUORUM) = 1.6M replica reads/s
            ÷ ~20K/node memory-served → 80 nodes
            ÷  ~5K/node disk-bound    → 320 nodes
Combined:   reads + writes share a node: 80 + 30 = 110 nodes at 100%
AZ loss:    lose 1/3 of nodes; survivors take 1.5× → 110 × 1.5 ≈ 165
            → ~165 nodes, ~55 per AZ (at ~10K writes/node: ~210)
Per node:   33 TB ÷ 165 ≈ 200 GB data (+~60 GB/yr)
            records: 3 × 10¹⁰ ÷ 165 ≈ 1.8 × 10⁸
Hot set:    20% of 10 TB = 2 TB logical; any of 3 replicas may serve
            → up to ~6 TB of page cache cluster-wide
            165 × ~64 GB page cache ≈ 10.5 TB  (128 GB boxes)
Bloom:      1.8 × 10⁸ keys × 10 bits ≈ 230 MB/node (fits in RAM)
Disk write: 600 MB/s replica ingest × leveled write amp 10-30×
            ≈ 6-18 GB/s cluster ≈ 36-110 MB/s per node
Network:    ~0.6 GB/s replica writes + ~0.8 GB/s replica read payloads
            (1 data reply per read) + ~0.8 GB/s to clients
            ≈ 2.2 GB/s cluster ≈ ~13 MB/s/node vs ~1.25 GB/s NIC
Hints:      1 node down: 600K ÷ 165 ≈ 3.6K/s × 1 KB ≈ 3.6 MB/s
            → ~13 GB/h → ~39 GB over a 3 h window (spread on peers)
            1 AZ down: 200 MB/s → 720 GB/h → ~2.2 TB over 3 h
Streaming:  new node takes ~200 GB at ~100 MB/s throttle ≈ 35 min
Tombstones: 67K writes/s avg × 5% ≈ 3.3K deletes/s ≈ 3.3 × 10⁸/day
            × 10-day gc_grace ≈ 3.3 × 10⁹ live × ~100 B ≈ 330 GB (×3)</code></pre>

<table>
  <thead><tr><th>Number</th><th>What it decides</th></tr></thead>
  <tbody>
    <tr><td>1.6M replica reads/s + 600K replica writes/s</td><td><strong>Reads drive the node count, not storage.</strong> ~17 nodes would hold the bytes (33 TB ÷ ~2 TB/node); reads need 80 and writes another 30 on the same boxes. At 120 nodes each would run ~92% busy at normal peak (13.3K reads + 5K writes against a ~20K budget), before any AZ loss, which is why the plan is 165. The biggest lever is the consistency level: reading at LOCAL_ONE for stale-tolerant tables halves replica reads. The second is keeping the hot set in RAM, which is the difference between 80 and 320 nodes.</td></tr>
    <tr><td>×1.5 for AZ loss</td><td>With one replica per AZ, losing an AZ keeps 2 of 3 replicas, so QUORUM still works, <em>only if</em> the surviving two-thirds can absorb all the load. Plan ~165 nodes at ~67% utilisation, not 110 at 100%. With estimation's conservative ~10K writes/node, writes need 60 nodes and the plan becomes (80 + 60) × 1.5 ≈ 210.</td></tr>
    <tr><td>~6 TB of hot replicas vs ~10.5 TB page cache</td><td>128 GB boxes. The 20K reads/node assumption holds <em>only if</em> the 80/20 skew holds. If the access pattern flattens, reads go to disk, per-node throughput drops toward ~5K, and NVMe random-read IOPS become the next limit.</td></tr>
    <tr><td>~200 GB/node, ~35 min to stream</td><td>Storage is not the constraint today. Keep density ≲ 1-2 TB/node anyway: at 2 TB a replace streams for ~5-6 h at 100 MB/s, and that is a long window running with one replica missing.</td></tr>
    <tr><td>6-18 GB/s compaction writes</td><td>~36-110 MB/s per node sustained. A default network volume at ~125 MB/s baseline throughput would be saturated by compaction alone. <strong>Use local NVMe</strong> and let replication provide durability: an instance loss is a node replace, and there are two other replicas.</td></tr>
    <tr><td>~39 GB of hints per dead node per 3 h</td><td>Hints are an <em>unbounded write stream unless sized</em>. Cap them by window (3 h) and per-node disk, and throttle replay so it doesn't hit a node that just came back. For an AZ outage (~2.2 TB in 3 h) hints are a convenience; repair is the real recovery path.</td></tr>
    <tr><td>~3.3 × 10⁹ live tombstones</td><td>Deletes cost space and read time for at least 10 days. Repair has to finish across every range inside that window. Delete-heavy or TTL'd data goes in its own tables with time-window compaction.</td></tr>
    <tr><td>~13 MB/s per node network</td><td>The NIC isn't the limit. Cross-AZ traffic is a <em>cost</em> line instead: every write crosses two AZ boundaries. A token-aware client that coordinates in its own AZ avoids a third hop.</td></tr>
  </tbody>
</table>

<div class="callout warn"><div class="callout-title">Sensitivity: which assumption would change the shape?</div>
<p><strong>Skew.</strong> The 80/20 assumption sets the RAM plan, and the RAM plan sets the node count. Ask for the access distribution and confirm it with per-table cache hit rates. <strong>Value size</strong> comes second: at 100 KB values, streaming, compaction and network all grow 100×, while the op count stays put.</p></div>

<h3>API</h3>
<p>Shown as HTTP for readability. A production store uses a binary protocol with a token-aware client that hashes the key itself and sends the request straight to a replica.</p>
<pre><code class="language-text">PUT    /v1/t/{table}/k/{key}?cl=LOCAL_QUORUM&amp;ttl=86400
       body: value bytes (&lt;= 1 MB)
       -&gt; 200 { "ts": 1762862400123456 }       (write timestamp, µs)
       -&gt; 504 { "outcome": "unknown", "acks": 1, "required": 2 }

GET    /v1/t/{table}/k/{key}?cl=LOCAL_QUORUM
       -&gt; 200 value, ETag: "ts:1762862400123456"   | 404

DELETE /v1/t/{table}/k/{key}?cl=LOCAL_QUORUM     (writes a tombstone)

PUT    /v1/t/{table}/k/{key}?cl=LOCAL_SERIAL
       If-Match: "ts:1762862400123456"            (conditional: Paxos path)
       -&gt; 200 | 412 { "current": "ts:1762862409000000" }

POST   /v1/t/{table}/batch-get   { "keys": [...], "cl": "LOCAL_ONE" }
       (&lt;= 100 keys; fanned out per replica set, not a transaction)</code></pre>
<p><strong>The 504 "unknown" is deliberate.</strong> A write that reached 1 of the 2 required replicas is not rolled back. It may become visible after read repair or anti-entropy. Clients that can't tolerate that use the conditional path or write idempotently, re-sending the same value: a later retry carries a newer timestamp and simply overwrites.</p>

<h3>Data model</h3>
<pre><code class="language-text">Logical:   (table, key) -&gt; value
Cell:      key | value | write_ts (int64 µs) | expires_at | is_tombstone
Commit log: append-only segments per node; replayed into the memtable
           on restart; recycled once the memtable is flushed
SSTable:   Data (rows sorted by token, then key) + partition index
           + index summary + Bloom filter + stats (min/max ts, tombstones)
Hints:     hints/{target_node_id}/*  append-only, dropped after window
Metadata:  token map {token -&gt; node}, node -&gt; AZ, schema   (etcd, Raft)
Liveness:  gossip heartbeats + phi accrual detector (not in etcd)</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Architecture & Deep Dives", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
 clients: token-aware driver hashes key -&gt; picks a replica in its own AZ
        |
        v
 +------------------- one region, 3 AZs, RF = 3 -------------------+
 |  AZ-a (~55 nodes)     AZ-b (~55 nodes)     AZ-c (~55 nodes)     |
 |  [n1][n4][n7] ...     [n2][n5][n8] ...     [n3][n6][n9] ...     |
 |                                                                 |
 |  coordinator = any node (prefers a replica of the key)          |
 |   write: send to all 3 replicas, ack the client after W = 2     |
 |   read : data from 1 + digest from 1 (R = 2), repair on mismatch|
 +-----------------------------------------------------------------+
   per node : commit log, memtable, SSTables (+Bloom), compaction
   side     : gossip + phi detector | hints (&lt;= 3 h) | Merkle repair
   metadata : etcd (token map, schema) -- never on the data path
</pre></div>

<h3>Deep dive 1: Placement and membership: who owns a key, and how that changes safely</h3>
<p><strong>Token ring.</strong> Hash the key with Murmur3 to a 64-bit token. Each node owns several positions (vnodes) on the ring, and a key belongs to the first position clockwise from its token. With one token per node, a new node takes load from exactly one neighbour and a dead node dumps it on one neighbour. Vnodes spread both across many peers. (Full background: <a href="#/topic/bsd-bb-partitioning">Partitioning</a>.)</p>
<p><strong>How many vnodes.</strong> Cassandra defaulted to 256 random tokens per node for years. Cassandra 4.0 moved the default to 16 with an allocation algorithm that places tokens to balance load for the keyspace's RF. The reason matters in the interview: with 256 random tokens every node shares ranges with nearly every other node, so at RF = 3 losing <em>any</em> two nodes in different AZs loses quorum for some range, and repair has to talk to everyone. Fewer, well-placed tokens keep balance within a few percent and shrink the set of node pairs that hurt.</p>
<p><strong>Replica placement.</strong> Walk clockwise from the key's token and take the next owners until you have one in each of the 3 AZs (Cassandra's NetworkTopologyStrategy with racks = AZs). Then an AZ loss leaves 2 of 3 replicas for every key, and QUORUM survives. If placement ignored AZs, a single AZ could hold 2 replicas of some ranges and its loss would make those ranges unwritable at QUORUM.</p>
<p><strong>Liveness is not ownership.</strong></p>
<ul>
  <li><strong>Gossip:</strong> every second each node exchanges heartbeat versions with ~1-3 random peers. State reaches all N nodes in O(log N) rounds, a few seconds for 165 nodes.</li>
  <li><strong>Phi accrual failure detector:</strong> each node turns heartbeat inter-arrival times into a suspicion level φ and marks a peer DOWN locally above a threshold (Cassandra's <code>phi_convict_threshold</code>, default 8). DOWN only changes routing: coordinators stop sending reads there and start writing hints.</li>
  <li><strong>Ownership never changes because a node looks down.</strong> Removing or replacing a node is an explicit operation, done by an operator or by automation after a delay (say 30+ min). It is recorded in etcd as one serialized change. Otherwise every GC pause would trigger a rebalance.</li>
</ul>
<p><strong>Adding a node (bootstrap).</strong></p>
<ol>
  <li>Allocate its tokens and record a <em>pending</em> ownership change in etcd.</li>
  <li>Coordinators now write the affected ranges to the old replicas <em>and</em> the joining node. The joiner doesn't count toward reads yet.</li>
  <li>The joiner streams those ranges from current owners: ~200 GB at ~100 MB/s throttle ≈ 35 min here.</li>
  <li>When streaming completes, flip ownership in etcd. The old owners clean up the ranges they no longer own.</li>
</ol>
<p>Step 2 makes the move lossless (writes reach old and new owners), and serializing step 1 stops two concurrent moves from computing conflicting replica sets, which is why Cassandra historically required one bootstrap at a time and is moving to consensus-backed Transactional Cluster Metadata (CEP-21).</p>


<h3>Deep dive 2: The quorum path: what a coordinator waits for and what it promises</h3>
<p><strong>Write.</strong> The coordinator sends the mutation to all 3 replicas. Each one appends to its commit log, applies it to the memtable and acks. The coordinator replies after W acks. The third replica still gets the write; the client just doesn't wait for it. A replica that doesn't answer gets a <strong>hint</strong>: the coordinator stores the mutation on its own disk and replays it when the target comes back, within the hint window.</p>
<p><strong>Read.</strong> At QUORUM (R = 2) the coordinator asks the closest replica for the data and one more replica for a digest (a hash of its answer). If they match, it returns. If they differ, it fetches full data from both, picks the cell with the newest timestamp, returns it, and writes the winner back to the stale replica before replying. That is <strong>blocking read repair</strong>, which preserves monotonic quorum reads. (Cassandra 4.0 removed the old probabilistic background read-repair chance settings; the blocking repair on digest mismatch remains.)</p>
<p><strong>What R + W &gt; N actually gives you.</strong> With N = 3, W = 2, R = 2, any read set overlaps any write set in at least one replica, so a read sees the latest <em>completed</em> write, under these conditions:</p>
<ul>
  <li><strong>The quorums are strict.</strong> Cassandra's are: a hint stored on a non-replica never counts toward QUORUM (only toward CL=ANY). Dynamo and Riak use <em>sloppy</em> quorums: when home replicas are unreachable, the first N <em>healthy</em> nodes on the preference list take the write and their acks count toward W, so a later read from the home replicas can miss it. That trade buys write availability, and it is the one the shopping cart wanted.</li>
  <li><strong>Writes don't race.</strong> Two concurrent writes are resolved by timestamp (deep dive 3), and the "later" one may not be the one the client thinks.</li>
  <li><strong>Reads repair synchronously.</strong> A write that reached 1 replica and timed out is <em>not</em> rolled back. With no or asynchronous read repair (Dynamo/Riak, or reads at ONE), reader 1 can hit that replica and see the new value, then a <em>later</em> reader 2 reads the other two and sees the old one: new-then-old is the non-linearizable anomaly. Cassandra's blocking read repair at QUORUM prevents it for a single key, because the value is written to a quorum before the read returns. What still breaks linearizability there is LWW on concurrent writes under clock skew, and the lack of compare-and-set on a plain quorum register.</li>
  <li><strong>The client reads "timeout" correctly.</strong> The timed-out write can still take effect later. That is legal, but it is an application bug if the caller assumed "failed", which is why the API returns "unknown".</li>
</ul>

<table>
  <thead><tr><th>W / R (N = 3)</th><th>Gives</th><th>Available when</th><th>Use for</th></tr></thead>
  <tbody>
    <tr><td>ONE / ONE</td><td>Fastest; reads may be stale</td><td>1 replica up</td><td>Metrics, caches, presence</td></tr>
    <tr><td>QUORUM / QUORUM</td><td>Reads see completed writes (with the caveats above)</td><td>2 of 3 up</td><td>The default</td></tr>
    <tr><td>LOCAL_QUORUM / LOCAL_QUORUM</td><td>Quorum inside one region; cross-region async</td><td>2 of 3 in the local region</td><td>Multi-region default</td></tr>
    <tr><td>SERIAL (Paxos)</td><td>Linearizable CAS on one key</td><td>Majority of replicas</td><td>Uniqueness, counters with conditions</td></tr>
  </tbody>
</table>

<p><strong>Tail latency.</strong> A QUORUM write's latency is the 2nd-fastest of 3 replicas, so one slow replica is hidden. A read's latency is the slower of the 2 chosen. If one of them is in a GC pause, the read waits. Two mitigations:</p>
<ul>
  <li><strong>Speculative retry:</strong> if a replica hasn't answered by roughly the table's p99 latency, also ask the third replica and take whichever answers first. That costs ~1% extra reads and turns one slow node from a p99 problem into a p99.9 one. Cassandra's per-table <code>speculative_retry</code> defaults to '99p'.</li>
  <li><strong>A latency-aware replica choice</strong> (Cassandra's dynamic snitch), which steers the data request away from a replica that is currently slow.</li>
</ul>
<p>During an AZ outage both mitigations disappear for QUORUM: only 2 replicas remain and both are required. That is the real cost of an AZ loss: higher load (sized at 1.5×) <em>and</em> no spare replica to hedge with.</p>

<h3>Deep dive 3: Concurrent writes: who wins, and when "who wins" is the wrong question</h3>
<p><strong>Last-write-wins.</strong> Every cell carries a write timestamp in µs, set by the coordinator (or by the client, if it supplies one). On merge, the highest timestamp wins. It needs no coordination, and replicas converge because "max" is commutative and idempotent. It fails two ways:</p>
<ul>
  <li><strong>Clock skew.</strong> If coordinator A's clock is 5 ms ahead, A's write at real time t beats B's write at t + 3 ms. B's acknowledged write is silently dropped. NTP keeps skew to around ms on a healthy fleet, but a bad host can drift much further. (Clocks and HLCs: <a href="#/topic/bsd-bb-transactions">Time &amp; IDs</a>.)</li>
  <li><strong>Lost updates even with perfect clocks.</strong> Two clients read <code>cart = [a]</code>, one writes <code>[a, b]</code> and the other <code>[a, c]</code>. LWW keeps one. The problem is read-modify-write, not the clock, and quorums don't fix it.</li>
</ul>

<table>
  <thead><tr><th>Mechanism</th><th>How it resolves</th><th>Cost</th><th>Who uses it</th></tr></thead>
  <tbody>
    <tr><td>LWW timestamps</td><td>Highest timestamp wins</td><td>Free; silently drops one concurrent write</td><td>Cassandra (per cell)</td></tr>
    <tr><td>Version vectors + siblings</td><td>Detects concurrency and returns all siblings; the client merges and writes back</td><td>Client complexity; siblings can pile up</td><td>Dynamo paper, Riak (dotted version vectors since 2.0)</td></tr>
    <tr><td>CRDTs</td><td>Merge is commutative, associative and idempotent (counters, OR-sets)</td><td>Only for data that fits a CRDT; metadata overhead</td><td>Riak data types, Redis Enterprise active-active</td></tr>
    <tr><td>Per-key Paxos CAS</td><td>Linearizable compare-and-set</td><td>~4 round trips (Cassandra LWT, Paxos v1; ~2 with 4.1's Paxos v2); contention retries</td><td>Cassandra LWT at SERIAL/LOCAL_SERIAL</td></tr>
    <tr><td>Per-partition leader (consensus)</td><td>Leader orders all writes; CAS is a local check</td><td>Every write goes via the leader; a minority side can't write</td><td>DynamoDB (Multi-Paxos per partition), TiKV/CockroachDB (Raft)</td></tr>
  </tbody>
</table>

<p><strong>The decision for this design:</strong></p>
<ul>
  <li>Blind whole-value puts use LWW, which is fine for sessions, profiles and device state.</li>
  <li>The conditional API (<code>If-Match</code>) runs Paxos on the key's replicas: prepare/promise, read, propose/accept, commit. That is ~4 round trips, so expect several× the latency of a plain write.</li>
  <li><strong>A key written through Paxos must never also take plain writes.</strong> A plain LWW write carries an arbitrary timestamp and can slip underneath the Paxos ballot ordering, and then the CAS guarantee is gone.</li>
  <li>If a table needs CAS on most writes, it belongs on the consensus-backed variant, not on a leaderless store with Paxos added on top.</li>
</ul>


<h3>Deep dive 4: One node's engine: compaction, deletes and the repair deadline</h3>
<p><strong>Write path.</strong></p>
<ul>
  <li>Append to the commit log, insert into the memtable, ack.</li>
  <li>When the memtable reaches a size threshold, flush it as an immutable SSTable with its Bloom filter, then recycle the commit log segments it covered.</li>
  <li><strong>Durability gap:</strong> Cassandra's default <code>commitlog_sync: periodic</code> acks before fsync and syncs every 10 s. A crash of one replica loses nothing that matters, because 2 others have it. Acked writes are lost only if every replica of a key loses power inside the same window. With one replica per AZ that takes a correlated multi-AZ event. If even that is unacceptable, use <code>group</code> (4.0+) or <code>batch</code> mode, which fsync before acking and add latency.</li>
</ul>
<p><strong>Read path.</strong></p>
<ul>
  <li>Check the memtable, then every SSTable whose Bloom filter says "maybe", newest first by max timestamp, and merge cells by timestamp.</li>
  <li>At ~10 bits per key the Bloom false-positive rate is ~1%, so files without the key cost almost nothing (<a href="#/topic/bsd-bb-probabilistic">Probabilistic</a>). The key cache and the OS page cache serve the hot 20%.</li>
</ul>
<p><strong>Compaction choice: this workload decides it.</strong> It is 80% reads, and most writes are overwrites of existing keys.</p>
<ul>
  <li><strong>Size-tiered (STCS):</strong> cheap writes. But a hot key's versions spread across tiers, so a read checks many files, and stale versions sit in different tiers, so space amplification reaches several× for overwrite-heavy data. Plan ~50% free disk for big compactions.</li>
  <li><strong>Leveled (LCS):</strong> ~1 file per level per read and ~1.1× space. The cost is 10-30× write amplification, which is the 6-18 GB/s cluster-wide (~36-110 MB/s per node) sized earlier. That is acceptable on local NVMe and fatal on a throughput-capped network volume.</li>
  <li><strong>TTL'd append-only tables</strong> go to time-window compaction, where whole SSTables expire together.</li>
  <li>Cassandra 5.0's unified compaction (UCS) can be tuned anywhere between tiered and leveled.</li>
</ul>
<p>See <a href="#/topic/bsd-bb-storage">Storage engines</a> for the amplification table.</p>

<p><strong>Deletes are writes.</strong> A delete writes a <strong>tombstone</strong> cell with a timestamp. Compaction may drop the tombstone and the data it shadows only after <code>gc_grace_seconds</code> (10 days by default). Here that means ~3.3 × 10⁹ live tombstones at any time. Reads must scan past them, and Cassandra warns at 1,000 tombstones scanned per query and aborts at 100,000 by default, which is why queue-like access patterns on this store fail.</p>

<p><strong>The resurrection bug, and why repair has a deadline.</strong></p>
<ol>
  <li>Replica C is down when the delete happens and misses the tombstone. Hints cover it only if C is back within the 3 h window and the coordinator holding the hint survives (hints sit on one node's disk).</li>
  <li>After 10 days, A and B compact the tombstone away.</li>
  <li>C comes back still holding the old value. To anti-entropy, that value now looks like the only version, so repair copies it back to A and B. Deleted data returns.</li>
</ol>
<p>The fix is a schedule, not a feature: <strong>every range is repaired more often than gc_grace</strong> (aim for a 7-day cycle under a 10-day grace), and any node down longer than gc_grace is wiped and replaced, never just restarted.</p>

<p><strong>How repair works, and what it costs.</strong></p>
<ul>
  <li>For each token range, each replica builds a Merkle tree. Leaves hash slices of the range, parents hash their children.</li>
  <li>The replicas compare roots and descend only where the hashes differ, then stream the differing leaf ranges.</li>
  <li>Building the tree means reading the data: ~200 GB/node at ~200 MB/s of spare read bandwidth (an assumption) is ~17 min of I/O per node. Run as sequential sub-range repairs (Reaper-style scheduling), 165 nodes fit inside a week with room to spare.</li>
  <li><strong>The catch is overstreaming.</strong> A tree has a fixed number of leaves (e.g. 2¹⁵), so a range with ~10⁸ records puts ~3K records (~3 MB) under each leaf, and <em>one</em> differing key streams the whole leaf. Smaller sub-ranges per repair session give finer leaves.</li>
  <li><strong>Incremental repair</strong> only compares SSTables not yet marked repaired, which makes repair cost proportional to new data. It was reworked to be reliable in 4.0 (CASSANDRA-9143); run full repair occasionally anyway.</li>
</ul>

<div class="callout insight"><div class="callout-title">Three repair paths, three time scales</div>
<p>Read repair fixes keys someone reads, immediately. Hints fix short outages (≤ 3 h), but they live on one coordinator's disk and are lost if that node dies. Merkle anti-entropy is the only path that covers <em>everything</em>, including cold keys and lost hints. That is why it is mandatory, not an optimisation. (<a href="#/topic/bsd-bb-replication">Replication</a> covers the theory.)</p></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Scaling & Variants", collapsible: true, html: `
<h3>Scaling 10×: 10M ops/s, 100 TB logical</h3>
<p>Naive scaling is ~1,650 nodes in one ring. That's where things break, in this order:</p>
<table>
  <thead><tr><th>Breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Repair inside gc_grace</td><td>10× the data per cycle, and more node pairs. Missing the 10-day deadline means resurrections.</td><td>Incremental repair, sub-range scheduling, more repair parallelism across disjoint ranges. TTL tables on time-window compaction so they barely need repair.</td></tr>
    <tr><td>Cluster size</td><td>Gossip state, schema and topology changes, and streaming coordination all grow with N. Large leaderless rings are usually run at hundreds of nodes, not thousands.</td><td><strong>Cells:</strong> split into ~10 independent clusters of ~165 nodes, with a thin directory (table/tenant → cell) in etcd and cached by clients. A bad deploy or compaction storm hits one cell.</td></tr>
    <tr><td>Density pressure</td><td>2-4 TB per node cuts node count, but replace time grows to 5-11 h at 100 MB/s.</td><td>Keep ≲ 1-2 TB/node.</td></tr>
    <tr><td>Hot partitions</td><td>A single key at 50K reads/s pushes 100K replica reads/s at QUORUM onto 3 nodes, each good for ~20K.</td><td>Detect with top-K per coordinator (<a href="#/topic/bsd-bb-probabilistic">count-min</a>). Serve hot reads from a short-TTL client-side cache, or read at LOCAL_ONE across all 3 replicas. Split hot write keys (key#0..k).</td></tr>
  </tbody>
</table>

<h3>Scaling 100×: 100M ops/s, 1 PB</h3>
<ul>
  <li><strong>Cells everywhere:</strong> ~100 cells. The directory becomes a real service (its own replicated store, with clients caching the map and retrying on a "wrong cell" response). Moving a tenant between cells is an online migration: snapshot plus a change stream, verify, flip, keep reverse replication for rollback (<a href="#/topic/bsd-bb-partitioning">Partitioning</a>).</li>
  <li><strong>Multi-region by default:</strong> 100M ops/s is global traffic. Each region runs its own cells with LOCAL_QUORUM and async cross-region replication (Variant B).</li>
  <li><strong>Hardware tiering:</strong> the hot set alone would be ~200 TB logical. Tables get storage classes: memory-heavy for hot, dense NVMe for warm, object storage for cold SSTables.</li>
  <li><strong>Operations become the product:</strong> automated node replace, compaction throttling, per-tenant admission control at coordinators.</li>
</ul>

<h3>Variant A: "Now every write is compare-and-set"</h3>
<p>Switch families. Use range partitions of a few hundred MB (CockroachDB's default range size is 512 MiB since v20.1, was 64 MiB), each a <strong>Raft group</strong> of 3 replicas, one per AZ:</p>
<ul>
  <li><strong>Writes</strong> go to the range's leader and commit on 2 of 3. CAS is a local check on the leader.</li>
  <li><strong>Reads</strong> are served by the leaseholder without a quorum round trip, as long as its lease is valid. That depends on bounded clock drift, a known caveat.</li>
  <li><strong>Placement</strong> is a directory (range → replicas) kept by a placement driver, and ranges split by size or load.</li>
  <li><strong>The cost:</strong> during a partition the minority side can't write. Leader failover takes a few seconds of unavailability for that range (election timeout plus lease expiry). Thousands of Raft groups per node need batched heartbeats (Multi-Raft).</li>
</ul>
<p>DynamoDB is the managed version of this shape (Multi-Paxos per partition; see Interview Q&amp;A).</p>

<h3>Variant B: "Now make it active-active across 3 regions"</h3>
<ul>
  <li>Use RF 3 per region, reads and writes at LOCAL_QUORUM, and async cross-region replication. No ocean crossing sits in the request path, and a region loss doesn't stop writes elsewhere.</li>
  <li>The price is <strong>conflicts</strong>: the same key can be written in two regions within the replication lag, and LWW picks a winner by timestamp, so clock discipline matters even more. Use per-table rules: LWW for profiles, CRDT counters for counts, and "home region" ownership (writes forwarded to one region) for keys that must not conflict.</li>
  <li>Cross-region repair and hint volume need their own sizing. A region-to-region link outage of an hour piles up that region's whole write stream.</li>
</ul>

<h3>Variant C: "Add a secondary index on a value field"</h3>
<p>Two shapes, both with trade-offs:</p>
<ul>
  <li><strong>Local index per node:</strong> each node indexes only its own data. Writes are cheap, but a query scatter-gathers to every replica set.</li>
  <li><strong>Global index table</strong> partitioned by the indexed value. Index lookups are cheap, but the index is updated asynchronously and lags.</li>
</ul>
<p>Never have clients write base and index tables separately: that unprotected dual write leaves the index wrong forever after a crash between the two. Drive the index from the store's own change log (per-node CDC with a checkpoint, deduplicated by key and timestamp), so a crash replays rather than loses. DynamoDB GSIs are likewise async and eventually consistent.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<table>
  <thead><tr><th>Situation</th><th>What happens</th><th>Handle it by</th></tr></thead>
  <tbody>
    <tr><td>Node down longer than the hint window (3 h)</td><td>Hints stop. Its replicas miss every write after that.</td><td>Repair the node's ranges <em>before</em> it serves reads at ONE. If it was down longer than gc_grace (10 days), wipe and replace it; never restart it.</td></tr>
    <tr><td>Coordinator holding hints dies</td><td>Those hints are gone.</td><td>Anti-entropy is the backstop. This is why "we have hints" never excuses skipping repair.</td></tr>
    <tr><td>Whole AZ down</td><td>QUORUM still works on 2 of 3 replicas, at 1.5× load and with no hedge for slow replicas. ~200 MB/s of hints pile up.</td><td>Sized headroom; cap hint disk; plan a full repair of the AZ's ranges after recovery.</td></tr>
    <tr><td>Two AZs down</td><td>1 of 3 replicas. QUORUM fails for every key.</td><td>A deliberate business choice: allow degraded ONE reads, or reject. Don't switch CL silently in client code.</td></tr>
    <tr><td>Timed-out write</td><td>May exist on 1 replica and appear later.</td><td>"Unknown" semantics; idempotent retry; CAS for invariants.</td></tr>
    <tr><td>Clock jump forward on one coordinator</td><td>Its writes carry future timestamps and win every LWW merge until real time catches up, and any delete with a normal timestamp loses to them.</td><td>Reject client/coordinator timestamps beyond max skew; monitor NTP offset; HLC-style timestamps.</td></tr>
    <tr><td>Large partition (wide row or huge value)</td><td>Compaction, repair and reads of that partition get slow; heap pressure.</td><td>Hard value cap; bucket wide partitions by time or hash; alert on partition size.</td></tr>
    <tr><td>Disk at 80% on STCS</td><td>The big compaction can't run, SSTables pile up, reads slow, and the disk fills anyway.</td><td>Alert at ~50-60% for STCS; leveled for overwrite tables; add nodes early, because streaming also needs headroom.</td></tr>
    <tr><td>Hot key</td><td>One replica set saturates while the cluster looks idle.</td><td>Top-K detection; client cache or read replication; salted keys for writes.</td></tr>
  </tbody>
</table>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>"R + W &gt; N, so it's linearizable."</strong> Overlap needs strict quorums (Cassandra's are; sloppy ones are Dynamo/Riak). Partial writes break it unless reads repair synchronously, and LWW races under skew break it anyway.</li>
  <li><strong>Read-modify-write over LWW</strong> loses updates silently; use CAS, CRDTs or a consensus table, and never mix LWT and plain writes on one key.</li>
  <li><strong>Auto-removing nodes on failure detection.</strong> One GC pause triggers a rebalance of hundreds of GB, the extra load causes more pauses, and the result is a cascade. Removal is a separate, delayed decision.</li>
  <li><strong>No repair schedule</strong>, or one longer than gc_grace. Deleted data comes back weeks later, and nobody connects it to the cause.</li>
  <li><strong>Using the store as a queue</strong> (insert, read, delete). Tombstones pile up at the head of the partition until queries hit the 100K tombstone failure threshold.</li>
  <li><strong>Client retry storms.</strong> 3 retries per timeout triple replica load exactly when the cluster is slow. Use retry budgets and jittered backoff (<a href="#/topic/be-resilience">Resilience</a>).</li>
  <li><strong>Network volumes for an LSM with leveled compaction.</strong> The ~36-110 MB/s of compaction writes eat the volume's throughput cap before client traffic gets any.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: Placement and membership</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How does a request know which nodes store a key?</div><div class="qa-answer">
<p>"The key hashes with Murmur3 to a 64-bit token. Each node owns 16 positions on a token ring, and the first 3 owners clockwise in distinct AZs are the replicas. The client driver holds the token map, so it hashes the key itself and sends the request to a replica in its own AZ, which coordinates. The map changes only through a serialized change in etcd; gossip just spreads liveness."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why 16 positions per node? Why not 1, or 256?</div><div class="qa-answer">
<p>"With 1, adding a node relieves only one neighbour and a dead node's load lands on one neighbour, so balance is poor and recovery is concentrated. 256 random tokens fix that, but every node then shares ranges with almost every other, so at RF 3 losing <em>any</em> two nodes in different AZs drops some range below quorum, and repair has to coordinate with everyone. Cassandra 4.0 moved to 16 tokens placed by an allocator for this reason: balance within a few percent with far less coupling."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · You add a node. Walk me through how it gets data without losing writes during the move.</div><div class="qa-answer">
<p>"Allocate its tokens and record the move as <em>pending</em> in etcd. From that moment, coordinators write the affected ranges to the current replicas <em>and</em> the joiner, while reads still use only the current replicas. The joiner streams those ranges from the owners: ~200 GB at a ~100 MB/s throttle is about 35 minutes. When streaming ends, ownership flips in one etcd change, and the old owners clean up. A write during the move reaches both sides, so nothing falls into the gap between snapshot and cutover."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · The joiner dies at 80% streamed. And separately, why not let two nodes join at once?</div><div class="qa-answer">
<p>"Dying mid-stream is safe: ownership never flipped, so the old replicas still own everything and have every write. Abort the pending change and start again. Joining two at once is the dangerous one: each move computes replica sets from a view of the ring, and two moves against the same old view can leave a range with a replica set neither intended, never streamed. Serializing ownership changes through one consensus log removes that bug class, which is the point of Cassandra's CEP-21 cluster metadata."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 100× there are ~16,000 nodes. Does the ring still work?</div><div class="qa-answer">
<p>"Not as one ring. Gossip state, serialized topology changes and repair pairs all grow with N, and one bad change has a blast radius of the whole fleet. I'd run ~100 cells of ~165 nodes, each its own ring, with a directory mapping table or tenant to cell. Clients cache the map and get a 'moved' response when it's stale. Moving a tenant between cells is an online migration: snapshot, change stream, verify, flip, reverse stream for rollback. One more level of directory partitioning on top of the hashing, not a bigger ring."</p>
</div></div>

<h3>Ladder 2: Quorums and latency</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">What do you pick for N, W and R, and what does that buy?</div><div class="qa-answer">
<p>"N = 3 with one replica per AZ, and W = 2, R = 2 (LOCAL_QUORUM) by default. Any read set overlaps any write set, so a read sees the latest <em>completed</em> write, given strict quorums and no racing writes. An AZ loss leaves 2 replicas, so reads and writes keep working. Stale-tolerant tables can read at ONE and halve replica reads, which here is the difference between ~80 and ~40 nodes of read capacity."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · So with W = R = 2, is it linearizable?</div><div class="qa-answer">
<p>"Not in general. Take a write that reached one replica and timed out. With no or asynchronous read repair (Dynamo/Riak, or reads at ONE), reader 1 hits that replica and sees the new value, then a <em>later</em> reader 2 reads the other two and sees the old one. New-then-old is the anomaly. Cassandra at QUORUM prevents it for a single key, because blocking read repair writes the value to a quorum before returning. What still breaks: LWW on concurrent writes under clock skew, and no compare-and-set on a quorum register. The timed-out write showing up later is legal, but a bug if the client assumed 'failed'. For linearizable CAS I use the Paxos path at SERIAL."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The p99 read latency is 40 ms but p50 is 1 ms. Where does the tail come from in a quorum read?</div><div class="qa-answer">
<p>"A QUORUM read waits for the slower of two replicas, so any replica pausing (a GC pause, a compaction burst, a disk hiccup) shows up directly in the tail. Writes hide one slow replica out of three; reads at R = 2 hide none of the two they chose. I'd check per-replica latency histograms, GC logs, and SSTables-per-read (a compaction backlog makes some keys read many files)."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · How do you cut that tail without changing R?</div><div class="qa-answer">
<p>"Speculative retry: if a replica hasn't answered by about the table's p99, also ask the third replica and use whichever answers first. That adds ~1% more reads and moves a single slow replica from the p99 into the p99.9. Add latency-aware replica selection so the data request avoids a replica that is currently slow. And fix the cause: GC tuning or off-heap memtables for pauses, compaction throughput for the backlog."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Now an AZ is down. What happens to that tail, and to capacity?</div><div class="qa-answer">
<p>"Both get worse together. Only 2 replicas remain and both are needed for QUORUM, so speculative retry has no third replica to go to: every pause on either survivor is in the tail. Each surviving node carries 1.5× load, which is why I sized 165 nodes rather than 110. I'd shed or deprioritise ONE-tolerant bulk traffic and pause repairs and non-urgent compaction during the event. Once the AZ is back, I'd schedule a full repair of its ranges, because ~2.2 TB of hints in 3 hours goes beyond what the hint path should be trusted with."</p>
</div></div>

<h3>Ladder 3: Failure recovery, deletes and repair</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A replica is down for two hours. What happens to writes for its keys?</div><div class="qa-answer">
<p>"Writes still succeed at QUORUM on the other two replicas. For the missing one, the coordinator stores a hint on its own disk. With ~600K replica writes/s spread over 165 nodes, that's ~3.6K/s × 1 KB ≈ 3.6 MB/s, so ~26 GB over two hours, spread across all coordinators. When gossip shows the node is back, coordinators replay the hints to it with a throttle, so a node that just came back isn't flattened."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · It's down for two days instead.</div><div class="qa-answer">
<p>"Hints stop at the 3-hour window, because unbounded hints would fill coordinator disks: the stream is ~13 GB/h per dead node. After that, the node misses writes. When it returns, I don't let it serve as if current. I run repair on its ranges first. Until repair finishes, QUORUM reads are still correct (the other two have the data, and read repair fixes keys as they're read), but ONE reads that land on it would be stale."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · How does repair find what's different without comparing 1.8 × 10⁸ records?</div><div class="qa-answer">
<p>"Merkle trees per range: compare roots, descend only where hashes differ. Building them still reads the data: ~200 GB/node at ~200 MB/s is ~17 minutes of I/O. The weakness is overstreaming: with ~2¹⁵ leaves over ~10⁸ records each leaf covers ~3K records (~3 MB), and one differing key streams the whole leaf."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · What happens if a node comes back after two weeks and you just restart it?</div><div class="qa-answer">
<p>"Deleted data comes back. The node missed the tombstones for keys deleted while it was away. After gc_grace (10 days) the other replicas compacted those tombstones away. Now the returning node's old values look like the only version, so the next repair copies them everywhere. The rule: a node down longer than gc_grace is wiped and replaced (it streams fresh data), never restarted. And every range is repaired on a cycle shorter than gc_grace, say weekly under a 10-day grace."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 10× the data, weekly full repair no longer fits. What then?</div><div class="qa-answer">
<p>"Three levers. Incremental repair compares only SSTables not yet marked repaired, so cost tracks new data, not total data; it was made reliable in 4.0 (CASSANDRA-9143), and I'd still run a full repair occasionally. TTL'd tables move to time-window compaction, where whole files expire and need little repair. And cells: ten clusters of ~165 nodes each repair in parallel. I'd also alert on 'time since last successful repair per range' against gc_grace. That one metric catches the resurrection bug before it happens."</p>
</div></div>

<h3>Ladder 4: Conflicts and compare-and-set</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Two clients write the same key at the same moment. Which value survives?</div><div class="qa-answer">
<p>"Each cell carries a µs write timestamp, and on merge the highest wins: last-write-wins. Every replica converges to the same value regardless of arrival order, because max is commutative and idempotent. It's correct for blind whole-value puts where losing one of two concurrent writes is acceptable: sessions, device state, profile snapshots."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Is 'the highest timestamp' the write that actually happened last?</div><div class="qa-answer">
<p>"Only if clocks agree. If one coordinator runs 5 ms ahead, its write beats a genuinely later write from another coordinator, and that write was acknowledged and then silently lost. NTP keeps skew to around milliseconds on a healthy fleet, but one host with a bad clock can be far off. A clock jump forward is worse: that node's writes win every merge for the size of the jump, including against later deletes. So I bound accepted timestamps to 'now ± max skew', alert on NTP offset, and treat LWW as 'one of the concurrent writes wins', never 'the latest wins'."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The client needs to append to a list stored at the key. What breaks?</div><div class="qa-answer">
<p>"Lost updates, even with perfect clocks. Both clients read [a], one writes [a, b] and the other [a, c], and LWW keeps one. That's a read-modify-write race, and quorums don't help. Options: model it as a CRDT (an OR-set merges both adds deterministically); keep siblings with version vectors and let the client merge, as Dynamo and Riak do; or make the write conditional, 'write [a, b] only if the version is still v1', which needs consensus on that key."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · How does conditional write work on a leaderless store, and what does it cost?</div><div class="qa-answer">
<p>"It runs Paxos among the key's replicas: prepare/promise to win a ballot, read the current value, propose/accept the new value if the condition holds, then commit. That's about 4 round trips, several times a plain write, and under contention ballots collide and retry. One rule is critical: a key written via Paxos must never also take plain LWW writes. A plain write with a high timestamp slips under the ballot ordering and the condition you checked is no longer what's stored."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · Product says 60% of writes will be conditional. Do you keep this design?</div><div class="qa-answer">
<p>"No, that flips the family. At 60% conditional, I'm paying ~4 round trips plus contention on most writes to emulate a leader. Instead, range partitions of a few hundred MB, each a Raft group of 3 replicas across AZs. The leader orders writes, so CAS is a local check plus one quorum round, and leaseholder reads skip the quorum while the lease is valid. That's the DynamoDB shape (Multi-Paxos per partition) and the TiKV/CockroachDB shape (Raft). The cost: a minority side can't write during a partition, and leader failover is a few seconds of unavailability per range."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">Why not just use Redis Cluster for 10 TB and 1M ops/s?</div><div class="qa-answer">
<p>"At ~100K ops/s per instance, 1M ops/s is ~10-20 primaries, so throughput is fine. Capacity isn't: 10 TB in RAM (plus replicas, plus Redis overhead) is ~25-30 TB of memory, and replication is async, so a primary failover can lose acknowledged writes. It's the right answer for a 100 GB hot set with tolerance for small loss. For a durable system of record at 10 TB, an LSM store on NVMe with the hot set in page cache costs a fraction of that."</p>
</div></div>
<div class="qa-block"><div class="qa-question">Why does every write cost three replica writes but a QUORUM read only two replica reads?</div><div class="qa-answer">
<p>"Writes go to all N replicas; the coordinator just waits for W of them. Every replica must eventually have the data, and sending to all is cheaper than relying on repair. Reads only need R answers to guarantee overlap, so the coordinator asks the closest one for data and one more for a digest. The digest still reads from disk to hash the value, which is why I count it as a full replica read in the sizing."</p>
</div></div>
<div class="qa-block"><div class="qa-question">How is this different from DynamoDB internally?</div><div class="qa-answer">
<p>"DynamoDB isn't leaderless. Each partition has 3 replicas across AZs, and Multi-Paxos elects a leader that takes all writes and acks once 2 of 3 have the log entry. Eventually consistent reads can come from any replica; strongly consistent reads go to the leader. Partitions split by size and throughput, and a single partition caps at roughly 3K read units and 1K write units per second. So it gets conditional writes cheaply and gives up per-request quorum knobs. It also uses no sloppy quorums: that's the 2007 Dynamo paper, a different system."</p>
</div></div>
<div class="qa-block"><div class="qa-question">Commit log sync is periodic by default. Isn't that data loss waiting to happen?</div><div class="qa-answer">
<p>"Not for one node: the other two replicas have the write. Acked data is lost only if every replica loses unsynced writes in the same ~10 s window, i.e. simultaneous power loss across AZs. If even that is unacceptable, use group or batch sync and pay the latency."</p>
</div></div>
<div class="qa-block"><div class="qa-question">How do TTLs interact with deletes and compaction?</div><div class="qa-answer">
<p>"An expired cell behaves like a tombstone: reads skip it, and compaction can drop it only after gc_grace, so heavy TTL use costs what deletes cost. On a mixed table, reads scan expired cells until compaction catches up. I put TTL'd, append-only data in its own table with time-window compaction: each SSTable covers one window, and once everything in it has expired the whole file is dropped with no per-cell merge. One trap: TTLs set per write on overlapping windows defeat that, so I keep one TTL per table."</p>
</div></div>
<div class="qa-block"><div class="qa-question">A team wants multi-key atomic updates. What do you tell them?</div><div class="qa-answer">
<p>"Keys on different replica sets have no shared ordering in this design. A 'batch' is several independent writes, and a logged batch only guarantees that all of them will eventually apply, not isolation. If they need atomicity within one entity, I'd model the entity as one partition (partition key + sort key) so the update hits one replica set. If they need cross-entity transactions, that's a transactional store (Spanner-, CockroachDB- or FoundationDB-style) or a saga at the application level (<a href="#/topic/bsd-bb-transactions">Distributed transactions</a>)."</p>
</div></div>
<div class="qa-block"><div class="qa-question">FDE scenario: a customer reports that keys they deleted weeks ago are back. Walk me through it.</div><div class="qa-answer">
<p>"First, confirm the pattern. Are the resurrected keys from one table, one time window, one token range? Do read traces show which replicas return them? Write timestamps tell me whether these are old values coming back or new writes from some client.</p>
<ul>
  <li><strong>Old values:</strong> the classic cause is a replica that missed the tombstones and kept the data past gc_grace. Typical triggers are a node that was down more than 10 days and then restarted rather than replaced, or a repair schedule that silently stopped. I'd check repair history per range against gc_grace and the node's downtime log.</li>
  <li><strong>New writes:</strong> suspect a client still writing, a replay job, or a clock-skewed host whose writes carry future timestamps and beat the delete.</li>
</ul>
<p>Containment: delete again (new tombstones), run a full repair on the affected ranges now, and set gc_grace above the real repair cycle. If a node's clock was wrong, find the writes with future timestamps and fix them. Prevention: alert on 'time since last successful repair per range' at, say, 70% of gc_grace, and make 'down &gt; gc_grace ⇒ replace' a runbook rule, not tribal knowledge."</p>
</div></div>
<div class="qa-block"><div class="qa-question">FDE scenario: p99 reads went from 5 ms to 80 ms after a customer started a nightly cleanup job. What happened?</div><div class="qa-answer">
<p>"A cleanup job is a delete storm: millions of tombstones in the partitions the app reads. Until gc_grace passes and compaction drops them, every read scans past them. I'd check tombstones scanned per read (tablestats and the slow-query or tombstone warnings in the logs), SSTables per read, and pending compactions. Fixes, in order: stop deleting row by row (TTL at write time, or drop whole time-bucketed partitions), move that data to time-window compaction, and keep the app's queries off ranges dominated by deleted rows. Lowering gc_grace helps only <em>if</em> repair reliably runs more often than the new value. Otherwise it trades latency for resurrections."</p>
</div></div>
` }
  ]
});
