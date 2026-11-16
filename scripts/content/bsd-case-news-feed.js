window.PREP_SITE.registerTopic({
  id: "bsd-case-news-feed",
  module: 'backend-sd',
  title: "News Feed (Twitter / Instagram)",
  estimatedReadTime: "60 min",
  tags: ["system-design","case-study","news-feed","twitter","instagram","fan-out","timeline","celebrity","redis","hot-keys","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A news feed shows each user recent posts from the accounts they follow, in a few hundred milliseconds. The usual approach is <strong>fan-out on write</strong>: when someone posts, the post id is pushed into each follower's timeline. For celebrities with millions of followers, you skip that and pull their posts at read time instead.</p>
  <p class="interview-say-why"><span>Why it matters</span> It's the classic example of handling skew, where one user can have a hundred million followers and break a naive design.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into the push versus pull trade-off for celebrity accounts, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Store each tweet once (sharded by tweet id), push its <em>id</em> asynchronously into a capped in-memory timeline for each <em>active</em> follower of a normal author, skip the push for celebrities and pull their recent tweets at read time, then merge, filter and hydrate ids from a tweet cache. The hard parts are the follower-count skew, the 3M/s fan-out write rate, and keeping a denormalised copy honest under deletes, blocks and failures.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Numbers (Drill 1 in <a href="#/topic/bsd-estimation">Estimation</a>):</strong> 200M DAU, 500M tweets/day → ~5K/s avg, <strong>~15K writes/s peak</strong>; ~60K timeline reads/s peak; each read hydrates ~20 tweets → ~1.2M tweet lookups/s; naive fan-out 10¹¹ inserts/day → <strong>~1M/s avg, ~3M/s peak</strong>.</li>
    <li><strong>The fan-out is the system.</strong> Tweet writes (15K/s) are a sharding problem; timeline inserts (3M/s) are 200× bigger and decide the cache fleet, the queue and the worker pool.</li>
    <li><strong>Hybrid fan-out:</strong> push for authors under a follower threshold, pull for those above it. A 100M-follower push is 10⁸ inserts, ~30 s of the <em>whole</em> fleet at peak; pulling it is one hot, cacheable key.</li>
    <li><strong>Push ids, not bodies.</strong> Timeline entries are ~20 B (tweet id, author id, flags). Bodies live once in the tweet store and tweet cache; edits and deletes then touch one row.</li>
    <li><strong>Cap and scope the timeline:</strong> ~800 entries per user, only for users active in the last N days. Inactive users get rebuilt on login by pulling. This bounds memory to a few TB.</li>
    <li><strong>Read path = merge + filter + hydrate:</strong> pushed ids ∪ pull-mode authors' recent ids ∪ your own recent tweets, drop deleted/blocked/muted, fetch bodies with per-node pipelined GETs, cursor-paginate by tweet id.</li>
    <li><strong>Deletes and blocks are filtered at read</strong> (tombstones), then cleaned lazily. Never try to synchronously remove an id from 10M timelines.</li>
    <li><strong>Sharding:</strong> tweets by tweet id (Snowflake, time-sortable), a separate author → tweet ids index by author id, follow graph stored twice (by follower and by followee). Links: <a href="#/topic/bsd-bb-partitioning">Partitioning</a>, <a href="#/topic/bsd-bb-transactions">IDs</a>.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing "push to every follower's feed" as the answer, or arguing push vs pull in the abstract. Push alone dies on one celebrity tweet; pull alone makes every read a 200-way scatter-gather at 60K reads/s. The strong answer is hybrid, with a threshold you can justify from numbers, plus the read-time merge and the edge cases it creates (threshold crossings, deletes, your own tweet showing up immediately).</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Writes are only ~15K/s; the real load is fan-out: 500M tweets × 200 followers is ~10¹¹ timeline inserts a day, ~3M/s at peak. So I push tweet ids asynchronously through a queue, only into timelines of users who were active recently, and only for authors below a follower threshold."</div>
  <div class="revision-say">"Celebrities are pulled at read time: their recent-tweets list is one key read by millions, so it's a hot key I replicate and cache in-process for a second or two. One cached read beats 100M writes, as long as a user follows only a few dozen pull-mode authors."</div>
  <div class="revision-say">"The timeline cache is a derived view, so it can be lost. I'd only rely on that if rebuilds are rate-limited and the read path can degrade to pull-only; otherwise a node loss becomes a rebuild storm on the tweet store."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem</h3>
<p>A news feed shows each user a list of recent posts from the accounts they follow, newest (or best) first, within a few hundred milliseconds. The data is tiny per item and the logic is trivial per item. What makes it hard is the shape of the graph: one post must appear in the feeds of everyone who follows its author, and follower counts range from 0 to over 100M. Every design decision in this case is a reaction to that skew. It is the same problem behind Twitter/X home, Instagram feed, LinkedIn feed and Facebook News Feed, with different answers for different graph shapes.</p>

<h3>Functional requirements</h3>
<ul>
  <li><strong>Post</strong> a tweet (text up to a few hundred chars, optional media references, optional reply/quote target).</li>
  <li><strong>Follow / unfollow</strong> (asymmetric: I can follow you without you following me).</li>
  <li><strong>Home timeline:</strong> paginated tweets from people I follow, plus my own, reverse-chronological for v1.</li>
  <li><strong>User timeline:</strong> one author's own tweets (profile page). Cheap but needed: pull mode depends on it.</li>
  <li><strong>Delete</strong> a tweet; <strong>block / mute</strong> an account; protected (private) accounts.</li>
  <li>Out of scope unless asked: search, trends, DMs, notifications (see <a href="#/topic/bsd-case-notifications">Notification System</a>), like counters, ads.</li>
</ul>

<h3>Non-functional requirements</h3>
<table>
  <thead><tr><th>Requirement</th><th>Target</th><th>What it forces</th></tr></thead>
  <tbody>
    <tr><td>Home timeline latency</td><td>p99 &lt; ~200-300 ms server side</td><td>No per-request scatter-gather across hundreds of shards; precomputed or cached candidate lists.</td></tr>
    <tr><td>Freshness (fan-out lag)</td><td>p99 a few seconds for normal authors; tens of seconds acceptable for huge ones</td><td>Async fan-out is allowed; the post API returns before followers see it.</td></tr>
    <tr><td>Availability</td><td>Reads ~99.99%; writes ~99.9-99.99%</td><td>Timeline must degrade (stale, pull-only) rather than fail. Feeds are AP-leaning; see <a href="#/topic/bsd-bb-consistency">Consistency</a>.</td></tr>
    <tr><td>Durability</td><td>A posted tweet is never lost</td><td>The tweet store is the source of truth and is replicated; timelines are derived and can be rebuilt.</td></tr>
    <tr><td>Consistency</td><td>Eventual for followers; read-your-writes for the author</td><td>The author's own tweets are merged at read time, not waited for from fan-out.</td></tr>
    <tr><td>Correctness of removal</td><td>Deleted / blocked content disappears within seconds</td><td>Filtering at read time, not just async cleanup.</td></tr>
  </tbody>
</table>

<h3>Clarifying questions (and how each answer changes the design)</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Chronological or ranked?</td><td>Ranked (Instagram since 2016, X "For You")</td><td>The timeline cache becomes a <em>candidate source</em>; add feature fetch + a ranking stage with a per-request scoring budget. Precomputed order matters less, candidate recall matters more.</td></tr>
    <tr><td>Follow model: asymmetric or symmetric?</td><td>Symmetric friends with a cap (Facebook-style, ~5,000 friends)</td><td>The celebrity problem mostly disappears for people (fan-out bounded by the cap). It moves to Pages/creators, which you treat as pull-mode.</td></tr>
    <tr><td>How many DAU, posts/day, average follows?</td><td>10K DAU vs 200M DAU</td><td>At 10K DAU: one Postgres, pull at read time with an index on (author_id, id), done. The whole fan-out machinery below is only justified by the 200M answer.</td></tr>
    <tr><td>Largest follower count?</td><td>A few thousand vs 100M+</td><td>Below ~10K max followers, pure push is fine. Heavy tail forces hybrid.</td></tr>
    <tr><td>Freshness SLO?</td><td>"Within a second, always"</td><td>Pure push breaks for big authors; you need pull for them, or a real-time push channel for open clients.</td></tr>
    <tr><td>How deep do users scroll?</td><td>Rarely past a few hundred items</td><td>Cap the materialised timeline (~800); deeper pages fall back to a slower pull path.</td></tr>
    <tr><td>Media-heavy (Instagram)?</td><td>Yes</td><td>Bandwidth dominates: uploads straight to object storage, CDN for reads, multiple renditions. Feed logic unchanged. See <a href="#/topic/bsd-case-video-streaming">Video Streaming</a> for the media path.</td></tr>
    <tr><td>Edits allowed?</td><td>Yes, within a window</td><td>Another reason to push ids only: an edit updates one row and one cache entry.</td></tr>
    <tr><td>Global users, one region or many?</td><td>Many regions</td><td>Replicate tweets once per region and fan out <em>inside</em> each region; never ship timeline entries across the WAN.</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model: Estimation, API, Data", collapsible: true, html: `
<h3>Assumptions (same as Drill 1)</h3>
<p>200M DAU; 500M tweets/day; each user opens the home timeline 10 times/day; 20 tweets per page; average 200 followers (and therefore 200 follows); tweet row ~1 KB with indexes; 10% of tweets carry ~500 KB of media. Assume ~500M accounts exist in total, of which the 200M DAU are the ones worth precomputing for.</p>

<h3>The numbers, each tied to a decision</h3>
<table>
  <thead><tr><th>Quantity</th><th>Arithmetic</th><th>Result</th><th>Decision it forces</th></tr></thead>
  <tbody>
    <tr><td>Tweet writes</td><td>5 × 10⁸ ÷ 10⁵ s</td><td>~5K/s avg, <strong>~15K/s peak</strong></td><td>Above the ~5K/s plan per Postgres primary: the tweet store is sharded from day one (writes alone say ≥ 3 primaries; storage below says far more).</td></tr>
    <tr><td>Timeline reads</td><td>2 × 10⁸ × 10 = 2 × 10⁹/day ÷ 10⁵</td><td>~20K/s avg, <strong>~60K/s peak</strong></td><td>Reads must not do a 200-way scatter-gather each: 60K × 200 = 12M shard reads/s. So precompute (push).</td></tr>
    <tr><td>Hydration lookups</td><td>60K × 20 tweets</td><td><strong>~1.2M tweet lookups/s peak</strong></td><td>A tweet cache in front of the store, read as pipelined GETs grouped per node (a plain MGET across Redis Cluster slots fails with CROSSSLOT); one Redis does ~100K ops/s so this is ≥ 12 nodes by ops alone.</td></tr>
    <tr><td>Fan-out inserts (naive push)</td><td>5 × 10⁸ × 200 = 10¹¹/day ÷ 10⁵</td><td>~1M/s avg, <strong>~3M/s peak</strong></td><td>The biggest number in the system. Async via a queue, a dedicated worker fleet, a sharded in-memory timeline store, and every trick to shrink it (active-only, celebrity skip).</td></tr>
    <tr><td>Read:write ratio</td><td>60K reads vs 15K posts; but 3M inserts vs 60K reads</td><td>4:1 at the API; <strong>1:50 at the timeline store</strong></td><td>The timeline cache is <em>write</em>-dominated. Size it for insert ops, and do not fan out to users who will not read (inactive).</td></tr>
    <tr><td>Tweet storage</td><td>5 × 10⁸ × 1 KB = 500 GB/day × 365</td><td>~180 TB/yr raw, <strong>~550 TB/yr</strong> with 3 replicas</td><td>Storage, not QPS, sets the shard count: at ~2-4 TB per shard that is ~50-90 new shards per year. Favours an LSM wide-column store or many logical shards; tier old tweets to cheaper storage.</td></tr>
    <tr><td>Media</td><td>5 × 10⁷ × 500 KB = 25 TB/day</td><td>~9 PB/yr</td><td>Object storage (erasure coded), presigned uploads, CDN. Media bytes never pass through the tweet service.</td></tr>
    <tr><td>Timeline cache (drill figure)</td><td>800 ids × 8 B × 2 × 10⁸</td><td>~1.3 TB</td><td>Lower bound only, see next row.</td></tr>
    <tr><td>Timeline cache (realistic)</td><td>800 × ~20 B (id + author id + flags) × 2 × 10⁸ = 3.2 TB, + ~30% structure overhead</td><td><strong>~4-5 TB</strong> per copy</td><td>~100 primaries at ~50 GB usable each, plus 1-2 replicas. Use a compact encoding (packed list), not a per-entry object: a stock sorted set this long can cost several times more per entry.</td></tr>
    <tr><td>Timeline cache ops</td><td>3M inserts/s ÷ 100 primaries</td><td>~30K inserts/s per node (~60K ops with trim)</td><td>Fits one Redis node's ~100K ops/s, with pipelining as headroom. Memory and ops agree: ~100 primaries.</td></tr>
    <tr><td>Tweet cache</td><td>tweets from last ~2 days: 10⁹ × 1 KB</td><td><strong>~1 TB</strong></td><td>~20-30 primaries by memory; also satisfies 1.2M lookups/s when batched into per-node pipelines.</td></tr>
    <tr><td>Follow graph</td><td>5 × 10⁸ accounts × 200 = 10¹¹ edges × 2 directions × ~24 B</td><td>~5 TB raw, ~15 TB replicated</td><td>Stored twice (followers-of, following-of), each partitioned by its lookup key. A celebrity's follower list (100M × 8 B = 800 MB) must be chunked, not one row.</td></tr>
    <tr><td>Event stream</td><td>15K tweets/s × ~1 KB</td><td>~15 MB/s</td><td>Two partitions by throughput, but partition count follows consumer parallelism: 64-128 partitions for the fan-out fleet. See <a href="#/topic/be-kafka">Kafka</a>.</td></tr>
    <tr><td>Fan-out workers</td><td>3M inserts/s ÷ ~50-100K pipelined inserts/s per worker</td><td>~30-60 workers at peak</td><td>Provision ~2× for bursts and backlog drain; autoscale on consumer lag, not CPU.</td></tr>
    <tr><td>Egress</td><td>60K pages/s × 20 × 1 KB</td><td>~1.2 GB/s ≈ 10 Gbps text</td><td>Text is trivial. Media worst case: 60K × 20 × 10% × 500 KB ≈ 60 GB/s (~500 Gbps): CDN only. See <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>.</td></tr>
    <tr><td>App servers</td><td>60K reads/s ÷ ~1-2K per box (several downstream calls each)</td><td>~30-60 boxes</td><td>Stateless, ~100 with headroom across zones. Not where the difficulty is.</td></tr>
  </tbody>
</table>
<div class="callout warn"><div class="callout-title">Caveat on the "200 followers" average</div>
<p>The mean follower count is dominated by the tail. Most accounts have far fewer than 200 followers; a small number have millions. So the 10¹¹ figure is what naive push would cost. Skipping pull-mode authors removes a large share of it (how much depends on your graph: measure the fraction of follower <em>edges</em> that point at accounts above the threshold). Skipping inactive followers removes more. Plan capacity on the naive number and enjoy the headroom.</p></div>

<h3>API</h3>
<pre><code class="language-text">POST   /v1/tweets                       Idempotency-Key: &lt;uuid&gt;
       { text, media_ids[], reply_to? }  → 201 { tweet_id, created_at }

GET    /v1/timeline/home?cursor=&lt;tweet_id&gt;&amp;limit=20
       → { tweets: [ {id, author, text, media, counts} ], next_cursor }

GET    /v1/users/{user_id}/tweets?cursor=&lt;tweet_id&gt;&amp;limit=20
DELETE /v1/tweets/{tweet_id}             → 204 (tombstone, async cleanup)
PUT    /v1/users/{user_id}/followers/me  → follow   (idempotent)
DELETE /v1/users/{user_id}/followers/me  → unfollow (idempotent)
POST   /v1/media/uploads                 → presigned URL (bytes go to S3)</code></pre>
<ul>
  <li><strong>Cursor, not offset.</strong> The cursor is "give me ids older than X". New tweets arriving at the top do not shift pages, so no duplicates or gaps while scrolling.</li>
  <li><strong>Idempotency-Key on POST</strong> so a retried post on a flaky mobile network does not create two tweets. See <a href="#/topic/bsd-bb-transactions">Distributed Transactions, Time &amp; IDs</a>.</li>
  <li><strong>Follow as PUT</strong> on a resource: retrying is harmless.</li>
  <li>A "newer than" call (<code>?since=&lt;tweet_id&gt;</code>) powers pull-to-refresh and the "N new posts" pill.</li>
</ul>

<h3>Data model</h3>
<pre><code class="language-text">tweets              PK tweet_id (Snowflake, 64-bit)   shard: hash(tweet_id)
  tweet_id, author_id, text, media_refs[], reply_to, quote_of,
  created_at, edited_at, visibility, deleted_at

author_tweets       PK (author_id, tweet_id DESC)     shard: author_id
  -- "user timeline" index and the pull path's source; ids only

following           PK (follower_id, followee_id)     shard: follower_id
followers           PK (followee_id, bucket, follower_id) shard: followee_id
  -- bucket chunks huge follower lists (e.g. 10K ids per bucket)

user_meta           PK user_id
  follower_count, fanout_mode ('push'|'pull'), last_active_at, protected

timeline cache      key tl:{user_id}  → packed list, newest first, cap 800
  entry = tweet_id(8) | author_id(8) | flags(4)   (~20 B)
  -- retweet: tweet_id = original, author_id = retweeter, flags = RT

author recent cache key ar:{author_id} → last ~100 tweet ids (pull mode)
  -- author_tweets + ar: maintained by a tweet.created consumer
tweet cache         key t:{tweet_id}  → serialized tweet (~1 KB)
tombstones          set of deleted tweet ids, recent days (read filter)</code></pre>
<ul>
  <li><strong>Why tweets by tweet_id and not author_id:</strong> sharding by author puts a prolific or viral author's entire write and read load on one shard. By tweet id, writes spread evenly. The cost is that "tweets by this author" needs the separate <code>author_tweets</code> index, which is narrow (ids only) and cheap to keep. This matches Drill 1.</li>
  <li><strong>Why the follow graph is stored twice:</strong> fan-out asks "who follows X?" (by followee) and the read path and UI ask "whom does Y follow?" (by follower). One table partitioned one way makes the other question a scatter-gather. Write both, from one event, with the outbox pattern (see <a href="#/topic/be-event-driven">Event-driven</a>).</li>
  <li><strong>Snowflake ids</strong> are time-ordered, so tweet_id doubles as the sort key and the cursor, and the timeline needs no separate timestamp. Clock-skew caveats in <a href="#/topic/bsd-bb-transactions">IDs</a>.</li>
  <li><strong>Store choice:</strong> tweets are immutable-ish, append-heavy and accessed by key: an LSM wide-column store (Cassandra-like; Twitter built its own, Manhattan) or many logical Postgres shards both work. Reasoning in <a href="#/topic/bsd-bb-storage">Storage Engines</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics: Architecture and Deep Dives", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
  Client ───── media bytes ─────► Object store ◄── CDN ◄── Client
    │
    ▼
  LB / API gateway (auth, rate limit)
    │
    ├── POST /tweets ──► Tweet service ──► Tweet store (by tweet_id)
    │                       │   one local txn: tweet row + outbox row
    │                       ▼   (relay / CDC publishes the outbox)
    │                  Kafka: tweet.created  (partitioned by author_id)
    │                       │
    │                       ├──► Author-index consumer (idempotent)
    │                       │      upsert author_tweets (author_id,
    │                       │      tweet_id); update ar:{author}
    │                       ▼
    │                  Fan-out service ──► followers (by followee_id)
    │                    │  if author.fanout_mode = pull: stop here
    │                    │  else: chunk followers, keep active ones
    │                    ▼
    │                  Timeline cache  tl:{user}  (Redis, ~100 shards)
    │
    └── GET /timeline ─► Timeline service
                          1. read tl:{me}           (pushed ids)
                          2. read ar:{a} for pull-mode followees
                          3. my own head (author_tweets) + client's
                             optimistic just-posted tweet
                          4. merge by id, dedupe, drop tombstoned,
                             blocked, muted
                          5. pipelined GETs per node, Tweet cache
                             (miss → Tweet store), users from User cache
</pre></div>
<p>Two paths, deliberately decoupled. The write path is synchronous only as far as one local transaction on the tweet's shard: the tweet row plus its outbox row (see <a href="#/topic/bsd-bb-transactions">outbox</a>). Nothing else is written in the request, because <code>author_tweets</code> lives on a different shard (by author_id) and <code>ar:</code> in Redis: writing them separately after the commit means a crash in between leaves a celebrity's tweet in the store but invisible to every follower, since pull-mode followers only ever see it via <code>ar:</code>. Instead an idempotent consumer of <code>tweet.created</code> upserts <code>author_tweets</code> on (author_id, tweet_id) and updates <code>ar:</code>, retrying until it succeeds; on an <code>ar:</code> miss the read path rebuilds it from <code>author_tweets</code>. With the LSM-store option there is no local transaction across tables, so use CDC on the tweet table (or a logged batch) as the event source. Everything after Kafka is asynchronous, retryable and idempotent. The read path touches only caches in the common case and degrades to the stores when caches miss.</p>

<h3>Deep dive 1: fan-out and the celebrity threshold</h3>
<p>Three strategies, and why the numbers kill two of them on their own:</p>
<table>
  <thead><tr><th>Strategy</th><th>Write cost per tweet</th><th>Read cost per timeline</th><th>Where it breaks here</th></tr></thead>
  <tbody>
    <tr><td>Pull (fan-out on read)</td><td>1 row + 1 index entry</td><td>Fetch recent ids from each of ~200 followees, k-way merge</td><td>60K reads/s × 200 = ~12M index reads/s, spread across every shard. p99 is set by the slowest of 200 calls.</td></tr>
    <tr><td>Push (fan-out on write)</td><td>F inserts (F = followers)</td><td>1 read of a precomputed list</td><td>One 100M-follower tweet = 10⁸ inserts, ~30 s of the entire 3M/s fleet, or minutes of its fair share. Followers see it late; everyone else's tweets queue behind it.</td></tr>
    <tr><td>Hybrid</td><td>F inserts if F &lt; threshold, else 0</td><td>1 precomputed list + P cached lists (P = pull-mode followees)</td><td>Needs a threshold, a merge, and handling of authors who cross it.</td></tr>
  </tbody>
</table>

<h4>Why pull is cheap for celebrities specifically</h4>
<p>Compare per day for one author with F followers who tweets T times a day, followed by users who each open the feed R ≈ 10 times:</p>
<ul>
  <li><strong>Push:</strong> T × F writes to <em>F distinct keys</em> across the whole cache fleet. Nothing can be shared or batched across followers.</li>
  <li><strong>Pull:</strong> R × F reads, but all of the <em>same key</em> (<code>ar:{author}</code>). A key read by millions is the ideal cache object: replicate it, and keep it in each Timeline-service process for 1-2 s. 100 app servers re-fetching it once a second is 100 reads/s for that celebrity, regardless of F.</li>
</ul>
<p>So pull cost per author is nearly flat in F, while push cost grows linearly. Push wins for small F because it makes the read a single key; pull wins for large F because shared reads collapse into a few. The crossover sits where F is large enough that the push burst hurts freshness and fleet fairness. In practice that lands somewhere between ~10K and ~1M followers; Twitter's exact rule is not public and has changed over time, so present it as a tunable.</p>

<h4>The read-side limit on pull</h4>
<p>Pull's cost moves to the reader in proportion to P, the number of pull-mode accounts they follow. If a user follows 3,000 celebrities, the merge reads 3,000 lists. Bound it: cap P by reading only the top-N pull-mode followees by recent engagement, or have a background job pre-merge a "celebrity sub-timeline" for heavy followers. Lowering the threshold shrinks fan-out but raises P for everyone, so the threshold is a trade-off you watch with two metrics: fan-out inserts/s and p99 pull-merge width.</p>

<h4>Fan-out mechanics that matter</h4>
<ul>
  <li><strong>Chunk the work.</strong> The tweet event becomes jobs of ~1K-10K follower ids each (read from the bucketed <code>followers</code> table). Chunks parallelise across workers, retry independently and keep each job short.</li>
  <li><strong>Active-only.</strong> Skip followers whose <code>last_active_at</code> is older than ~N days (Twitter described doing this around 2012-13). Their timeline is rebuilt on next login. This is free capacity: a pushed entry nobody reads is pure waste in a store that is 50:1 write-heavy.</li>
  <li><strong>Pipeline by cache shard.</strong> A worker groups a chunk's inserts by Redis shard and sends each group as one pipeline (push + trim per key). That is how one worker reaches ~50-100K inserts/s.</li>
  <li><strong>Priority lanes.</strong> Separate topics or consumer groups for small and mid-size authors, so a 900K-follower author just under the threshold cannot starve the lane serving everyone else.</li>
  <li><strong>Idempotent inserts.</strong> Kafka delivery is at-least-once, so a chunk can be applied twice. Either use a structure where re-insert is a no-op (sorted set keyed by tweet id) or accept duplicates in a compact list and dedupe by tweet id at read time. The second is what this design does (see deep dive 2).</li>
</ul>

<h3>Deep dive 2: the timeline cache and the read path</h3>
<h4>Encoding: why it is a packed list</h4>
<p>Each user's timeline is ~800 entries of ~20 bytes. Two natural Redis encodings:</p>
<table>
  <thead><tr><th>Encoding</th><th>Pros</th><th>Cons</th></tr></thead>
  <tbody>
    <tr><td>Sorted set (score = tweet id)</td><td>Re-inserts are no-ops; always sorted even if fan-out arrives out of order; range by score = cursor pagination for free</td><td>Beyond a small size (Redis 7 default: 128 entries, <code>zset-max-listpack-entries</code>) it switches to a skiplist + hash, which costs several times the 20-byte payload per entry. At 800 entries × 200M users that is the difference between ~4-5 TB and ~15-20 TB (3-5× more).</td></tr>
    <tr><td>List of packed fixed-width entries</td><td>Compact (stored in listpack nodes, close to payload size); push + trim is O(1)-ish per insert</td><td>Duplicates on retry; slightly out of order when two fan-outs race</td></tr>
  </tbody>
</table>
<p>At this scale memory decides, so use the compact list and pay the cheap fix at read time: read ~100 entries, sort by tweet id and dedupe in the Timeline service (microseconds), then take the page. Twitter described a similar choice publicly (around 2012-13): a Redis-based home timeline of ~800 entries, kept only for users active in roughly the last 30 days, replicated ~3×, with custom compact structures. Treat the details as historical; the reasoning is what interviewers want. Measure real overhead with <code>MEMORY USAGE</code> before sizing.</p>

<h4>The read, step by step</h4>
<ol>
  <li><strong>Pushed ids:</strong> a list has no range-by-id, so read <code>tl:{me}</code> whole (≤ ~16 KB) or by index range, then locate the cursor id in it and take the entries older than it. One round trip to one shard.</li>
  <li><strong>Pull-mode ids:</strong> for each pull-mode followee (kept in a small per-user list derived from <code>following</code> + <code>fanout_mode</code>), read <code>ar:{author}</code> from the in-process L1 or the replicated Redis key. Usually a handful to a few dozen keys, read as pipelined GETs grouped per cache node (or co-located with hash tags), since MGET across Redis Cluster slots fails with CROSSSLOT.</li>
  <li><strong>Own tweets:</strong> read my <code>author_tweets</code> head, and merge the client's optimistic copy of a just-posted tweet (the client sends nothing extra; it simply keeps the tweet it just created at the top until the server's page contains that id). That covers the gap while the author-index consumer catches up.</li>
  <li><strong>Merge</strong> the sorted streams by tweet id (k-way heap merge), dedupe, take ~20 plus slack for filtering.</li>
  <li><strong>Filter:</strong> drop ids in the tombstone set, authors I block or mute (or who block me), protected authors I no longer follow. Author id is stored in the entry precisely so this works <em>before</em> hydration. For a retweet that slot holds the retweeter (with the RT flag), so blocks and mutes against the <em>original</em> author are enforced at hydration, once the original's author is known.</li>
  <li><strong>Hydrate</strong> with pipelined GETs on the tweet cache grouped per node (cross-slot MGET fails with CROSSSLOT), then the user cache for author names and avatars. Misses fall through to the stores with request coalescing.</li>
  <li>Return the page and <code>next_cursor</code> = last tweet id.</li>
</ol>
<p>Latency budget: steps 1-3 run in parallel (~1-5 ms each in-DC), merge and filter are in-memory, hydration is one or two parallel waves of per-node pipelines (~5-10 ms). End to end ~20-50 ms typical, which leaves headroom under a 200-300 ms p99 for tail effects and ranking later.</p>

<h4>Cache misses and rebuilds</h4>
<p>A miss on <code>tl:{me}</code> happens for an inactive user returning, a new user, or after a cache node loss. Rebuild = pull: read the recent ids of everyone they follow from <code>author_tweets</code>, merge, write the top 800 back, and from then on fan-out keeps it current. A rebuild costs ~200 index reads, which is fine for one user and dangerous for a million at once. So rebuilds are queued and rate-limited, the first page is served from a cheaper partial merge (e.g. the 50 most recently active followees), and the full rebuild finishes in the background. See the ladders for the node-loss storm.</p>

<h3>Deep dive 3: storing tweets, authors and the graph under skew</h3>
<h4>Tweet store sizing: storage beats QPS</h4>
<p>Writes say ≥ 3 Postgres primaries (15K/s ÷ ~5K). Storage says ~180 TB/year raw. If each shard should stay at ~2-4 TB so backups, rebuilds and replica catch-up remain hours rather than days, that is ~50-90 new shards a year. Two sound options:</p>
<ul>
  <li><strong>LSM wide-column store</strong> (Cassandra-like): append-friendly, adds nodes linearly, compression on near-immutable rows, TTL-free but tierable. Write path is cheap; reads by key are fine because almost all reads hit the tweet cache first.</li>
  <li><strong>Postgres with thousands of logical shards</strong> mapped onto a growing set of physical hosts: familiar, transactional, but you own resharding (see <a href="#/topic/bsd-bb-partitioning">Partitioning</a>).</li>
</ul>
<p>Either way, <strong>tier by age</strong>: reads concentrate on the last few days, so tweets older than a few months can move to denser, cheaper nodes or columnar storage behind the same key lookup.</p>

<h4>Hot tweets (one viral tweet, 50M views in an hour)</h4>
<p>Sharding by tweet id spreads tweets, not views. A viral tweet's id appears in tens of millions of timelines, so its body is requested ~50M ÷ 3,600 ≈ 14K times a second on average, and several times that in the first minutes. That is 1% of total hydration traffic but a large slice of the ~100K ops/s of the <em>one</em> cache shard that holds it, on top of that shard's normal load. A few such tweets on one shard and it saturates. Fixes, in order:</p>
<ol>
  <li><strong>In-process L1 cache</strong> in the Timeline service for the hottest few thousand tweet bodies, 1-5 s TTL. Detect hotness with a sampled top-K counter (see <a href="#/topic/bsd-bb-probabilistic">Probabilistic Structures</a>).</li>
  <li><strong>Replicate hot keys</strong> across k cache nodes (t:{id}#0..k−1), pick one at random on read.</li>
  <li><strong>Keep counters out of the body.</strong> Likes and retweet counts change every millisecond on a viral tweet; if they live in the cached tweet object you invalidate the hot key constantly. Serve counts from a separate, approximately-updated counter service and merge at response time.</li>
</ol>

<h4>The follow graph and the 100M-follower list</h4>
<p>"Who follows X?" for X with 100M followers is ~800 MB of ids. Bucketing <code>followers</code> by (followee_id, bucket) lets the fan-out service stream it in chunks and lets the storage spread one celebrity across many partitions. For pull-mode authors the fan-out service never reads that list at all, which is another reason the threshold matters. Follow and unfollow are small (thousands/s) but must update both directions; use one event and the <a href="#/topic/be-event-driven">outbox</a> so the two sides converge.</p>

<h4>The author index is the pull path</h4>
<p><code>author_tweets</code> is keyed by author_id, so one author's ids are on one shard. For a celebrity that shard sees heavy reads, which is why the <code>ar:{author}</code> cache (last ~100 ids, replicated, plus in-process L1) sits in front of it. The cache is maintained by the same idempotent <code>tweet.created</code> consumer that upserts <code>author_tweets</code>, so it is warm for an active celebrity; if it is missing or evicted, the read path rebuilds it from <code>author_tweets</code> (with request coalescing so a million readers trigger one rebuild).</p>

<h3>Deep dive 4: keeping a denormalised feed honest</h3>
<p>Push copies tweet ids into ~10¹¹ places a day. Every change to "what should be visible" then has to reach those copies, or be enforced somewhere they all pass through. That somewhere is the read path.</p>
<table>
  <thead><tr><th>Event</th><th>Read-time enforcement (seconds)</th><th>Eventual cleanup</th></tr></thead>
  <tbody>
    <tr><td>Tweet deleted</td><td>Tombstone the row; add id to a tombstone set checked during filtering; evict <code>t:{id}</code></td><td>Optional async removal from timelines; otherwise the entry ages out of the 800 cap</td></tr>
    <tr><td>Tweet edited</td><td>Nothing in timelines (ids only); update the row and invalidate <code>t:{id}</code></td><td>None</td></tr>
    <tr><td>Unfollow</td><td>Filter entries whose author is no longer in my following set (cached per user)</td><td>Async job removes that author's entries from <code>tl:{me}</code></td></tr>
    <tr><td>Block / mute</td><td>Filter by author against my block/mute set</td><td>Same async purge</td></tr>
    <tr><td>Account goes protected</td><td>Hydration checks visibility against the viewer</td><td>Remove from non-followers' timelines</td></tr>
    <tr><td>Author suspended / legal takedown</td><td>Author-level deny flag checked at hydration; purge CDN for media</td><td>Bulk purge job</td></tr>
  </tbody>
</table>
<p>The rule: <strong>the read path is the enforcement point; async cleanup only saves memory and work.</strong> That is what makes it safe for fan-out to be eventually consistent. It also handles the race where a delete happens while that tweet's fan-out is still in flight: the late insert lands, and the filter hides it.</p>

<h4>Ordering and duplicates</h4>
<ul>
  <li>Snowflake ids sort by (ms timestamp, worker, sequence). Two tweets minted ms apart on machines with a few ms of skew can sort backwards. For a feed that is invisible; do not promise more. See <a href="#/topic/bsd-bb-transactions">clock caveats</a>.</li>
  <li>Fan-out of tweet B can finish before tweet A's (different chunks, different workers). The list is then slightly out of order; the read path sorts the window it reads, so the user never sees it.</li>
  <li>Retries can insert the same id twice; the read-side dedupe handles it. Retweets of the same original by three people you follow are a product dedupe ("X and 2 others reposted"), keyed by the original tweet id.</li>
</ul>

<h4>Read-your-writes, precisely</h4>
<p>The author must see their tweet on refresh even if fan-out is 10 s behind. Since <code>author_tweets</code> is itself filled asynchronously by the consumer, merging its head is not enough on its own. Two options: the client keeps an optimistic copy of the tweet it just posted and merges it into the feed until the server's page includes that id (cheap, and what most apps do); or, for a short window after posting, the server reads the author's own head from the tweet shard's primary by the returned tweet_id until the consumer has caught up past it. Either way there is no coupling to the fan-out pipeline. See <a href="#/topic/bsd-bb-replication">Replication</a> and <a href="#/topic/bsd-bb-consistency">Consistency</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples: Scaling and Variants", collapsible: true, html: `
<h3>Scaling 10× (2B DAU-equivalent load: ~150K tweet writes/s, ~30M naive inserts/s peak)</h3>
<table>
  <thead><tr><th>What breaks first</th><th>Why (numbers)</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Timeline cache ops</td><td>30M inserts/s ÷ ~30K per node = ~1,000 primaries if nothing else changes</td><td>Lower the celebrity threshold (shift more edges to pull), tighten "active" from N days to fewer, and batch: buffer a user's inserts for ~100 ms and apply them as one write. Batching cuts ops more than it cuts bytes.</td></tr>
    <tr><td>Timeline cache memory</td><td>~40-50 TB per copy</td><td>Shrink the cap for low-engagement users (800 → 200), tiered storage (hot users in RAM, the rest on an SSD-backed KV), or store only the last few days and pull older.</td></tr>
    <tr><td>Fan-out queue lag</td><td>Bursts (news events) exceed steady-state worker capacity</td><td>Priority lanes, autoscaling on lag, shed work by delaying fan-out to low-activity users first.</td></tr>
    <tr><td>Tweet store growth</td><td>~5.5 PB/yr replicated</td><td>Age tiering becomes mandatory; compression; erasure coding for cold tiers instead of 3× replication.</td></tr>
    <tr><td>Tweet cache</td><td>~12M lookups/s, ~10 TB hot set</td><td>Larger fleet plus in-process L1 for the top tweets; hot-key replication becomes routine, not exceptional.</td></tr>
  </tbody>
</table>

<h3>Scaling 100× (~1.5M writes/s, ~300M naive inserts/s)</h3>
<p>At this point push stops being the default and becomes the optimisation. What changes:</p>
<ul>
  <li><strong>Pull-first with precomputed read caches.</strong> Each author has a recent-tweets list (the <code>ar:</code> cache, for everyone, not just celebrities). A user's timeline is computed on read as a merge of followees' lists, and the merged result is cached for a short time (seconds to minutes) per active user. Push survives only for the small, high-engagement set where read latency must be minimal.</li>
  <li><strong>Regionalised fan-out.</strong> Replicate each tweet once per region (bytes: 1.5M/s × 1 KB = 1.5 GB/s per region, fine) and fan out inside each region only to followers homed there. Timeline entries never cross the WAN.</li>
  <li><strong>Media:</strong> already CDN; at this scale it means caches embedded in ISPs, see <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>.</li>
</ul>

<h3>Variant 1: "Now make it ranked" (X "For You", Instagram feed)</h3>
<div class="diagram"><pre>
  Generic funnel (exact stage sizes vary by product):
  candidates ──► features ──► light ranker ──► heavy ranker ──► mix
  ~1-2K           author,      optional cheap   big model on     dedupe,
  in-network:     engagement,  prune stage      what survives    ads,safety,
  tl + ar: lists  freshness                                      diversity
  out-of-network:
  embeddings/graph
</pre></div>
<ul>
  <li>The timeline cache becomes a <strong>candidate source</strong>, and recall matters more than order. Twitter's 2023 open-source description talked about ~1,500 candidates per request, roughly half in-network, scored by the heavy ranker; treat those numbers as a snapshot. The diagram above is a generic funnel, not that pipeline.</li>
  <li><strong>The new bottleneck is scoring:</strong> 60K reads/s × ~1,500 candidates ≈ 90M candidate scorings/s. Where that is too costly for the heavy model, a cheap first stage prunes first; either way features are precomputed and cached by author and tweet.</li>
  <li><strong>Pagination changes:</strong> the cursor can no longer be a tweet id. Store the ranked list for the session (a short-lived snapshot id) so page 2 is consistent with page 1.</li>
  <li><strong>Freshness vs quality:</strong> blend in a few newest items so the feed does not feel stale, and re-rank on refresh.</li>
</ul>

<h3>Variant 2: "Facebook-style friends with a 5,000 cap"</h3>
<p>Symmetric, capped friendship bounds fan-out per post to 5,000, so pure push becomes viable for people. The celebrity problem moves to Pages and Groups, which are pull-mode. Facebook historically leaned on fan-out-on-read with heavy caching and ranking for News Feed, which shows both approaches survive at scale when the read path is engineered for it.</p>

` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>An author crosses the threshold</h3>
<p>Going push → pull: their tweets already in followers' timelines stay there; new tweets come via pull; the read merge dedupes by tweet id so nothing doubles. Going pull → push: the next tweets are pushed, but earlier ones are only reachable via pull, so keep pulling that author for a window (say a few days) after the flip. Use hysteresis (push below 80K, pull above 120K, for example) so an author hovering at the line does not flap. The <code>fanout_mode</code> flag is read by both fan-out and read paths, so cache it with a short TTL and tolerate both modes briefly.</p>

<h3>A user follows thousands of pull-mode accounts</h3>
<p>The read merge widens to thousands of keys. Cap the merge to the top-N pull-mode followees by engagement, or precompute their celebrity sub-timeline in the background.</p>

<h3>Timeline cache node lost</h3>
<p>~1% of active users (one of ~100 primaries) lose their timelines at once. If the replica promotes, nothing visible happens. If it does not, ~2M users rebuild at once: a storm of ~400M <code>author_tweets</code> reads. Rate-limit rebuilds, serve pull-only partial pages meanwhile, and never let rebuilds starve normal reads.</p>

<h3>Delete during in-flight fan-out</h3>
<p>The tombstone check at read time hides late inserts. Without it, a deleted tweet can reappear in timelines filled after the delete.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Fanning out full tweet bodies</h3>
<p>Multiplies memory by ~50 (1 KB vs ~20 B) and turns every edit or delete into a fan-out. Push ids; hydrate from one copy.</p>

<h3>Synchronous fan-out in the POST request</h3>
<p>The author waits for 200 (or 10⁸) inserts, and one slow cache shard fails the post. Commit the tweet and the outbox event, return 201, fan out asynchronously.</p>

<h3>Sharding tweets by author_id</h3>
<p>Gives cheap "tweets by author" but puts each celebrity's write and read load, and storage growth, on one shard. Shard by tweet id plus an author index, as in Drill 1.</p>

<h3>One row holding a celebrity's follower list</h3>
<p>100M ids in one row or one partition breaks storage limits and can't be streamed. Bucket it.</p>

<h3>Non-idempotent fan-out with no read-side dedupe</h3>
<p>At-least-once delivery plus list push means duplicates on every retry. Either use idempotent inserts or dedupe by id when reading. Pick one deliberately.</p>

<h3>Treating the timeline cache as the source of truth</h3>
<p>If you cannot rebuild every timeline from <code>author_tweets</code> + <code>following</code>, a cache loss is data loss. The cache must be a pure derived view.</p>

` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Ladder 1: push vs pull, down to the threshold</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How does a tweet get into its followers' home timelines?</div><div class="qa-answer">
<p>"The tweet service writes the tweet row and an outbox event in one transaction and returns. A relay publishes <code>tweet.created</code> to Kafka. One idempotent consumer upserts the author index and the author's <code>ar:</code> cache. The fan-out service reads the author's followers in chunks, keeps the ones active in the last N days, and appends the tweet id (plus author id and flags, ~20 bytes) to each one's timeline list in Redis, trimmed to 800. If the author is above a follower threshold we skip all of that; their tweets are pulled at read time and merged."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why push at all? Pull is simpler and has no fan-out.</div><div class="qa-answer">
<p>"Because of the read numbers. 60K timeline reads/s at peak, each needing recent tweets from ~200 followees, is ~12M index reads a second spread across every shard, and each request's latency is the slowest of ~200 calls. Push turns the read into one key on one shard. We pay on write, ~3M inserts/s at peak naively, but those are cheap in-memory appends, asynchronous, and nobody waits for them."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · And when someone with 100M followers tweets?</div><div class="qa-answer">
<p>"That one tweet is 10⁸ inserts. Our whole fleet at peak does ~3M/s, so it's ~30 seconds of everything, or many minutes of a fair share, and every normal author's tweets queue behind it. So that author is pull-mode: no fan-out. At read time each follower reads <code>ar:{author}</code>, the last ~100 ids. That key is read by millions of users, so it's replicated and cached in each Timeline-service process for a second or two. With 100 app servers it's ~100 Redis reads/s for that author, regardless of follower count."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · How do you pick the threshold? Give me a number and defend it.</div><div class="qa-answer">
<p>"I'd start around 100K-1M followers and tune with two metrics. Lowering it cuts fan-out inserts/s; raising it narrows the read merge. So I'd plot fan-out inserts/s and p99 pull-merge width against candidate thresholds using the real follower distribution: what fraction of follower <em>edges</em> point at accounts above X, and how many pull-mode accounts the p99 user follows at X. I'd also bound freshness with an explicit fair share: if one author may use at most ~1% of the fan-out fleet, that's ~30K inserts/s out of ~3M/s, so a 5 s fan-out SLO caps push at ~150K followers. Anyone above that must be pull, which lands in that range. Twitter's real threshold isn't public, so I wouldn't claim one."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · At 100× scale does hybrid still hold?</div><div class="qa-answer">
<p>"Not as push-default. 300M inserts/s naive is ~10,000 cache primaries' worth of ops. I'd flip it: every author gets a recent-tweets list, timelines are computed on read by merging followees' lists, and each active user's merged result is cached briefly. Push remains only for a small set where it pays, for example close-friends lists or high-engagement users whose reads dominate. And fan-out goes regional: the tweet is replicated once per region, each region serves only its homed users, so timeline entries never cross the WAN."</p>
</div></div>

<h3>Ladder 2: the timeline cache under failure</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Where does the home timeline live, and how big is it?</div><div class="qa-answer">
<p>"In a sharded Redis cluster as one compact list per active user: ~800 entries × ~20 bytes is ~16 KB per user, × 200M DAU is ~3.2 TB, about 4-5 TB with structure overhead. That's ~100 primaries of ~50 GB usable, plus replicas. The ops agree: ~3M inserts/s ÷ 100 is ~30K per node, under one Redis's ~100K ops/s. I'd use a packed list rather than a sorted set because a sorted set this long leaves the compact encoding and costs several times more memory per entry."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · One Redis primary dies. What do users see?</div><div class="qa-answer">
<p>"Normally nothing: the replica is promoted within seconds (Redis Cluster failover or Sentinel). Writes acknowledged by the old primary but not yet replicated are lost, since Redis replication is asynchronous. For a timeline that means a few ids missing, which is acceptable for a derived view. If someone needs zero loss here, they've misclassified the data: the tweet store is the record; this is a cache."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · The replica is gone too. ~2M users have no timeline. Now what?</div><div class="qa-answer">
<p>"That's a rebuild storm if handled naively: 2M users × ~200 followee reads is ~400M <code>author_tweets</code> reads hitting the stores at once. So: rebuilds go through a queue with a global rate limit, sized to what <code>author_tweets</code> can spare (say a few hundred thousand reads/s, i.e. finishing in tens of minutes). Meanwhile the read path serves a partial pull page: merge only the ~50 most active followees, from caches where possible. Users see a slightly thinner feed, not an error. Fan-out keeps writing new ids into the empty keys, so recent content is there immediately."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Fan-out keeps writing into empty keys. Doesn't that cause a bug?</div><div class="qa-answer">
<p>"Yes, a subtle one. After the node comes back empty, the first fan-out insert creates a timeline with one entry. The read path sees a key that exists and thinks the timeline is complete, so the user gets one tweet and no rebuild. Fix: a sentinel. A rebuilt or valid timeline carries a marker entry or a companion key ('built-at'). Fan-out only appends to timelines that have the marker (or the read treats a marker-less timeline as a miss and triggers rebuild + merge). The same marker is how we skip fan-out for inactive users whose timelines were evicted."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · A whole region's cache is lost. And how would you even know timelines are correct?</div><div class="qa-answer">
<p>"For a region: fail reads over to another region's timeline cache if timelines are replicated per region, otherwise run the regional rebuild under the same rate limit, with pull-only degraded mode for the whole region and the rebuild rate as the recovery knob. For correctness I'd run a continuous audit: sample a few thousand users an hour, compute their timeline the slow way (pull from <code>author_tweets</code> + <code>following</code>), and diff against the cache. Track missing-rate and extra-rate (extra = should-have-been-filtered). It catches broken fan-out lanes, stale threshold flags and filter bugs before users report them."</p>
</div></div>

<h3>Ladder 3: deletes, blocks and the denormalised copies</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A user deletes a tweet that was fanned out to 2M timelines. How does it disappear?</div><div class="qa-answer">
<p>"In two layers. Immediately: mark the row deleted, evict <code>t:{id}</code> from the tweet cache, and add the id to a tombstone set the read path checks before hydration. So within seconds no timeline shows it, even though the id is still in 2M lists. Later, and optionally: an async job removes the id from timelines, or we just let it age out of the 800-entry cap. The read path is the enforcement point; cleanup only saves memory."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not just remove it from all 2M timelines right away?</div><div class="qa-answer">
<p>"It's a fan-out of the same size as the original post, competing for the same capacity, and it's racy: if the delete's fan-out passes a slow chunk of the original fan-out, the original insert lands after the removal and the tweet reappears. Read-time filtering has no race: whatever is in the list, a tombstoned id is never shown. Removal-by-fan-out is fine as background cleanup, never as the guarantee."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · How big does the tombstone set get, and how do you check it fast?</div><div class="qa-answer">
<p>"A tombstone only needs to live as long as the id could still be in a timeline. Timelines hold 800 entries, which for a heavy reader is maybe a few days of content. So keep tombstones for ~7-30 days. If ~1% of 500M daily tweets are deleted, that's ~5M a day, so ~35-150M ids over that window, roughly 0.3-1.2 GB as 8-byte ids: it fits in memory. I'd shard it by id, and front it with a Bloom filter in each Timeline-service process: a 'no' (the common case) costs nanoseconds with no network; a 'maybe' goes to the authoritative set. False positives cost a lookup, never a wrong answer. Hydration also fails closed: the row itself says deleted."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · Now blocks: A blocks B. What exactly must happen, and where?</div><div class="qa-answer">
<p>"Semantics first: A must not see B's tweets, and B must not see A's (on Twitter-like products the block is enforced both ways for visibility). At read time, filter by author id against the viewer's block set and the 'blocked-by' set. That's why timeline entries carry author id: we filter before hydration without fetching bodies. Both sets are small per user and cached. Then async: remove follows in both directions and purge B's entries from A's timeline and vice versa. The read filter covers the window until that finishes."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · A legal takedown: an author's content must be gone everywhere within minutes, including media.</div><div class="qa-answer">
<p>"Author-level deny flag checked at hydration, which makes every tweet from that author invisible on the next read regardless of how many timelines hold its ids. Evict their tweet bodies from caches, including in-process L1s, which have short TTLs anyway (that's another reason to keep L1 TTLs at seconds). Media: delete or make private in object storage and issue CDN purges for the rendition URLs; CDN purge is usually seconds to minutes depending on the provider. Log the takedown with timestamps for each step, because 'within minutes' will be audited. The search index, notifications and any analytics copies are separate consumers of the same takedown event."</p>
</div></div>

<h3>Ladder 4: tweet storage, hot tweets and IDs</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you store and shard tweets?</div><div class="qa-answer">
<p>"By tweet id, a Snowflake 64-bit id that's time-ordered. 15K writes/s at peak is three Postgres primaries' worth, but ~180 TB/year raw is the real driver, ~50-90 shards a year at a few TB each. So either an LSM wide-column store that grows by adding nodes, or thousands of logical Postgres shards. Plus a narrow <code>author_tweets</code> index keyed by author id for profiles and the pull path."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L2 · Why not shard by author_id? Then a profile page is one shard.</div><div class="qa-answer">
<p>"Because a celebrity's write load, read load and storage growth would all land on one shard, and you'd have to split that author later anyway. Sharding by tweet id spreads all three evenly. The profile query then reads ids from <code>author_tweets</code> (one shard, ids only) and fetches bodies with per-node pipelined GETs, which mostly hit the tweet cache. A narrow hot index is much easier to protect than a wide hot table."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L3 · One tweet goes viral: 50M views in an hour. What melts?</div><div class="qa-answer">
<p>"The single tweet-cache shard that holds <code>t:{id}</code>. 50M an hour is ~14K reads/s on one key on average and several times that at the start, on a node rated ~100K ops/s that also serves its normal share. I'd detect it with a sampled top-K counter, then serve it from an in-process L1 in each Timeline service with a 1-5 s TTL, so the cache sees ~1 read per app server per TTL. And the like count must not live in that object, or every like invalidates it."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L4 · L1 caches mean an edit or delete shows stale content for up to the TTL. Acceptable?</div><div class="qa-answer">
<p>"For edits, a few seconds of staleness is acceptable for a feed. For deletes, the tombstone check runs before hydration, so a deleted tweet is filtered even if its body is still in some L1. If product wants faster, publish invalidations on a pub/sub channel that every app server subscribes to; with a 1-5 s TTL as the backstop, a lost invalidation can't leave content stale for long. That's the general pattern: short TTL for safety, push invalidation for speed."</p>
</div></div>
<div class="qa-block"><div class="qa-question">L5 · You sort timelines by Snowflake id. Clocks skew. Two DCs mint ids. Is the order wrong?</div><div class="qa-answer">
<p>"Slightly, and it doesn't matter here. A Snowflake id is 41 bits of ms timestamp, 10 bits of worker, 12 bits of sequence, so order is by the minting machine's clock. With a few ms of skew, two tweets ms apart can sort backwards; nobody can tell in a feed. What matters is not going badly wrong: generators refuse to mint if the clock jumps backwards past a tolerance, and worker ids are unique across DCs so ids never collide. If the product needed causal order, like a reply always after its parent, I'd enforce it at render time from the reply_to link, not from ids. Details in <a href="#/topic/bsd-bb-transactions">IDs and clocks</a>."</p>
</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">1. Walk me through the estimate and tell me which number matters most.</div><div class="qa-answer">
<p>"200M DAU, 500M tweets/day: ~5K/s average, ~15K/s peak writes. 2B timeline opens a day: ~60K/s peak reads, ~1.2M tweet hydrations/s. 500M × 200 followers is 10¹¹ timeline inserts a day, ~3M/s peak. Storage is ~550 TB/year replicated text and ~9 PB/year media. The number that matters is the 3M/s: it's 200× the post rate and it sizes the cache fleet, the queue partitions and the workers. Second is 180 TB/year, which sets the tweet-store shard count, not the 15K writes/s."</p>
</div></div>

<div class="qa-block"><div class="qa-question">2. Why Kafka between the tweet service and fan-out? Why not call fan-out directly?</div><div class="qa-answer">
<p>"Decoupling and burst absorption. Posting must succeed even if fan-out is slow or down; with the outbox, the tweet and its event commit together so nothing is lost. Kafka buffers bursts (a news event can multiply posts for minutes), lets fan-out replay after a bug fix, and lets other consumers (search indexing, notifications, analytics) read the same event. I'd partition by author id so one author's events stay ordered, with 64-128 partitions for consumer parallelism even though 15 MB/s needs only two by throughput. See <a href="#/topic/be-queues">Queues</a>."</p>
</div></div>

<div class="qa-block"><div class="qa-question">3. How do you paginate the home timeline?</div><div class="qa-answer">
<p>"By cursor: the last tweet id returned. The next page is 'ids older than X' from the timeline list, merged with pull-mode authors' ids older than X. Offset pagination breaks because new tweets push items down and you see duplicates. Past the ~800 cached entries the cursor falls through to the slower pull path. For a ranked feed the cursor becomes a session snapshot id instead, because rank order isn't stable across requests."</p>
</div></div>

<div class="qa-block"><div class="qa-question">4. What does a new user with no follows see, and what happens on their first follow?</div><div class="qa-answer">
<p>"A bootstrap feed: regional popular content or onboarding picks, served from a shared cache. On the first follow (or first few), we rebuild their timeline by pulling the followee's recent tweets and writing them into <code>tl:{user}</code> with the built marker, so subsequent fan-out appends to it. Follow is also where we backfill: following someone should show their recent tweets now, not just future ones."</p>
</div></div>

<div class="qa-block"><div class="qa-question">5. How do retweets fit in?</div><div class="qa-answer">
<p>"A retweet is a small row pointing at the original, fanned out like a tweet to the retweeter's followers. The 20-byte timeline entry carries the original tweet id, the <em>retweeter</em> in the author slot, and an RT flag; blocks against the original author are enforced at hydration. At read time we dedupe by original id: if three people I follow retweeted it, I see it once, annotated. Hydration fetches the original once. Deleting the original hides all retweets via the same tombstone."</p>
</div></div>

<div class="qa-block"><div class="qa-question">6. How would you make it multi-region?</div><div class="qa-answer">
<p>"Home each user in a region. Tweets are written in the author's home region and replicated asynchronously to the others: ~15K/s × 1 KB is ~15 MB/s per destination, trivial. Each region runs its own fan-out for followers homed there, so timeline inserts stay local; only tweet bodies and graph changes cross the WAN. Reads are always local. A follower in another region sees a tweet one replication delay later, typically sub-second to a few seconds, which fits the freshness SLO. See <a href="#/topic/bsd-bb-replication">Replication</a>."</p>
</div></div>

<div class="qa-block"><div class="qa-question">7. What do you monitor?</div><div class="qa-answer">
<ul>
  <li>Fan-out lag: event time to last insert, p50/p99, per lane. The main freshness SLO.</li>
  <li>Kafka consumer lag per partition; fan-out inserts/s; worker error and retry rates.</li>
  <li>Timeline read p99, broken into cache read, pull merge width, hydration.</li>
  <li>Timeline cache hit rate and rebuild queue depth; tweet cache hit rate; hot-key detections.</li>
  <li>Audit diff rate (sampled cached vs recomputed timelines): missing and should-have-been-filtered.</li>
  <li>Per-shard load imbalance (max/median) for tweet store, author index and caches.</li>
</ul>
</div></div>

<div class="qa-block"><div class="qa-question">8. When is this whole design over-engineering?</div><div class="qa-answer">
<p>"Below roughly a few thousand writes a second and with no account having more than ~10K followers. Then one Postgres (or a primary plus replicas) with an index on (author_id, id) and a pull query handles it, maybe with a short-lived per-user cache of the result. I'd only add materialised timelines when pull-read latency or DB load says so, and Kafka-based fan-out when the inserts outgrow synchronous writes."</p>
</div></div>

<div class="qa-block"><div class="qa-question">9. How do you prevent one heavy author just under the threshold from starving everyone else?</div><div class="qa-answer">
<p>"Separate lanes: topics or consumer groups by author size band, each with its own worker pool and lag SLO. Within a lane, chunk follower lists so one author's fan-out is many small jobs interleaved with others rather than one long job. And per-author rate limits on fan-out throughput, so a 900K-follower author posting in a burst gets spread over seconds. The rate-limit mechanics are the same as in <a href="#/topic/bsd-case-rate-limiter">Distributed Rate Limiter</a>."</p>
</div></div>

<div class="qa-block"><div class="qa-question">10. (FDE scenario) A customer running this feed reports: "Some followers don't see a creator's posts for 10+ minutes, and some never see them." Walk me through it.</div><div class="qa-answer">
<p>"First, scope it. Which creators, which followers, since when? Is it 'late' or 'never'? I'd pull three or four example (creator, follower, tweet) triples.</p>
<ol>
  <li><strong>Was the tweet written and the event published?</strong> Check the tweet row and the outbox relay. A stuck relay delays everything for every author, so if only some creators are affected, it's probably not this.</li>
  <li><strong>Is the author-index / <code>ar:</code> consumer lagging or failed?</strong> Pull-mode followers only see a creator's tweets through <code>author_tweets</code> and <code>ar:{author}</code>, which that consumer maintains. Check its lag and dead-letter queue, and whether the tweet id is in <code>author_tweets</code> and <code>ar:</code>. A stalled consumer explains 'late' for big creators only; a poisoned message skipped without a retry explains 'never'.</li>
  <li><strong>Which fan-out path does the creator use?</strong> Check <code>fanout_mode</code> and follower count. If they recently crossed the threshold, the classic bug is pull → push without a pull-overlap window, or a stale cached mode flag: tweets in the gap are reachable by neither path. That explains 'never'.</li>
  <li><strong>Fan-out lag:</strong> consumer lag on the creator's lane and partition. One hot partition (they're partitioned by author id, and a big creator plus a burst share it) explains 'late, for some creators'. Fix: more lanes, chunking, rebalancing that author.</li>
  <li><strong>Follower side:</strong> are the affected followers marked inactive? If <code>last_active_at</code> isn't updated on some client (say, a new app version stopped calling the endpoint that bumps it), fan-out skips active users. That explains 'never' for a subset of followers. Check whether their timeline key exists and has the built marker.</li>
  <li><strong>Read side:</strong> run the audit for those users: does the recomputed timeline include the tweet while the served one doesn't? If the id is in the cache but not served, look at filters (stale block set, protected-author check).</li>
</ol>
<p>Then fix the cause, backfill the affected timelines with a targeted rebuild, add an alert on per-lane lag and on audit 'missing' rate, and tell the customer exactly which window and users were affected."</p>
</div></div>

` }

  ]
});
