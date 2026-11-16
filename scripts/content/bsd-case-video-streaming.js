window.PREP_SITE.registerTopic({
  id: "bsd-case-video-streaming",
  module: 'backend-sd',
  title: "Video Streaming (YouTube)",
  estimatedReadTime: "55 min",
  tags: ["system-design","case","video","youtube","streaming","resumable-upload","transcoding","dag","hls","dash","abr","cdn","view-count","interview"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A video platform like YouTube has three jobs: take uploads, process them, and play them back worldwide. Uploads go straight to object storage in resumable chunks. Each video is <strong>transcoded into several qualities</strong> and cut into small segments, and the player picks the quality that fits its connection. Almost all playback is served from a CDN.</p>
  <p class="interview-say-why"><span>Why it matters</span> Here bandwidth and compute are the real cost, not request counts, which is the point interviewers want you to notice.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into the transcoding pipeline or how adaptive streaming works, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Resumable, chunked uploads straight to object storage (~200 Gbps of ingest never touches the API tier), a durable DAG of chunk × rendition encode tasks (~300K cores busy on average) that makes a video playable at low quality first, HLS/DASH segments plus manifests so the player picks its own bitrate, and ~90 Tbps of egress served almost entirely from a tiered CDN with caches inside ISPs. Views flow as events into a stream aggregator, never as row updates.</strong></div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Bandwidth and compute are the whole story; QPS is not.</strong> ~100 uploads/s is trivial; 200 Gbps of ingest, ~300K transcode cores and ~90 Tbps of egress are not (Drill 3 in <a href="#/topic/bsd-estimation">Estimation</a>).</li>
    <li><strong>Upload = presigned, resumable, chunked PUTs to object storage.</strong> The server keeps only the committed offset or part list; the client resumes from there. A video row plus an outbox event in one transaction starts processing exactly once.</li>
    <li><strong>Transcode = a DAG, not one job.</strong> Probe → split at keyframes → (chunk × rendition) encode tasks in parallel → package each rendition → publish. Task state is durable and the fenced DONE row records which attempt's output wins, so a crash re-runs only in-flight tasks.</li>
    <li><strong>Playable fast, perfect later.</strong> Low renditions get priority and the video goes live at 360p/720p; 1080p+ and newer codecs fill in afterwards. For the long tail, expensive renditions are made only when views justify them.</li>
    <li><strong>ABR is client-side.</strong> The server publishes a master manifest of renditions and per-rendition segment lists; the player chooses each segment's quality from throughput and buffer. Every rendition must cut segments at the same keyframes, or switching glitches.</li>
    <li><strong>Edge strategy follows the Zipf curve:</strong> push the hot head into ISP-embedded caches, pull the long tail through edge → regional → shield tiers, collapse concurrent misses, and use an admission filter so one-hit wonders do not evict the head.</li>
    <li><strong>The biggest write stream is playback telemetry</strong> (~1M+ events/s), not uploads. Batch on the client, log to Kafka, aggregate per (video, window) and upsert window totals so replays are idempotent.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap">Drawing "client → API server → transcoder → database → CDN" with one transcode job per video and a <code>views = views + 1</code> column. That routes 200 Gbps through app servers, makes a 2-hour upload take hours to become playable, loses the whole job when one worker dies, and turns every viral video into a single hot row. The interviewer will push on each of those, in that order.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"The numbers that matter are bytes and cores: about 200 Gbps in, about 300K cores of encoding, about 90 Tbps out on average. So the API tier only hands out upload sessions and manifests; bytes go client to object storage on the way in and CDN to client on the way out."</div>
  <div class="revision-say">"I split into ~32-second chunks, a whole number of 4-second segments, and fan out chunk × rendition tasks, so a long video becomes playable in minutes instead of hours. Only if the encoder needs whole-file context, like two-pass per-title tuning, do I accept a slower path for that rendition."</div>
  <div class="revision-say">"View counts are a stream, not a row: events into Kafka, dedupe and bot filtering in the stream job, per-video per-minute totals upserted idempotently. The displayed number is allowed to lag by a minute; the payout number comes from a separate, exact batch pipeline."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Functional requirements</h3>
<ul>
  <li><strong>Upload</strong> a video (minutes to hours long, up to many GB) from web and mobile, surviving network drops and app restarts.</li>
  <li><strong>Process</strong> it: validate, transcode into a ladder of resolutions and bitrates, generate thumbnails, run moderation and copyright checks (as stages, not designed in detail).</li>
  <li><strong>Watch</strong> it on any device and network, starting fast and adapting quality without stalling.</li>
  <li><strong>Video metadata:</strong> title, description, visibility (public, unlisted, private), status (uploading → processing → ready).</li>
  <li><strong>Views and basic stats</strong> shown on the watch page and to the creator.</li>
  <li>Out of scope unless asked: search, recommendations, comments, ads, live streaming (a variant; see Examples).</li>
</ul>

<h3>Non-functional requirements</h3>
<ul>
  <li><strong>Never lose an acknowledged upload.</strong> Once the client is told "upload complete", the original survives any machine or AZ loss.</li>
  <li><strong>Time to playable:</strong> minutes for a typical video, not hours. Full quality may arrive later.</li>
  <li><strong>Playback quality:</strong> start in roughly 1-2 s on a decent network, with rebuffering a rare event (a typical target is under ~1% of watch time).</li>
  <li><strong>Availability</strong> of playback far above that of upload: a broken transcoder should delay new videos, not stop old ones from playing.</li>
  <li><strong>Cost:</strong> egress and encoding dominate the bill, so every design choice is also a cost choice.</li>
</ul>

<h3>Clarifying questions, and what each answer changes</h3>
<table>
  <thead><tr><th>Ask</th><th>If the answer is…</th><th>…the design changes like this</th></tr></thead>
  <tbody>
    <tr><td>Video on demand, live, or both?</td><td>VOD only vs live too</td><td>VOD allows chunk-parallel, offline encoding and immutable manifests with long TTLs. Live must encode in real time, cannot split across time, and serves manifests that change every few seconds (short TTLs). Different pipelines.</td></tr>
    <tr><td>How big and long can uploads be?</td><td>Clips under a minute vs hours-long, many-GB files (YouTube's commonly cited limit is 256 GB or 12 hours, whichever comes first)</td><td>Big files force resumable, chunked uploads and chunk-parallel transcoding. Short clips could use a single PUT and one encode per rendition.</td></tr>
    <tr><td>How fast must a new upload be watchable?</td><td>"Minutes" vs "within an hour is fine"</td><td>Minutes means priority for low renditions and chunk-level parallelism. An hour allows simple whole-file jobs and cheaper batch capacity.</td></tr>
    <tr><td>What does the catalogue's popularity curve look like?</td><td>Huge user-generated long tail (YouTube) vs small curated catalogue (Netflix)</td><td>A long tail means pull-through caching and lazy renditions. A small catalogue means encoding everything expensively up front and pushing it into edge appliances overnight.</td></tr>
    <tr><td>Which devices and codecs?</td><td>Everything, including old TVs and cheap phones</td><td>H.264 must stay as the universal fallback; VP9/AV1 are added for clients that support them, which multiplies storage per video.</td></tr>
    <tr><td>Do we need DRM or private videos?</td><td>Yes (paid content)</td><td>Encrypted segments (CENC / FairPlay / Widevine license flow), signed URLs or tokens, and the token kept out of the CDN cache key.</td></tr>
    <tr><td>How exact must view counts be?</td><td>"Roughly right, live" vs "billable"</td><td>Display counts come from a streaming aggregate with dedupe. Money (creator payouts, ad billing) needs a separate exact, auditable batch pipeline.</td></tr>
    <tr><td>Global audience?</td><td>Yes</td><td>Regional upload ingest close to creators, one global catalogue, and CDN steering by ISP and region (see <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>).</td></tr>
  </tbody>
</table>

<h3>Why this is hard</h3>
<p>Other cases are bounded by QPS or storage; this one by <strong>bytes moving</strong> and <strong>CPU burned per byte</strong>, with a control plane that must stay off the data plane and stay correct when workers, uploads and caches fail halfway.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Estimation</h3>
<p>Same assumptions as <strong>Drill 3</strong> in <a href="#/topic/bsd-estimation">Estimation &amp; Numbers</a>: <strong>500 hours uploaded per minute</strong> (the widely quoted figure), <strong>~50 MB per minute</strong> of uploaded original, a rendition ladder that adds <strong>about the same again</strong>, <strong>~10 CPU-minutes per video-minute</strong> for the full ladder (rough, codec-dependent), <strong>1B hours watched per day at ~2.5 Mbps</strong>. Added here, and labelled as <em>planning assumptions</em>: average upload ~5 min, ~32-s encode chunks (8 × 4-s segments), a 6-rung ladder, 4-s playback segments, ~5B playback starts per day, one telemetry heartbeat per stream every ~30 s, peak ≈ 2-3× average.</p>
<div class="diagram"><pre>
UPLOAD (write path)
Video-min:    500 h/min = 30,000 video-min/min = 500 video-min/s
Uploads:      500 ÷ ~5 min avg  ≈ 100 videos/s avg  → ~300/s peak
Ingest:       500 × 50 MB = 25 GB/s ≈ 200 Gbps avg  → ~600 Gbps peak
Chunk PUTs:   25 GB/s ÷ 16 MB chunks ≈ 1,600/s avg → ~5K/s peak
Storage:      4.3 × 10^7 video-min/day × (50 + 50) MB ≈ 4 PB/day
              → ~1.5 EB/yr logical → × 1.5 erasure coding ≈ 2.3 EB/yr
New videos:   100/s × 10^5 s ≈ 10^7/day → ~3.5 × 10^9/yr
Metadata:     3.5 × 10^9 × ~2 KB ≈ 7 TB/yr (× 3 copies ≈ 21 TB)

TRANSCODE (compute path)
CPU:          500 video-min/s × 10 CPU-min = 5,000 CPU-min per second
              = 300,000 core-s per s ≈ 300K cores busy, continuously
Tasks:        5 min ÷ ~32 s ≈ 10 chunks × 6 rungs = 60 encodes/video
              100 videos/s × 60 ≈ 6K encode tasks/s (+ ~10 others)
Per task:     ~0.5 video-min × 10 CPU-min ÷ 6 rungs ≈ 0.8 CPU-min
              ≈ 50 core-s   (check: 6K/s × 50 core-s = 300K cores)
Job state:    ~7K tasks/s × ~3 state changes ≈ 20K writes/s avg
              → ~60K/s peak (if the fleet keeps up with the peak)

VIEW (read path)
Streams:      10^9 h × 3,600 s ÷ 10^5 s ≈ 3.6 × 10^7 concurrent avg
Egress:       × 2.5 Mbps ≈ 90 Tbps avg → ~180 Tbps peak
Segment GETs: 3.6 × 10^7 ÷ 4 s ≈ 9M/s avg → ~18M/s peak (at the CDN)
Origin:       90 Tbps × (1 - byte hit ratio)
              95% → 4.5 Tbps;  99% → 0.9 Tbps
Edge boxes:   180 Tbps ÷ ~50 Gbps per box (assumed) ≈ 3,600
              × ~2 for N+1 and geography → several thousand to ~10K
Watch pages:  5 × 10^9 starts ÷ 10^5 s = 50K/s avg → ~150K/s peak

EVENTS (the biggest write stream)
Heartbeats:   3.6 × 10^7 streams ÷ 30 s ≈ 1.2M events/s avg → 2.4M peak
Event API:    ~1 request per beacon ≈ 1.2M req/s ÷ ~10K per box
              ≈ 120+ boxes avg, ~240 at peak
Bytes:        1.2M × ~300 B ≈ 360 MB/s avg → ~720 MB/s peak
Kafka:        720 MB/s ÷ ~10 MB/s per partition ≈ 72 → plan 150-200
Raw volume:   360 MB/s × 10^5 s ≈ 36 TB/day → ~1 PB per 30 days
Counter rows: 50K starts/s × 60 s = 3M starts/min → at most 3M
              (video, minute) upserts/min ≈ 50K/s, fewer with Zipf
</pre></div>

<h3>What each number decides</h3>
<table>
  <thead><tr><th>Number</th><th>Decision it forces</th></tr></thead>
  <tbody>
    <tr><td>~100 uploads/s but ~200-600 Gbps of ingest</td><td>The API tier handles only <em>sessions</em> (tiny JSON at ~100-300/s). Bytes go <strong>directly to object storage</strong> through presigned, resumable PUTs at regional ingest endpoints. Routing them through app servers would need ~60 boxes at a planning 10 Gbps each just to relay bytes, with a second hop of cost and failure.</td></tr>
    <tr><td>~5K chunk PUTs/s at peak</td><td>Above S3's published ~3,500 PUT/s per prefix guideline, so object keys start with a <strong>hash prefix</strong>, not a date or channel id (see <a href="#/topic/cloud-s3">S3</a>).</td></tr>
    <tr><td>~2.3 EB/yr stored</td><td>Storage tiering is mandatory: originals move to a cold or archive tier after transcoding (kept to re-encode later); rarely watched renditions are deleted and regenerated on demand. Erasure coding (~1.5×), not 3× replication.</td></tr>
    <tr><td>~300K cores, ~6K encode tasks/s</td><td>A queue-driven, chunk-parallel worker fleet (~5K 64-core machines at average load) with priority classes. It also explains why very large platforms build hardware video encoders. Provision near the average plus margin and let the queue absorb daily peaks, while low renditions jump the queue so time-to-playable stays low.</td></tr>
    <tr><td>~20-60K job-state writes/s</td><td>The <strong>job-state store</strong> is a real database workload: above the ~5K/s plan per Postgres primary, so shard it by <code>video_id</code> (~12-16 shards at peak) or batch updates per worker. It must be durable, because it is what lets a crash redo only unfinished tasks.</td></tr>
    <tr><td>~90-180 Tbps of egress</td><td>Only a CDN with caches inside ISP networks can carry this. Every 1% of byte hit ratio is ~1 Tbps of origin traffic, which justifies tiered caching, an origin shield and request collapsing (see <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>).</td></tr>
    <tr><td>~9-18M segment GETs/s</td><td>Segments are immutable files with a versioned path, cached for days to forever. No per-segment call ever reaches an app server; authorisation is a signed token checked at the edge.</td></tr>
    <tr><td>~50-150K watch-page loads/s</td><td>Metadata reads are ordinary: a cache in front of a sharded metadata store. A few Redis nodes at ~100K ops/s each cover it; size by keys per page (title, channel, stats), not by page count.</td></tr>
    <tr><td>~1.2-2.4M telemetry events/s</td><td>The biggest write stream in the system, so it never touches a transactional database. Clients batch, events go to Kafka (~150-200 partitions), a stream job aggregates. Raw events keep ~30 days; aggregates keep forever.</td></tr>
    <tr><td>≤ ~50K counter upserts/s</td><td>After per-minute aggregation, the counter store sees bounded writes: a handful of wide-column nodes at ~10-50K writes/s each. A viral video becomes one upsert per window, not a million increments.</td></tr>
  </tbody>
</table>

<h3>API</h3>
<div class="diagram"><pre>
POST /v1/uploads                       Idempotency-Key: &lt;client uuid&gt;
  { title, size_bytes, content_type, sha256? }
  → 201 { upload_id, video_id, chunk_size, session_url, expires_at }

PUT  {session_url}                     (to the ingest endpoint)
  Content-Range: bytes 33554432-50331647/2147483648
  → 308 Resume Incomplete  Range: bytes=0-50331647   (more to send)
  → 200 { video_id, status: "PROCESSING" }           (last chunk)

GET  /v1/uploads/{upload_id}           → { committed_bytes, parts[] }

GET  /v1/videos/{id}
  → { title, status, duration, stats,
      playback: { manifest_url (signed), thumbnails } }

GET  {cdn}/v/{id}/{ladder_ver}/master.m3u8      (or manifest.mpd)
GET  {cdn}/v/{id}/{ladder_ver}/720p/index.m3u8
GET  {cdn}/v/{id}/{ladder_ver}/720p/seg_00042.m4s

POST /v1/playback/events               (batched, every ~30 s)
  { session_id, video_id, events: [ {type, pos, bitrate, stall_ms} ] }
</pre></div>
<p>The resumable protocol mirrors Google's resumable-upload pattern and the open <strong>tus</strong> protocol: the server, not the client, is the authority on how many bytes are committed. On S3-compatible storage the same idea maps onto <strong>multipart upload</strong> (per AWS docs at the time of writing: parts of 5 MiB to 5 GiB except the last, at most 10,000 parts; check the current maximum object size), with one presigned URL per part and a final Complete call listing part ETags.</p>

<h3>Data model</h3>
<div class="diagram"><pre>
videos            (sharded by video_id; Postgres/Spanner-style)
  video_id PK, channel_id, title, visibility,
  status  UPLOADING | PROCESSING | READY | FAILED | BLOCKED,
  duration_s, source_key, ladder_ver, created_at

upload_sessions   upload_id PK, video_id, total_bytes, committed_bytes,
                  storage_upload_id, parts jsonb, expires_at

outbox            id, aggregate_id (video_id), type, payload, created_at
                  (same shard + transaction as the videos row)

transcode_tasks   (sharded by video_id)
  task_id PK, video_id, job_ver, kind PROBE|SPLIT|ENCODE|PACKAGE|..,
  chunk_idx, rendition, state PENDING|LEASED|DONE|FAILED,
  attempt, lease_owner, lease_until, output_key, output_sha256,
  depends_on[]

renditions        (video_id, rendition) PK, codec, height, kbps,
                  state, segment_count, playlist_key

view_counts       (video_id, window_start) PK, views, watch_s
                  (wide-column store; totals rolled up per day)

Object storage keys (hash prefix spreads PUT load):
  orig/{h2}/{video_id}/source
  work/{h2}/{video_id}/{job_ver}/{rendition}/chunk_{n}.a{attempt}.mp4
  v/{video_id}/{ladder_ver}/{rendition}/seg_{n}.m4s  + playlists
</pre></div>
<p>Two choices to defend: <code>ladder_ver</code> is in every playback path, so re-encoding a video publishes <em>new</em> immutable URLs instead of overwriting cached ones. And encode outputs are <em>attempt-scoped</em> (<code>chunk_117.a3</code>): the fenced DONE update records the winning key and its sha256, readers use only that key, and a lifecycle rule on the <code>work/</code> prefix deletes the losers.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>High-level architecture</h3>
<div class="diagram"><pre>
 UPLOAD                                   WATCH
 client                                   player
   | 1 POST /uploads                        | GET /videos/{id}
   v                                        v
 [Upload API]--txn--&gt;[videos+outbox]   [Watch API]--&gt;[meta cache]
   | session_url        |  relay/CDC        | signed manifest URL
   v                    v                   v
 [regional ingest]   [job queue]        [CDN: ISP cache -&gt; edge
   | chunk PUTs         |                 -&gt; regional -&gt; shield]
   v                    v                   | misses only
 [object store]&lt;---[DAG scheduler]          v
   orig/ work/ v/  [task state DB]     [object store v/]
   ^                    | leases
   |                    v
   +------------[encode workers ~300K cores]
                 probe/split/encode/package

 TELEMETRY
 player --batch--&gt; [event API] --&gt; [Kafka] --&gt; [stream aggregator]
                                      |          dedupe, bot filter
                                      v          per (video, minute)
                                [raw lake 30d]   v
                                           [view_counts store]
</pre></div>
<p>Three planes, deliberately separated: a small transactional <strong>control plane</strong> (APIs, metadata, job state), a <strong>data plane</strong> (ingest, object storage, encoders, CDN) that moves petabytes without a database call per byte, and an <strong>analytics plane</strong> (telemetry, counts) that is a log and may lag. A failure in one should degrade only that plane.</p>

<h3>Deep dive 1: Resumable upload and a handoff that cannot be lost</h3>
<p><strong>The session.</strong> <code>POST /uploads</code> creates the <code>videos</code> row (UPLOADING) and an <code>upload_sessions</code> row, and starts a storage-level multipart upload. The Idempotency-Key makes a retried POST return the same session. The client then PUTs fixed-size chunks (8-16 MB is a good mobile trade-off: small enough to retry cheaply on a flaky link, large enough that per-request overhead is noise) directly to a regional ingest endpoint or to presigned part URLs.</p>
<p><strong>Resume.</strong> After a crash, app kill or network change, the client asks "what do you have?" (<code>GET /uploads/{id}</code> or an empty PUT with <code>Content-Range: bytes */total</code>) and continues from the server's committed offset. It never trusts its own idea of progress, because a chunk can reach storage while the response is lost. Rewriting the same chunk is safe: a part number or byte range written twice with the same bytes yields the same object. Each part carries a checksum (Content-MD5 or a SHA-256 header) so a corrupted chunk is rejected, not stitched in.</p>
<p><strong>The handoff is the subtle part.</strong> When the last chunk lands, three things must happen: the multipart upload is completed, the video becomes PROCESSING, and exactly one transcode job starts. If the Upload API does "update row, then publish to the queue" and crashes between the two, the video is stuck in PROCESSING forever; if it publishes first and the update fails, a job runs for a video the DB doesn't think is ready. So:</p>
<ol>
  <li>Complete the storage multipart upload (idempotent: completing an already completed upload with the same parts is treated as success by our code).</li>
  <li>In <strong>one local transaction</strong> on the video's shard: <code>status = PROCESSING</code> (conditional on <code>status = UPLOADING</code>) and insert an outbox row <code>VideoUploaded{video_id, source_key, job_ver=1}</code>.</li>
  <li>A relay (or CDC on the outbox table) publishes to the job queue, at least once. The DAG scheduler creates the job keyed by <code>(video_id, job_ver)</code> with an insert-if-absent, so a duplicate event is a no-op.</li>
</ol>
<p>Storage event notifications ("object created") are a tempting shortcut. They are usually documented as at-least-once and can arrive late or duplicated, and they fire per object rather than per logical upload, so treat them as a hint and keep the outbox as the source of truth. Outbox mechanics are in <a href="#/topic/be-event-driven">Event-driven</a>.</p>
<p><strong>Housekeeping.</strong> Abandoned sessions expire (say 7 days); a sweeper aborts their multipart uploads, because incomplete parts are billed storage that no listing shows by default. A lifecycle rule to abort incomplete multipart uploads does this on S3.</p>

<h3>Deep dive 2: The transcode DAG and durable job state</h3>
<div class="diagram"><pre>
 PROBE --&gt; SPLIT on the output grid (~32 s = 8 x 4 s segments)
              |
   +----------+-----------+----- ... (N chunks)
   v          v           v
 c0 x {144p..1080p}  c1 x {...}  ...      N x R ENCODE tasks
   |          |           |
   +-----+----+-----------+
         v
 per rendition: PACKAGE (concat, segment to 4 s CMAF, playlist)
         |   360p and 720p first; 1080p+ / VP9 / AV1 later
         v
 PUBLISH rendition --&gt; master manifest updated (ladder_ver)
 side branches: THUMBNAILS, ASR captions, MODERATION, CONTENT-ID
 READY when the minimum ladder + moderation pass (outbox again)
</pre></div>
<p><strong>Why split.</strong> One 60-minute video at ~10 CPU-min per video-min is ~600 CPU-min. Encoded whole on one 16-core box that is roughly 40 minutes before anything is playable, and a crash at minute 39 loses everything. Split into ~113 chunks of 32 s × 6 renditions ≈ 680 tasks of ~50 core-s each, and with enough idle workers the wall clock is dominated by the longest single task plus queueing: a few minutes.</p>
<p><strong>Splitting correctly.</strong> Chunk boundaries are a whole multiple of the segment length (32 s = 8 × 4-s segments) on the <em>output</em> timeline, not wherever the source happens to have keyframes. Each task decodes from the source keyframe preceding its start (discarding the frames before the boundary) and encodes from the exact boundary, starting with an IDR and closed GOPs, so chunks are independent and concatenate cleanly. Every rendition forces keyframes on the same 2-s grid, so all segment boundaries line up across renditions; deep dive 3 explains why ABR needs that. With 30-s chunks and 4-s segments, chunk starts would add off-grid IDRs mid-segment. The cost is a little compression efficiency; whole-file two-pass tuning runs as a slower path for high renditions only.</p>
<p><strong>Durable state and crash safety.</strong> Every task is a row: <code>PENDING → LEASED(owner, lease_until, attempt) → DONE</code>. A worker claims a task with a conditional update (only if PENDING, or LEASED with an expired lease), which bumps <code>attempt</code>; it heartbeats to extend the lease and writes to an attempt-scoped key such as <code>.../1080p/chunk_117.a3</code>. Then it marks DONE with a fenced update: <code>WHERE lease_owner = me AND attempt = 3</code>, recording <code>output_key</code> and <code>output_sha256</code>. If it dies, the lease expires and another worker re-runs <em>that task only</em>; every DONE task is a checkpoint. A "zombie" that wakes up late cannot clobber anything: its object lands under its own key, its DONE update matches zero rows, and the packager reads only the key recorded in DONE. Encoders are not bit-identical across attempts, machines or versions, so the fence lives where the output is <em>consumed</em>, as in <a href="#/topic/bsd-bb-consensus">Consensus &amp; Coordination</a>: the reader of DONE enforces it. Dependents become runnable when all their parents are DONE (a counter per node, decremented in the same transaction as the parent's DONE).</p>
<p><strong>The state store's load.</strong> ~7K tasks/s × ~3 transitions ≈ 20K writes/s average, so the task table is sharded by <code>video_id</code> (all of one DAG on one shard means dependency bookkeeping is a single-shard transaction). Lease heartbeats are kept cheap: a lease of ~2-3× the expected task time, renewed once or twice, not every second. Alternatively a workflow engine (Temporal-style or a cloud workflow service) provides the same durable state; the interviewer still wants to hear what it persists and when.</p>
<p><strong>Poison chunks and stragglers.</strong> A chunk that crashes the encoder three times is marked FAILED with the error, and the job fails visibly (status FAILED with a reason for the creator), instead of looping forever. Stragglers, where one slow machine holds up the last task, are handled by speculative re-execution of tasks running far beyond the median. That is safe because only the fenced DONE update picks the winner; the slower copy's output is simply never read.</p>
<p><strong>Priority and laziness.</strong> Three queues: <em>fast</em> (360p and 720p H.264 for new uploads), <em>full</em> (the rest of the ladder) and <em>backfill</em> (new codecs for old videos, preemptible capacity). A video is READY when the fast renditions are published. For the long tail, expensive renditions (4K, AV1) are produced only after a view threshold; most uploads get few views, so most of that compute would be wasted. This is the main lever on the ~300K-core bill.</p>

<h3>Deep dive 3: Adaptive bitrate, segments and manifests</h3>
<p><strong>What is published.</strong> Each rendition is a sequence of short segments (fMP4/CMAF, so the same files serve HLS and DASH) plus a media playlist listing them. A <strong>master manifest</strong> lists the renditions with bandwidth, resolution and codecs:</p>
<div class="diagram"><pre>
#EXTM3U
#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=640x360,CODECS="avc1..."
360p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=1500000,RESOLUTION=1280x720,CODECS="..."
720p/index.m3u8
#EXT-X-STREAM-INF:BANDWIDTH=3000000,RESOLUTION=1920x1080,CODECS="..."
1080p/index.m3u8
</pre></div>
<p><strong>The player decides.</strong> Before each segment the client picks a rendition. Throughput-based logic estimates bandwidth from recent downloads; buffer-based logic (BOLA is the well-known published example) picks higher quality as the buffer fills; production players blend both. Start low (or at a remembered estimate), climb as the buffer grows. The server's job is a good ladder and fast segments, not a decision per request, which is why ABR scales: 18M segment requests/s involve no server-side logic at all.</p>
<p><strong>Aligned keyframes are a correctness requirement.</strong> Switching from 720p to 360p at segment 42 only works if segment 42 starts on a keyframe at the same timestamp in both renditions. If renditions were encoded independently with different GOPs, a switch shows a glitch or forces the player to download overlapping data. That is why the DAG forces identical keyframe positions.</p>
<p><strong>Segment length is a trade-off.</strong> Shorter (2 s) means faster startup and quicker adaptation, but more requests, more manifest entries and slightly worse compression (more keyframes). Longer (6-10 s) means fewer requests and better compression but slower reaction to a dropping network. Apple's HLS authoring guidance has recommended 6 s targets in recent versions; many VOD services land at 2-6 s. With 4 s here, the CDN request rate is the ~9M/s average above.</p>
<p><strong>The ladder itself.</strong> A fixed ladder wastes bits on simple content (slides) and starves complex content (sport). Per-title encoding (Netflix has published on it) tunes the ladder per video at extra compute cost: worth it for the popular head, not the tail.</p>
<p><strong>Caching rules differ by file.</strong> VOD segments and playlists are immutable under a versioned path: long TTL. The master manifest is fetched through the Watch API with a signed URL, and the signature must be kept out of the CDN cache key (validate at the edge, cache on the path), or every viewer creates a new cache entry. Live playlists (a variant) change every segment, so their TTL is about one segment duration.</p>

<h3>Deep dive 4: Edge strategy for the hot head and the long tail</h3>
<p><strong>Popularity is Zipf-shaped.</strong> A small fraction of videos carries most watch time, and a huge tail is watched rarely. One cache policy cannot serve both well:</p>
<table>
  <thead><tr><th></th><th>Hot head (top few % of videos)</th><th>Long tail</th></tr></thead>
  <tbody>
    <tr><td>Where it lives</td><td>Caches inside ISP networks (Google Global Cache and Netflix Open Connect are the well-known examples), plus every edge</td><td>Regional tier and origin shield; fetched to the edge on demand</td></tr>
    <tr><td>How it gets there</td><td>Pre-positioned (pushed) off-peak, or pulled on first miss and kept</td><td>Pull through edge → regional → shield → object store</td></tr>
    <tr><td>What is cached</td><td>The popular renditions; early segments especially</td><td>Only segments that are actually requested</td></tr>
    <tr><td>Risk</td><td>A premiere where millions of misses hit at once</td><td>Cache churn: one-hit wonders evicting the head</td></tr>
  </tbody>
</table>
<p><strong>Watch-time shape matters.</strong> Viewers drop off, so segment 1 is requested far more than segment 300; per-segment caching keeps the start of many videos and the whole of few, which is what startup latency needs.</p>
<p><strong>Protecting the hit ratio.</strong> With tens of TB of disk per edge server and a catalogue measured in exabytes, admission matters as much as eviction. A common trick is "cache on second request": a Bloom filter of recently seen segment keys, so a key is admitted only when it is seen again (see <a href="#/topic/bsd-bb-probabilistic">Probabilistic structures</a>). One-hit wonders are then served through without evicting anything.</p>
<p><strong>Protecting the origin.</strong> Tiered caching turns a miss wave from hundreds of edges into a few shield fetches, and request collapsing makes concurrent misses for the same segment wait on one fetch. For a scheduled premiere, pre-warm the first minutes of each rendition into the regional tier before the start time. At a 95% byte hit ratio the origin still serves ~4.5 Tbps, which is why the origin tier is itself a large, sharded read fleet over object storage and not "the bucket".</p>
<p><strong>Steering.</strong> The Watch API chooses the CDN host name in the manifest URL per viewer (ISP, region, cache health), on top of DNS and anycast steering. That gives per-session control: during an ISP cache outage, new sessions get a different host without waiting for DNS TTLs. Mid-stream, players can fail over to a backup host listed in the manifest. Details of DNS, anycast and tiered caches are in <a href="#/topic/bsd-bb-edge">Edge &amp; Traffic</a>.</p>

<h3>Side dive: counting views at ~1M+ events/s</h3>
<p>Playback events go to Kafka and a stream job emits per (video, event-time minute) totals that are <em>upserted as absolute window values</em>, so a replay overwrites instead of double counting; unique viewers are a HyperLogLog per (video, day), <em>merged, not summed</em> (see <a href="#/topic/bsd-bb-probabilistic">Probabilistic structures</a>). The full walk-through is Thread 4 of the Drill-down Ladder; general patterns are in the Distributed Counter case.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Scaling 10× (5,000 hours uploaded per minute, 10B hours watched per day)</h3>
<table>
  <thead><tr><th>What breaks first</th><th>Why</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Transcode cost</td><td>~3M cores on average. Hardware is available, but the cost is not justified by mostly unwatched uploads.</td><td>Lazy ladders by default: fast H.264 renditions for everything, the rest only past a view threshold. Hardware encoders for the high-volume fast path. Preemptible capacity for backfill.</td></tr>
    <tr><td>Egress</td><td>~900 Tbps average. Transit at this volume is not purchasable at a sane price.</td><td>Push more into ISP-embedded caches; better codecs for capable clients (AV1 is commonly cited at roughly 20-30% fewer bits than VP9 for similar quality, content-dependent); per-title ladders for the popular head.</td></tr>
    <tr><td>Telemetry</td><td>12M events/s, ~3.6 GB/s.</td><td>That is ~1,200 event-API boxes at ~10K req/s each, so lengthen client batches (60 s halves requests), sample quality-of-experience events (keep 100% of view-start events), pre-aggregate at the event API before Kafka.</td></tr>
    <tr><td>Job-state store</td><td>~200K writes/s.</td><td>More shards by video_id; batch a worker's task transitions; fewer, larger chunks for short videos.</td></tr>
    <tr><td>Storage</td><td>~23 EB/yr.</td><td>Aggressive tiering: originals to archive, delete tail renditions and regenerate on demand (compute is cheaper than keeping bytes for videos nobody watches).</td></tr>
  </tbody>
</table>

<h3>Scaling 100×</h3>
<p>At ~9 Pbps of egress, the bottleneck is physics and ISP economics, not software. The answer is mostly product and codec: default quality caps on mobile data, more efficient codecs and per-scene encoding, caches in every large ISP, and possibly peer-assisted delivery for live events. The upload pipeline shape survives (it is embarrassingly parallel), but runs per continent so originals never cross oceans to be encoded. The control plane grows linearly with shards and is the least of the problems; say so, it shows you know what scales with what.</p>

<h3>Variant: "Now make it live"</h3>
<ul>
  <li><strong>Ingest:</strong> RTMP, SRT or WebRTC from the broadcaster to the nearest ingest PoP; one stateful encoder per stream (no chunk-parallelism across time), with a hot standby fed the same input for failover.</li>
  <li><strong>Latency budget:</strong> glass-to-glass of ~2-5 s needs short segments or partial segments (Low-Latency HLS, chunked CMAF), and manifests with a TTL of about one part duration. Classic 6-s segments give ~20-30 s.</li>
  <li><strong>Edge:</strong> everyone requests the same newest segment at the same moment, so request collapsing and a shield tier matter more than in VOD; many edges request the playlist every second.</li>
  <li><strong>After the stream:</strong> the recording goes through the normal VOD DAG.</li>
</ul>

<h3>Variant: "Now make it short-form (Shorts / TikTok)"</h3>
<p>Videos are ~15-60 s, so the chunk split adds nothing: encode each rendition whole. The feed decides what plays next, so the client <strong>prefetches</strong> the first second or two of the next few videos; startup is the metric, and prefetch spends bandwidth on videos never watched. Ladders are shorter (phones), and the hot head churns in hours, so edge pre-positioning follows the recommendation system's output, not yesterday's popularity.</p>

<h3>Variant: "Now it is Netflix, not YouTube"</h3>
<p>Thousands of titles instead of billions, nearly all watched. Encode once, expensively (per-title, many codecs), and <strong>push</strong> the catalogue to ISP appliances off-peak. Uploads and the long tail stop being problems; DRM and the device matrix take their place.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<ul>
  <li><strong>The ack is lost after the last chunk landed.</strong> The client retries; the server sees the part already present and the session already complete, and returns the same 200. Completion must be idempotent end to end, including the conditional <code>UPLOADING → PROCESSING</code> update.</li>
  <li><strong>Session expiry mid-upload.</strong> A 10 GB upload on a slow link can outlive a short presigned URL. Refresh part URLs per batch of parts; keep the session itself alive for days.</li>
  <li><strong>Hostile or odd inputs:</strong> variable frame rate phone video, rotation metadata, audio-only files, 10-bit HDR, broken containers, a "video" that is a zip bomb. PROBE validates and normalises first; encoders run sandboxed with CPU, memory and time limits.</li>
  <li><strong>A poison chunk</strong> that always crashes the encoder: bounded retries, then FAILED with a reason.</li>
  <li><strong>Re-encoding a published video</strong> in place mixes old and new segments from caches; publish a new <code>ladder_ver</code> instead.</li>
  <li><strong>Takedowns</strong> must bite within minutes: short-lived playback tokens, stop serving the manifest, purge the video prefix.</li>
  <li><strong>Premieres and viral spikes.</strong> Millions of viewers request the same first segments within seconds: pre-warm the regional tier, rely on request collapsing, and start players at a lower rendition so the hottest objects are smaller.</li>
</ul>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<ul>
  <li><strong>Uploading through the API servers.</strong> 200+ Gbps through app boxes: an extra hop, a large fleet, and timeouts on long uploads.</li>
  <li><strong>Storing video bytes in a database.</strong> Object storage exists for exactly this; the database holds keys.</li>
  <li><strong>One monolithic transcode job per video.</strong> Hours to playable, and a crash redoes the whole thing.</li>
  <li><strong>"Update the row, then publish the event"</strong> as two separate writes. A crash between them strands the video. Use the outbox, and make the consumer idempotent on <code>(video_id, job_ver)</code>.</li>
  <li><strong>Task outputs keyed by attempt <em>without recording the winner in DONE</em></strong> (or one shared key that a zombie can overwrite). The packager either guesses which file to use or reads a late, stale write.</li>
  <li><strong>Leases without fencing.</strong> A slow worker whose lease expired marks the task DONE after another worker already wrote a different result. Make the DONE transition conditional on the lease owner and attempt.</li>
  <li><strong><code>UPDATE videos SET views = views + 1</code></strong> per view. A viral video is one row taking hundreds of thousands of writes a second; stream and aggregate instead.</li>
  <li><strong>Signed tokens in the CDN cache key.</strong> The hit ratio collapses to zero and the origin takes the full ~90 Tbps.</li>
  <li><strong>Estimating egress from QPS.</strong> Bandwidth = concurrent streams × bitrate. Request counts tell you about the CDN's request handling, not about the bytes.</li>
  <li><strong>Encoding every rendition and codec for every upload</strong> on day one. Most of that compute is spent on videos that are barely watched.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "drill-down", title: "🪜 Drill-down Ladder", collapsible: true, html: `
<h3>Thread 1: The resumable upload</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">A creator uploads a 2 GB video from a phone on a train. How does it get to you?</div><div class="qa-answer">The app calls <code>POST /uploads</code> with an idempotency key and gets an upload id, a chunk size (say 16 MB) and a session URL at the nearest regional ingest endpoint. It then PUTs ~128 chunks directly to that endpoint or to presigned part URLs on object storage. The API servers never see the bytes. Each chunk is checksummed, and the server records which bytes or parts are committed. The app keeps the upload id on disk so a restart can resume.</div></div>
<div class="qa-block"><div class="qa-question">L2 · The train goes into a tunnel and the app is killed. When it comes back, how does it know where to resume?</div><div class="qa-answer">It asks the server, not its own memory: <code>GET /uploads/{id}</code> (or an empty PUT with <code>Content-Range: bytes */total</code>) returns the committed offset or part list. The client's local progress counter can be wrong in both directions: a chunk may have been committed after the connection dropped (the client thinks it failed), or acked by a proxy but not durable. The server's view of durable bytes is the only authority. The client resends from there; re-sending an already committed part is harmless because the same part number with the same bytes yields the same result.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The last chunk reached storage, but the 200 never reached the phone. What does the retry do, and how do you avoid starting two transcodes?</div><div class="qa-answer">The retry hits a session already marked complete, so the server returns the same 200 with the same video id. Completion is a sequence of idempotent steps: completing the multipart upload (treated as success if it is already complete with the same parts), then a conditional update <code>status = PROCESSING WHERE status = UPLOADING</code>. Only the request that actually flips the status inserts the outbox row, in the same transaction, so a second request finds nothing to do. Even if the relay publishes the event twice, the scheduler creates jobs with insert-if-absent on <code>(video_id, job_ver)</code>.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Why not just use the storage service's "object created" notification to trigger transcoding and skip the outbox?</div><div class="qa-answer">Three reasons. Those notifications are generally documented as at-least-once, so duplicates and delays happen, and you need idempotency anyway. They are per object, not per logical upload, so with multipart you rely on exactly one event for the completed object and on nothing firing for parts. And they do not know your state machine: an upload that was cancelled, blocked for policy, or replaced still produces "created". The outbox ties "the video is PROCESSING" and "a job will be started" to one database commit, so they cannot disagree. A notification can still be a fast-path hint that the scheduler checks against the DB.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Uploads grow 10×: ~1,000 videos/s and ~2 Tbps of ingest at average, ~6 Tbps at peak. What breaks?</div><div class="qa-answer">Not the session API: ~1-3K small requests/s is a few boxes. What breaks is byte-level. Part PUTs reach ~50K/s at peak, far beyond the ~3,500 PUT/s per-prefix guideline, so keys need a wide hash prefix and the store must be partitioned across many prefixes or buckets. A single region cannot sensibly ingest everything, so ingest becomes regional (creators upload to the nearest region, which also transcodes there; only the published renditions and a cold copy of the original travel). Long-haul upload throughput improves by terminating TCP and TLS at the nearest edge PoP and forwarding over warm, well-tuned backbone links (upload acceleration). And the incomplete-upload sweeper becomes a real cost-control job, because abandoned parts at that rate are petabytes.</div></div>

<h3>Thread 2: The transcode pipeline</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Encoding costs ~10 CPU-minutes per video-minute. How do you make a 2-hour video watchable in minutes?</div><div class="qa-answer">Parallelise across time and across renditions. Split it into ~32-s chunks (225 chunks, each a whole number of 4-s segments), and fan out a task per chunk × rendition: 225 × 6 = 1,350 tasks of under a minute of CPU each. With idle capacity the wall clock is roughly the slowest task plus queueing plus packaging, a few minutes, instead of 1,200 CPU-minutes done serially. And prioritise: the 360p and 720p tasks go in a fast queue, the video is READY as soon as those are packaged, and 1080p and above follow.</div></div>
<div class="qa-block"><div class="qa-question">L2 · Doesn't splitting break the video? How do the chunks join back without glitches?</div><div class="qa-answer">Only if you cut in the wrong place. Chunk boundaries sit on the output segment grid (every 32 s); each task decodes from the source keyframe before its start and encodes from the exact boundary as closed GOPs beginning with an IDR, so no frame references another chunk. All renditions force keyframes on the same 2-s grid, so the packager can concatenate chunks and cut aligned 4-s segments in every rendition; no chunk start lands mid-segment. The cost is a little efficiency: rate control cannot see the whole file, so bits are spread less optimally. For the popular high renditions, a second, whole-file or per-scene pass can be run later and published under a new ladder version.</div></div>
<div class="qa-block"><div class="qa-question">L3 · A worker dies halfway through encoding chunk 117 at 1080p. What happens, and what stops a duplicate result?</div><div class="qa-answer">The task row is LEASED to that worker with a <code>lease_until</code>. The worker stops heartbeating, the lease expires, and another worker claims the task with a conditional update and re-encodes chunk 117 only; all DONE tasks are checkpoints and are not redone. Duplicates are harmless because each attempt writes its own key (<code>.../1080p/chunk_117.a2</code>, <code>.a3</code>) and the DONE transition is fenced: <code>UPDATE ... SET state = DONE, output_key = ?, output_sha256 = ? WHERE task_id = ? AND lease_owner = me AND attempt = n</code>. If the old worker comes back after losing its lease, its update matches zero rows; its object is an orphan that the packager never reads (it reads only the key recorded in DONE) and a lifecycle rule deletes. Two encodes of the same chunk are not bit-identical, so "same key, same bytes" would be a false safety argument.</div></div>
<div class="qa-block"><div class="qa-question">L4 · What load does that task table carry, and how do you stop it from becoming the bottleneck?</div><div class="qa-answer">~7K tasks/s × ~3 transitions (claim, maybe one lease renewal, done) ≈ 20K writes/s on average, and up to ~60K/s if the fleet runs at the upload peak. That is 4-12× the ~5K writes/s plan for one Postgres primary. So the table is sharded by <code>video_id</code>, which keeps a whole DAG on one shard so "mark parent DONE and decrement the dependents' counters" is a local transaction; ~12-16 shards cover the peak with headroom. Claiming is done per shard with <code>SELECT ... FOR UPDATE SKIP LOCKED</code> or through a queue that carries task ids, so workers do not scan. Lease renewals are kept rare (lease ≈ 2-3× expected task time). If the job state still grows, batch a worker's transitions, or move to a store built for this (a wide-column store, or a managed workflow engine), keeping the same semantics.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Finance says ~300K cores is too expensive. What do you cut without hurting viewers?</div><div class="qa-answer">Spend compute in proportion to watch time, because most uploads are barely watched. (1) Lazy ladders: every upload gets only the fast H.264 renditions; 1080p+, VP9 and AV1 are produced after a view threshold, so the long tail never pays for them. (2) Expensive per-title and multi-pass encoding only for the popular head, where the bitrate saving is multiplied by billions of views and repays itself in egress. (3) Backfill and re-encodes on preemptible capacity in off-peak hours. (4) Hardware encoders for the high-volume fast path; Google has described its own video transcoding chips for YouTube (the "Argos" VCU, reported in 2021). (5) Skip renditions above the source resolution. These reduce compute by a large fraction (the exact amount depends on the view distribution) without changing what a viewer sees on a popular video.</div></div>

<h3>Thread 3: Serving 90 Tbps</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">Where does ~90 Tbps of egress come from, and who serves it?</div><div class="qa-answer">Concurrent streams × bitrate: 1B hours/day is ~3.6 × 10⁷ concurrent streams on average, × ~2.5 Mbps ≈ 90 Tbps, ~180 Tbps at peak. It cannot come from an origin. It comes from a CDN in tiers: caches inside ISP networks serve the hot head, edge PoPs serve the rest of what is popular locally, and regional and shield tiers sit in front of object storage for misses. Serving at a planning ~50 Gbps per edge server, peak alone needs ~3,600 boxes, and with redundancy and geographic spread several thousand to ~10K.</div></div>
<div class="qa-block"><div class="qa-question">L2 · The catalogue is exabytes and an edge has a few TB. How can the hit ratio be high?</div><div class="qa-answer">Because demand is Zipf-shaped: a small slice of videos (and, inside each video, the early segments) carries most of the bytes. Caching per segment rather than per video means the edge holds the start of many videos and the whole of a few. The head is pre-positioned into ISP caches off-peak; the tail is pulled through the tiers on demand. Byte hit ratio is the metric, not request hit ratio: a 99% byte hit ratio leaves ~0.9 Tbps for the origin, 95% leaves ~4.5 Tbps, so every percentage point is ~1 Tbps of origin capacity.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The tail keeps evicting popular segments. How do you stop it?</div><div class="qa-answer">Fix admission, not just eviction. LRU admits everything, so a crawl through rare videos flushes the head. Admit a segment only on its second request within a window, using a Bloom filter (or a small counting sketch) of recently seen keys: one-hit wonders are served pass-through from the parent tier without being written to disk. That also saves edge disk writes, which matters for SSD wear. Then use a frequency-aware eviction policy (LFU-ish, or segmented LRU) so the head stays. Track byte hit ratio and disk write rate per PoP to see the effect.</div></div>
<div class="qa-block"><div class="qa-question">L4 · A creator with 30M subscribers premieres a video at 18:00. What happens at 18:00:01?</div><div class="qa-answer">Millions of players request the same master manifest and first segments within seconds, and every edge misses at once. Without protection that is a miss storm into the origin. Defences in order: pre-warm the first minutes of the low and mid renditions into the regional tier before 18:00 (the premiere is scheduled, so we know); request collapsing at every tier so each PoP sends one fetch per segment and the rest wait on it; a shield so all PoPs share a few parent fetches; start players at a low rendition so the hottest objects are small; and spread the Watch API's manifest responses across CDN host names by ISP. After the first minute the content is hot everywhere and the problem disappears.</div></div>
<div class="qa-block"><div class="qa-question">L5 · A court orders a video removed globally within the hour. Its segments are cached in thousands of places. How do you guarantee it?</div><div class="qa-answer">Do not rely on purge alone. First, stop new sessions: set the video to BLOCKED, so the Watch API no longer hands out manifest URLs, and invalidate cached metadata. Second, stop existing sessions: playback tokens are short-lived (minutes to hours) and validated at the edge, and the edge can check a small revocation list keyed by video id, replicated to all PoPs within seconds to minutes. Third, purge by prefix (<code>v/{video_id}/</code>) across tiers, including ISP caches, so the bytes disappear rather than just becoming unreachable. Then verify by sampling requests against many PoPs. Purge speed differs a lot between CDNs, which is why the token and revocation path, not the purge, carries the deadline.</div></div>

<h3>Thread 4: Counting views</h3>
<div class="qa-block qa-ladder-start"><div class="qa-question">How do you count views for every video?</div><div class="qa-answer">As a stream, not a row. The player sends a start event and batched heartbeats (~30 s) with a session id. The event API writes them to Kafka (~1.2M events/s on average, ~150-200 partitions). A stream job decides which sessions count as views, deduplicates, and writes per (video, minute) totals to a counter store; a rollup keeps daily and lifetime totals; the watch page reads the total from cache. The count lags by about a minute, which is fine for display. The general patterns are in the Distributed Counter case.</div></div>
<div class="qa-block"><div class="qa-question">L2 · A viral video gets ~500K views a minute. Where is the hot spot, and how do you avoid it?</div><div class="qa-answer">If you partition Kafka by video id, one partition takes all of that video's events, which a ~10 MB/s partition may not keep up with once heartbeats are included. So partition by session id (spreads evenly), and do the per-video aggregation in two stages: each stream task keeps partial counts per video for a window, then a second stage, keyed by video, sums the partials. The hot video becomes one write per partial per minute instead of hundreds of thousands. The counter store sees one upsert per (video, minute), not per view.</div></div>
<div class="qa-block"><div class="qa-question">L3 · The stream job crashes and replays the last five minutes. Do views get double counted?</div><div class="qa-answer">Not if the write is idempotent. Each window's total is written as an absolute value keyed by <code>(video_id, window_start)</code>, where windows are by <em>event time</em> (the event's own timestamp) with a fixed lateness rule (e.g. events more than 10 minutes late go to a correction path). Then a replay assigns every event to the same window and overwrites it with the same number; with processing-time windows a replay would land events in different windows. The engine checkpoints Kafka offsets together with operator state (dedupe sets, partial counts), so after a restart both rewind to the same point. What breaks this is writing deltas (<code>views += n</code>) to the store: a replay adds them again. If deltas are unavoidable, record the last applied window per key and skip windows already applied.</div></div>
<div class="qa-block"><div class="qa-question">L4 · Someone runs a botnet to inflate a video's views. Where do you catch it?</div><div class="qa-answer">In layers, because no single check is enough. At the edge: rate limits and signed, short-lived session tokens, so events can't be forged without a real playback session. In the stream job: dedupe by session, minimum watch time, cheap signals (impossible watch rates per IP or device, known data-centre ranges, sessions with no segment downloads in the CDN logs). Offline: heavier models over the raw lake that can retract views later. That is why public counts can lag or be corrected: the display number is provisional. Payouts and ad billing use the exact, audited batch pipeline after fraud filtering, never the live counter.</div></div>
<div class="qa-block"><div class="qa-question">L5 · Product also wants "unique viewers this week" per video, and creator dashboards show numbers that differ from the watch page. Explain both.</div><div class="qa-answer">Unique viewers is a distinct-count problem: an exact set per video is too big for viral videos, so keep a HyperLogLog per (video, day), ~12 KB at most, with ~0.8% standard error, and merge the seven daily sketches for the week. Never add daily uniques, because the same viewer counts on several days (see <a href="#/topic/bsd-bb-probabilistic">Probabilistic structures</a>). The discrepancy is expected and should be documented: the watch page shows the live, provisional count; the dashboard shows the batch-validated count after fraud filtering and late events, recomputed daily. They converge, but at different times. If a creator needs one number, give them the validated one with its "as of" time.</div></div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block"><div class="qa-question">Why HLS/DASH over a progressive MP4 download?</div><div class="qa-answer">A progressive file is one quality for the whole session: a slow network stalls, a fast one wastes capacity, and seeking needs range requests into one large object. Segmented ABR lets the player change quality every few seconds, makes every segment a small immutable cacheable object, and lets the CDN cache only the parts people actually watch. Progressive download is fine for short clips with one quality, such as previews.</div></div>
<div class="qa-block"><div class="qa-question">Why is the rendition ladder roughly "the same size again" as the original?</div><div class="qa-answer">Uploads are high-bitrate (phones record well above streaming bitrates), and the ladder's bitrates add up: e.g. 1080p ~3 Mbps + 720p ~1.5 + 480p ~0.8 + 360p ~0.5 + lower rungs ~0.3, about 6 Mbps in total (≈ 45 MB/min), close to the ~6.7 Mbps of a ~50 MB/min upload. Higher bitrates per rung, or more rungs, push the ladder above the original. Each extra codec (VP9, AV1) adds another ladder, which is why codecs are added lazily for popular videos. These are planning numbers; real ladders vary by content.</div></div>
<div class="qa-block"><div class="qa-question">Should the originals be kept after transcoding?</div><div class="qa-answer">Usually yes, in an archive tier: new codecs, better encoders and re-encodes after bugs all need the source, and re-requesting it from the creator is not an option. It is ~half the stored bytes (~0.75 EB/yr logical here), so it goes to the cheapest durable tier, where retrieval taking hours is acceptable. A platform that never re-encodes could delete originals, but that is a hard decision to reverse.</div></div>
<div class="qa-block"><div class="qa-question">How do you serve private or paid videos securely without hurting caching?</div><div class="qa-answer">Authorise at the edge, cache on the path. The Watch API checks permission and issues a short-lived signed token or signed cookie for <code>v/{video_id}/</code>; the edge validates the signature and expiry, then looks up the cache by path without the token. For paid content, segments are encrypted (CENC) and the player obtains keys from a license server after its own check, so a leaked segment URL is useless. Never put a per-user value in the cache key.</div></div>
<div class="qa-block"><div class="qa-question">How would you roll out a new codec (say AV1) across an existing catalogue?</div><div class="qa-answer">As backfill, ordered by watch time: re-encode the most-watched videos first, because savings scale with views. Each re-encode publishes a new <code>ladder_ver</code> with an extra codec entry in the master manifest; capable clients pick it, others keep H.264/VP9. Run backfill on preemptible capacity in its own queue so it never delays new uploads. Measure the egress saved per CPU-hour and stop where the tail no longer repays the encode.</div></div>
<div class="qa-block"><div class="qa-question">Where do moderation and copyright matching fit without slowing publishing?</div><div class="qa-answer">As side branches of the DAG that read the same chunks (audio and video fingerprints, classifiers). The product decides whether READY waits for them: blocking adds latency to every upload; publishing first and blocking later risks exposure. A common compromise: run cheap checks inline before READY, heavier ones asynchronously with the ability to set BLOCKED, which uses the takedown path (tokens, revocation, purge).</div></div>
<div class="qa-block"><div class="qa-question">Which consistency does each piece need?</div><div class="qa-answer">Upload sessions, video status and task state need strong consistency within a shard (conditional updates, fencing), because duplicates or lost transitions cost compute or strand videos. Metadata reads can be served from caches that are seconds stale, except that a creator should see their own edits (read-your-writes via the primary or a version check). View counts are eventually consistent by design. Segments are immutable, so they have no consistency problem at all; that is the payoff of versioned paths. Background in <a href="#/topic/bsd-bb-consistency">Consistency models</a>.</div></div>
<div class="qa-block"><div class="qa-question">FDE scenario: a customer running your video platform for their courses says "students in one country report constant buffering since Monday; our upload team also says new videos sit in Processing for hours." Walk me through it.</div><div class="qa-answer">Treat them as two incidents until data says otherwise. Buffering first: scope by telemetry, not anecdotes: rebuffer ratio and average bitrate for that country, sliced by ISP, CDN host and app version, compared with last week. If it is one ISP on one CDN host, it is a delivery problem: check that cache cluster's health and hit ratio, and whether steering moved that ISP to a distant PoP on Monday (a steering config change or a peering change). Mitigate by steering that ISP's new sessions to another host via the manifest URL, then fix the root cause. If every ISP is affected and bitrates collapsed, suspect the content: a ladder change that dropped low rungs, or a manifest pointing at a missing rendition. Processing next: look at the DAG, not the queue length alone. Are tasks stuck LEASED with expired leases (the lease reaper is broken), retrying the same chunk (a poison input, maybe a new phone format since Monday), or waiting in the queue (capacity or priority: is a backfill running in the fast queue)? The task table answers that in one query. Then fix, and add the alerts that would have caught it: time-to-ready per percentile and rebuffer ratio per ISP × host.</div></div>
` }

  ]
});
