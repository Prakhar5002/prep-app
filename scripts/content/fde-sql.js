window.PREP_SITE.registerTopic({
  id: "fde-sql",
  module: "fde-data",
  title: "SQL for FDEs (PostgreSQL)",
  estimatedReadTime: "55 min",
  tags: ["fde","sql","postgresql","joins","window-functions","cte","group-by","upsert","jsonb","indexes","explain","practice-problems"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">SQL is how I <strong>ask questions of a customer's data</strong> directly. I join the tables that hold the facts, filter to the rows that matter, group them into the numbers the business cares about, and use window functions when I need "per row, compared with its neighbours" answers like rankings, running totals or retention.</p>
  <p class="interview-say-why"><span>Why it matters</span> As an FDE, most customer problems start with "what does the data actually say?" Being able to answer that in minutes, safely, on their database, builds trust faster than any slide.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core. I can walk through a window-function problem or how I'd explore an unknown schema safely, if that helps."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>FROM/JOIN builds the rows, WHERE filters them, GROUP BY collapses them, HAVING filters groups, window functions add per-row context without collapsing, ORDER BY/LIMIT shape the output.</strong> Know the logical order, respect NULLs, check the grain of every table before you join, and touch customer prod only through a read-only path.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Logical order:</strong> FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → window functions → DISTINCT → ORDER BY → LIMIT. This is why you cannot use a SELECT alias in WHERE, but you can in ORDER BY.</li>
    <li><strong>JOINs:</strong> INNER keeps matches only. LEFT keeps every left row (NULLs on the right when no match). A filter on the right table in WHERE silently turns a LEFT JOIN into an INNER JOIN; put it in the ON clause instead.</li>
    <li><strong>Grain:</strong> know what one row means in each table. Joining a one-to-many relation multiplies rows, so SUMs after the join double count. Aggregate first, then join.</li>
    <li><strong>NULL:</strong> means "unknown". <code>NULL = NULL</code> is not true. Use <code>IS NULL</code>, <code>IS DISTINCT FROM</code>, <code>COALESCE</code>. <code>COUNT(*)</code> counts rows; <code>COUNT(col)</code> skips NULLs. <code>NOT IN (subquery with a NULL)</code> returns nothing; use <code>NOT EXISTS</code>.</li>
    <li><strong>GROUP BY / HAVING:</strong> WHERE filters rows before grouping, HAVING filters groups after. Postgres has <code>COUNT(*) FILTER (WHERE ...)</code> for conditional counts.</li>
    <li><strong>CTEs</strong> (<code>WITH</code>) make multi-step logic readable. Since Postgres 12 they are inlined unless you write <code>MATERIALIZED</code>.</li>
    <li><strong>Window functions:</strong> <code>ROW_NUMBER</code> (unique 1,2,3), <code>RANK</code> (gaps after ties), <code>DENSE_RANK</code> (no gaps), <code>LAG/LEAD</code> (previous/next row), <code>SUM() OVER (ORDER BY ...)</code> for running totals, <code>ROWS BETWEEN 6 PRECEDING AND CURRENT ROW</code> for rolling windows.</li>
    <li><strong>Top-N per group:</strong> ROW_NUMBER partitioned by group in a CTE, then <code>WHERE rn &lt;= N</code>. Postgres shortcut for N=1: <code>DISTINCT ON</code>.</li>
    <li><strong>Dates:</strong> <code>date_trunc('week', ts)</code> to bucket, <code>generate_series</code> to fill missing days, store <code>timestamptz</code>, and always state the time zone.</li>
    <li><strong>UPSERT:</strong> <code>INSERT ... ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col</code>. Needs a unique index on the key. This is how pipelines stay idempotent.</li>
    <li><strong>JSONB:</strong> <code>-&gt;</code> returns JSON, <code>-&gt;&gt;</code> returns text, <code>@&gt;</code> tests containment, GIN index makes containment fast.</li>
    <li><strong>Indexes:</strong> B-tree for equality and ranges. Composite index order matters (leftmost prefix). <code>EXPLAIN ANALYZE</code> shows the real plan: look for Seq Scan on big tables, bad row estimates, and sorts spilling to disk.</li>
    <li><strong>Safe on customer prod:</strong> read replica, read-only role, <code>statement_timeout</code>, always <code>LIMIT</code> while exploring, never run <code>UPDATE/DELETE</code> without a transaction and a <code>SELECT</code> of the same WHERE first.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Joining before aggregating and trusting the total.</strong> Join orders (1 row per order) to order_items (many per order), then <code>SUM(orders.total)</code>: every order is counted once per item, and revenue looks 3x too high. Fix: check the grain of each table, aggregate the many-side in a CTE first, then join one-to-one. A quick <code>COUNT(*)</code> vs <code>COUNT(DISTINCT order_id)</code> after the join catches it.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Before I write a join I ask what one row means in each table. Most wrong numbers I've seen come from joining at the wrong grain, not from bad syntax."</div>
  <div class="revision-say">"For 'top N per group', 'compare with the previous row' or 'running total', I reach for window functions. They keep every row and add the context next to it."</div>
  <div class="revision-say">"On a customer's production database I work from a read replica with a read-only role and a statement timeout. I explore with LIMIT and check EXPLAIN before running anything heavy."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why SQL matters so much for an FDE</h3>
<p>A Forward Deployed Engineer sits between a product and a customer's real systems. The customer's truth lives in databases: their CRM, their ticketing tool, their order system, their event logs. SQL is the fastest way to get answers from that truth.</p>
<ul>
  <li><strong>Discovery:</strong> "How many tickets per day? Which customers churn? Is this data clean enough for the AI feature?" You answer these with SQL in the first week.</li>
  <li><strong>Integration:</strong> pipelines and APIs you build read from and write to SQL databases. Upserts, incremental loads and dedup are all SQL. See <a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a>.</li>
  <li><strong>Debugging:</strong> "the dashboard number is wrong" is almost always a join, a NULL, or a time zone. You find it by reading the query.</li>
  <li><strong>LLM features:</strong> text-to-SQL agents, RAG over structured data, and analytics copilots all need someone who can judge if the generated SQL is correct and safe.</li>
  <li><strong>Interviews:</strong> FDE and solutions roles often include a live SQL round: a small schema, 3–5 questions, increasing difficulty, ending in window functions.</li>
</ul>

<h3>What you need vs what you can skip</h3>
<table>
  <thead><tr><th>Must be fluent</th><th>Know the idea</th><th>Can look up</th></tr></thead>
  <tbody>
    <tr><td>SELECT, WHERE, JOINs, GROUP BY, HAVING, ORDER BY, LIMIT</td><td>Isolation levels, MVCC, locking</td><td>Exact syntax of rarely used functions</td></tr>
    <tr><td>NULL rules, CASE, COALESCE</td><td>Index types beyond B-tree and GIN</td><td>Partitioning DDL</td></tr>
    <tr><td>CTEs, subqueries, EXISTS</td><td>Query planner internals</td><td>Full-text search configuration</td></tr>
    <tr><td>Window functions (ROW_NUMBER, RANK, LAG, SUM OVER)</td><td>Replication, vacuum</td><td>Role and grant syntax details</td></tr>
    <tr><td>date_trunc, intervals, generate_series</td><td>Materialized views</td><td>Extension setup</td></tr>
    <tr><td>INSERT ... ON CONFLICT, JSONB basics</td><td>EXPLAIN node types</td><td>Advanced JSONB path queries</td></tr>
  </tbody>
</table>

<h3>Why PostgreSQL</h3>
<p>Postgres is the most common database you will meet at startups and mid-size customers, and many warehouses (Redshift, and the SQL dialects of Snowflake and BigQuery) look very similar. If you know Postgres well, you can adapt to MySQL, SQL Server or a warehouse in an afternoon. For MySQL-specific depth (InnoDB, replication, locking) see <a href="#/topic/be-mysql">MySQL deep dive</a>; for choosing between database types see <a href="#/topic/be-databases">Databases</a>.</p>

<div class="callout info">
  <div class="callout-title">Coming from an ORM</div>
  <p>If you have used PostgreSQL through NestJS with TypeORM or Prisma, you already know tables, relations and migrations. What is usually missing is set-based thinking: instead of loading rows into code and looping, you describe the result you want and let the database compute it. Window functions and GROUP BY replace most of the loops you would write in TypeScript.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>A query is a pipeline of row sets</h3>
<p>Read a query in the order the database evaluates it, not the order you type it. Each step takes a set of rows and produces a new set.</p>
<div class="diagram">
<pre>
  FROM customers c                     1. take all rows of the base table
  JOIN orders o ON o.customer_id=c.id  2. combine with matching rows (row count can grow!)
  WHERE o.created_at &gt;= '2026-01-01'   3. drop rows that fail the filter
  GROUP BY c.id, c.name                4. collapse rows into one per group
  HAVING COUNT(*) &gt;= 3                 5. drop groups that fail the filter
  SELECT c.name, SUM(o.amount) AS rev  6. compute output columns (aliases born here)
         , RANK() OVER (ORDER BY ...)  7. window functions run on the grouped result
  ORDER BY rev DESC                    8. sort (can use aliases)
  LIMIT 10                             9. keep the first N
</pre>
</div>

<h3>JOIN types, visually</h3>
<div class="diagram">
<pre>
  customers (L)          orders (R)
  id  name               id  customer_id
  1   Asha               10  1
  2   Ben                11  1
  3   Chen               12  4   (customer 4 does not exist)

  INNER JOIN  on L.id = R.customer_id   →  (Asha,10) (Asha,11)
  LEFT JOIN                              →  (Asha,10) (Asha,11) (Ben,NULL) (Chen,NULL)
  RIGHT JOIN                             →  (Asha,10) (Asha,11) (NULL,12)
  FULL JOIN                              →  all of the above, both sides kept
  CROSS JOIN                             →  3 x 3 = 9 rows, every pair
  LEFT JOIN ... WHERE R.id IS NULL       →  (Ben) (Chen)   ← "anti-join": customers with no orders

        ┌─────────┐                  Venn view:
        │  L ┌────┼────┐             INNER = overlap only
        │    │ ∩  │    │             LEFT  = all of L + overlap
        └────┼────┘  R │             FULL  = everything
             └─────────┘
</pre>
</div>
<p>Note Asha appears twice in the INNER result. A join never "picks one" match; it returns every matching pair. That is the root of most double counting.</p>

<h3>GROUP BY collapses, windows annotate</h3>
<div class="diagram">
<pre>
 orders                    GROUP BY customer_id           window: SUM(amount) OVER
 cust amount               → one row per customer          (PARTITION BY cust)
 1    100                  cust total                      → every row kept
 1    50                   1    150                        cust amount cust_total
 2    70                   2    70                         1    100    150
                                                           1    50     150
                                                           2    70     70
</pre>
</div>

<h3>Thinking in grain</h3>
<p>Every table has a grain: "one row per customer", "one row per order", "one row per event". Every query result also has a grain. Before writing SQL, say out loud: "I want one row per customer per week." Then pick tables, joins and the GROUP BY to produce exactly that grain. If the result has a different number of rows than you expect, the grain is wrong.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"DISTINCT fixes duplicates." DISTINCT hides the symptom of a wrong join. If you need DISTINCT to make a number look right, find which join is fanning out rows and fix the grain. DISTINCT on a SUM input can also remove legitimate equal values (two orders of 50 become one).</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>Sample schema used in this topic</h3>
<pre><code class="language-sql">CREATE TABLE customers (
  id          bigint PRIMARY KEY,
  name        text NOT NULL,
  email       text UNIQUE,
  country     text,
  plan        text,              -- 'free' | 'pro' | 'enterprise'
  signed_up_at timestamptz NOT NULL
);

CREATE TABLE orders (
  id          bigint PRIMARY KEY,
  customer_id bigint REFERENCES customers(id),
  amount      numeric(12,2) NOT NULL,
  status      text NOT NULL,     -- 'paid' | 'refunded' | 'pending'
  created_at  timestamptz NOT NULL
);

CREATE TABLE events (
  id          bigint PRIMARY KEY,
  customer_id bigint,
  event_name  text NOT NULL,     -- 'visit' | 'signup' | 'add_to_cart' | 'purchase'
  props       jsonb,             -- e.g. {"device":"ios","page":"/pricing"}
  occurred_at timestamptz NOT NULL
);

CREATE TABLE tickets (
  id          bigint PRIMARY KEY,
  customer_id bigint REFERENCES customers(id),
  priority    text,              -- 'low' | 'medium' | 'high' | NULL
  status      text NOT NULL,     -- 'open' | 'resolved'
  created_at  timestamptz NOT NULL,
  resolved_at timestamptz         -- NULL while open
);</code></pre>

<h3>1. SELECT, WHERE, ORDER BY, LIMIT</h3>
<pre><code class="language-sql">SELECT id, name, country
FROM customers
WHERE plan = 'pro'
  AND signed_up_at &gt;= now() - interval '30 days'
  AND country IN ('IN', 'SG')
ORDER BY signed_up_at DESC
LIMIT 20;</code></pre>
<ul>
  <li><code>ILIKE '%acme%'</code> is case-insensitive matching (Postgres). A leading <code>%</code> cannot use a normal B-tree index.</li>
  <li><code>BETWEEN a AND b</code> is inclusive on both ends. For timestamps prefer <code>ts &gt;= a AND ts &lt; b</code> so you do not double count midnight.</li>
  <li>Sorting without a unique tiebreaker gives an unstable order. Add <code>id</code> as the last ORDER BY column for pagination.</li>
</ul>

<h3>2. JOINs</h3>
<pre><code class="language-sql">-- Customers and their paid order count, including customers with zero orders
SELECT c.id, c.name, COUNT(o.id) AS paid_orders
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id
 AND o.status = 'paid'          -- filter in ON keeps the LEFT JOIN a LEFT JOIN
GROUP BY c.id, c.name
ORDER BY paid_orders DESC;</code></pre>
<p>If <code>o.status = 'paid'</code> were in WHERE, customers without paid orders would have <code>o.status = NULL</code>, fail the filter, and disappear. That is the most common LEFT JOIN bug.</p>
<p><strong>Semi-join and anti-join:</strong> use <code>EXISTS</code> / <code>NOT EXISTS</code> when you only need to test for a match, not return columns from the other table. They never multiply rows.</p>
<pre><code class="language-sql">-- Customers who opened a ticket but never ordered
SELECT c.*
FROM customers c
WHERE EXISTS     (SELECT 1 FROM tickets t WHERE t.customer_id = c.id)
  AND NOT EXISTS (SELECT 1 FROM orders  o WHERE o.customer_id = c.id);</code></pre>

<h3>3. GROUP BY, HAVING, conditional aggregates</h3>
<pre><code class="language-sql">SELECT
  country,
  COUNT(*)                                     AS customers,
  COUNT(*) FILTER (WHERE plan = 'enterprise')  AS enterprise,
  ROUND(100.0 * COUNT(*) FILTER (WHERE plan &lt;&gt; 'free') / COUNT(*), 1) AS paid_pct
FROM customers
GROUP BY country
HAVING COUNT(*) &gt;= 50
ORDER BY customers DESC;</code></pre>
<ul>
  <li>Every SELECT column must be either in GROUP BY or inside an aggregate. Postgres allows other columns of a table if you grouped by its primary key.</li>
  <li><code>100.0 *</code> forces numeric division. <code>3 / 4</code> on integers is <code>0</code>.</li>
  <li>The portable form of FILTER is <code>SUM(CASE WHEN plan = 'enterprise' THEN 1 ELSE 0 END)</code>.</li>
  <li><code>GROUPING SETS</code>, <code>ROLLUP</code> and <code>CUBE</code> add subtotal rows in one pass.</li>
</ul>

<h3>4. NULL semantics</h3>
<table>
  <thead><tr><th>Expression</th><th>Result</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td><code>NULL = NULL</code></td><td>NULL (not true)</td><td>Unknown compared with unknown is unknown</td></tr>
    <tr><td><code>NULL IS NULL</code></td><td>true</td><td>The correct test</td></tr>
    <tr><td><code>a IS DISTINCT FROM b</code></td><td>true/false</td><td>NULL-safe "not equal"; great for change detection</td></tr>
    <tr><td><code>1 + NULL</code></td><td>NULL</td><td>NULL spreads through arithmetic</td></tr>
    <tr><td><code>COUNT(*)</code> vs <code>COUNT(priority)</code></td><td>all rows vs non-NULL</td><td>Aggregates ignore NULLs (except COUNT(*))</td></tr>
    <tr><td><code>AVG(priority_score)</code></td><td>average of non-NULLs</td><td>NULL rows are not treated as 0</td></tr>
    <tr><td><code>x NOT IN (1, NULL)</code></td><td>never true</td><td>Use NOT EXISTS instead</td></tr>
    <tr><td><code>WHERE priority &lt;&gt; 'high'</code></td><td>excludes NULL priority</td><td>Add <code>OR priority IS NULL</code> if needed</td></tr>
    <tr><td><code>ORDER BY x</code></td><td>NULLs last (ASC)</td><td>Postgres default; use <code>NULLS FIRST/LAST</code></td></tr>
  </tbody>
</table>
<pre><code class="language-sql">SELECT COALESCE(priority, 'unset') AS priority, COUNT(*)
FROM tickets
GROUP BY 1;            -- GROUP BY treats all NULLs as one group</code></pre>

<h3>5. CASE</h3>
<pre><code class="language-sql">SELECT id,
  CASE
    WHEN amount &gt;= 1000 THEN 'large'
    WHEN amount &gt;= 100  THEN 'medium'
    ELSE 'small'                 -- without ELSE you get NULL
  END AS size_bucket
FROM orders;</code></pre>
<p>CASE checks conditions top to bottom and stops at the first match, so order the branches from most specific to least.</p>

<h3>6. Subqueries vs CTEs</h3>
<pre><code class="language-sql">-- Subquery in FROM (derived table)
SELECT AVG(order_count)
FROM (SELECT customer_id, COUNT(*) AS order_count FROM orders GROUP BY customer_id) t;

-- Same thing as a CTE: easier to read and to debug step by step
WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS order_count
  FROM orders
  GROUP BY customer_id
)
SELECT AVG(order_count) FROM per_customer;</code></pre>
<ul>
  <li><strong>Scalar subquery:</strong> returns one value, can sit in SELECT or WHERE. <code>WHERE amount &gt; (SELECT AVG(amount) FROM orders)</code>.</li>
  <li><strong>Correlated subquery:</strong> references the outer row; runs per row in principle. Fine for EXISTS, slow if it computes aggregates per row on large tables.</li>
  <li><strong>CTE:</strong> name each step. Debug by running <code>SELECT * FROM step_n LIMIT 20</code>. Postgres 12+ inlines CTEs into the main query unless you add <code>MATERIALIZED</code>; before 12 they were always an optimization fence.</li>
  <li><strong>Recursive CTE:</strong> <code>WITH RECURSIVE</code> walks trees (org charts, category hierarchies, ticket threads).</li>
  <li><strong>LATERAL:</strong> <code>JOIN LATERAL (subquery using outer row)</code> is a per-row subquery that can return many rows, handy for "latest 3 orders per customer".</li>
</ul>

<h3>7. Window functions</h3>
<p>A window function computes a value for each row using a set of related rows (the window), without collapsing them.</p>
<pre><code class="language-sql">function_name(args) OVER (
  PARTITION BY group_cols      -- restart per group (optional)
  ORDER BY sort_cols           -- order inside the group
  ROWS BETWEEN ... AND ...     -- frame: which rows around the current one
)</code></pre>
<table>
  <thead><tr><th>Function</th><th>Ties (values 90, 80, 80, 70)</th><th>Use for</th></tr></thead>
  <tbody>
    <tr><td><code>ROW_NUMBER()</code></td><td>1, 2, 3, 4</td><td>Dedup, top-N with exactly N rows, pagination</td></tr>
    <tr><td><code>RANK()</code></td><td>1, 2, 2, 4</td><td>Competition ranking</td></tr>
    <tr><td><code>DENSE_RANK()</code></td><td>1, 2, 2, 3</td><td>"Second highest distinct value"</td></tr>
    <tr><td><code>NTILE(4)</code></td><td>quartiles</td><td>Bucketing customers into tiers</td></tr>
    <tr><td><code>LAG(x) / LEAD(x)</code></td><td>previous / next row's x</td><td>Deltas, time between events, sessionization</td></tr>
    <tr><td><code>FIRST_VALUE / LAST_VALUE</code></td><td>first / last in frame</td><td>First touch channel; careful with default frame</td></tr>
    <tr><td><code>SUM/AVG/COUNT() OVER</code></td><td>aggregate over frame</td><td>Running totals, rolling averages, share of total</td></tr>
  </tbody>
</table>
<pre><code class="language-sql">SELECT
  customer_id, created_at, amount,
  SUM(amount) OVER (PARTITION BY customer_id ORDER BY created_at)       AS running_total,
  amount - LAG(amount) OVER (PARTITION BY customer_id ORDER BY created_at) AS change_vs_prev,
  ROUND(100.0 * amount / SUM(amount) OVER (PARTITION BY customer_id), 1)  AS pct_of_customer
FROM orders
WHERE status = 'paid';</code></pre>
<p><strong>Frame default:</strong> with ORDER BY, the default frame is <code>RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW</code>. With RANGE, rows that have the same ORDER BY value are peers and are included together, so a running total can jump. Use <code>ROWS</code> for an exact row count. <code>LAST_VALUE</code> needs <code>ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING</code> to see the true last row.</p>
<p>You cannot use a window function in WHERE. Compute it in a CTE, then filter in the outer query.</p>

<h3>8. Dates and time buckets</h3>
<pre><code class="language-sql">SELECT
  date_trunc('week', created_at AT TIME ZONE 'Asia/Kolkata') AS week,
  COUNT(*)    AS orders,
  SUM(amount) AS revenue
FROM orders
WHERE created_at &gt;= '2026-01-01' AND created_at &lt; '2026-04-01'
GROUP BY 1
ORDER BY 1;

-- Fill days with zero orders
SELECT d::date AS day, COUNT(o.id) AS orders
FROM generate_series('2026-03-01'::date, '2026-03-31'::date, interval '1 day') AS d
LEFT JOIN orders o ON o.created_at::date = d::date
GROUP BY 1 ORDER BY 1;</code></pre>
<ul>
  <li><code>timestamptz</code> stores an instant (UTC internally). <code>AT TIME ZONE 'X'</code> converts to local wall time before bucketing. Daily reports for an Indian customer bucketed in UTC put 00:00–05:30 IST activity on the previous day.</li>
  <li><code>extract(dow FROM ts)</code> gives day of week (0 = Sunday), <code>age()</code> and <code>ts2 - ts1</code> give intervals, <code>extract(epoch FROM interval)/3600</code> gives hours.</li>
  <li>Wrapping an indexed column in a function (<code>created_at::date = ...</code>) can stop index use on big tables. Prefer range predicates on the raw column.</li>
</ul>

<h3>9. Dedup patterns</h3>
<pre><code class="language-sql">-- Find duplicates
SELECT lower(email) AS email, COUNT(*)
FROM customers GROUP BY 1 HAVING COUNT(*) &gt; 1;

-- Keep the latest row per email (read-only view of deduped data)
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY signed_up_at DESC, id DESC) AS rn
  FROM customers
)
SELECT * FROM ranked WHERE rn = 1;

-- Postgres shortcut: DISTINCT ON keeps the first row per key according to ORDER BY
SELECT DISTINCT ON (lower(email)) *
FROM customers
ORDER BY lower(email), signed_up_at DESC, id DESC;

-- Physically delete duplicates (inside a transaction, after checking the count)
DELETE FROM customers c
USING (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY lower(email) ORDER BY signed_up_at DESC, id DESC) AS rn
  FROM customers
) d
WHERE c.id = d.id AND d.rn &gt; 1;</code></pre>

<h3>10. UPSERT with ON CONFLICT</h3>
<pre><code class="language-sql">INSERT INTO customers (id, name, email, plan, signed_up_at)
VALUES (42, 'Asha', 'asha@acme.com', 'pro', '2026-02-01')
ON CONFLICT (id) DO UPDATE
SET name  = EXCLUDED.name,
    email = EXCLUDED.email,
    plan  = EXCLUDED.plan
WHERE customers.plan IS DISTINCT FROM EXCLUDED.plan
   OR customers.name IS DISTINCT FROM EXCLUDED.name;  -- skip no-op writes

-- Insert only if new
INSERT INTO events (id, customer_id, event_name, occurred_at)
VALUES (9001, 42, 'visit', now())
ON CONFLICT (id) DO NOTHING;</code></pre>
<ul>
  <li>The conflict target must match a unique index or constraint.</li>
  <li><code>EXCLUDED</code> is the row you tried to insert.</li>
  <li>The optional WHERE on DO UPDATE avoids rewriting unchanged rows (less bloat, accurate <code>updated_at</code>).</li>
  <li>One INSERT statement cannot touch the same key twice: "ON CONFLICT DO UPDATE command cannot affect row a second time". Dedup your batch first.</li>
  <li>Postgres 15+ also has <code>MERGE</code>, which handles insert/update/delete in one statement.</li>
</ul>

<h3>11. JSONB</h3>
<pre><code class="language-sql">SELECT
  props -&gt;&gt; 'device'          AS device,       -- text
  props -&gt; 'utm' -&gt;&gt; 'source' AS utm_source,   -- nested
  COUNT(*)
FROM events
WHERE props @&gt; '{"page": "/pricing"}'          -- containment, uses GIN index
  AND props ? 'utm'                            -- key exists
GROUP BY 1, 2;

CREATE INDEX events_props_gin ON events USING gin (props jsonb_path_ops);

-- Expand an array inside JSON into rows
SELECT e.id, item -&gt;&gt; 'sku' AS sku
FROM events e, jsonb_array_elements(e.props -&gt; 'items') AS item
WHERE e.event_name = 'purchase';</code></pre>
<p>JSONB is great for customer payloads whose shape varies (webhook bodies, API responses). Once a field is used in many queries, promote it to a real column (or a generated column) so it gets a type, a constraint and a normal index.</p>

<h3>12. Indexes and EXPLAIN ANALYZE</h3>
<pre><code class="language-sql">CREATE INDEX CONCURRENTLY orders_customer_created_idx
  ON orders (customer_id, created_at DESC);

EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM orders
WHERE customer_id = 42
ORDER BY created_at DESC
LIMIT 10;</code></pre>
<pre><code class="language-sql">Limit  (cost=0.43..8.95 rows=10) (actual time=0.031..0.046 rows=10 loops=1)
  -&gt;  Index Scan using orders_customer_created_idx on orders
        (cost=0.43..412.10 rows=480) (actual time=0.030..0.043 rows=10 loops=1)
        Index Cond: (customer_id = 42)
        Buffers: shared hit=5
Planning Time: 0.120 ms
Execution Time: 0.070 ms</code></pre>
<ul>
  <li><strong>What to read:</strong> the node types (Seq Scan, Index Scan, Index Only Scan, Bitmap Heap Scan, Hash Join, Nested Loop, Sort), <code>actual time</code>, and <code>rows</code> estimated vs actual. A 100x gap between estimate and actual means stale statistics; run <code>ANALYZE table</code>.</li>
  <li><strong>Composite index order:</strong> <code>(customer_id, created_at)</code> serves <code>WHERE customer_id = ?</code> and <code>WHERE customer_id = ? ORDER BY created_at</code>, but not <code>WHERE created_at &gt; ?</code> alone. Equality columns first, range or sort column last.</li>
  <li><strong>Seq Scan is not always bad:</strong> for small tables or queries returning a large share of rows it is the right choice.</li>
  <li><strong>Sort Method: external merge Disk</strong> means the sort spilled; more <code>work_mem</code> or an index that already provides the order fixes it.</li>
  <li><strong>EXPLAIN ANALYZE executes the query.</strong> On an UPDATE or DELETE, wrap it in <code>BEGIN; ... ROLLBACK;</code>.</li>
  <li><code>CREATE INDEX CONCURRENTLY</code> avoids blocking writes on a live table (slower, cannot run inside a transaction).</li>
  <li>Partial index: <code>CREATE INDEX ON tickets (created_at) WHERE status = 'open'</code> stays small when most rows are resolved.</li>
</ul>

<h3>13. Transactions and isolation (brief)</h3>
<pre><code class="language-sql">BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;   -- or ROLLBACK; both changes apply or neither does</code></pre>
<table>
  <thead><tr><th>Level</th><th>Postgres behaviour</th><th>When</th></tr></thead>
  <tbody>
    <tr><td>Read Committed (default)</td><td>Each statement sees data committed before it started</td><td>Most app work</td></tr>
    <tr><td>Repeatable Read</td><td>Whole transaction sees one snapshot; concurrent update of the same row raises a serialization error</td><td>Consistent reports, multi-statement reads</td></tr>
    <tr><td>Serializable</td><td>As if transactions ran one at a time; may abort with serialization failure, so retry</td><td>Invariants across rows (no double booking)</td></tr>
  </tbody>
</table>
<p>For "read then update" on one row, use <code>SELECT ... FOR UPDATE</code> to lock it, or do it atomically in one statement (<code>UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock &gt; 0</code>). Postgres uses MVCC, so readers do not block writers. Long transactions hold back vacuum and bloat tables.</p>

<h3>14. Reading an unknown customer schema fast</h3>
<pre><code class="language-sql">-- Biggest tables first: these usually hold the core facts
SELECT relname AS table, n_live_tup AS approx_rows
FROM pg_stat_user_tables ORDER BY n_live_tup DESC LIMIT 30;

-- Columns of one table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'orders'
ORDER BY ordinal_position;

-- Foreign keys: how tables connect
SELECT conrelid::regclass AS from_table, confrelid::regclass AS to_table,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint WHERE contype = 'f';

-- Look at real rows and value spreads
SELECT * FROM orders ORDER BY created_at DESC LIMIT 20;
SELECT status, COUNT(*) FROM orders GROUP BY 1 ORDER BY 2 DESC;
SELECT MIN(created_at), MAX(created_at), COUNT(*), COUNT(DISTINCT customer_id) FROM orders;</code></pre>
<p>In psql: <code>\\dt</code> lists tables, <code>\\d orders</code> describes one, <code>\\x</code> toggles expanded output. Many real databases have no foreign keys declared; infer joins from names (<code>customer_id</code>, <code>cust_ref</code>) and confirm by checking that the values actually match.</p>
<p><strong>Checklist for each important table:</strong> what is the grain, what is the primary key (is it really unique?), which columns are timestamps and in which zone, which status values exist, how are deletes represented (hard delete, <code>deleted_at</code>, <code>is_active</code>), and is there test data mixed in.</p>

<h3>15. Safe practices on a customer's production database</h3>
<ul>
  <li><strong>Read replica</strong> for analysis, never the primary. Heavy queries on the primary slow their live app.</li>
  <li><strong>Read-only role:</strong> ask for a dedicated user with <code>GRANT SELECT</code> only, or set <code>default_transaction_read_only = on</code> for your session.</li>
  <li><strong>Timeouts:</strong> <code>SET statement_timeout = '30s'; SET idle_in_transaction_session_timeout = '60s';</code></li>
  <li><strong>LIMIT</strong> on every exploratory query. Check row counts with <code>pg_stat_user_tables</code> before <code>COUNT(*)</code> on a billion-row table.</li>
  <li><strong>EXPLAIN first</strong> for anything that joins large tables.</li>
  <li><strong>Writes:</strong> only with written approval, inside <code>BEGIN</code>, after running a <code>SELECT COUNT(*)</code> with the identical WHERE, and with a backup or a reverse script ready. Check the reported row count before <code>COMMIT</code>.</li>
  <li><strong>PII:</strong> select only the columns you need. Do not copy customer data to your laptop or paste rows into public tools or LLMs without approval.</li>
  <li><strong>Connections:</strong> close idle sessions; a forgotten open transaction can block DDL and vacuum.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Twelve-plus practice problems on the sample schema (customers, orders, events, tickets) from the Mechanics section. Try each one before reading the solution. Say the grain of the answer first.</p>

<h3>P1. Revenue per country, paid orders only, top 5</h3>
<pre><code class="language-sql">SELECT c.country, SUM(o.amount) AS revenue, COUNT(*) AS orders
FROM orders o
JOIN customers c ON c.id = o.customer_id
WHERE o.status = 'paid'
GROUP BY c.country
ORDER BY revenue DESC
LIMIT 5;</code></pre>
<p>Grain: one row per country. The join is many-to-one (order to customer), so no fan-out.</p>

<h3>P2. Customers who signed up but never placed an order</h3>
<pre><code class="language-sql">SELECT c.id, c.name, c.signed_up_at
FROM customers c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.id);

-- Equivalent anti-join
SELECT c.id, c.name
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.id
WHERE o.id IS NULL;</code></pre>
<p>Avoid <code>WHERE c.id NOT IN (SELECT customer_id FROM orders)</code>: if any order has a NULL customer_id the result is empty.</p>

<h3>P3. Second-highest order amount (distinct)</h3>
<pre><code class="language-sql">-- Window version: handles ties correctly
SELECT DISTINCT amount
FROM (SELECT amount, DENSE_RANK() OVER (ORDER BY amount DESC) AS dr FROM orders) t
WHERE dr = 2;

-- Classic version
SELECT MAX(amount) FROM orders
WHERE amount &lt; (SELECT MAX(amount) FROM orders);

-- OFFSET version
SELECT DISTINCT amount FROM orders ORDER BY amount DESC OFFSET 1 LIMIT 1;</code></pre>
<p>Ask the interviewer: if two orders tie for highest, is "second highest" the next distinct value? DENSE_RANK answers yes. If there is no second value, the MAX version returns NULL, which is usually what they want.</p>

<h3>P4. Top 3 customers by revenue in each country</h3>
<pre><code class="language-sql">WITH rev AS (
  SELECT c.country, c.id, c.name, SUM(o.amount) AS revenue
  FROM customers c
  JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'
  GROUP BY c.country, c.id, c.name
), ranked AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY country ORDER BY revenue DESC, id) AS rn
  FROM rev
)
SELECT country, name, revenue, rn
FROM ranked
WHERE rn &lt;= 3
ORDER BY country, rn;</code></pre>
<p>Use RANK instead of ROW_NUMBER if ties should all be included (may return more than 3).</p>

<h3>P5. Each customer's most recent order (top 1 per group)</h3>
<pre><code class="language-sql">SELECT DISTINCT ON (customer_id) customer_id, id AS order_id, amount, created_at
FROM orders
ORDER BY customer_id, created_at DESC, id DESC;

-- With LATERAL, latest 3 per customer, using the (customer_id, created_at DESC) index
SELECT c.id, last3.*
FROM customers c
CROSS JOIN LATERAL (
  SELECT o.id, o.amount, o.created_at
  FROM orders o
  WHERE o.customer_id = c.id
  ORDER BY o.created_at DESC
  LIMIT 3
) last3;</code></pre>

<h3>P6. Monthly revenue with month-over-month growth</h3>
<pre><code class="language-sql">WITH monthly AS (
  SELECT date_trunc('month', created_at) AS month, SUM(amount) AS revenue
  FROM orders
  WHERE status = 'paid'
  GROUP BY 1
)
SELECT
  month,
  revenue,
  LAG(revenue) OVER (ORDER BY month) AS prev_revenue,
  ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
        / NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 1) AS mom_growth_pct
FROM monthly
ORDER BY month;</code></pre>
<p><code>NULLIF(x, 0)</code> turns a zero denominator into NULL, which avoids a division-by-zero error. Note that a month with no orders is simply missing; join to <code>generate_series</code> if gaps matter.</p>

<h3>P7. Running total of revenue per customer</h3>
<pre><code class="language-sql">SELECT customer_id, created_at, amount,
  SUM(amount) OVER (
    PARTITION BY customer_id
    ORDER BY created_at, id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS lifetime_value_so_far
FROM orders
WHERE status = 'paid';</code></pre>
<p>Adding <code>id</code> to ORDER BY and using ROWS makes the total move one row at a time even when two orders share a timestamp.</p>

<h3>P8. 7-day rolling average of daily orders (with zero days filled)</h3>
<pre><code class="language-sql">WITH days AS (
  SELECT d::date AS day
  FROM generate_series('2026-03-01'::date, '2026-03-31'::date, interval '1 day') d
), daily AS (
  SELECT d.day, COUNT(o.id) AS orders
  FROM days d
  LEFT JOIN orders o
    ON o.created_at &gt;= d.day AND o.created_at &lt; d.day + 1
  GROUP BY d.day
)
SELECT day, orders,
  ROUND(AVG(orders) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), 2) AS avg_7d
FROM daily
ORDER BY day;</code></pre>
<p>Without filling zero days, "6 preceding rows" could span more than 7 calendar days. The first 6 days average fewer than 7 points; flag or drop them if needed. Alternative: <code>RANGE BETWEEN interval '6 days' PRECEDING AND CURRENT ROW</code> on a date column works even with gaps.</p>

<h3>P9. Signup → add_to_cart → purchase funnel (within 7 days of signup)</h3>
<pre><code class="language-sql">WITH firsts AS (
  SELECT customer_id,
    MIN(occurred_at) FILTER (WHERE event_name = 'signup')      AS signup_at,
    MIN(occurred_at) FILTER (WHERE event_name = 'add_to_cart') AS cart_at,
    MIN(occurred_at) FILTER (WHERE event_name = 'purchase')    AS purchase_at
  FROM events
  GROUP BY customer_id
)
SELECT
  COUNT(*) FILTER (WHERE signup_at IS NOT NULL) AS signed_up,
  COUNT(*) FILTER (WHERE cart_at BETWEEN signup_at AND signup_at + interval '7 days') AS carted,
  COUNT(*) FILTER (WHERE cart_at BETWEEN signup_at AND signup_at + interval '7 days'
                     AND purchase_at BETWEEN cart_at AND signup_at + interval '7 days') AS purchased
FROM firsts;</code></pre>
<p>Each step requires the earlier step and the right order of timestamps. Using first occurrences is a simplification; say so. Conversion rates are then <code>carted / signed_up</code> and <code>purchased / carted</code>.</p>

<h3>P10. Monthly cohort retention</h3>
<p>"Of customers who signed up in month M, what share placed an order in month M+1, M+2, ...?"</p>
<pre><code class="language-sql">WITH cohort AS (
  SELECT id AS customer_id, date_trunc('month', signed_up_at) AS cohort_month
  FROM customers
), activity AS (
  SELECT DISTINCT customer_id, date_trunc('month', created_at) AS active_month
  FROM orders WHERE status = 'paid'
), joined AS (
  SELECT c.cohort_month,
         (extract(year FROM age(a.active_month, c.cohort_month)) * 12
          + extract(month FROM age(a.active_month, c.cohort_month)))::int AS month_n,
         c.customer_id
  FROM cohort c
  JOIN activity a ON a.customer_id = c.customer_id AND a.active_month &gt;= c.cohort_month
), sizes AS (
  SELECT cohort_month, COUNT(*) AS cohort_size FROM cohort GROUP BY 1
)
SELECT j.cohort_month, j.month_n, s.cohort_size,
       COUNT(DISTINCT j.customer_id) AS active,
       ROUND(100.0 * COUNT(DISTINCT j.customer_id) / s.cohort_size, 1) AS retention_pct
FROM joined j
JOIN sizes s USING (cohort_month)
GROUP BY j.cohort_month, j.month_n, s.cohort_size
ORDER BY j.cohort_month, j.month_n;</code></pre>
<p>DISTINCT in <code>activity</code> fixes the grain to one row per customer per active month before joining. The cohort size comes from the cohort table, not the join, so customers who never ordered still count in the denominator.</p>

<h3>P11. Gaps and islands: consecutive active days per customer</h3>
<p>"Find each customer's longest streak of consecutive days with at least one event."</p>
<pre><code class="language-sql">WITH days AS (
  SELECT DISTINCT customer_id, occurred_at::date AS day
  FROM events
), grouped AS (
  SELECT customer_id, day,
         day - (ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY day))::int AS grp
  FROM days
), streaks AS (
  SELECT customer_id, grp, MIN(day) AS start_day, MAX(day) AS end_day, COUNT(*) AS length
  FROM grouped
  GROUP BY customer_id, grp
)
SELECT DISTINCT ON (customer_id) customer_id, start_day, end_day, length
FROM streaks
ORDER BY customer_id, length DESC, start_day;</code></pre>
<p><strong>The trick:</strong> for consecutive days, both the date and the row number go up by 1, so <code>day - row_number</code> stays constant. Each constant value is one island (streak). A jump in dates changes the constant and starts a new island.</p>
<div class="diagram">
<pre>
 day         rn   day - rn
 2026-03-01  1    2026-02-28  ┐ island A (3 days)
 2026-03-02  2    2026-02-28  │
 2026-03-03  3    2026-02-28  ┘
 2026-03-06  4    2026-03-02  ┐ island B (2 days)
 2026-03-07  5    2026-03-02  ┘
</pre>
</div>

<h3>P12. Ticket SLA: median and p90 resolution time by priority</h3>
<pre><code class="language-sql">SELECT
  COALESCE(priority, 'unset') AS priority,
  COUNT(*) AS resolved,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY resolved_at - created_at) AS median_time,
  percentile_cont(0.9) WITHIN GROUP (ORDER BY resolved_at - created_at) AS p90_time,
  ROUND(100.0 * COUNT(*) FILTER (WHERE resolved_at - created_at &lt;= interval '24 hours') / COUNT(*), 1) AS within_24h_pct
FROM tickets
WHERE status = 'resolved' AND resolved_at IS NOT NULL
GROUP BY 1
ORDER BY 1;</code></pre>
<p>Averages hide long tails; medians and percentiles are what support leaders ask for. Open tickets are excluded here, which biases toward fast tickets. Mention it and report the open backlog age separately.</p>

<h3>P13. Sessionize events: new session after 30 minutes of inactivity</h3>
<pre><code class="language-sql">WITH marked AS (
  SELECT *,
    CASE WHEN occurred_at - LAG(occurred_at) OVER (PARTITION BY customer_id ORDER BY occurred_at)
              &lt;= interval '30 minutes'
         THEN 0 ELSE 1 END AS is_new_session
  FROM events
), numbered AS (
  SELECT *,
    SUM(is_new_session) OVER (PARTITION BY customer_id ORDER BY occurred_at, id) AS session_no
  FROM marked
)
SELECT customer_id, session_no,
       MIN(occurred_at) AS started, MAX(occurred_at) AS ended, COUNT(*) AS events
FROM numbered
GROUP BY customer_id, session_no;</code></pre>
<p>The first event per customer has a NULL LAG, so the comparison is NULL and CASE goes to ELSE: it correctly starts a session. A running SUM of "new session" flags turns flags into session numbers. This "flag then cumulative sum" pattern solves many grouping problems.</p>

<h3>P14. Customers whose spend dropped by more than 50% this month vs last month</h3>
<pre><code class="language-sql">WITH m AS (
  SELECT customer_id,
    SUM(amount) FILTER (WHERE created_at &gt;= date_trunc('month', now()))                        AS this_month,
    SUM(amount) FILTER (WHERE created_at &gt;= date_trunc('month', now()) - interval '1 month'
                          AND created_at &lt;  date_trunc('month', now()))                        AS last_month
  FROM orders
  WHERE status = 'paid' AND created_at &gt;= date_trunc('month', now()) - interval '1 month'
  GROUP BY customer_id
)
SELECT customer_id, last_month, COALESCE(this_month, 0) AS this_month
FROM m
WHERE last_month &gt; 0 AND COALESCE(this_month, 0) &lt; 0.5 * last_month
ORDER BY last_month DESC;</code></pre>
<p>A partial current month will always look lower. In a real churn alert, compare month-to-date with the same number of days last month.</p>

<h3>P15. Deduplicate events by business key and load them idempotently</h3>
<pre><code class="language-sql">-- staging_events holds a raw batch that may contain duplicates and replays
INSERT INTO events (id, customer_id, event_name, props, occurred_at)
SELECT DISTINCT ON (id) id, customer_id, event_name, props, occurred_at
FROM staging_events
ORDER BY id, occurred_at DESC
ON CONFLICT (id) DO UPDATE
SET event_name  = EXCLUDED.event_name,
    props       = EXCLUDED.props,
    occurred_at = EXCLUDED.occurred_at
WHERE events.props IS DISTINCT FROM EXCLUDED.props;</code></pre>
<p>DISTINCT ON removes duplicate keys inside the batch (which would otherwise error), and ON CONFLICT makes reruns safe. Running this twice leaves the table the same as running it once. That is idempotency.</p>

<h3>P16. Share of events by device from JSONB, last 7 days</h3>
<pre><code class="language-sql">SELECT COALESCE(props -&gt;&gt; 'device', 'unknown') AS device,
       COUNT(*) AS events,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM events
WHERE occurred_at &gt;= now() - interval '7 days'
GROUP BY 1
ORDER BY events DESC;</code></pre>
<p><code>SUM(COUNT(*)) OVER ()</code> is a window over the grouped result: the total across all groups, placed on each row. Windows run after GROUP BY, so this is allowed.</p>

<div class="callout success">
  <div class="callout-title">How to talk while solving live</div>
  <ul>
    <li>Restate the question and the output grain: "one row per country per month".</li>
    <li>Ask about edge cases: ties, NULLs, refunds, time zone, partial periods.</li>
    <li>Build in CTE steps and run each one. Check row counts as you go.</li>
    <li>Sanity-check the result: totals that match a simple query, no negative counts, percentages under 100.</li>
  </ul>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Fan-out after joins</h3>
<p>Joining two one-to-many tables to the same parent (orders and tickets to customers) multiplies them: 5 orders x 3 tickets = 15 rows per customer. Any SUM or COUNT over that is wrong. Aggregate each child in its own CTE to one row per customer, then join.</p>

<h3>2. NULL in NOT IN</h3>
<p><code>WHERE id NOT IN (SELECT customer_id FROM orders)</code> returns zero rows if any customer_id is NULL. Use NOT EXISTS.</p>

<h3>3. Integer division</h3>
<p><code>COUNT(a) / COUNT(b)</code> is integer division and usually returns 0. Multiply by <code>100.0</code> or cast to numeric.</p>

<h3>4. Time zones and day boundaries</h3>
<p>Bucketing a <code>timestamptz</code> with <code>date_trunc('day', ts)</code> uses the session time zone. Your laptop, the replica and the BI tool may differ. Always write <code>AT TIME ZONE</code> explicitly and agree the business time zone with the customer.</p>

<h3>5. Inclusive end dates</h3>
<p><code>created_at BETWEEN '2026-03-01' AND '2026-03-31'</code> excludes everything after midnight on the 31st. Use <code>&gt;= '2026-03-01' AND &lt; '2026-04-01'</code>.</p>

<h3>6. Window frame surprises</h3>
<p>Running totals with duplicate timestamps jump because the default frame is RANGE, which includes peers. <code>LAST_VALUE</code> returns the current row unless you widen the frame. Write the frame explicitly.</p>

<h3>7. Soft deletes and test data</h3>
<p>Customer tables often contain <code>deleted_at</code>, <code>is_test</code>, internal staff accounts or seed data. Forgetting to exclude them is a classic "numbers do not match the dashboard" cause. Ask which filters their official reports use.</p>

<h3>8. Floating point money</h3>
<p>Money stored as <code>float</code> or <code>double precision</code> gives rounding errors in sums. Use <code>numeric</code>. If a customer stores cents as integers, divide only at display time.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>9. WHERE on the right table of a LEFT JOIN</h3>
<p>Turns it into an INNER JOIN without warning. Move the condition into ON, or test explicitly for <code>IS NULL</code>.</p>

<h3>10. SELECT * in production code</h3>
<p>Breaks when columns are added, pulls large JSONB or text columns you do not need, and leaks PII into logs. List the columns.</p>

<h3>11. Functions on indexed columns</h3>
<p><code>WHERE lower(email) = ?</code> or <code>WHERE created_at::date = ?</code> cannot use a plain index on the column. Use a range predicate, or create an expression index (<code>CREATE INDEX ON customers (lower(email))</code>).</p>

<h3>12. OFFSET pagination on big tables</h3>
<p><code>OFFSET 100000</code> still reads and discards 100,000 rows. Use keyset pagination: <code>WHERE (created_at, id) &lt; (:last_ts, :last_id) ORDER BY created_at DESC, id DESC LIMIT 50</code>.</p>

<h3>13. Building SQL with string concatenation</h3>
<p>SQL injection. Always use parameters (<code>$1</code> in node-postgres, <code>%s</code> with psycopg). This also applies to SQL generated by an LLM: run it with a read-only role, an allowlist of tables, a timeout and a row limit.</p>

<h3>14. Unbounded UPDATE or DELETE</h3>
<p>A missing or wrong WHERE clause on a customer's prod database is a career moment. Always run the SELECT with the same WHERE first, inside a transaction, and compare the affected row count before COMMIT.</p>

<h3>15. Long open transactions</h3>
<p>A psql session left in <code>BEGIN</code> holds locks and stops vacuum from cleaning old row versions. Tables bloat and DDL hangs. Set <code>idle_in_transaction_session_timeout</code>.</p>

<h3>16. Adding an index the wrong way</h3>
<p>A plain <code>CREATE INDEX</code> on a large live table blocks writes until it finishes. Use <code>CONCURRENTLY</code>, and check that the index is used (EXPLAIN) before keeping it, since every index slows writes.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. What is the logical order of evaluation of a SELECT query, and why does it matter?</div>
  <div class="qa-answer">
    <p>FROM and JOINs, then WHERE, GROUP BY, HAVING, SELECT (including window functions), DISTINCT, ORDER BY, LIMIT. It explains the rules: you cannot use a SELECT alias in WHERE because the alias does not exist yet; you cannot use a window function in WHERE for the same reason, so you wrap it in a CTE; HAVING exists because WHERE runs before grouping; ORDER BY can use aliases because it runs last.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain the difference between INNER, LEFT and FULL OUTER JOIN. When have you seen a LEFT JOIN go wrong?</div>
  <div class="qa-answer">
    <p>INNER keeps only rows with a match on both sides. LEFT keeps every row from the left table and fills the right side with NULLs when there is no match. FULL keeps unmatched rows from both sides. The usual bug is putting a condition on the right table in WHERE, for example <code>WHERE o.status = 'paid'</code>: for unmatched customers <code>o.status</code> is NULL, the filter fails, and the LEFT JOIN behaves like an INNER JOIN. The condition belongs in the ON clause.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. WHERE vs HAVING?</div>
  <div class="qa-answer">
    <p>WHERE filters individual rows before grouping and cannot use aggregates. HAVING filters groups after aggregation and can, for example <code>HAVING COUNT(*) &gt; 5</code>. Put non-aggregate filters in WHERE so fewer rows reach the grouping step.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do NULLs behave in comparisons and aggregates?</div>
  <div class="qa-answer">
    <p>NULL means unknown, so any comparison with NULL, including <code>NULL = NULL</code>, is NULL, which WHERE treats as not true. Test with <code>IS NULL</code>, or use <code>IS DISTINCT FROM</code> for NULL-safe comparison. Aggregates skip NULLs except <code>COUNT(*)</code>, so <code>AVG</code> is the average of known values only. <code>NOT IN</code> against a list containing NULL never returns true, so I use <code>NOT EXISTS</code>. GROUP BY puts all NULLs in one group.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. ROW_NUMBER vs RANK vs DENSE_RANK?</div>
  <div class="qa-answer">
    <p>For scores 90, 80, 80, 70: ROW_NUMBER gives 1, 2, 3, 4 (ties broken arbitrarily unless the ORDER BY is unique). RANK gives 1, 2, 2, 4 (gaps after ties). DENSE_RANK gives 1, 2, 2, 3. I use ROW_NUMBER for dedup and "exactly N per group", DENSE_RANK for "Nth highest distinct value", RANK for competition-style rankings where ties share a place.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. How do you get the top 3 orders per customer?</div>
  <div class="qa-answer">
    <p>A CTE with <code>ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY amount DESC, id)</code>, then <code>WHERE rn &lt;= 3</code> in the outer query, because window functions cannot be filtered in the same level's WHERE. In Postgres, for very large tables with an index on (customer_id, amount), a <code>CROSS JOIN LATERAL (... ORDER BY amount DESC LIMIT 3)</code> can be faster because it reads only 3 index entries per customer. For top 1, <code>DISTINCT ON</code> is the shortest.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. CTE vs subquery: is there a performance difference?</div>
  <div class="qa-answer">
    <p>In Postgres 12 and later, a non-recursive CTE referenced once is inlined, so it performs the same as the equivalent subquery. If it is referenced more than once, or marked <code>MATERIALIZED</code>, it is computed once and stored, which can help or hurt (the planner cannot push filters into it). Before version 12, CTEs were always materialized, an "optimization fence". I choose CTEs for readability and step-by-step debugging, then check EXPLAIN if it is slow.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How would you compute a 7-day rolling average of daily signups?</div>
  <div class="qa-answer">
    <p>First produce one row per day with <code>generate_series</code> LEFT JOINed to signups, so days with zero are present. Then <code>AVG(count) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)</code>. Filling the gaps matters: without it, "6 preceding rows" can cover more than 7 days. I would also mention the first 6 days have a partial window and agree the time zone used to define a day.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. Explain gaps and islands.</div>
  <div class="qa-answer">
    <p>It is the problem of finding runs of consecutive values, like streaks of active days. Take distinct days per user, compute <code>day - ROW_NUMBER() OVER (PARTITION BY user ORDER BY day)</code>. Within a run both increase by one, so the difference is constant and acts as a group key. GROUP BY user and that key gives each island with MIN, MAX and COUNT. A related pattern is "flag and cumulative sum": mark rows that start a new group with 1 (for example a gap of more than 30 minutes) and take a running SUM to number the groups. That is how you sessionize events.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you make a data load idempotent in Postgres?</div>
  <div class="qa-answer">
    <p>Give every row a stable natural or source key with a unique constraint, and load with <code>INSERT ... ON CONFLICT (key) DO UPDATE SET ... = EXCLUDED....</code> or <code>DO NOTHING</code>. Dedup the batch first with <code>DISTINCT ON</code>, because one statement cannot update the same key twice. Add a <code>WHERE ... IS DISTINCT FROM</code> on the update to skip no-op writes. Then rerunning the same batch leaves the table unchanged, which makes retries and backfills safe. The same idea guided an Android kiosk outbox I built: every record had a stable ID so retries with exponential backoff could never create duplicates on the server.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. A query is slow. How do you investigate?</div>
  <div class="qa-answer">
    <p>Run <code>EXPLAIN (ANALYZE, BUFFERS)</code> on a replica. Look for the node with the most actual time, Seq Scans on large tables with selective filters, big gaps between estimated and actual rows (stale stats, run ANALYZE), nested loops over many rows, and sorts spilling to disk. Typical fixes: a composite index with equality columns first and the range or sort column last, rewriting a function-wrapped predicate into a range, aggregating before joining, replacing OFFSET with keyset pagination, or a partial index for a hot subset. I confirm the new plan with EXPLAIN again and remember each index costs write speed.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. You get access to a customer's Postgres with 300 tables. What do you do in the first hour?</div>
  <div class="qa-answer">
    <p>Make sure I am on a read replica with a read-only role and a statement timeout. List the largest tables from <code>pg_stat_user_tables</code>, because the core facts live there. Read foreign keys from <code>pg_constraint</code>, or infer joins from column names and verify that values match. For each key table, check the grain, whether the primary key is truly unique, the time columns and zone, status values, soft-delete flags and test data, with <code>LIMIT</code> on every query. I write down a short data dictionary and confirm my understanding with their engineer by reproducing one number they already trust, such as last month's order count.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. What are transaction isolation levels and which does Postgres use by default?</div>
  <div class="qa-answer">
    <p>Postgres defaults to Read Committed: each statement sees data committed before it started, so two reads in one transaction can differ. Repeatable Read gives the whole transaction a single snapshot. Serializable makes concurrent transactions behave as if run one after another and may abort one with a serialization failure, which the app must retry. Postgres uses MVCC, so readers do not block writers. For a read-then-write on one row I use <code>SELECT ... FOR UPDATE</code> or a single atomic UPDATE with a guard condition.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. When would you store data in JSONB vs columns?</div>
  <div class="qa-answer">
    <p>JSONB for payloads whose shape varies or is owned by another system: webhook bodies, raw API responses, event properties. I keep the raw JSONB so I can reprocess later. Fields used in filters, joins or reports become real typed columns (or generated columns) with constraints and B-tree indexes. For containment queries on JSONB I add a GIN index. Too much in JSONB means no type safety and harder queries; too little means a migration every time the source adds a field.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q15. An LLM generates SQL for a customer analytics assistant. How do you make that safe?</div>
  <div class="qa-answer">
    <p>Run it as a dedicated read-only role on a replica, limited to an allowlisted set of views that already exclude sensitive columns. Set a statement timeout and wrap the query to force a row limit. Parse it and reject anything that is not a single SELECT. Log every generated query with the user and question. For quality, keep an eval set of questions with known correct results and compare result sets, not SQL text, since many different queries are correct. See <a href="#/topic/fde-python">Python for FDEs</a> for running such checks.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>States the output grain before writing SQL, and checks for fan-out.</li>
    <li>Handles NULLs, ties, time zones and partial periods without being prompted.</li>
    <li>Reaches for window functions naturally for ranking, deltas and running totals.</li>
    <li>Writes readable CTE steps and sanity-checks results.</li>
    <li>Talks about read replicas, read-only roles and timeouts when touching customer data.</li>
  </ul>
</div>
` },

  ]
});
