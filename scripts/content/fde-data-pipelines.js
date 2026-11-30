window.PREP_SITE.registerTopic({
  id: "fde-data-pipelines",
  module: "fde-data",
  title: "Data Pipelines & ETL",
  estimatedReadTime: "50 min",
  tags: ["fde","data-pipelines","etl","elt","cdc","idempotency","airflow","dagster","dbt","warehouse","rag","embeddings","pii","python","pandas"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A data pipeline <strong>moves data from where it is created to where it is useful</strong>. It extracts from the customer's systems, cleans and reshapes it, loads it into a store, and serves it to an app, a dashboard or an LLM. Good pipelines are idempotent, incremental, observable and safe to rerun.</p>
  <p class="interview-say-why"><span>Why it matters</span> In FDE work, the AI feature is only as good as the data reaching it. Most "the model is wrong" issues are really stale, duplicated or missing data upstream.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core. I can go into how I'd make a load idempotent and resumable, or how I'd build an embedding pipeline for RAG, if useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Extract incrementally, land raw, transform in steps, load with upserts, check quality, alert on failure.</strong> Every run should be safe to repeat (idempotent), able to continue where it stopped (resumable), and able to rebuild history (backfill) without special code.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Shape of an FDE pipeline:</strong> customer sources (DB, REST API, SaaS, files, events) → extract → land raw → transform → load → serve (app API, dashboard, vector index for an LLM).</li>
    <li><strong>Batch vs streaming:</strong> batch runs on a schedule (simple, cheap, minutes to hours latency). Streaming processes events as they arrive (seconds, more moving parts). Start with batch unless the use case truly needs seconds.</li>
    <li><strong>ETL vs ELT:</strong> ETL transforms before loading. ELT loads raw data into a warehouse and transforms there with SQL (dbt). ELT is the modern default because raw data is kept and transforms are replayable.</li>
    <li><strong>Idempotency:</strong> same input, run twice, same result. Achieved with stable keys + upserts, or by overwriting a whole partition (delete-then-insert for a day, in one transaction).</li>
    <li><strong>Incremental loads:</strong> a <em>watermark</em> (max <code>updated_at</code> or ID already loaded) stored after success; next run reads <code>updated_at &gt; watermark - overlap</code>. <strong>CDC</strong> (change data capture) reads the database log (Postgres WAL via Debezium) and also catches deletes.</li>
    <li><strong>Schema drift:</strong> sources add, rename or retype fields without warning. Land raw as JSON, validate with a schema (Pydantic), alert on unknown or missing fields, fail loudly on breaking changes.</li>
    <li><strong>Data quality checks:</strong> row counts vs source, not-null on keys, uniqueness, accepted values, freshness (max timestamp age), referential integrity. Fail or quarantine, never load bad data silently.</li>
    <li><strong>Backfills:</strong> the same code with a date range parameter. If the pipeline is idempotent and partitioned by date, a backfill is just "run for these dates".</li>
    <li><strong>Orchestration:</strong> cron for one simple job; Airflow, Dagster or Prefect for dependencies, retries, schedules, backfills and visibility. DAG = tasks plus dependencies.</li>
    <li><strong>Warehouses:</strong> Snowflake, BigQuery, Databricks (Delta Lake) for large analytics; Postgres is fine up to tens or hundreds of GB and is often what the app already uses.</li>
    <li><strong>dbt:</strong> SQL SELECT files as models, <code>ref()</code> for dependencies, tests (unique, not_null, relationships), incremental models, docs and lineage.</li>
    <li><strong>RAG pipelines:</strong> extract docs → clean → chunk → embed → upsert into a vector store with metadata and a content hash, delete removed docs, re-embed on model change.</li>
    <li><strong>PII:</strong> minimise, mask or hash at extract time, encrypt in transit and at rest, restrict access, keep retention and deletion rules.</li>
    <li><strong>Monitoring:</strong> run status, duration, rows in/out, freshness, quality-check failures, cost. Alert on failure <em>and</em> on silence (job did not run).</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>An append-only loader with a watermark saved before the load commits.</strong> A crash after the watermark update skips data forever; a retry without upserts duplicates it. Fix: upsert on a stable key, save the watermark only after the load commits (ideally in the same transaction), and re-read a small overlap window each run, which upserts make harmless.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"My first rule for any pipeline is that it must be safe to run twice. Stable keys plus upserts, and the watermark moves only after the data is committed."</div>
  <div class="revision-say">"On an Android kiosk app I built a file-backed outbox that synced records through WorkManager with exponential backoff, so no record was lost on bad networks. The same ideas apply to pipelines: durable local state, retries, and idempotent writes on the server."</div>
  <div class="revision-say">"I start with batch and only move to streaming when the business needs seconds. When I moved a live room-status sync from a Kafka-fed pipeline to Firebase with a rolling window, reads dropped 80 to 90 percent. Matching the design to the real latency need is most of the win."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What a data pipeline is</h3>
<p>A pipeline is code that runs repeatedly to copy and reshape data between systems. It has a source, a destination, some transformation, a schedule or trigger, and a way to tell you when it breaks.</p>

<h3>Why FDEs build so many of them</h3>
<ul>
  <li><strong>Every deployment starts with customer data.</strong> The product needs the customer's tickets, orders, documents or call recordings in a form it can use. Someone has to connect to their systems and move that data. That person is usually the FDE.</li>
  <li><strong>AI features need fresh, clean context.</strong> A RAG assistant answering from last month's policy documents, or with duplicated chunks, gives wrong answers. The fix is in the pipeline, not the prompt. See <a href="#/topic/ai-rag">RAG</a>.</li>
  <li><strong>Customer systems are messy.</strong> Rate-limited APIs, CSV exports on SFTP, legacy databases without timestamps, schema changes with no notice. Pipeline skills turn this mess into something reliable.</li>
  <li><strong>Trust.</strong> When a customer asks "why does your dashboard say 1,204 and ours says 1,198?", you need lineage and checks to answer in minutes.</li>
</ul>

<h3>Typical FDE pipeline jobs</h3>
<table>
  <thead><tr><th>Job</th><th>Source</th><th>Destination</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Sync CRM accounts nightly</td><td>Salesforce / HubSpot REST API</td><td>Postgres</td><td>Batch, incremental by <code>updated_at</code>, upsert</td></tr>
    <tr><td>Index support docs for an assistant</td><td>Confluence, SharePoint, Google Drive</td><td>Vector store (pgvector, Pinecone)</td><td>Batch, content-hash change detection, chunk + embed</td></tr>
    <tr><td>Ingest call transcripts</td><td>Telephony webhooks + S3</td><td>Postgres + object store</td><td>Event-driven, queue, idempotent consumer</td></tr>
    <tr><td>Daily KPIs for a customer dashboard</td><td>Customer's Postgres replica</td><td>Warehouse / reporting tables</td><td>ELT with dbt, partition overwrite</td></tr>
    <tr><td>Mirror order changes near real time</td><td>Customer's MySQL / Postgres</td><td>Kafka → app DB</td><td>CDC with Debezium</td></tr>
    <tr><td>One-off historical import</td><td>CSV dump, 40 GB</td><td>Postgres</td><td>Chunked bulk load (COPY), then checks</td></tr>
  </tbody>
</table>

<h3>Batch vs streaming</h3>
<table>
  <thead><tr><th></th><th>Batch</th><th>Micro-batch</th><th>Streaming</th></tr></thead>
  <tbody>
    <tr><td>Latency</td><td>Minutes to a day</td><td>Seconds to minutes</td><td>Milliseconds to seconds</td></tr>
    <tr><td>Tools</td><td>Cron, Airflow, dbt, Python scripts</td><td>Spark Structured Streaming, scheduled every minute</td><td>Kafka, Kinesis, Flink, consumers on queues</td></tr>
    <tr><td>Complexity</td><td>Low</td><td>Medium</td><td>High: ordering, late events, state, exactly-once</td></tr>
    <tr><td>Reprocessing</td><td>Easy: rerun the date</td><td>Medium</td><td>Needs log retention and replay</td></tr>
    <tr><td>Good for</td><td>Reports, nightly syncs, doc indexing</td><td>Near-real-time dashboards</td><td>Fraud checks, live status, alerts, notifications</td></tr>
  </tbody>
</table>
<p>For streaming fundamentals see <a href="#/topic/be-kafka">Kafka</a>, <a href="#/topic/be-queues">Queues</a> and <a href="#/topic/be-event-driven">Event-driven architecture</a>.</p>

<h3>ETL vs ELT</h3>
<table>
  <thead><tr><th></th><th>ETL</th><th>ELT</th></tr></thead>
  <tbody>
    <tr><td>Order</td><td>Extract → Transform (in Python / Spark) → Load</td><td>Extract → Load raw → Transform inside the warehouse (SQL / dbt)</td></tr>
    <tr><td>Raw data kept?</td><td>Often not</td><td>Yes, so you can re-transform any time</td></tr>
    <tr><td>Where compute runs</td><td>Your pipeline workers</td><td>The warehouse</td></tr>
    <tr><td>Good when</td><td>Destination is small or operational (app DB), PII must be removed before landing, complex non-SQL logic</td><td>You have a warehouse, analysts write SQL, requirements change often</td></tr>
  </tbody>
</table>
<p>Most FDE work is a mix: light ETL in Python to fetch, validate and mask PII, then ELT-style SQL transforms in the destination.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The FDE pipeline end to end</h3>
<div class="diagram">
<pre>
 CUSTOMER SOURCES            EXTRACT              LAND (raw)          TRANSFORM            SERVE
 ┌──────────────┐          ┌──────────┐        ┌────────────┐      ┌─────────────┐    ┌──────────────┐
 │ Postgres /   │──CDC────►│          │        │ raw.*      │      │ staging:    │    │ App API      │
 │ MySQL replica│          │ Python / │        │ JSON as-is │      │  clean,     │    │ (FastAPI)    │
 │ REST APIs    │──pull───►│ Airbyte /│──────► │ + _loaded_at──────►│  typed,     │──► │ Dashboards   │
 │ SaaS (CRM)   │          │ Fivetran │        │ + _source  │      │  deduped    │    │ LLM / RAG:   │
 │ Files (SFTP, │──drop───►│          │        │ S3 / table │      │ marts:      │    │  chunks +    │
 │  S3, email)  │          └──────────┘        └────────────┘      │  business   │    │  embeddings  │
 │ Webhooks     │──push──► queue ──► consumer                       │  tables     │    │  in vector DB│
 └──────────────┘                                                   └─────────────┘    └──────────────┘
        ▲                                                                                    │
        └─────────── orchestrator (schedule, retries, backfill) + quality checks + alerts ──┘
</pre>
</div>

<h3>Layers (the medallion idea)</h3>
<div class="diagram">
<pre>
 bronze / raw      exactly what the source sent; append-only; never edited
      │            (lets you replay everything if a transform was wrong)
      ▼
 silver / staging  typed, renamed, deduped, PII masked, one row per entity version
      │
      ▼
 gold / marts      business-ready: customer_daily_revenue, ticket_sla, doc_chunks
</pre>
</div>
<p>Keeping raw data is the single best insurance policy. If a transform had a bug for three weeks, you fix the SQL and rebuild silver and gold from bronze. Without raw data you would need to re-extract from the customer, which may no longer be possible.</p>

<h3>Idempotent and resumable: the two properties that matter most</h3>
<div class="diagram">
<pre>
 run 1:  pages 1..7 loaded ✔   crash on page 8 ✗
 run 2:  resume from checkpoint (page 8 cursor) ─► pages 8..12 ✔
         pages 1..7 not reloaded; if they were, upserts make it harmless

 watermark table                    target table (unique key = source id)
 ┌─────────────┬─────────────────┐   INSERT ... ON CONFLICT (source_id) DO UPDATE
 │ source      │ last_updated_at │   ─► rerun = same result
 │ crm.accounts│ 2026-11-29 23:58│
 └─────────────┴─────────────────┘   watermark advanced in the SAME transaction as the load
</pre>
</div>

<h3>Think in three clocks</h3>
<ul>
  <li><strong>Event time:</strong> when it happened at the source (<code>occurred_at</code>).</li>
  <li><strong>Update time:</strong> when the source last changed the record (<code>updated_at</code>), used for incremental extracts.</li>
  <li><strong>Load time:</strong> when your pipeline wrote it (<code>_loaded_at</code>), used for debugging and freshness.</li>
</ul>
<p>Mixing them up causes missed data: partitioning by load time but reporting by event time means late-arriving events land in the "wrong" day.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Exactly-once delivery will solve duplicates." In practice, networks and retries give you at-least-once delivery. You get exactly-once <em>effects</em> by making the write idempotent: a stable key and an upsert, or a dedup table of processed message IDs. Design for duplicates instead of hoping they never happen.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Extract patterns</h3>
<table>
  <thead><tr><th>Source</th><th>How</th><th>Watch out for</th></tr></thead>
  <tbody>
    <tr><td>REST API</td><td>Paginate (cursor &gt; page number), filter by <code>updated_since</code></td><td>Rate limits (429 + Retry-After), token expiry, page drift while paging, max page size</td></tr>
    <tr><td>Database replica</td><td>Incremental query on <code>updated_at</code> or ID; keyset pagination</td><td>No <code>updated_at</code>, hard deletes, long queries on their replica</td></tr>
    <tr><td>Database log (CDC)</td><td>Debezium reads Postgres WAL / MySQL binlog into Kafka</td><td>Needs replication slot + permissions; slot left unread fills their disk</td></tr>
    <tr><td>Files</td><td>Poll S3 / SFTP, track processed file names + checksums</td><td>Partial uploads (wait for a done marker), encoding, header changes</td></tr>
    <tr><td>Webhooks</td><td>Receive, verify signature, enqueue, ack fast; process async</td><td>Duplicates, out-of-order delivery, missed events (reconcile with a periodic pull)</td></tr>
    <tr><td>Managed connectors</td><td>Airbyte, Fivetran, Stitch</td><td>Cost per row, customer approval to share credentials, less control</td></tr>
  </tbody>
</table>
<p>For auth, pagination and rate limiting with real customer APIs see <a href="#/topic/fde-integrations">Integrations</a>.</p>

<h3>2. Incremental loads with a watermark</h3>
<pre><code class="language-sql">-- State table
CREATE TABLE etl_state (
  source        text PRIMARY KEY,
  watermark     timestamptz NOT NULL,
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- Extract query against the source (overlap of 10 minutes for late commits and clock skew)
SELECT * FROM accounts
WHERE updated_at &gt; :watermark - interval '10 minutes'
ORDER BY updated_at, id
LIMIT 5000;</code></pre>
<ul>
  <li><strong>Overlap window:</strong> a transaction that started before your extract may commit later with an older <code>updated_at</code>. Re-reading a few minutes is cheap because upserts make duplicates harmless.</li>
  <li><strong>Ties on the watermark:</strong> many rows can share one timestamp. Page by <code>(updated_at, id)</code> and use <code>&gt;=</code> with an overlap, never a strict <code>&gt;</code> on timestamp alone.</li>
  <li><strong>Commit order:</strong> write data and new watermark in one transaction, or write data first, then the watermark. Never the reverse.</li>
  <li><strong>Deletes:</strong> watermarks cannot see hard deletes. Options: CDC, a soft-delete flag at source, a periodic full key comparison ("which IDs exist at source?"), or a <code>deleted_ids</code> API.</li>
</ul>

<h3>3. CDC (change data capture)</h3>
<div class="diagram">
<pre>
 customer Postgres ──WAL──► Debezium (Kafka Connect) ──► Kafka topic per table ──► consumer ──► your DB
                             op: c / u / d, before, after, source LSN
</pre>
</div>
<ul>
  <li>Captures every insert, update and delete, in commit order per table, with low load on the source.</li>
  <li>Requires <code>wal_level = logical</code>, a replication slot and a publication: a conversation with the customer's DBA.</li>
  <li>Consumers must be idempotent (upsert by primary key; for deletes, delete or set a tombstone flag) because messages can repeat after restarts.</li>
  <li>Simpler alternatives when CDC is not possible: <code>updated_at</code> watermark plus a nightly full reconciliation of IDs.</li>
</ul>

<h3>4. Transform</h3>
<ul>
  <li><strong>Type and rename:</strong> strings to timestamps (with time zone), amounts to decimal, consistent snake_case names.</li>
  <li><strong>Normalise:</strong> trim and lowercase emails, standard country codes, consistent enum values (<code>"Closed"</code>, <code>"closed"</code>, <code>"CLOSED"</code> → <code>closed</code>).</li>
  <li><strong>Dedup:</strong> keep the latest version per business key: <code>ROW_NUMBER() OVER (PARTITION BY id ORDER BY updated_at DESC)</code>, or <code>drop_duplicates</code> in pandas. See <a href="#/topic/fde-sql">SQL for FDEs</a>.</li>
  <li><strong>Enrich:</strong> join reference data, derive fields (SLA breached yes/no).</li>
  <li><strong>Mask:</strong> hash or drop PII that the destination does not need.</li>
  <li><strong>Pure functions:</strong> keep transforms free of side effects so they are easy to test with small fixtures.</li>
</ul>

<h3>5. Load strategies</h3>
<table>
  <thead><tr><th>Strategy</th><th>How</th><th>Idempotent?</th><th>Use when</th></tr></thead>
  <tbody>
    <tr><td>Append</td><td>INSERT only</td><td>No</td><td>Immutable events with a dedup step later, raw landing</td></tr>
    <tr><td>Upsert / merge</td><td><code>INSERT ... ON CONFLICT DO UPDATE</code>, <code>MERGE</code></td><td>Yes</td><td>Entities that change (accounts, tickets)</td></tr>
    <tr><td>Partition overwrite</td><td>Delete day D, insert day D, one transaction</td><td>Yes</td><td>Daily aggregates, fact tables partitioned by date</td></tr>
    <tr><td>Full refresh / swap</td><td>Load into <code>table_new</code>, then rename in a transaction</td><td>Yes</td><td>Small tables, or when deletes must be reflected</td></tr>
    <tr><td>SCD type 2</td><td>Close the old row (<code>valid_to</code>), insert a new version</td><td>Yes with care</td><td>You need history ("what plan was the customer on in March?")</td></tr>
  </tbody>
</table>
<p>For bulk loads into Postgres, <code>COPY</code> into a staging table and then one <code>INSERT ... SELECT ... ON CONFLICT</code> is much faster than many single-row inserts.</p>

<h3>6. Schema drift</h3>
<ul>
  <li><strong>Additive change</strong> (new field): usually safe. Keep it in the raw JSON; add a column when someone needs it.</li>
  <li><strong>Breaking change</strong> (renamed, removed, type changed): fail the run with a clear message rather than loading NULLs everywhere.</li>
  <li><strong>Validate at the edge:</strong> a Pydantic model per source record. Unknown fields get logged; missing required fields go to a quarantine table with the error.</li>
  <li><strong>Contracts:</strong> agree a schema with the customer's team and version it. Ask to be told about changes, but build the alarms anyway.</li>
</ul>

<h3>7. Data quality checks</h3>
<table>
  <thead><tr><th>Check</th><th>Example</th><th>On failure</th></tr></thead>
  <tbody>
    <tr><td>Volume</td><td>Rows loaded within ±30% of the 7-day average</td><td>Warn; block if zero</td></tr>
    <tr><td>Freshness</td><td><code>max(updated_at)</code> younger than 2 hours</td><td>Alert</td></tr>
    <tr><td>Not null</td><td>Primary and foreign keys present</td><td>Quarantine row</td></tr>
    <tr><td>Unique</td><td>One row per <code>source_id</code></td><td>Fail run</td></tr>
    <tr><td>Accepted values</td><td><code>status IN ('open','resolved')</code></td><td>Warn + list new values</td></tr>
    <tr><td>Referential</td><td>Every ticket's customer exists</td><td>Warn; may be ordering, retry</td></tr>
    <tr><td>Reconciliation</td><td>Source count vs destination count for a day</td><td>Alert if diff &gt; threshold</td></tr>
  </tbody>
</table>
<p>Tools: dbt tests, Great Expectations, Soda, or plain SQL assertions in the pipeline. Decide per check whether it <em>blocks</em> the load or just <em>warns</em>.</p>

<h3>8. Backfills</h3>
<ul>
  <li>Parameterise every job by a time range (<code>start</code>, <code>end</code>) instead of "since last run" only. A normal run is just "last hour"; a backfill is "all of 2025".</li>
  <li>Process in chunks (a day or a week at a time) so a failure restarts one chunk, not everything.</li>
  <li>Respect the customer's API limits and replica load: run backfills at night and throttle.</li>
  <li>Run backfills into a separate table or schema first if the logic changed, compare, then swap.</li>
</ul>

<h3>9. Orchestration</h3>
<table>
  <thead><tr><th>Tool</th><th>Model</th><th>Strength</th><th>Pick when</th></tr></thead>
  <tbody>
    <tr><td>cron / systemd timer / Kubernetes CronJob</td><td>Run a command on a schedule</td><td>Zero setup</td><td>One or two independent jobs; add alerting yourself</td></tr>
    <tr><td>Airflow</td><td>DAGs of tasks in Python, scheduler + workers</td><td>Industry standard, huge operator library, backfill by date</td><td>Many jobs, a team that knows it, managed options (MWAA, Cloud Composer, Astronomer)</td></tr>
    <tr><td>Dagster</td><td>Software-defined <em>assets</em> (tables) and their dependencies</td><td>Data-aware, lineage, partitions, strong local dev and tests</td><td>New projects centred on tables and models, dbt integration</td></tr>
    <tr><td>Prefect</td><td>Python functions decorated as flows and tasks</td><td>Very low ceremony, dynamic workflows</td><td>Python-heavy teams wanting quick wins</td></tr>
    <tr><td>Cloud native</td><td>Step Functions, Azure Data Factory, Cloud Workflows</td><td>Managed, integrated with the cloud</td><td>The customer is already standardised on that cloud (see <a href="#/topic/fde-azure">Azure</a>)</td></tr>
  </tbody>
</table>
<p>Concepts that carry across all of them: DAG (tasks and dependencies), schedule, retries with backoff, timeouts, idempotent tasks, logical date / partition, backfill, sensors (wait for a file or a condition), and alerts on failure or SLA miss.</p>
<pre><code class="language-python"># Airflow 2 TaskFlow sketch
from airflow.decorators import dag, task
from datetime import datetime, timedelta

@dag(schedule="@hourly", start_date=datetime(2026, 1, 1), catchup=False,
     default_args={"retries": 3, "retry_delay": timedelta(minutes=5)})
def crm_sync():
    @task
    def extract(data_interval_start=None, data_interval_end=None):
        return pull_accounts(since=data_interval_start, until=data_interval_end)

    @task
    def load(path: str):
        upsert_accounts(path)

    @task
    def check():
        assert_freshness("accounts", max_age_hours=2)

    load(extract()) &gt;&gt; check()

crm_sync()</code></pre>
<p>Note the task works on the run's <em>data interval</em>, not on "now". That is what makes reruns and backfills give the same result. Pass file paths or table names between tasks, not big data frames.</p>

<h3>10. Warehouses and storage</h3>
<table>
  <thead><tr><th>Option</th><th>What it is</th><th>Notes</th></tr></thead>
  <tbody>
    <tr><td>Postgres</td><td>Row-store OLTP database</td><td>Great to tens or low hundreds of GB of analytics; simplest when the app already uses it; add pgvector for embeddings</td></tr>
    <tr><td>Snowflake</td><td>Cloud warehouse, storage and compute separate</td><td>Virtual warehouses scale independently, <code>MERGE</code>, time travel, pay per compute second</td></tr>
    <tr><td>BigQuery</td><td>Serverless warehouse on GCP</td><td>Pay per bytes scanned: partition and cluster tables, avoid <code>SELECT *</code></td></tr>
    <tr><td>Databricks / Delta Lake</td><td>Spark + open table format on object storage</td><td>ACID tables on S3/ADLS, <code>MERGE INTO</code>, good for large ML and unstructured data</td></tr>
    <tr><td>Object storage (S3, ADLS)</td><td>Files: Parquet, JSON, CSV</td><td>Cheap raw landing zone; Parquet is columnar and compressed. See <a href="#/topic/cloud-s3">S3</a></td></tr>
  </tbody>
</table>
<p>Warehouses are columnar: reading 3 columns of a billion rows is fast, updating single rows is slow. Load in batches and use MERGE, not row-by-row updates.</p>

<h3>11. dbt basics</h3>
<pre><code class="language-sql">-- models/staging/stg_tickets.sql
SELECT
  id::bigint                         AS ticket_id,
  customer_id::bigint                AS customer_id,
  lower(trim(status))                AS status,
  NULLIF(priority, '')               AS priority,
  created_at::timestamptz            AS created_at,
  resolved_at::timestamptz           AS resolved_at
FROM {{ source('helpdesk', 'raw_tickets') }}

-- models/marts/ticket_sla_daily.sql
{{ config(materialized='incremental', unique_key='day') }}
SELECT date_trunc('day', created_at) AS day,
       COUNT(*) AS tickets,
       COUNT(*) FILTER (WHERE resolved_at - created_at &lt;= interval '24 hours') AS within_sla
FROM {{ ref('stg_tickets') }}
{% if is_incremental() %}
WHERE created_at &gt;= (SELECT max(day) - interval '3 days' FROM {{ this }})
{% endif %}
GROUP BY 1</code></pre>
<pre><code class="language-yaml"># models/staging/schema.yml
models:
  - name: stg_tickets
    columns:
      - name: ticket_id
        tests: [unique, not_null]
      - name: status
        tests:
          - accepted_values: { values: ['open', 'resolved'] }
      - name: customer_id
        tests:
          - relationships: { to: ref('stg_customers'), field: customer_id }</code></pre>
<ul>
  <li>A <strong>model</strong> is a SELECT; dbt wraps it in CREATE TABLE / VIEW. <code>ref()</code> builds the dependency graph, <code>source()</code> declares raw inputs.</li>
  <li><strong>Materializations:</strong> view, table, incremental (merge new rows using <code>unique_key</code>), ephemeral (inlined CTE).</li>
  <li><code>dbt build</code> runs models and tests in dependency order; <code>dbt docs generate</code> gives lineage. <code>dbt source freshness</code> checks staleness.</li>
  <li>dbt does the T in ELT only. Extraction and loading come from another tool or your Python.</li>
</ul>

<h3>12. Chunking and embedding pipelines for RAG</h3>
<div class="diagram">
<pre>
 docs source ─► extract text ─► clean ─► chunk ─► hash ─► changed? ─yes─► embed ─► upsert vectors
 (Drive, CMS,   (PDF, HTML,     (strip    (by heading,  sha256 of       (batch, retry,  (id = doc_id:chunk_no,
  tickets, DB)   OCR)            nav, PII) ~300-800      chunk text      rate limit)     metadata: source, url,
                                           tokens,                                      acl, updated_at,
                                           overlap)                                     model_version)
 deleted at source ───────────────────────────────────────────────────────────────► delete their vectors
</pre>
</div>
<ul>
  <li><strong>Stable chunk IDs</strong> (<code>doc_id + chunk_index</code>) make the vector upsert idempotent.</li>
  <li><strong>Content hash</strong> per chunk: only re-embed chunks whose text changed. Embedding is the expensive step.</li>
  <li><strong>Metadata</strong> for filtering and citations: source URL, title, section, updated_at, tenant, and access-control groups so users only retrieve what they may see.</li>
  <li><strong>Deletes:</strong> track the set of doc IDs seen each run; remove vectors for docs that disappeared or lost permissions.</li>
  <li><strong>Model version:</strong> store it per vector. Changing the embedding model means re-embedding everything into a new index, then switching over (blue/green).</li>
  <li><strong>Evaluate:</strong> retrieval recall on a set of known question → document pairs after every chunking change. See <a href="#/topic/ai-rag">RAG</a> and <a href="#/topic/ai-vector-search">Vector search</a>.</li>
</ul>

<h3>13. PII handling</h3>
<ul>
  <li><strong>Minimise:</strong> extract only the columns the use case needs. The safest PII is the PII you never copied.</li>
  <li><strong>Mask or pseudonymise:</strong> hash emails with a secret salt (HMAC) when you need a join key but not the value; redact names and phone numbers from free text before sending to an LLM or embedding it.</li>
  <li><strong>Protect:</strong> TLS in transit, encryption at rest, secrets in a vault or secrets manager (never in code or DAG files), least-privilege roles, separate raw (restricted) and marts (wider access) schemas.</li>
  <li><strong>Lifecycle:</strong> retention periods, deletion requests (GDPR, DPDP Act in India) must propagate to raw, marts, backups and vector stores. Keep a lineage note of where each PII field flows.</li>
  <li><strong>Logs:</strong> never log full records. Log IDs and counts.</li>
  <li><strong>Data residency:</strong> some customers require data to stay in a region; check before choosing a warehouse or LLM endpoint.</li>
</ul>

<h3>14. Monitoring and alerting</h3>
<table>
  <thead><tr><th>Signal</th><th>Why</th><th>Alert when</th></tr></thead>
  <tbody>
    <tr><td>Run status and duration</td><td>Basic health</td><td>Failure after retries; duration 3x normal</td></tr>
    <tr><td>Rows extracted / loaded / rejected</td><td>Catches silent empties and partial loads</td><td>Zero rows, or far from the usual range</td></tr>
    <tr><td>Freshness (now − max source timestamp)</td><td>Catches jobs that "succeed" without new data</td><td>Older than the SLA</td></tr>
    <tr><td>Heartbeat / dead man's switch</td><td>Catches jobs that never started</td><td>No success ping within the expected window</td></tr>
    <tr><td>Quality check results</td><td>Correctness</td><td>Any blocking check fails</td></tr>
    <tr><td>Cost (API calls, warehouse credits, embedding tokens)</td><td>Runaway backfills</td><td>Daily spend above budget</td></tr>
  </tbody>
</table>
<p>Send alerts where the team already looks (Slack, PagerDuty, email), include the run ID, the failing check and a link to logs, and write a short runbook per pipeline: how to rerun, how to backfill, who owns the source.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1: REST API → pandas → Postgres, idempotent and resumable</h3>
<p>Scenario: the customer's helpdesk exposes <code>GET /api/v2/tickets?updated_since=...&amp;cursor=...</code>, returning up to 100 tickets per page plus a <code>next_cursor</code>. We sync tickets into our Postgres every 15 minutes. Requirements: no duplicates, no lost updates, survive crashes mid-run, respect rate limits.</p>

<h4>Target tables</h4>
<pre><code class="language-sql">CREATE TABLE tickets (
  source_id    text PRIMARY KEY,          -- the helpdesk's ticket ID: our idempotency key
  customer_id  text,
  subject      text,
  status       text NOT NULL,
  priority     text,
  created_at   timestamptz NOT NULL,
  updated_at   timestamptz NOT NULL,
  requester_email_hash text,              -- PII masked
  raw          jsonb NOT NULL,            -- full source record for replay
  _loaded_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE etl_state (
  source      text PRIMARY KEY,
  watermark   timestamptz,               -- max updated_at fully loaded
  cursor      text,                      -- page cursor of an unfinished run
  run_started timestamptz,
  updated_at  timestamptz NOT NULL DEFAULT now()
);</code></pre>

<h4>The pipeline</h4>
<pre><code class="language-python">import hashlib, hmac, json, logging, os, time
from datetime import datetime, timedelta, timezone

import pandas as pd
import psycopg
import requests
from psycopg.types.json import Jsonb

log = logging.getLogger("tickets_sync")
SOURCE = "helpdesk.tickets"
BASE_URL = os.environ["HELPDESK_URL"]
TOKEN = os.environ["HELPDESK_TOKEN"]          # from a secrets manager, never hard-coded
PII_SALT = os.environ["PII_SALT"].encode()
OVERLAP = timedelta(minutes=10)
DEFAULT_START = datetime(2025, 1, 1, tzinfo=timezone.utc)


# ---------- extract ----------
def get_page(session, params, max_retries=5):
    """One page with retries: backoff on 5xx/network errors, honour Retry-After on 429."""
    for attempt in range(max_retries):
        try:
            r = session.get(f"{BASE_URL}/api/v2/tickets", params=params, timeout=30)
        except requests.RequestException as e:
            wait = 2 ** attempt
            log.warning("network error %s, retry in %ss", e, wait)
            time.sleep(wait)
            continue
        if r.status_code == 429:
            time.sleep(int(r.headers.get("Retry-After", 2 ** attempt)))
            continue
        if r.status_code &gt;= 500:
            time.sleep(2 ** attempt)
            continue
        r.raise_for_status()                    # 4xx other than 429: a real bug, fail loudly
        return r.json()
    raise RuntimeError(f"giving up after {max_retries} attempts: {params}")


# ---------- transform ----------
def hash_email(email):
    if not email:
        return None
    return hmac.new(PII_SALT, email.strip().lower().encode(), hashlib.sha256).hexdigest()


def transform(records):
    df = pd.DataFrame.from_records(records)
    if df.empty:
        return df
    required = {"id", "status", "created_at", "updated_at"}
    missing = required - set(df.columns)
    if missing:                                  # breaking schema drift: stop, do not load garbage
        raise ValueError(f"source schema changed, missing fields: {missing}")

    def col(name):                               # optional field: empty column if absent
        return df[name] if name in df else pd.Series([None] * len(df), index=df.index)

    out = pd.DataFrame({
        "source_id":   df["id"].astype(str),
        "customer_id": col("organization_id").astype("string"),
        "subject":     col("subject"),
        "status":      df["status"].str.strip().str.lower(),
        "priority":    col("priority").replace({"": None}),
        "created_at":  pd.to_datetime(df["created_at"], utc=True),
        "updated_at":  pd.to_datetime(df["updated_at"], utc=True),
        "requester_email_hash": col("requester_email").map(hash_email),
        "raw":         [Jsonb(r) for r in records],
    })
    # dedup inside the batch: keep the newest version of each ticket
    out = (out.sort_values("updated_at")
              .drop_duplicates(subset="source_id", keep="last"))

    bad = out["source_id"].isna() | out["created_at"].isna()
    if bad.any():
        log.warning("quarantining %d rows with missing keys", int(bad.sum()))
        out = out[~bad]
    return out


# ---------- load ----------
UPSERT = """
INSERT INTO tickets (source_id, customer_id, subject, status, priority,
                     created_at, updated_at, requester_email_hash, raw)
VALUES (%(source_id)s, %(customer_id)s, %(subject)s, %(status)s, %(priority)s,
        %(created_at)s, %(updated_at)s, %(requester_email_hash)s, %(raw)s)
ON CONFLICT (source_id) DO UPDATE SET
  customer_id = EXCLUDED.customer_id,
  subject     = EXCLUDED.subject,
  status      = EXCLUDED.status,
  priority    = EXCLUDED.priority,
  updated_at  = EXCLUDED.updated_at,
  requester_email_hash = EXCLUDED.requester_email_hash,
  raw         = EXCLUDED.raw,
  _loaded_at  = now()
WHERE tickets.updated_at &lt;= EXCLUDED.updated_at   -- never overwrite newer data with older
"""


def load_page(conn, df, next_cursor):
    """Rows and checkpoint commit together: a crash can never leave them out of sync."""
    rows = df.astype(object).where(pd.notna(df), None).to_dict("records")
    with conn.transaction():
        with conn.cursor() as cur:
            if rows:
                cur.executemany(UPSERT, rows)
            cur.execute(
                "UPDATE etl_state SET cursor = %s, updated_at = now() WHERE source = %s",
                (next_cursor, SOURCE),
            )


# ---------- state ----------
def read_state(conn):
    with conn.cursor() as cur:
        cur.execute(
            "INSERT INTO etl_state (source, watermark) VALUES (%s, %s) "
            "ON CONFLICT (source) DO NOTHING", (SOURCE, DEFAULT_START))
        cur.execute("SELECT watermark, cursor, run_started FROM etl_state WHERE source = %s",
                    (SOURCE,))
        return cur.fetchone()


def finish_run(conn, run_started):
    # Only now does the watermark move. Use the time the run STARTED, minus overlap next time.
    with conn.transaction():
        conn.execute(
            "UPDATE etl_state SET watermark = %s, cursor = NULL, run_started = NULL, "
            "updated_at = now() WHERE source = %s", (run_started, SOURCE))


# ---------- main ----------
def run():
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        watermark, cursor, run_started = read_state(conn)
        if cursor is None:                       # fresh run
            run_started = datetime.now(timezone.utc)
            conn.execute("UPDATE etl_state SET run_started = %s WHERE source = %s",
                         (run_started, SOURCE))
            conn.commit()
        else:
            log.info("resuming unfinished run from cursor %s", cursor)

        since = (watermark - OVERLAP).isoformat()
        session = requests.Session()
        session.headers["Authorization"] = f"Bearer {TOKEN}"

        pages = rows_total = 0
        while True:
            params = {"updated_since": since, "per_page": 100}
            if cursor:
                params["cursor"] = cursor
            body = get_page(session, params)
            df = transform(body.get("tickets", []))
            cursor = body.get("next_cursor")
            load_page(conn, df, cursor)          # checkpoint after every page
            pages += 1
            rows_total += len(df)
            if not cursor:
                break

        finish_run(conn, run_started)
        log.info("done: %d pages, %d rows", pages, rows_total)
        return rows_total


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    run()</code></pre>

<h4>Why each piece is there</h4>
<table>
  <thead><tr><th>Property</th><th>How the code gets it</th></tr></thead>
  <tbody>
    <tr><td>Idempotent</td><td>Primary key on <code>source_id</code> + <code>ON CONFLICT DO UPDATE</code>. Rerunning any page changes nothing.</td></tr>
    <tr><td>No stale overwrite</td><td><code>WHERE tickets.updated_at &lt;= EXCLUDED.updated_at</code> on the update: an old copy from an overlap window cannot replace a newer one.</td></tr>
    <tr><td>Resumable</td><td>The page cursor is saved in the <em>same transaction</em> as that page's rows. After a crash, the next run starts from the saved cursor.</td></tr>
    <tr><td>No lost updates</td><td>The watermark moves only in <code>finish_run</code>, to the run's <em>start</em> time, and the next run re-reads a 10-minute overlap.</td></tr>
    <tr><td>Rate-limit friendly</td><td>Retry with exponential backoff, honour <code>Retry-After</code>, fail fast on real 4xx errors.</td></tr>
    <tr><td>Schema drift</td><td>Missing required fields raise; rows without keys are quarantined (logged); full record kept in <code>raw</code> for replay.</td></tr>
    <tr><td>PII</td><td>Email is HMAC-hashed before it touches our DB; salt comes from the environment.</td></tr>
    <tr><td>Backfill</td><td>Set <code>watermark</code> in <code>etl_state</code> to an earlier date and run. Upserts make the overlap with existing data harmless.</td></tr>
  </tbody>
</table>
<p>Caveat to mention: if the source API's cursor expires (some expire after an hour), resuming from it fails. Then fall back to restarting from the watermark, which upserts make safe. For tens of thousands of rows per page batch, replace <code>executemany</code> with <code>COPY</code> into a temp table and a single <code>INSERT ... SELECT ... ON CONFLICT</code>.</p>

<h3>Example 2: post-load quality checks</h3>
<pre><code class="language-python">CHECKS = {
    "no_duplicate_keys": "SELECT COUNT(*) - COUNT(DISTINCT source_id) FROM tickets",
    "no_null_status":    "SELECT COUNT(*) FROM tickets WHERE status IS NULL",
    "unknown_status":    "SELECT COUNT(*) FROM tickets WHERE status NOT IN ('open','pending','solved','closed')",
    "fresh_within_2h":   "SELECT CASE WHEN max(updated_at) &gt; now() - interval '2 hours' THEN 0 ELSE 1 END FROM tickets",
}
BLOCKING = {"no_duplicate_keys", "no_null_status"}

def run_checks(conn):
    failures = []
    for name, sql in CHECKS.items():
        bad = conn.execute(sql).fetchone()[0]
        if bad:
            failures.append((name, bad))
    for name, bad in failures:
        level = "BLOCKING" if name in BLOCKING else "warn"
        notify_slack(f"[tickets_sync] {level} check {name} failed: {bad}")
    if any(name in BLOCKING for name, _ in failures):
        raise RuntimeError("blocking data quality check failed")</code></pre>

<h3>Example 3: daily partition overwrite (idempotent aggregate)</h3>
<pre><code class="language-sql">BEGIN;
DELETE FROM daily_ticket_stats WHERE day = :day;
INSERT INTO daily_ticket_stats (day, status, tickets)
SELECT :day, status, COUNT(*)
FROM tickets
WHERE created_at &gt;= :day AND created_at &lt; :day + interval '1 day'
GROUP BY status;
COMMIT;</code></pre>
<p>Run it for one day or loop over a year for a backfill. Every run of the same day gives the same rows.</p>

<h3>Example 4: incremental embedding pipeline for RAG</h3>
<pre><code class="language-python">import hashlib

def sync_docs(docs, vector_store, embed, chunker, model_version="emb-v3"):
    seen_ids = set()
    for doc in docs:                                       # doc: id, text, url, acl, updated_at
        for i, chunk in enumerate(chunker(doc["text"])):   # e.g. split by heading, ~500 tokens, overlap 50
            chunk_id = f"{doc['id']}:{i}"
            seen_ids.add(chunk_id)
            h = hashlib.sha256(chunk.encode()).hexdigest()
            existing = vector_store.get_meta(chunk_id)
            if existing and existing["hash"] == h and existing["model"] == model_version:
                continue                                   # unchanged: skip the expensive embed
            vector_store.upsert(
                id=chunk_id,
                vector=embed(chunk),
                metadata={"doc_id": doc["id"], "url": doc["url"], "acl": doc["acl"],
                          "hash": h, "model": model_version,
                          "updated_at": doc["updated_at"], "text": chunk},
            )
    stale = vector_store.all_ids() - seen_ids             # docs or chunks removed at source
    vector_store.delete(list(stale))</code></pre>
<p>In production, batch the embed calls (many chunks per request), retry with backoff, and run the delete step only if the extract was complete (a failed partial extract must not delete half the index).</p>

<h3>Example 5: webhook ingestion with an outbox-style consumer</h3>
<div class="diagram">
<pre>
 helpdesk ──POST /webhooks/ticket──► FastAPI: verify HMAC signature ─► INSERT raw_webhooks
                                      (event_id UNIQUE, ON CONFLICT DO NOTHING) ─► 200 OK fast
                                                │
                       worker (every 10s) ◄─────┘  SELECT ... WHERE processed_at IS NULL
                                                   FOR UPDATE SKIP LOCKED LIMIT 100
                       ─► upsert tickets ─► SET processed_at = now()
 nightly: pull API for last 24h and upsert  ◄── reconciliation catches missed webhooks
</pre>
</div>
<p>The unique <code>event_id</code> dedups retries from the sender, <code>SKIP LOCKED</code> lets several workers share the queue table safely, and the nightly pull repairs anything the webhooks missed. See <a href="#/topic/fde-fastapi">FastAPI</a> and <a href="#/topic/cloud-sqs">SQS</a> for a managed queue version.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Late-arriving and out-of-order data</h3>
<p>Events from offline mobile devices or slow upstream systems arrive hours later. Partition by event time but re-process a trailing window (for example the last 3 days) each run, and make updates conditional on <code>updated_at</code> so older copies never overwrite newer ones.</p>

<h3>2. Hard deletes at the source</h3>
<p>A watermark only sees rows that still exist. Deleted records stay in your copy forever. Use CDC, soft-delete flags, or a periodic ID reconciliation.</p>

<h3>3. Time zones and clock skew</h3>
<p>Source timestamps without a zone, servers with different clocks, daylight saving changes. Convert everything to UTC at extract time, record the assumption, and use an overlap window on watermarks.</p>

<h3>4. Pagination drift</h3>
<p>Offset pagination over data that changes during the run skips or repeats records. Prefer cursor or keyset pagination ordered by a stable key; dedup and upsert anyway.</p>

<h3>5. API limits during backfills</h3>
<p>A year-long backfill can burn the customer's daily API quota and break their other integrations. Throttle, run off-hours, and agree the plan with their admin first.</p>

<h3>6. Embedding model changes</h3>
<p>Vectors from different embedding models are not comparable. Mixing them in one index silently ruins retrieval. Version vectors by model and rebuild the index side by side before switching.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>7. Watermark set to "now" at the end of the run</h3>
<p>Records updated during the run, with timestamps before "now", are skipped forever. Use the run's start time (or the max <code>updated_at</code> actually loaded) and an overlap.</p>

<h3>8. Non-idempotent loads</h3>
<p>Plain INSERTs plus Airflow's automatic retries equals duplicates. Every load needs a key and an upsert, or a partition overwrite.</p>

<h3>9. Transforming with "now()" inside the job</h3>
<p>A job that computes "yesterday" from the wall clock gives different results when rerun next week. Pass the logical date or data interval in as a parameter.</p>

<h3>10. Silent success</h3>
<p>A job that loads zero rows because the API token expired and the code swallowed the 401 is "green" in the scheduler. Check row counts and freshness, and treat auth errors as failures.</p>

<h3>11. Deleting on a partial extract</h3>
<p>"Delete everything not seen in this run" after an extract that failed halfway wipes good data. Only reconcile deletes when the extract finished cleanly, and cap how many rows one run may delete.</p>

<h3>12. Secrets and PII in logs and DAG code</h3>
<p>Printing a full API response to debug leaks customer emails into log storage that many people can read. Log IDs and counts; keep tokens in a secrets manager.</p>

<h3>13. Over-engineering early</h3>
<p>Kafka, Spark and a lakehouse for 50,000 rows a day. A Python script with cron, upserts and alerts would have shipped in a day and run for years. Start simple and grow when a measured need appears.</p>

<h3>14. Pulling big data into pandas</h3>
<p><code>pd.read_sql("SELECT * FROM events")</code> on a 200 M row table runs out of memory. Stream in chunks (<code>chunksize</code> or a server-side cursor), or push the transform into SQL where the data lives.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. Walk me through how you would build a pipeline to bring a customer's data into your product.</div>
  <div class="qa-answer">
    <p>First I clarify the use case, the freshness it needs, the volume, and which fields are actually required. Then I pick the extract method: a read replica query, their REST API, CDC, or file drops. I land raw records with a load timestamp, transform them in steps into typed, deduped tables, and load with upserts on a stable source key so reruns are safe. I track a watermark for incremental runs, add quality checks for counts, keys, freshness and accepted values, and alert on failure and on silence. I keep it as a simple scheduled job until volume or latency really needs more.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. ETL vs ELT: which do you prefer and why?</div>
  <div class="qa-answer">
    <p>For analytics with a warehouse I prefer ELT: land raw data, transform with SQL (often dbt) inside the warehouse. Raw data is kept, so a bug in a transform is fixed by re-running it, not re-extracting from the customer. I still do light transformation before loading when PII must be removed before it lands, when the destination is an operational database, or when the logic is not a good fit for SQL, like calling an embedding model.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What does idempotent mean for a pipeline, and how do you achieve it?</div>
  <div class="qa-answer">
    <p>Running the same job for the same input twice leaves the destination identical to running it once. I get it through stable keys plus upserts (<code>ON CONFLICT DO UPDATE</code> or <code>MERGE</code>), or by overwriting a whole partition in one transaction. Jobs work on a logical date passed in, not on "now", and message consumers record processed IDs. This matters because retries, crashes and at-least-once delivery are normal. My Android kiosk outbox followed the same rule: each record had a stable ID, so WorkManager retries with backoff could repeat safely and nothing was lost or duplicated.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do incremental loads work, and what can go wrong with a watermark?</div>
  <div class="qa-answer">
    <p>Store the highest <code>updated_at</code> (or ID) successfully loaded, and next time read only rows after it. Failure modes: setting the watermark before the load commits (data lost on crash), setting it to "now" at the end (misses rows updated during the run), strict <code>&gt;</code> on timestamps with ties, late commits with older timestamps, clock skew, and hard deletes that a watermark cannot see. Fixes: move the watermark only after commit, use the run start time, re-read an overlap window with upserts, page by <code>(updated_at, id)</code>, and handle deletes with CDC or reconciliation.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. What is CDC and when would you use it?</div>
  <div class="qa-answer">
    <p>Change data capture reads the database's own change log (Postgres WAL, MySQL binlog), usually with Debezium into Kafka, and emits every insert, update and delete in commit order. I use it when I need low latency, need to see deletes, or the source has no reliable <code>updated_at</code>, and the customer's DBA can grant replication access. The costs are setup and operations: a replication slot that nobody reads can fill the source disk. Consumers still need to be idempotent. See <a href="#/topic/be-kafka">Kafka</a>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Batch or streaming for a live status feature?</div>
  <div class="qa-answer">
    <p>It depends on the latency the user really needs and the cost. I would ask how fresh the data must be and how many readers there are. For a live room-status feature I worked on, the data came through a Kafka-fed pipeline. We moved it to Firebase with a rolling window of only the relevant time range, which cut reads by 80 to 90 percent while staying live for users. The lesson: match the design to the real access pattern, and do not stream everything to everyone by default.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. The customer renamed a field in their API and your pipeline loaded NULLs for a week. How do you prevent and recover?</div>
  <div class="qa-answer">
    <p>Prevent: validate every record against a schema at the edge (Pydantic), fail the run on missing required fields, alert on unknown fields, add not-null and volume checks after load, and agree a change process with the customer. Recover: because I keep the raw JSON for every record, I update the mapping, then re-run the transform over the raw data for that week. If raw was not kept, I backfill from the API for those dates, which is safe because loads are upserts.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. Which data quality checks would you add to a new pipeline first?</div>
  <div class="qa-answer">
    <p>Uniqueness and not-null on the primary key, freshness (max timestamp age), row volume compared with recent runs (especially zero rows), accepted values for important enums, and a reconciliation count against the source for a recent day. I decide which ones block the load (duplicate keys, null keys) and which only warn (a new status value). Results go to the team's alert channel with the run ID.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you run a backfill safely?</div>
  <div class="qa-answer">
    <p>The job already takes a date range and is idempotent, so a backfill is the same code with an older range. I split it into daily or weekly chunks so failures restart small, throttle to respect the customer's API limits and replica load, run off-hours, and watch cost. If the logic changed, I backfill into a new table first, compare key metrics with the old one, then swap. I tell the customer before I start.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. Airflow vs Dagster vs Prefect vs cron?</div>
  <div class="qa-answer">
    <p>Cron (or a Kubernetes CronJob) is fine for a couple of independent jobs if I add my own alerting. Airflow is the standard for many scheduled tasks with dependencies, retries and backfills by date, with managed versions on every cloud. Dagster models pipelines as data assets (tables) with lineage and partitions, and has strong local testing; it fits new, table-centred projects with dbt. Prefect is the lightest way to orchestrate Python functions. I usually choose what the customer's team already runs, since they will operate it after I leave.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. Design the ingestion pipeline for a RAG assistant over a customer's documents.</div>
  <div class="qa-answer">
    <p>Connect to the sources (Drive, Confluence, ticket history) with incremental sync by modified time. Extract text, clean boilerplate, redact PII that should not be searchable, chunk by structure with some overlap, and give each chunk a stable ID and a content hash. Embed only new or changed chunks in batches with retries, and upsert vectors with metadata: source URL, title, updated time, tenant, access-control groups and embedding model version. Delete vectors for removed documents, but only after a complete extract. Measure retrieval recall on a set of known questions after any chunking or model change. Changing the embedding model means building a new index and switching over. See <a href="#/topic/ai-rag">RAG</a> and <a href="#/topic/ai-vector-search">Vector search</a>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you handle PII in pipelines?</div>
  <div class="qa-answer">
    <p>Extract only what the use case needs. Hash identifiers with a keyed hash when they are only join keys. Redact free text before sending it to an LLM or embedding it. Encrypt in transit and at rest, keep credentials in a secrets manager, restrict the raw schema to a few people, and never log full records. Make sure deletion requests reach every copy, including backups and vector stores, and check data residency rules before picking a warehouse or model endpoint.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. What would you monitor, and how do you catch a job that silently did nothing?</div>
  <div class="qa-answer">
    <p>Run status and duration, rows extracted, loaded and rejected, freshness of the destination, quality check results and cost. Silence is caught two ways: a freshness check that alerts when the newest record is older than the SLA, and a heartbeat (dead man's switch) that alerts when no success signal arrives in the expected window. Zero-row runs are treated as suspicious, and auth errors are failures, not empty results.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. Snowflake, BigQuery, Databricks or just Postgres?</div>
  <div class="qa-answer">
    <p>If the data is tens of GB and the app already runs on Postgres, I start there: one less system, and pgvector covers embeddings. When analytics outgrow it or many teams query the data, a columnar warehouse fits: Snowflake for separate compute per workload and easy SQL, BigQuery for serverless pay-per-scan on GCP (partition and cluster to control cost), Databricks with Delta Lake when there is heavy Spark, ML or unstructured data on object storage. In FDE work the customer's existing platform usually decides it.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Talks about idempotency, watermarks and resumability before tools.</li>
    <li>Keeps raw data and can explain how to replay or backfill.</li>
    <li>Adds quality checks and freshness alerts, including for silent failures.</li>
    <li>Handles deletes, late data, schema drift and PII explicitly.</li>
    <li>Starts simple (batch, cron, Postgres) and justifies any step up in complexity.</li>
  </ul>
</div>
` },

  ]
});
