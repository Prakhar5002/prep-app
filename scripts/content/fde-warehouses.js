window.PREP_SITE.registerTopic({
  id: "fde-warehouses",
  module: "fde-data",
  title: "Warehouses, Lakehouses & Spark",
  estimatedReadTime: "55 min",
  tags: ["fde","data","warehouse","lakehouse","oltp","olap","snowflake","bigquery","redshift","databricks","delta-lake","iceberg","spark","pyspark","dbt","medallion","unity-catalog","text-to-sql","semantic-layer","cost"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">An app database (OLTP) is built for many small reads and writes of single rows. A <strong>warehouse or lakehouse</strong> (OLAP) is built for a few big queries that scan millions of rows and aggregate them. Warehouses like Snowflake, BigQuery and Redshift manage storage for you; lakehouses like Databricks with Delta Lake or Apache Iceberg keep data as open columnar files in object storage and add tables, transactions and governance on top. <strong>Spark</strong> is the distributed engine that processes that data in parallel, and <strong>dbt</strong> turns SQL into tested, versioned data models. As an FDE, my job is to land the customer's data in clean layers, keep cost under control, and connect AI features to it safely.</p>
  <p class="interview-say-why"><span>Why it matters</span> Enterprise customers already keep their "single source of truth" in a warehouse or lakehouse. Any AI product that answers business questions, builds features or feeds RAG has to read from it, respect its permissions, and not run up a surprise bill.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core. I can go deeper on how Spark executes a job, medallion layers, or how I'd put a text-to-SQL assistant on top of a warehouse with guardrails."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>OLTP for rows, OLAP for columns.</strong> Store analytics data in columnar files, partition and cluster on the columns you filter by, transform it in layers (raw → clean → business-ready), test it with dbt, process big volumes with Spark (lazy transformations, actions trigger work, shuffles are expensive), and put any LLM on top through a governed semantic layer with a read-only, limited role.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>OLTP vs OLAP:</strong> OLTP (Postgres, MySQL) = row storage, normalised, indexes, millisecond single-row operations. OLAP = column storage, denormalised star schemas, full scans over billions of rows.</li>
    <li><strong>Columnar storage:</strong> read only the columns a query needs; same-type values compress very well; min/max stats per block let the engine skip data.</li>
    <li><strong>Warehouses:</strong> Snowflake (separate storage and virtual warehouses for compute, micro-partitions, credits), BigQuery (serverless, pay per bytes scanned or slots), Redshift (cluster or serverless, sort and distribution keys).</li>
    <li><strong>Lakehouse:</strong> open file format (Parquet) + table format (Delta Lake, Apache Iceberg, Apache Hudi) in S3/ADLS/GCS. Gives ACID transactions, schema enforcement, time travel and MERGE on cheap storage, readable by many engines.</li>
    <li><strong>Partitioning</strong> splits data by a column (usually date) so queries skip whole folders. <strong>Clustering</strong> (Snowflake cluster keys, BigQuery clustering, Delta Z-order / liquid clustering) sorts data inside so block stats skip more.</li>
    <li><strong>Spark:</strong> driver plans, executors run tasks on partitions. Transformations (select, filter, join, groupBy) are lazy; actions (count, collect, write, show) run the job. Narrow transformations stay in a partition; wide ones (groupBy, join, distinct) cause a <strong>shuffle</strong> across the network, which is the main cost.</li>
    <li><strong>Spark tuning basics:</strong> filter and select early, broadcast small tables in joins, watch for skew, avoid <code>collect()</code> on big data, avoid Python UDFs when a built-in function exists, use AQE (adaptive query execution, on by default in Spark 3.2+).</li>
    <li><strong>dbt:</strong> SQL SELECT files become tables or views. <code>ref()</code> builds the dependency graph. Layers: sources → staging (rename, cast, one-to-one with source) → intermediate → marts (facts and dimensions). Tests: unique, not_null, accepted_values, relationships. Incremental models for big tables.</li>
    <li><strong>Medallion:</strong> bronze (raw, as received, append) → silver (cleaned, deduped, typed, conformed) → gold (business aggregates and features).</li>
    <li><strong>Cost:</strong> select only needed columns, filter on partition columns, auto-suspend compute, right-size warehouses and clusters, set budgets and query timeouts, materialise expensive results once.</li>
    <li><strong>LLM on warehouse data:</strong> text-to-SQL through a semantic layer or curated views, read-only role, allowlisted schemas, row-level security, row and cost limits, SQL validation, show the SQL to the user, and evaluate with a golden question set.</li>
    <li><strong>Databricks words:</strong> workspace, notebooks, clusters vs SQL warehouses, Jobs (Lakeflow Jobs), Delta Live Tables (Lakeflow Declarative Pipelines), Auto Loader, Unity Catalog (catalog.schema.table, grants, lineage, row filters and column masks).</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Running a warehouse like a Postgres app database.</strong> <code>SELECT *</code> on a wide table, no filter on the partition column, and a dashboard refreshing every minute. In BigQuery that scans terabytes per refresh; in Snowflake it keeps a warehouse awake all day. Pick columns, filter on the partition column, and pre-aggregate in a gold table that the dashboard reads.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"My hands-on depth is PostgreSQL behind NestJS. I haven't run Snowflake or Databricks in production, so my approach is to map what I know: row store vs column store, indexes vs partitions and clustering, and then learn the customer's platform specifics on day one from their admins and docs."</div>
  <div class="revision-say">"In Spark I think about two things first: where the shuffles are, and how big each partition is. Most slow jobs are a skewed join or a huge shuffle that a broadcast or an earlier filter would remove."</div>
  <div class="revision-say">"I would never point an LLM at raw warehouse tables. I would give it a small semantic layer of governed metrics and views, a read-only role, and hard limits, and I would show the generated SQL to the user."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why an FDE needs this</h3>
<p>Most enterprise customers already have a data platform. When you deploy an AI product, you meet it in the first week:</p>
<ul>
  <li><strong>Discovery:</strong> "Our ticket history is in Snowflake." "Our customer 360 is in Databricks." You need to read their schemas, understand their layers, and know whose permission you need.</li>
  <li><strong>Integration:</strong> your product may read from their warehouse (features, context for RAG), or write back (AI-generated scores, summaries, labels). See <a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a> for the movement part.</li>
  <li><strong>Analytics features:</strong> "Ask your data" assistants, text-to-SQL, AI-generated reports. They live or die on how well you understand the warehouse model and its guardrails.</li>
  <li><strong>Cost and performance conversations:</strong> customers notice when your integration adds thousands of dollars of compute a month. Knowing partitioning, clustering and auto-suspend avoids that.</li>
  <li><strong>Interviews:</strong> FDE roles at data and AI companies (especially Databricks-adjacent ones) ask about lakehouse concepts, Spark execution, and medallion design. You may get a PySpark or SQL exercise.</li>
</ul>

<h3>The landscape in one table</h3>
<table>
  <thead><tr><th>Platform</th><th>Type</th><th>Storage</th><th>Compute model</th><th>Pricing idea</th></tr></thead>
  <tbody>
    <tr><td>Snowflake</td><td>Cloud warehouse (also reads Iceberg)</td><td>Managed micro-partitions on cloud storage</td><td>Virtual warehouses (XS to 6XL), auto-suspend and resume, multi-cluster</td><td>Credits per second of warehouse running + storage</td></tr>
    <tr><td>BigQuery</td><td>Serverless warehouse</td><td>Managed columnar (Capacitor), BigLake for open formats</td><td>Slots allocated per query by Google</td><td>On-demand: per TB scanned; or reserved slots (editions)</td></tr>
    <tr><td>Redshift</td><td>Cloud warehouse (AWS)</td><td>Managed storage (RA3), Spectrum reads S3</td><td>Provisioned cluster or Redshift Serverless (RPUs)</td><td>Per node-hour or per RPU-hour</td></tr>
    <tr><td>Databricks</td><td>Lakehouse platform</td><td>Delta Lake (Parquet + log) in customer's object storage</td><td>Spark clusters, SQL warehouses (serverless or classic), Photon engine</td><td>DBUs per hour + the cloud VMs (or serverless)</td></tr>
    <tr><td>Iceberg / Delta on S3 + Trino, Athena, Spark</td><td>Open lakehouse</td><td>Your bucket</td><td>Any engine you choose</td><td>Engine cost + storage</td></tr>
    <tr><td>PostgreSQL</td><td>OLTP (fine for small analytics)</td><td>Row heap pages</td><td>One server (plus replicas)</td><td>Instance cost</td></tr>
  </tbody>
</table>

<h3>When is Postgres enough?</h3>
<p>For tens of millions of rows and a handful of analysts, Postgres with good indexes, a read replica and some materialized views is often fine and much simpler. Move to a warehouse when queries scan hundreds of millions of rows, many teams need the same data, or you need to separate analytics load from the app. Do not propose Spark for 5 GB of data. See <a href="#/topic/be-databases">Databases</a> and <a href="#/topic/fde-sql">SQL for FDEs</a>.</p>

<div class="callout info">
  <div class="callout-title">Coming from app development</div>
  <p>If you have built APIs on PostgreSQL, you think in rows, primary keys and indexes. Analytics flips that: think in columns, scans and partitions. A warehouse has no useful "index on user_id" for most queries; it relies on reading less data (columns, partitions, block statistics) and on throwing many machines at the rest.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Row store vs column store</h3>
<div class="diagram">
<pre>
  Table: orders(id, customer, country, amount, created_at)

  ROW STORE (Postgres, MySQL) - each row stored together
  page 1: [1,Asha,IN,100,03-01] [2,Ben,SG,70,03-01] [3,Chen,IN,50,03-02]
  → great for "get order 2", "update order 3"
  → "SUM(amount) by country" must read every column of every row

  COLUMN STORE (Snowflake, BigQuery, Parquet) - each column stored together
  id:        [1, 2, 3, ...]
  customer:  [Asha, Ben, Chen, ...]
  country:   [IN, SG, IN, ...]        ← compresses well (few distinct values)
  amount:    [100, 70, 50, ...]       ← read only these two columns
  created_at:[03-01, 03-01, 03-02,...]  + min/max per block → skip blocks
  → "SUM(amount) by country" reads 2 of 5 columns, compressed
  → "update one row" is expensive (rewrite files)
</pre>
</div>

<h3>Where the pieces sit</h3>
<div class="diagram">
<pre>
  SOURCES              INGEST                LAKEHOUSE / WAREHOUSE                   CONSUMERS
  ┌──────────┐                        ┌────────┐   ┌────────┐   ┌────────┐
  │ App DBs  │──CDC (Debezium,──────▶ │ BRONZE │──▶│ SILVER │──▶│  GOLD  │──▶ BI dashboards
  │ (OLTP)   │   Fivetran, DMS)       │ raw,   │   │ clean, │   │ facts, │──▶ ML features
  ├──────────┤                        │ append │   │ dedup, │   │ dims,  │──▶ Semantic layer ──▶ LLM / text-to-SQL
  │ SaaS APIs│──batch / Airbyte──────▶│ as-is  │   │ typed  │   │ metrics│──▶ Reverse ETL to CRM
  ├──────────┤                        └────────┘   └────────┘   └────────┘
  │ Events / │──stream (Kafka)───────▶     Spark / dbt / SQL do the arrows
  │ files    │                        Files: Parquet + Delta/Iceberg log in S3/ADLS/GCS
  └──────────┘                        Catalog: Unity Catalog / Glue / Polaris (names, grants, lineage)
</pre>
</div>

<h3>How a Spark job runs</h3>
<div class="diagram">
<pre>
  Your PySpark code (transformations are lazy: just building a plan)
        │  df.filter(...).groupBy("country").agg(sum("amount"))
        ▼  ACTION: .write / .count / .show  → now it runs
  ┌─────────────────────── DRIVER ───────────────────────┐
  │ logical plan → Catalyst optimizer → physical plan     │
  │ split into STAGES at every shuffle boundary           │
  │ each stage = one TASK per partition                   │
  └───────────────────────────────────────────────────────┘
        │ sends tasks
        ▼
  Stage 1 (narrow: read + filter + partial sum)      Stage 2 (after shuffle: final sum)
  ┌exec 1┐ ┌exec 2┐ ┌exec 3┐                         ┌exec 1┐ ┌exec 2┐
  │p1 p2 │ │p3 p4 │ │p5 p6 │ ══ SHUFFLE by country ══▶│ IN   │ │ SG,US│
  └──────┘ └──────┘ └──────┘   (write to disk, send   └──────┘ └──────┘
                                over network)
  Narrow: map, filter, select, withColumn  → no data moves
  Wide:   groupBy, join, distinct, orderBy, repartition → shuffle
</pre>
</div>

<h3>Lakehouse table = files + a transaction log</h3>
<div class="diagram">
<pre>
  s3://lake/silver/orders/
    _delta_log/
      00000000000000000000.json   add part-001.parquet, part-002.parquet
      00000000000000000001.json   add part-003.parquet          (append)
      00000000000000000002.json   remove part-002, add part-004  (MERGE/UPDATE)
      00000000000000000010.checkpoint.parquet
    part-001.parquet  part-003.parquet  part-004.parquet  (part-002 kept until VACUUM)

  Reader: read log → know exactly which files make version N → ACID snapshot
  Time travel: "VERSION AS OF 1" → read the file list at version 1
  Iceberg: same idea with metadata.json → manifest lists → manifests → data files
</pre>
</div>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"A lakehouse is just files in S3." Plain Parquet files in a folder have no transactions: a failed job leaves half-written files, two writers corrupt each other, and there is no update or delete. The table format (Delta, Iceberg, Hudi) adds a transaction log or metadata tree that makes the folder behave like a database table.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. OLTP vs OLAP in detail</h3>
<table>
  <thead><tr><th></th><th>OLTP</th><th>OLAP</th></tr></thead>
  <tbody>
    <tr><td>Typical query</td><td>Get / update one order</td><td>Revenue by region by month for 3 years</td></tr>
    <tr><td>Rows touched</td><td>1 to hundreds</td><td>Millions to billions</td></tr>
    <tr><td>Storage</td><td>Row-oriented</td><td>Column-oriented</td></tr>
    <tr><td>Schema</td><td>Normalised (3NF), many joins</td><td>Denormalised star / snowflake schema, wide tables</td></tr>
    <tr><td>Access path</td><td>B-tree indexes</td><td>Partition pruning, block min/max stats, massive parallel scans</td></tr>
    <tr><td>Writes</td><td>Many small transactions</td><td>Bulk loads, MERGE in batches</td></tr>
    <tr><td>Concurrency</td><td>Thousands of users</td><td>Tens to hundreds of analysts and jobs</td></tr>
    <tr><td>Examples</td><td>PostgreSQL, MySQL, SQL Server</td><td>Snowflake, BigQuery, Redshift, Databricks SQL, ClickHouse</td></tr>
  </tbody>
</table>
<p><strong>Star schema:</strong> a central <em>fact</em> table (one row per event or transaction: order lines, ticket events) with numeric measures and foreign keys, surrounded by <em>dimension</em> tables (customer, product, date, agent) with descriptive attributes. <strong>Slowly changing dimensions (SCD Type 2)</strong> keep history by adding a new row with <code>valid_from</code>, <code>valid_to</code> and <code>is_current</code> when an attribute changes.</p>

<h3>2. Columnar storage and file formats</h3>
<ul>
  <li><strong>Parquet:</strong> the standard open columnar file. Data is split into row groups (for example 128 MB); inside each, column chunks; inside each, pages. Footer holds schema and min/max stats per column chunk.</li>
  <li><strong>Compression and encoding:</strong> dictionary encoding (country IN/SG/US becomes 0/1/2), run-length encoding, then Snappy or Zstd. Column data of one type compresses 5–10x.</li>
  <li><strong>Predicate pushdown:</strong> the reader checks footer stats and skips row groups where <code>max(created_at) &lt; filter</code>.</li>
  <li><strong>Projection pushdown:</strong> only requested columns are read.</li>
  <li><strong>Small files problem:</strong> thousands of tiny files (from streaming or over-partitioning) slow everything because each file has open and metadata cost. Compact to roughly 128 MB–1 GB files (<code>OPTIMIZE</code> in Delta, rewrite data files in Iceberg).</li>
  <li>Other formats: ORC (similar, Hive world), Avro (row-based, good for Kafka messages and schema evolution), CSV and JSON (raw landing only).</li>
</ul>

<h3>3. Partitioning and clustering by platform</h3>
<table>
  <thead><tr><th>Platform</th><th>Partitioning</th><th>Clustering / sorting</th></tr></thead>
  <tbody>
    <tr><td>Snowflake</td><td>Automatic micro-partitions (50–500 MB uncompressed) in load order</td><td>Optional clustering key on very large tables; Automatic Clustering service re-sorts (costs credits)</td></tr>
    <tr><td>BigQuery</td><td><code>PARTITION BY DATE(created_at)</code> (or integer range, ingestion time); <code>require_partition_filter</code> option</td><td><code>CLUSTER BY customer_id, status</code> up to 4 columns</td></tr>
    <tr><td>Redshift</td><td>No partitions on managed tables (Spectrum external tables have them)</td><td>Sort key (compound or interleaved) + distribution style (KEY, EVEN, ALL, AUTO) to place join keys on the same node</td></tr>
    <tr><td>Delta Lake / Databricks</td><td><code>PARTITIONED BY (event_date)</code> for very large tables only</td><td>Z-ORDER BY (older) or <strong>liquid clustering</strong> <code>CLUSTER BY (col)</code> (recommended for new tables)</td></tr>
    <tr><td>Iceberg</td><td><strong>Hidden partitioning</strong> with transforms: <code>days(ts)</code>, <code>bucket(16, id)</code>; queries filter on the raw column; partition spec can evolve</td><td>Sort order on write</td></tr>
  </tbody>
</table>
<p><strong>Rules of thumb:</strong> partition only on a low-cardinality column used in almost every filter (date is the classic). Aim for partitions of at least about 1 GB. Never partition on user ID or a high-cardinality column; that creates millions of tiny files. Use clustering for the next most common filter columns.</p>

<h3>4. Warehouse specifics worth knowing</h3>
<ul>
  <li><strong>Snowflake:</strong> storage and compute separate; a <em>virtual warehouse</em> is a compute cluster sized XS (1 credit/hour) doubling per size. Auto-suspend (set 60 seconds for ad hoc work) and auto-resume. Multi-cluster warehouses for concurrency. Result cache (24 hours, free if data did not change). Time Travel (1 day by default, up to 90 on Enterprise) and Fail-safe. Zero-copy cloning for dev environments. Streams + Tasks for change capture and scheduling, Snowpipe for continuous loading, Dynamic Tables for declarative pipelines. Cortex for built-in LLM functions. RBAC with roles; masking policies and row access policies.</li>
  <li><strong>BigQuery:</strong> no servers. On-demand pricing per TiB scanned (so <code>SELECT *</code> costs money even with <code>LIMIT 10</code>, because LIMIT does not reduce bytes scanned on a non-clustered table). Dry-run shows bytes before running. <code>maximum_bytes_billed</code> per query caps cost. Datasets live in a region. Authorized views and row-level security, policy tags for column masking. BigQuery ML and Gemini functions in SQL.</li>
  <li><strong>Redshift:</strong> Postgres-flavoured SQL but a different engine. Choose distribution style so big joins are co-located; sort key on the common filter (date). <code>VACUUM</code> and <code>ANALYZE</code> still matter on provisioned. Spectrum queries S3 directly. Redshift Serverless removes cluster sizing.</li>
</ul>

<h3>5. Lakehouse table formats</h3>
<table>
  <thead><tr><th>Feature</th><th>Delta Lake</th><th>Apache Iceberg</th></tr></thead>
  <tbody>
    <tr><td>Origin</td><td>Databricks (open source, Linux Foundation)</td><td>Netflix (Apache project)</td></tr>
    <tr><td>Metadata</td><td><code>_delta_log</code> JSON commits + checkpoints</td><td>metadata.json → manifest list → manifests</td></tr>
    <tr><td>ACID, MERGE, UPDATE, DELETE</td><td>Yes</td><td>Yes</td></tr>
    <tr><td>Time travel</td><td><code>VERSION AS OF</code> / <code>TIMESTAMP AS OF</code></td><td>Snapshots, <code>FOR SYSTEM_TIME AS OF</code> (engine-specific syntax)</td></tr>
    <tr><td>Schema evolution</td><td><code>mergeSchema</code>, column mapping for rename/drop</td><td>Full: add, drop, rename, reorder by column ID</td></tr>
    <tr><td>Partitioning</td><td>Explicit columns, or liquid clustering</td><td>Hidden partitioning with evolvable spec</td></tr>
    <tr><td>Engines</td><td>Spark, Databricks, Trino, Flink, others; UniForm exposes Delta as Iceberg</td><td>Spark, Trino, Flink, Snowflake, BigQuery, Athena, Dremio</td></tr>
    <tr><td>Catalog</td><td>Unity Catalog (open-sourced), Hive metastore</td><td>REST catalogs: Polaris, Glue, Nessie, Unity Catalog</td></tr>
  </tbody>
</table>
<p><strong>Delta features to name:</strong> ACID transactions, schema enforcement (rejects mismatched writes), schema evolution, time travel, <code>MERGE INTO</code> for upserts, <code>OPTIMIZE</code> (compaction), <code>VACUUM</code> (delete unreferenced old files; default 7-day retention, which limits time travel), Change Data Feed (row-level changes for downstream incremental processing), constraints (<code>NOT NULL</code>, <code>CHECK</code>), deletion vectors (faster deletes without rewriting files), liquid clustering.</p>

<h3>6. Spark fundamentals</h3>
<ul>
  <li><strong>Cluster:</strong> one <em>driver</em> (runs your program, builds plans, schedules) and many <em>executors</em> (JVM processes on worker nodes with cores and memory that run tasks and cache data).</li>
  <li><strong>DataFrame:</strong> a distributed table with a schema. Prefer DataFrames and Spark SQL over RDDs; they go through the Catalyst optimizer and Tungsten execution.</li>
  <li><strong>Lazy evaluation:</strong> transformations build a logical plan. Nothing runs until an action. This lets Spark reorder and combine steps (for example push a filter down into the Parquet read).</li>
  <li><strong>Transformations:</strong> <code>select</code>, <code>filter/where</code>, <code>withColumn</code>, <code>join</code>, <code>groupBy().agg()</code>, <code>union</code>, <code>distinct</code>, <code>orderBy</code>, <code>dropDuplicates</code>.</li>
  <li><strong>Actions:</strong> <code>count</code>, <code>show</code>, <code>collect</code>, <code>take</code>, <code>first</code>, <code>write...save</code>, <code>foreach</code>, <code>toPandas</code>.</li>
  <li><strong>Job → stages → tasks:</strong> each action creates a job; the job splits into stages at shuffle boundaries; each stage runs one task per partition.</li>
  <li><strong>Partitions:</strong> the unit of parallelism. Reading files creates partitions of about 128 MB (<code>spark.sql.files.maxPartitionBytes</code>). After a shuffle, the count is <code>spark.sql.shuffle.partitions</code> (default 200), which AQE can coalesce automatically.</li>
  <li><strong><code>repartition(n)</code></strong> does a full shuffle to n partitions (can increase). <strong><code>coalesce(n)</code></strong> merges partitions without a full shuffle (only decreases); use it before writing to avoid many small files.</li>
  <li><strong>Joins:</strong> <em>broadcast hash join</em> sends a small table to every executor (no shuffle of the big table; auto below 10 MB by default, or <code>broadcast(df)</code> hint). <em>Sort-merge join</em> shuffles both sides by key (default for large-large). </li>
  <li><strong>Skew:</strong> one key with far more rows (a giant customer, a NULL key) makes one task run for an hour while others finish in a minute. Fix with AQE skew join handling, filtering NULL keys, salting the key, or broadcasting.</li>
  <li><strong>Caching:</strong> <code>df.cache()</code> keeps a DataFrame in executor memory when it is reused several times. Unpersist when done. Do not cache everything.</li>
  <li><strong>UDFs:</strong> Python UDFs move rows between the JVM and Python, which is slow. Use built-in functions from <code>pyspark.sql.functions</code> first; use Pandas UDFs (Arrow, vectorised) if you must.</li>
  <li><strong>Reading a plan:</strong> <code>df.explain("formatted")</code>; look for <code>Exchange</code> (shuffle), <code>BroadcastHashJoin</code> vs <code>SortMergeJoin</code>, and <code>PushedFilters</code> in the scan. The Spark UI shows stages, task durations (skew shows as one long task), shuffle read/write size and spill.</li>
  <li><strong>Structured Streaming:</strong> the same DataFrame API over unbounded data, in micro-batches, with checkpoints for exactly-once sinks like Delta.</li>
</ul>

<h3>7. dbt modelling</h3>
<pre><code class="language-yaml"># Project layout
models/
  staging/
    tickets/
      _tickets__sources.yml      # declares raw tables as sources
      stg_tickets__tickets.sql   # 1:1 with source: rename, cast, light cleaning
      stg_tickets__agents.sql
  intermediate/
    int_tickets_enriched.sql     # joins and business logic steps
  marts/
    support/
      fct_tickets.sql            # one row per ticket, measures
      dim_agents.sql             # one row per agent
      _support__models.yml       # docs + tests</code></pre>
<ul>
  <li><strong>Staging:</strong> one model per source table, views usually; rename to consistent snake_case, cast types, convert time zones, no joins.</li>
  <li><strong>Intermediate:</strong> reusable transformation steps, not exposed to end users.</li>
  <li><strong>Marts:</strong> business-facing facts (<code>fct_</code>) and dimensions (<code>dim_</code>), materialised as tables or incremental.</li>
  <li><strong><code>ref('model')</code></strong> and <strong><code>source('src','table')</code></strong> create the DAG, so dbt builds in the right order and draws lineage.</li>
  <li><strong>Materialisations:</strong> view, table, incremental (only process new or changed rows), ephemeral (inlined CTE), plus snapshots for SCD Type 2.</li>
  <li><strong>Tests:</strong> generic (<code>unique</code>, <code>not_null</code>, <code>accepted_values</code>, <code>relationships</code>), packages like dbt-utils and dbt-expectations, custom singular tests (a SQL query that should return zero rows), unit tests (dbt 1.8+) for logic on fixed inputs, and source freshness checks.</li>
  <li><strong>Contracts:</strong> enforce column names and types on a model so downstream consumers (including an LLM semantic layer) do not break silently.</li>
  <li><strong>Commands:</strong> <code>dbt build</code> (run + test in DAG order), <code>dbt run -s +fct_tickets</code> (model and its parents), <code>dbt test</code>, <code>dbt docs generate</code>. In CI, "slim CI" builds only changed models and their children (<code>state:modified+</code>).</li>
  <li><strong>Semantic layer:</strong> dbt's MetricFlow defines metrics (for example <code>resolved_tickets</code>, <code>median_resolution_hours</code>) once, with their dimensions, so every tool, and an LLM, computes them the same way.</li>
</ul>

<h3>8. Medallion architecture</h3>
<table>
  <thead><tr><th>Layer</th><th>Contents</th><th>Rules</th><th>Who reads it</th></tr></thead>
  <tbody>
    <tr><td><strong>Bronze</strong></td><td>Raw data as received: JSON payloads, CDC events, files, plus ingest metadata (load time, source file, batch ID)</td><td>Append only, no business logic, keep everything so you can replay</td><td>Data engineers only</td></tr>
    <tr><td><strong>Silver</strong></td><td>Cleaned, typed, deduplicated, conformed entities: one row per ticket, latest state per customer; PII masked or tokenised where needed</td><td>Quality checks, MERGE for upserts, standard names and time zones</td><td>Engineers, data scientists, AI pipelines</td></tr>
    <tr><td><strong>Gold</strong></td><td>Business-level aggregates, star schemas, features, metrics</td><td>Modelled for a use case; documented; contracts and tests</td><td>BI, executives, semantic layer, LLM tools</td></tr>
  </tbody>
</table>
<p>Medallion is a naming convention for quality levels, not a technology. It maps directly onto dbt (staging ≈ silver, marts ≈ gold) and onto Databricks pipelines. Some teams add a "platinum" or "serving" layer for specific apps.</p>

<h3>9. Cost control</h3>
<ul>
  <li><strong>Scan less:</strong> select columns explicitly, filter on partition and cluster columns, avoid functions on partition columns in filters (<code>WHERE DATE(ts) = ...</code> may block pruning on some engines; filter on the raw range).</li>
  <li><strong>Compute hygiene:</strong> auto-suspend (Snowflake 60 s), auto-terminate idle Databricks clusters (for example 20–30 min), job clusters instead of all-purpose clusters for scheduled jobs, serverless where it fits, spot instances for workers.</li>
  <li><strong>Right size:</strong> start small, scale up only if the query profile shows spilling or long queues. Doubling a Snowflake size doubles cost per hour but may halve the time.</li>
  <li><strong>Guardrails:</strong> Snowflake resource monitors and statement timeouts; BigQuery <code>maximum_bytes_billed</code>, custom quotas and <code>require_partition_filter</code>; Databricks cluster policies and budgets; tags on every resource for chargeback.</li>
  <li><strong>Materialise once:</strong> heavy joins computed in a gold table on a schedule, not on every dashboard load. Use incremental models.</li>
  <li><strong>Watch the top 10:</strong> query history (Snowflake <code>QUERY_HISTORY</code>, BigQuery <code>INFORMATION_SCHEMA.JOBS</code>, Databricks system tables) sorted by cost; most spend comes from a few queries.</li>
  <li><strong>Storage:</strong> lifecycle old raw data to cheaper tiers, set time travel retention deliberately, VACUUM Delta tables, drop unused clones.</li>
  <li><strong>LLM-specific:</strong> text-to-SQL can generate expensive queries. Dry-run or EXPLAIN first, cap bytes or timeout, and cache answers to repeated questions.</li>
</ul>

<h3>10. Connecting an LLM / RAG app to warehouse data</h3>
<p>Two different needs, two different patterns:</p>
<table>
  <thead><tr><th>Need</th><th>Pattern</th><th>Example</th></tr></thead>
  <tbody>
    <tr><td>Questions over numbers ("How many P1 tickets last week by region?")</td><td>Text-to-SQL or semantic-layer query → run → explain result</td><td>Analytics copilot</td></tr>
    <tr><td>Questions over text ("What do customers complain about in refunds?")</td><td>RAG: export text columns, chunk, embed, store with metadata; retrieve and answer</td><td>Support insights</td></tr>
    <tr><td>Both</td><td>Agent with two tools: <code>query_metrics</code> and <code>search_documents</code></td><td>Account review assistant</td></tr>
  </tbody>
</table>
<p><strong>Text-to-SQL guardrails (in order of importance):</strong></p>
<ol>
  <li><strong>Read-only identity:</strong> a dedicated role with SELECT only on curated gold views, or better, run queries as the end user (OAuth to Snowflake or Databricks) so their grants and row-level security apply.</li>
  <li><strong>Narrow surface:</strong> expose a small set of documented views or a semantic layer (dbt MetricFlow, Snowflake semantic views / Cortex Analyst, Databricks AI/BI Genie spaces, Cube, LookML). The model picks metrics and dimensions; deterministic code writes the SQL. Accuracy goes up and wrong joins disappear.</li>
  <li><strong>Context:</strong> give the model table and column descriptions, allowed values, a few example question/SQL pairs, and business definitions ("active customer = ordered in last 90 days").</li>
  <li><strong>Validate before running:</strong> parse the SQL (for example with sqlglot), allow only a single SELECT, check tables against an allowlist, block functions you do not want, force a LIMIT, add a time-range filter if missing.</li>
  <li><strong>Limit cost and time:</strong> statement timeout, bytes-billed cap, small warehouse, concurrency limit per user.</li>
  <li><strong>Protect data:</strong> masking policies on PII columns apply automatically to the role; the LLM sees only aggregated results where possible; do not send raw row dumps to the model.</li>
  <li><strong>Transparency:</strong> show the SQL and the data used, so users can check. Log question, SQL, row count, and user for audit.</li>
  <li><strong>Evaluate:</strong> a golden set of 50–200 real questions with expected results; compare result sets, not SQL text; run on every prompt or model change. See <a href="#/topic/ai-evals">LLM Evals &amp; Guardrails</a>.</li>
</ol>
<p>For RAG, keep warehouse row-level permissions with the chunks (tenant, region, team) and filter at retrieval. See <a href="#/topic/ai-rag">RAG</a> and <a href="#/topic/fde-security-compliance">Security, Privacy &amp; Compliance</a>.</p>

<h3>11. Databricks concepts FDE interviews ask about</h3>
<ul>
  <li><strong>Workspace:</strong> the UI and API environment: notebooks, repos (Git folders), jobs, SQL editor, dashboards.</li>
  <li><strong>Notebooks:</strong> cells in Python, SQL, Scala or R; <code>%sql</code> magic; widgets for parameters; <code>dbutils</code> for files, secrets and widgets. Good for exploration; put production logic in versioned code or pipelines.</li>
  <li><strong>Compute:</strong> all-purpose clusters (interactive, shared), job clusters (created for one run, cheaper), SQL warehouses (for SQL and BI, serverless option), serverless compute for notebooks and jobs. <strong>Photon</strong> is the vectorised C++ engine that speeds up SQL and DataFrame work.</li>
  <li><strong>Jobs (Lakeflow Jobs):</strong> orchestrate tasks (notebook, Python, SQL, dbt, pipeline) as a DAG with schedules, triggers (file arrival, table update), retries, parameters and alerts. Defined in the UI or as code with Databricks Asset Bundles.</li>
  <li><strong>Delta Live Tables (now Lakeflow Declarative Pipelines):</strong> declare tables and quality expectations (<code>@dlt.expect_or_drop</code>); the framework handles dependencies, incremental processing and retries.</li>
  <li><strong>Auto Loader:</strong> <code>cloudFiles</code> source that incrementally ingests new files from cloud storage with schema inference and evolution, tracked by a checkpoint.</li>
  <li><strong>Unity Catalog:</strong> one governance layer across workspaces. Three-level names <code>catalog.schema.table</code>. Securable objects (catalogs, schemas, tables, views, volumes for files, functions, models). <code>GRANT SELECT ON TABLE ... TO group</code>. Row filters and column masks. Automatic column-level lineage. Audit logs in system tables. External locations and storage credentials control access to cloud storage. Delta Sharing shares data with other organisations without copying.</li>
  <li><strong>MLflow and Mosaic AI:</strong> experiment tracking, model registry in Unity Catalog, model serving endpoints, vector search indexes that sync from Delta tables, and an AI gateway for external model calls.</li>
  <li><strong>Secrets:</strong> secret scopes (or backed by Azure Key Vault); read with <code>dbutils.secrets.get</code>; values are redacted in notebook output.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Scenario for all examples: a customer's support platform. Raw ticket events arrive as JSON files in cloud storage. We build bronze → silver → gold and then expose metrics to an AI assistant.</p>

<h3>E1. PySpark basics: lazy plan, then one action</h3>
<pre><code class="language-python">from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("tickets").getOrCreate()

raw = spark.read.json("s3://acme-lake/landing/tickets/2026/11/")   # transformation (schema inference reads a sample)

open_by_priority = (
    raw
    .select("ticket_id", "status", "priority", "created_at")        # projection: fewer columns
    .where(F.col("status") == "open")                               # narrow
    .withColumn("priority", F.coalesce("priority", F.lit("unset"))) # narrow
    .groupBy("priority")                                            # wide: shuffle
    .agg(F.count("*").alias("open_tickets"))
)
# Nothing has run yet. This line triggers the job:
open_by_priority.show()
open_by_priority.explain("formatted")   # look for Exchange (shuffle) and PushedFilters</code></pre>
<p>For production, pass an explicit schema to <code>spark.read</code> instead of inferring it. Inference costs an extra pass and changes silently when the source changes.</p>

<h3>E2. Bronze: ingest raw files with Auto Loader (Databricks)</h3>
<pre><code class="language-python">bronze = (
    spark.readStream.format("cloudFiles")
    .option("cloudFiles.format", "json")
    .option("cloudFiles.schemaLocation", "s3://acme-lake/_schemas/tickets")
    .load("s3://acme-lake/landing/tickets/")
    .withColumn("_ingested_at", F.current_timestamp())
    .withColumn("_source_file", F.col("_metadata.file_path"))
)

(bronze.writeStream
    .option("checkpointLocation", "s3://acme-lake/_checkpoints/bronze_tickets")
    .trigger(availableNow=True)          # process everything new, then stop (batch-style)
    .toTable("acme.bronze.ticket_events"))</code></pre>
<p>The checkpoint remembers which files were processed, so reruns do not duplicate. Bronze keeps the raw payload plus ingest metadata, nothing else.</p>

<h3>E3. Silver: clean, dedupe and MERGE (idempotent upsert)</h3>
<pre><code class="language-python">from pyspark.sql.window import Window

events = spark.read.table("acme.bronze.ticket_events")

w = Window.partitionBy("ticket_id").orderBy(F.col("updated_at").desc(), F.col("_ingested_at").desc())

latest = (
    events
    .withColumn("created_at", F.to_timestamp("created_at"))
    .withColumn("updated_at", F.to_timestamp("updated_at"))
    .withColumn("priority", F.lower(F.trim("priority")))
    .withColumn("customer_email_hash", F.sha2(F.concat(F.lower("customer_email"), F.lit("|pepper-from-secret")), 256))
    .drop("customer_email")                                   # minimise PII in silver
    .withColumn("rn", F.row_number().over(w))
    .where("rn = 1").drop("rn")                               # one row per ticket in this batch
)
latest.createOrReplaceTempView("updates")

spark.sql("""
MERGE INTO acme.silver.tickets AS t
USING updates AS s
ON t.ticket_id = s.ticket_id
WHEN MATCHED AND s.updated_at &gt; t.updated_at THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *
""")</code></pre>
<ul>
  <li>Dedup inside the batch first: MERGE fails if two source rows match the same target row.</li>
  <li>The <code>updated_at &gt;</code> condition ignores late, older events, so replays and out-of-order data are safe.</li>
  <li>In real code the pepper comes from a secret scope, not a literal; it is shown inline here only to keep the example short.</li>
</ul>

<h3>E4. Gold: a daily metrics table</h3>
<pre><code class="language-sql">CREATE OR REPLACE TABLE acme.gold.support_daily
CLUSTER BY (day)
AS
SELECT
  DATE(created_at)                                         AS day,
  region,
  priority,
  COUNT(*)                                                 AS tickets_created,
  COUNT_IF(status = 'resolved')                            AS tickets_resolved,
  PERCENTILE_APPROX(
    (unix_timestamp(resolved_at) - unix_timestamp(created_at)) / 3600.0, 0.5
  )                                                        AS median_resolution_hours,
  AVG(CASE WHEN csat IS NOT NULL THEN csat END)            AS avg_csat
FROM acme.silver.tickets
WHERE created_at &gt;= date_sub(current_date(), 365)
GROUP BY 1, 2, 3;</code></pre>
<p>Dashboards and the AI assistant read this small table instead of scanning silver every time.</p>

<h3>E5. Broadcast join and skew</h3>
<pre><code class="language-python">tickets = spark.read.table("acme.silver.tickets")      # 500M rows
agents  = spark.read.table("acme.silver.agents")       # 2,000 rows

# Small dimension: broadcast it, no shuffle of the big side
enriched = tickets.join(F.broadcast(agents), "agent_id", "left")

# Skew check: is one key huge?
tickets.groupBy("customer_id").count().orderBy(F.desc("count")).show(5)

# If one enterprise customer has 40% of rows and you must join two large tables on customer_id:
SALT = 16
big   = tickets.withColumn("salt", (F.rand() * SALT).cast("int"))
other = (spark.read.table("acme.silver.customer_events")
         .withColumn("salt", F.explode(F.array([F.lit(i) for i in range(SALT)]))))
joined = big.join(other, ["customer_id", "salt"])
# Spark 3 AQE (spark.sql.adaptive.skewJoin.enabled) often handles this automatically; try it first.</code></pre>

<h3>E6. Writing files well</h3>
<pre><code class="language-python">(gold_df
  .repartition("day")                  # one shuffle so each day's rows land together
  .write.format("delta")
  .mode("overwrite")
  .option("replaceWhere", "day &gt;= '2026-11-01'")   # overwrite only this range, idempotent backfill
  .saveAsTable("acme.gold.support_daily_partitioned"))

spark.sql("OPTIMIZE acme.silver.tickets")            # compact small files
spark.sql("VACUUM acme.silver.tickets RETAIN 168 HOURS")</code></pre>

<h3>E7. Delta time travel and change history</h3>
<pre><code class="language-sql">DESCRIBE HISTORY acme.silver.tickets;              -- who changed what, which operation, when

SELECT COUNT(*) FROM acme.silver.tickets VERSION AS OF 42;
SELECT * FROM acme.silver.tickets TIMESTAMP AS OF '2026-11-29T00:00:00';

RESTORE TABLE acme.silver.tickets TO VERSION AS OF 42;   -- undo a bad load

-- Change Data Feed (enable with table property delta.enableChangeDataFeed = true)
SELECT * FROM table_changes('acme.silver.tickets', 43);</code></pre>

<h3>E8. dbt staging model, mart and tests</h3>
<pre><code class="language-sql">-- models/staging/tickets/stg_tickets__tickets.sql
with source as (
    select * from {{ source('zendesk', 'tickets') }}
),
renamed as (
    select
        id::varchar                                   as ticket_id,
        requester_id::varchar                         as customer_id,
        lower(coalesce(priority, 'unset'))            as priority,
        status,
        convert_timezone('UTC', created_at)           as created_at_utc,
        convert_timezone('UTC', solved_at)            as resolved_at_utc
    from source
    where not coalesce(is_test, false)
)
select * from renamed</code></pre>
<pre><code class="language-sql">-- models/marts/support/fct_tickets.sql
{{ config(materialized='incremental', unique_key='ticket_id', on_schema_change='append_new_columns') }}

select
    t.ticket_id,
    t.customer_id,
    c.region,
    t.priority,
    t.status,
    t.created_at_utc,
    t.resolved_at_utc,
    datediff('minute', t.created_at_utc, t.resolved_at_utc) / 60.0 as resolution_hours
from {{ ref('stg_tickets__tickets') }} t
left join {{ ref('dim_customers') }} c using (customer_id)
{% if is_incremental() %}
where t.created_at_utc &gt;= (select dateadd('day', -3, max(created_at_utc)) from {{ this }})
{% endif %}</code></pre>
<pre><code class="language-yaml"># models/marts/support/_support__models.yml
version: 2
models:
  - name: fct_tickets
    description: One row per ticket. Test tickets excluded. Times in UTC.
    config:
      contract: { enforced: true }
    columns:
      - name: ticket_id
        data_type: varchar
        tests: [unique, not_null]
      - name: priority
        data_type: varchar
        tests:
          - accepted_values: { values: ['low', 'medium', 'high', 'urgent', 'unset'] }
      - name: customer_id
        data_type: varchar
        tests:
          - relationships: { to: ref('dim_customers'), field: customer_id }
      - name: resolution_hours
        data_type: float
        description: Null while the ticket is open.</code></pre>
<p>The incremental filter looks back 3 days to catch late updates; <code>unique_key</code> makes dbt MERGE them instead of duplicating. The Jinja braces here are dbt syntax, processed by dbt, not by the warehouse.</p>

<h3>E9. Warehouse SQL: partition pruning and cost (BigQuery)</h3>
<pre><code class="language-sql">CREATE TABLE support.ticket_events
PARTITION BY DATE(event_ts)
CLUSTER BY customer_id, event_type
OPTIONS (require_partition_filter = TRUE)
AS SELECT * FROM support.ticket_events_staging;

-- Good: prunes to 7 partitions, reads 3 columns
SELECT customer_id, COUNT(*) AS escalations
FROM support.ticket_events
WHERE event_ts &gt;= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND event_type = 'escalated'
GROUP BY customer_id
ORDER BY escalations DESC
LIMIT 20;

-- Bad: scans every column of every partition (and fails because of require_partition_filter)
SELECT * FROM support.ticket_events LIMIT 20;</code></pre>

<h3>E10. Snowflake: right-sized compute and guardrails</h3>
<pre><code class="language-sql">CREATE WAREHOUSE ai_assistant_wh
  WAREHOUSE_SIZE = 'XSMALL'
  AUTO_SUSPEND = 60
  AUTO_RESUME = TRUE
  STATEMENT_TIMEOUT_IN_SECONDS = 60;

CREATE RESOURCE MONITOR ai_assistant_rm WITH CREDIT_QUOTA = 100
  TRIGGERS ON 80 PERCENT DO NOTIFY
           ON 100 PERCENT DO SUSPEND;
ALTER WAREHOUSE ai_assistant_wh SET RESOURCE_MONITOR = ai_assistant_rm;

CREATE ROLE ai_assistant_reader;
GRANT USAGE ON WAREHOUSE ai_assistant_wh TO ROLE ai_assistant_reader;
GRANT USAGE ON DATABASE analytics TO ROLE ai_assistant_reader;
GRANT USAGE ON SCHEMA analytics.gold TO ROLE ai_assistant_reader;
GRANT SELECT ON ALL VIEWS IN SCHEMA analytics.gold TO ROLE ai_assistant_reader;

-- Mask email for everyone except a privileged role
CREATE MASKING POLICY email_mask AS (val STRING) RETURNS STRING -&gt;
  CASE WHEN CURRENT_ROLE() IN ('SUPPORT_ADMIN') THEN val ELSE '***MASKED***' END;
ALTER TABLE analytics.gold.customers MODIFY COLUMN email SET MASKING POLICY email_mask;</code></pre>

<h3>E11. Unity Catalog grants and row filters (Databricks)</h3>
<pre><code class="language-sql">GRANT USE CATALOG ON CATALOG acme TO \`ai-assistant\`;
GRANT USE SCHEMA ON SCHEMA acme.gold TO \`ai-assistant\`;
GRANT SELECT ON TABLE acme.gold.support_daily TO \`ai-assistant\`;

-- Row filter: users only see their own region unless they are in the global group
CREATE FUNCTION acme.gold.region_filter(region STRING)
RETURN is_account_group_member('support-global') OR region = current_user_region();

ALTER TABLE acme.gold.support_daily SET ROW FILTER acme.gold.region_filter ON (region);</code></pre>
<p>In Databricks SQL, principal names with hyphens are quoted with backticks. <code>current_user_region()</code> stands for your own lookup (for example a mapping table joined on <code>current_user()</code>).</p>

<h3>E12. Text-to-SQL with guardrails (Python service)</h3>
<pre><code class="language-python">import sqlglot
from sqlglot import exp

ALLOWED_TABLES = {"gold.support_daily", "gold.fct_tickets", "gold.dim_customers"}
MAX_ROWS = 1000

def validate_sql(sql: str) -&gt; str:
    statements = sqlglot.parse(sql, read="snowflake")
    if len(statements) != 1:
        raise ValueError("exactly one statement allowed")
    tree = statements[0]
    if not isinstance(tree, exp.Select):
        raise ValueError("only SELECT is allowed")
    for node in tree.walk():
        if isinstance(node, (exp.Insert, exp.Update, exp.Delete, exp.Drop, exp.Create, exp.Merge)):
            raise ValueError("write statements are not allowed")
    tables = {f"{t.db}.{t.name}".lower() for t in tree.find_all(exp.Table)}
    if not tables &lt;= ALLOWED_TABLES:
        raise ValueError(f"tables not allowed: {tables - ALLOWED_TABLES}")
    if tree.args.get("limit") is None:
        tree = tree.limit(MAX_ROWS)
    return tree.sql(dialect="snowflake")

def answer(question: str, user):
    sql = llm_generate_sql(question, schema_docs=SEMANTIC_DOCS, examples=FEW_SHOT)  # model call
    safe_sql = validate_sql(sql)
    rows = run_query(safe_sql, role="AI_ASSISTANT_READER", warehouse="AI_ASSISTANT_WH",
                     timeout_s=60, on_behalf_of=user)       # user's RLS applies
    audit_log(user=user.id, question=question, sql=safe_sql, rows=len(rows))
    return {"sql": safe_sql, "rows": rows[:50], "summary": llm_summarise(question, rows[:200])}</code></pre>
<p>Parsing is a second line of defence. The first line is the database role: even if validation has a bug, a SELECT-only role on gold views cannot delete anything. The CTE names in a query would also appear as tables, so a real validator resolves CTE names before checking the allowlist.</p>

<h3>E13. Semantic layer instead of raw SQL</h3>
<pre><code class="language-yaml"># dbt MetricFlow (simplified)
semantic_models:
  - name: tickets
    model: ref('fct_tickets')
    entities:
      - { name: ticket, type: primary, expr: ticket_id }
      - { name: customer, type: foreign, expr: customer_id }
    dimensions:
      - { name: created_at, type: time, type_params: { time_granularity: day }, expr: created_at_utc }
      - { name: priority, type: categorical }
      - { name: region, type: categorical }
    measures:
      - { name: ticket_count, agg: count, expr: ticket_id }
      - { name: resolution_hours_p50, agg: median, expr: resolution_hours }
metrics:
  - name: tickets_created
    type: simple
    type_params: { measure: ticket_count }</code></pre>
<p>The LLM now outputs a small structured request such as <code>{"metrics": ["tickets_created"], "group_by": ["region"], "where": "priority = 'high'", "time": "last_7_days"}</code>. Code validates it against known metric and dimension names and compiles the SQL. Wrong joins and invented columns become impossible.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Late and duplicate events</h3>
<p>Event data arrives out of order and more than once (retries, replays, CDC restarts). Always dedupe by a stable key in silver, use an "only update if newer" condition in MERGE, and give incremental models a lookback window.</p>

<h3>2. Time zones in daily metrics</h3>
<p>Spark, Snowflake and BigQuery each have a session time zone. Convert to UTC in staging, then convert to the business time zone once, explicitly, when bucketing days. An Indian customer's "yesterday" in UTC misses five and a half hours.</p>

<h3>3. Schema drift</h3>
<p>A source adds, renames or changes the type of a column. Bronze should accept it (schema evolution, rescued data column in Auto Loader); silver should fail loudly or handle it deliberately. dbt contracts and Delta schema enforcement turn silent breakage into a visible error.</p>

<h3>4. NULL join keys and skew</h3>
<p>A join on a column with many NULLs sends all of them to one task (and they never match anyway). Filter NULL keys before the join or handle them separately.</p>

<h3>5. VACUUM and time travel</h3>
<p>Running VACUUM with a short retention deletes the files that older versions need. Time travel and RESTORE beyond the retention window stop working, and long-running readers can fail. Keep the default 7 days unless you have a reason.</p>

<h3>6. Row-level security and the LLM cache</h3>
<p>If you cache text-to-SQL answers by question text only, a user in region A can get an answer computed under region B's permissions. Include the user's identity or permission set in the cache key.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>7. collect() and toPandas() on big data</h3>
<p>Pulls the whole dataset into the driver's memory and crashes it. Aggregate in Spark first, or <code>limit()</code> before collecting.</p>

<h3>8. Over-partitioning</h3>
<p>Partitioning a Delta or Hive table by <code>customer_id</code> or by hour on a small table creates millions of tiny files. Partition by date only when the table is large; use clustering for the rest.</p>

<h3>9. Python UDFs for simple logic</h3>
<p>A Python UDF to lowercase a string or parse a date is 10x slower than <code>F.lower</code> or <code>F.to_date</code>. Check <code>pyspark.sql.functions</code> first.</p>

<h3>10. Calling an action in a loop</h3>
<p><code>for d in dates: df.filter(...).count()</code> reruns the whole lineage each time. Compute once with a groupBy, or cache the base DataFrame if you really must reuse it.</p>

<h3>11. SELECT * in BigQuery with LIMIT</h3>
<p>LIMIT does not reduce bytes scanned on an unclustered table. You pay for every column of every partition. Use the table preview, select columns, and filter partitions.</p>

<h3>12. Warehouses that never sleep</h3>
<p>A BI tool polling every minute, or an auto-suspend set to hours, keeps Snowflake or a Databricks SQL warehouse running 24/7. Check query history for constant small queries; add caching or a longer refresh interval.</p>

<h3>13. Business logic in dashboards</h3>
<p>Each dashboard computes "active customer" differently and numbers disagree. Put definitions in dbt models or a semantic layer once; an LLM on top must use the same definitions, or it will contradict the official reports.</p>

<h3>14. Pointing text-to-SQL at bronze or silver</h3>
<p>Raw tables have duplicates, test data, cryptic column names and PII. The model will join them wrongly and expose sensitive columns. Expose only documented gold views or a semantic layer.</p>

<h3>15. Notebooks as production</h3>
<p>A scheduled notebook with hardcoded paths, no tests and no version control works until the author leaves. Move logic into a Git-backed repo, parameterise it, run it as a job with retries and alerts, and deploy with bundles or CI.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. What is the difference between OLTP and OLAP, and why does storage layout matter?</div>
  <div class="qa-answer">
    <p>OLTP systems serve applications: many small transactions that read or write a few rows by key, so they store rows together and use B-tree indexes. OLAP systems serve analytics: few queries that scan and aggregate millions of rows across a few columns, so they store each column together. Columnar layout lets the engine read only the needed columns, compress same-type values heavily, and skip blocks using min/max statistics. That is why a SUM over a billion rows is fast in a warehouse and slow in Postgres, while updating one row is the reverse.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Warehouse vs lakehouse: how would you explain the trade-off to a customer?</div>
  <div class="qa-answer">
    <p>A warehouse like Snowflake or BigQuery stores data in its own managed format and gives you excellent SQL performance, concurrency and simple administration. A lakehouse keeps data in open formats (Parquet with Delta Lake or Iceberg) in the customer's own object storage, adds transactions and governance on top, and lets many engines (Spark, SQL, ML tools) work on the same copy. Warehouses win on simplicity for SQL-heavy BI teams. Lakehouses win when you have large volumes of semi-structured data, ML and data science workloads, or want to avoid lock-in. The lines are blurring: Snowflake and BigQuery read Iceberg, and Databricks has SQL warehouses. I would ask what their teams do today and where their data already lives.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. Explain lazy evaluation in Spark and the difference between transformations and actions.</div>
  <div class="qa-answer">
    <p>Transformations like select, filter, join and groupBy do not run anything; they add steps to a logical plan. Actions like count, show, collect and write trigger execution. Because Spark sees the whole plan before running, the Catalyst optimizer can push filters into the file scan, prune columns, reorder joins and pick join strategies. The practical consequence: errors in a transformation may only appear at the action, and calling actions repeatedly on the same DataFrame recomputes the lineage unless you cache it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. What is a shuffle, and how do you reduce it?</div>
  <div class="qa-answer">
    <p>A shuffle redistributes data across executors so that rows with the same key end up together. It happens on wide transformations: groupBy, join, distinct, orderBy and repartition. It writes data to disk and sends it over the network, so it is usually the most expensive part of a job. To reduce it: filter and select columns before the shuffle, broadcast small tables in joins, pre-aggregate before joining, avoid unnecessary repartition or orderBy, partition or bucket data on frequent join keys, and let adaptive query execution coalesce small shuffle partitions.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. A Spark job has 199 tasks that finish in a minute and 1 task that takes an hour. What is happening and what do you do?</div>
  <div class="qa-answer">
    <p>That is data skew: one key, or NULL, holds a huge share of the rows, so one partition after the shuffle is far bigger than the rest. I would confirm it with a groupBy count on the join or group key and in the Spark UI task metrics. Fixes in order: make sure AQE skew join handling is on, filter out NULL keys if they are not needed, broadcast the smaller side if it fits, handle the hot key separately and union the results, or salt the key by adding a random suffix on the big side and exploding the small side over the same suffixes.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Partitioning vs clustering: when do you use each?</div>
  <div class="qa-answer">
    <p>Partitioning physically separates data by a column, typically date, so queries that filter on it skip whole partitions. It works best on low-cardinality columns that nearly every query filters on, and only for large tables; partitioning on high-cardinality columns creates too many small files. Clustering sorts or co-locates data within files by one or more columns, so min/max statistics let the engine skip blocks for filters on those columns. It is flexible and handles higher cardinality. Typical design: partition by date, cluster by customer or event type. In Databricks today, liquid clustering is the default recommendation for new tables instead of manual partitioning.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. Describe the medallion architecture and why it helps.</div>
  <div class="qa-answer">
    <p>Bronze holds raw data exactly as received plus ingest metadata, append-only, so you can always replay. Silver holds cleaned, typed, deduplicated and conformed entities, with quality checks and upserts. Gold holds business-ready tables: facts, dimensions, aggregates and features for specific use cases. It helps because each layer has one job, you can rebuild downstream layers from bronze when logic changes, quality problems are caught at a known point, and consumers like BI tools or an LLM only touch the curated gold layer.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. What does Delta Lake add on top of Parquet files?</div>
  <div class="qa-answer">
    <p>A transaction log that records which files make up each version of the table. That gives ACID transactions (readers never see half-written data, concurrent writers are coordinated), schema enforcement and evolution, MERGE, UPDATE and DELETE, time travel to earlier versions and RESTORE, a change data feed for incremental downstream processing, and maintenance commands: OPTIMIZE to compact small files, liquid clustering or Z-order to co-locate data, and VACUUM to delete files no longer referenced. Iceberg provides similar guarantees with a different metadata design and hidden partitioning.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you structure a dbt project and what tests do you add first?</div>
  <div class="qa-answer">
    <p>Sources declared in YAML, then staging models that map one-to-one to source tables and only rename, cast and lightly clean; intermediate models for reusable logic; and marts with fact and dimension tables for business use. Models reference each other with ref so dbt builds the DAG and lineage. The first tests are unique and not_null on every primary key, accepted_values on status-like columns, relationships on foreign keys, and source freshness. Then contracts on marts that other systems depend on, and unit tests for tricky logic. In CI I run dbt build on modified models and their children.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How would you build a text-to-SQL assistant on a customer's Snowflake or Databricks data safely?</div>
  <div class="qa-answer">
    <p>I would not point it at raw tables. I would expose a small semantic layer or a set of documented gold views with clear column descriptions and example questions. Queries run under a read-only role, ideally the end user's own identity, so masking policies and row-level security still apply. Before execution I parse the SQL, allow a single SELECT on allowlisted objects, force a LIMIT and a time filter, and run it on a small dedicated warehouse with a statement timeout and a credit or byte cap. The UI shows the SQL and the result so users can check it, everything is logged for audit, and a golden set of real questions with expected results is run on every change to prompts or models.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. What is Unity Catalog and why do enterprise customers care?</div>
  <div class="qa-answer">
    <p>Unity Catalog is Databricks' governance layer. It gives a single place to manage access across workspaces using three-level names (catalog.schema.table) and standard GRANT statements, covering tables, views, volumes for files, functions and ML models. It supports row filters and column masks, records audit logs and automatic column-level lineage, controls access to cloud storage through external locations and storage credentials, and enables Delta Sharing. Customers care because it answers the security team's questions: who can see what, who accessed it, and where did this column come from. For an AI integration, it means our service principal gets exactly the grants it needs and nothing more.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. The customer says their warehouse bill doubled after your integration went live. How do you investigate?</div>
  <div class="qa-answer">
    <p>Look at query history filtered by our service user or role, sorted by cost or bytes scanned, over the period. Usually a few queries explain most of the spend. Common causes: missing partition filters, SELECT star on wide tables, a sync running far more often than needed, a warehouse that never suspends because of frequent small queries, or the AI feature generating heavy queries. Fixes: select columns, filter on partition and cluster keys, switch to incremental loads, pre-aggregate into a gold table, add caching, use a dedicated small warehouse with auto-suspend and a resource monitor or bytes cap. Then share the before and after numbers with the customer.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. repartition vs coalesce?</div>
  <div class="qa-answer">
    <p>repartition(n) does a full shuffle and produces n roughly equal partitions; it can increase or decrease the count and can partition by a column. coalesce(n) only reduces the number of partitions by merging existing ones without a full shuffle, so it is cheaper but can leave partitions uneven. I use coalesce before writing a small result to avoid many tiny files, and repartition by a key when I need even distribution or to group rows by the output partition column.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. You have not used Databricks or Spark in production. How would you get productive at a customer that runs on it?</div>
  <div class="qa-answer">
    <p>I would be honest that my production depth is PostgreSQL behind NestJS, and map concepts I know: row store vs column store, indexes vs partitions and clustering, transactions vs Delta's log, SQL query plans vs Spark plans. On day one I would ask their platform team for the catalog layout, the medallion conventions, which compute I am allowed to use, and their cost guardrails. I would read the Spark UI and explain output of their existing jobs, start with read-only exploration in a notebook on gold tables, and build any new logic as a versioned job with tests from the start. I would also lean on their data engineers for platform specifics rather than guess.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q15. How do you feed warehouse text data into a RAG system without leaking it?</div>
  <div class="qa-answer">
    <p>Select only the text and metadata columns needed from a silver or gold table, redact PII that the use case does not need, chunk and embed, and store each chunk with permission metadata copied from the source rows: tenant, region, team or document ACL. At query time, filter retrieval by the current user's permissions before ranking. Run the pipeline incrementally using a change feed or updated_at watermark, and propagate deletes so erased records leave the index too. On Databricks, Vector Search can sync an index directly from a Delta table, and Unity Catalog grants control who can query it.</p>
  </div>
</div>
` },

  ]
});
