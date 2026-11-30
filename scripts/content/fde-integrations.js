window.PREP_SITE.registerTopic({
  id: "fde-integrations",
  module: "fde-code",
  title: "Enterprise Integrations & SSO",
  estimatedReadTime: "45 min",
  tags: ["fde","integrations","webhooks","oauth2","pkce","saml","oidc","sso","scim","rbac","multi-tenancy","rate-limits","idempotency","secrets"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">An enterprise integration is <strong>our product talking safely to the customer's systems</strong>: their APIs, their webhooks, and their identity provider. I treat every integration as a contract with four parts: how we authenticate, how data moves (pull, push or events), how we handle failure (retries, idempotency, rate limits), and who is allowed to see what (SSO, SCIM and role mapping).</p>
  <p class="interview-say-why"><span>Why it matters</span> Most enterprise deployments do not fail on the AI or the model. They fail on login, permissions, firewalls and flaky third-party APIs. An FDE who can get these right unblocks the whole deal.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into SSO with OIDC versus SAML, or how I make webhooks reliable, whichever is more useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Authenticate with the right OAuth flow, move data with retries and idempotency, respect rate limits, and let the customer's IdP own identity.</strong> SSO (OIDC or SAML) answers "who is this", SCIM answers "who should exist", and group-to-role mapping answers "what can they do".</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>API styles:</strong> REST (most common), GraphQL (one endpoint, ask for exact fields, watch query cost limits), SOAP (XML + WSDL, still common in banks, ERPs and older HR systems). Wrap all of them behind one small client class of your own.</li>
    <li><strong>Pull vs push:</strong> polling is simple and works through firewalls but is slow and wasteful. Webhooks are fast but can arrive twice, out of order, or never. Real systems use <em>webhooks plus a periodic reconcile poll</em>.</li>
    <li><strong>Webhook receiver rules:</strong> verify the HMAC signature on the raw body, check the timestamp (reject old ones to stop replays), store the event, return 2xx fast, process async, dedupe on event id.</li>
    <li><strong>Idempotency keys:</strong> send a unique key on every create or payment call so a retry never creates a duplicate. Store processed keys on your side for incoming events.</li>
    <li><strong>Pagination:</strong> prefer cursor pagination over offset (offset skips or repeats rows when data changes). Always loop until there is no next cursor, and checkpoint the cursor.</li>
    <li><strong>Rate limits:</strong> read <code>429</code> and <code>Retry-After</code>, use exponential backoff with jitter, cap concurrency per tenant, and retry only safe or idempotent calls.</li>
    <li><strong>OAuth 2.0 flows:</strong> <em>client credentials</em> = machine to machine, no user. <em>Authorization code + PKCE</em> = a user grants access, needed for mobile, SPA and "act as this user" connectors. Never use the implicit or password grants.</li>
    <li><strong>Service accounts and API keys:</strong> least privilege, one credential per customer per environment, stored in a secrets manager, rotated, never in code or logs.</li>
    <li><strong>SSO:</strong> <em>OIDC</em> = modern, JSON, JWT ID tokens, good for apps and mobile. <em>SAML</em> = older, XML assertions, browser only, still the default in many large companies. Support both if you sell to enterprises.</li>
    <li><strong>IdPs:</strong> Okta, Microsoft Entra ID (formerly Azure AD), Ping, Keycloak, Google Workspace. They all speak OIDC and SAML, with small quirks in claims and group formats.</li>
    <li><strong>SCIM:</strong> the IdP pushes create, update and deactivate user and group changes to your app. Without it, leavers keep access until their session ends.</li>
    <li><strong>RBAC/ABAC from groups:</strong> map IdP group ids (not display names) to your roles in config, deny by default, and re-evaluate on every login.</li>
    <li><strong>Multi-tenancy:</strong> every token, secret, row, queue message and log line carries a tenant id. One tenant's rate limit or outage must not hurt others.</li>
    <li><strong>Network:</strong> customer systems often sit behind VPNs, IP allow-lists or private links. Ask on day one: static egress IPs, private connectivity, proxy, TLS inspection.</li>
    <li><strong>Testing:</strong> vendor sandboxes, recorded fixtures, contract tests, a fake server for failure cases (429, 500, timeouts, bad signatures).</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Treating a webhook as "exactly once and in order".</strong> Providers retry on timeouts, so the same event arrives twice. Two updates can arrive in reverse order. Some events never arrive. Fix: dedupe on the event id, compare versions or timestamps before overwriting, return 2xx fast and process async, and run a reconcile job that pulls recent changes to catch anything missed.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I integrated Keycloak SSO with OIDC and PKCE in a mobile app, with secure token storage and a single-flight refresh that queues in-flight API calls, so a burst of expired-token requests causes one refresh, not ten."</div>
  <div class="revision-say">"For any integration I ask four questions first: how do we authenticate, how does data move, what happens when it fails, and who is allowed to see it."</div>
  <div class="revision-say">"I moved secrets for seven backend services into AWS Secrets Manager, so I treat per-customer credentials as config that lives in a vault and gets rotated, never as something in code."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What "integration" means for an FDE</h3>
<p>A Forward Deployed Engineer sits with the customer and makes the product work inside <em>their</em> world. That world is never empty. It already has a CRM (Salesforce), a ticketing tool (ServiceNow, Zendesk, Jira), chat (Slack, Teams), documents (SharePoint, Google Drive), and an identity provider (Okta, Entra ID). Your product is useful only when it can read from and write to these systems, and only when the right people can log in.</p>
<p>So integration work splits into two halves:</p>
<ul>
  <li><strong>Data integrations:</strong> calling the customer's APIs, receiving their webhooks, syncing records, writing results back.</li>
  <li><strong>Identity integrations:</strong> SSO so employees log in with their company account, SCIM so accounts are created and removed automatically, and role mapping so permissions follow the customer's own groups.</li>
</ul>

<h3>Why it is hard in enterprises</h3>
<ul>
  <li><strong>You do not own the other side.</strong> The API has rate limits, odd pagination, outages and undocumented fields. You cannot fix it. You can only be defensive.</li>
  <li><strong>Security review comes first.</strong> The customer's security team will ask how you store their tokens, what scopes you need, where data goes, and how you log access. Least privilege wins deals.</li>
  <li><strong>Networks are closed.</strong> Many systems are on-prem or behind a VPN. "Just call the API" may need a firewall change that takes three weeks.</li>
  <li><strong>Every tenant is slightly different.</strong> Customer A's Salesforce has custom fields. Customer B's Okta sends groups as names, Customer C's Entra ID sends them as GUIDs. Config, not code forks, is how you survive.</li>
  <li><strong>Failure is normal.</strong> Tokens expire, webhooks retry, sync jobs crash halfway. The design must make retries safe.</li>
</ul>

<h3>Why interviewers ask about it</h3>
<p>FDE job descriptions list "integrate with customer systems", "SSO/SAML/OIDC", "APIs and webhooks" again and again. The interviewer wants to know two things. First, do you know the standard patterns well enough to not reinvent them badly? Second, can you talk to a customer's IT and security team in their language? Answers like "client credentials for the backend sync, auth code with PKCE when we act as a user, SCIM for deprovisioning" show that.</p>

<h3>How this links to other topics</h3>
<ul>
  <li>REST basics and status codes: <a href="#/topic/api-rest">REST APIs</a>. Token types and roles in depth: <a href="#/topic/api-auth-rbac">Auth &amp; RBAC</a>. GraphQL details: <a href="#/topic/api-graphql">GraphQL</a>.</li>
  <li>Retries, backoff and circuit breakers: <a href="#/topic/be-resilience">Resilience</a>. Async processing of webhooks: <a href="#/topic/be-queues">Queues</a> and <a href="#/topic/cloud-sqs">SQS</a>.</li>
  <li>Moving the data once you have it: <a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a>. Writing the receiver service: <a href="#/topic/fde-fastapi">FastAPI</a>. Entra ID and private endpoints: <a href="#/topic/fde-azure">Azure for FDEs</a>.</li>
  <li>Turning the integration into scheduled automations: <a href="#/topic/fde-automation">Workflow Automation</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The four questions of every integration</h3>
<div class="diagram">
<pre>
  ┌──────────────────────────────────────────────────────────────────────┐
  │  1. AUTH      How do we prove who we are?                            │
  │               API key · OAuth client credentials · auth code + PKCE  │
  │               service account · mTLS · SAML/OIDC for humans          │
  ├──────────────────────────────────────────────────────────────────────┤
  │  2. DATA FLOW How does data move?                                    │
  │               pull (poll + cursor) · push (webhook) · event stream   │
  │               bulk export (CSV/S3) · write-back                      │
  ├──────────────────────────────────────────────────────────────────────┤
  │  3. FAILURE   What happens when it breaks?                           │
  │               retries + backoff · idempotency keys · 429 handling    │
  │               dead-letter · reconcile job · alerting                 │
  ├──────────────────────────────────────────────────────────────────────┤
  │  4. ACCESS    Who can see and do what?                               │
  │               SSO login · SCIM provisioning · group → role mapping   │
  │               tenant isolation · audit log                           │
  └──────────────────────────────────────────────────────────────────────┘
</pre>
</div>

<h3>The shape of a typical deployment</h3>
<div class="diagram">
<pre>
   CUSTOMER SIDE                                    OUR PLATFORM (per tenant)
 ┌────────────────┐   OIDC / SAML login        ┌──────────────────────────┐
 │  IdP (Okta,    │ ─────────────────────────► │  Auth service            │
 │  Entra ID,     │   SCIM: create/deactivate  │  users · roles · tenants │
 │  Keycloak)     │ ─────────────────────────► │                          │
 └────────────────┘                            └───────────┬──────────────┘
                                                           │ roles
 ┌────────────────┐   webhook (HMAC signed)    ┌───────────▼──────────────┐
 │  SaaS systems  │ ─────────────────────────► │  Webhook receiver        │
 │  Salesforce,   │                            │  verify → store → 202    │
 │  ServiceNow,   │                            └───────────┬──────────────┘
 │  Zendesk, Jira │                                        │ queue
 │                │   REST/GraphQL (OAuth)     ┌───────────▼──────────────┐
 │                │ ◄───────────────────────── │  Workers / sync jobs     │
 └────────────────┘   pull, write-back         │  retries · idempotency   │
                                               │  rate limit per tenant   │
 ┌────────────────┐   VPN / private link /     └───────────┬──────────────┘
 │  On-prem DB,   │ ◄── IP allow-list ──────────────────────┘
 │  SOAP ERP      │                              secrets manager (per tenant)
 └────────────────┘                              audit log · metrics
</pre>
</div>

<h3>Identity in one picture: authN vs provisioning vs authZ</h3>
<div class="diagram">
<pre>
  WHO IS THIS?           WHO SHOULD EXIST?          WHAT CAN THEY DO?
  ─────────────          ─────────────────          ─────────────────
  SSO (OIDC/SAML)        SCIM 2.0                   RBAC / ABAC
  at login time          continuously, pushed       on every request
  IdP proves identity    by the IdP                 our app decides,
  → ID token / assertion create · update ·          using IdP groups
                         deactivate users+groups    mapped to our roles
</pre>
</div>

<h3>Rules of thumb</h3>
<ul>
  <li><strong>Machines use client credentials. Humans use SSO. Connectors acting "as a user" use auth code + PKCE.</strong></li>
  <li><strong>Push for speed, pull for truth.</strong> Webhooks make it fast. A reconcile poll makes it correct.</li>
  <li><strong>Everything retries, so everything must be idempotent.</strong></li>
  <li><strong>The customer's IdP is the source of truth for identity.</strong> Your app stores a copy, never the master.</li>
  <li><strong>Tenant id travels with every piece of data.</strong> No exceptions, including logs and queue messages.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. API styles you will meet</h3>
<table>
  <thead><tr><th></th><th>REST</th><th>GraphQL</th><th>SOAP</th></tr></thead>
  <tbody>
    <tr><td>Format</td><td>JSON over HTTP verbs</td><td>JSON, one POST endpoint, a query language</td><td>XML envelope, contract in a WSDL file</td></tr>
    <tr><td>Where you see it</td><td>Almost every SaaS (Zendesk, Jira, Slack Web API)</td><td>Shopify, GitHub, Monday, some Salesforce features</td><td>Banks, SAP, older HR and payroll, some Salesforce and Workday APIs</td></tr>
    <tr><td>Gotchas</td><td>Inconsistent pagination and error formats per vendor</td><td>Rate limits by query cost, not request count; errors come back with HTTP 200</td><td>Verbose; use a client generator (Python <code>zeep</code>); faults are XML</td></tr>
    <tr><td>Your move</td><td>Thin typed client with retry and pagination helpers</td><td>Ask only for needed fields, watch the cost header</td><td>Generate the client from WSDL, wrap it, never hand-write XML</td></tr>
  </tbody>
</table>
<p>Whatever the style, wrap the vendor API behind your own small client: <code>get_tickets(since)</code>, <code>create_comment(ticket_id, text)</code>. The rest of your code never sees the raw HTTP details. When the vendor changes something, you fix one file.</p>

<h3>2. Webhooks: how to receive them safely</h3>
<ol>
  <li><strong>Read the raw body.</strong> Signatures are computed over the exact bytes. If your framework parses and re-serializes JSON first, the signature will not match.</li>
  <li><strong>Verify the signature.</strong> Most providers send an HMAC-SHA256 of the body (often with a timestamp) using a shared secret. Compute it yourself and compare with a constant-time compare.</li>
  <li><strong>Check the timestamp.</strong> Reject events older than about 5 minutes. This stops replay attacks where someone resends a captured request.</li>
  <li><strong>Dedupe.</strong> Insert the event id into a table with a unique constraint. If it already exists, return 200 and stop.</li>
  <li><strong>Store and acknowledge fast.</strong> Save the event, put a job on a queue, return 2xx within a second or two. Providers time out after a few seconds and then retry, which causes duplicates.</li>
  <li><strong>Process async.</strong> A worker picks up the job, fetches the latest state from the API if needed, and applies it.</li>
  <li><strong>Handle order.</strong> Events can arrive out of order. Compare a version number or <code>updated_at</code> before overwriting, or treat the webhook as a "something changed" signal and re-fetch the current record.</li>
</ol>
<p>How providers retry: most retry failed deliveries with backoff for hours or days, and some disable the endpoint after many failures. Monitor your receiver's error rate, because a broken receiver can silently lose a day of events.</p>

<h3>3. Idempotency keys</h3>
<p>An idempotent operation gives the same result whether it runs once or five times. GET, PUT and DELETE are idempotent by design. POST (create) is not. Many APIs (Stripe, Razorpay, many payment and order APIs) accept an <code>Idempotency-Key</code> header: send the same key on a retry and the server returns the first result instead of creating a second record.</p>
<ul>
  <li><strong>Outgoing:</strong> generate the key from something stable, like <code>tenant:job_id:step</code>, not a fresh random UUID per attempt. A new UUID per retry defeats the purpose.</li>
  <li><strong>Incoming:</strong> keep a <code>processed_events</code> table keyed by provider event id. Check it inside the same transaction as the side effect, or use an upsert.</li>
  <li><strong>If the API has no idempotency support:</strong> search before create ("does a ticket with external_id X exist?"), or store an external id field on the remote record.</li>
</ul>

<h3>4. Pagination</h3>
<table>
  <thead><tr><th>Style</th><th>How it looks</th><th>Problem</th></tr></thead>
  <tbody>
    <tr><td>Offset / page number</td><td><code>?page=3&amp;per_page=100</code></td><td>Rows inserted or deleted while you page cause skips or duplicates. Deep pages get slow. Some APIs cap at page 100.</td></tr>
    <tr><td>Cursor / token</td><td><code>?cursor=abc</code>, response has <code>next_cursor</code></td><td>Stable and fast. Cursors can expire, so finish the loop reasonably quickly.</td></tr>
    <tr><td>Link header</td><td><code>Link: &lt;...&gt;; rel="next"</code> (GitHub style)</td><td>Follow the URL as given; do not build it yourself.</td></tr>
    <tr><td>Time window</td><td><code>?updated_since=2026-11-01T00:00Z</code></td><td>Records with the same timestamp at the boundary get lost. Overlap the window a little and dedupe.</td></tr>
  </tbody>
</table>
<p>For incremental sync, save a <strong>checkpoint</strong> (last cursor or last <code>updated_at</code> seen) after each page. If the job crashes, it resumes from the checkpoint instead of starting over.</p>

<h3>5. Rate limits and backoff</h3>
<ul>
  <li><strong>Read the signals:</strong> HTTP <code>429 Too Many Requests</code>, the <code>Retry-After</code> header, and headers like <code>X-RateLimit-Remaining</code>. Salesforce limits API calls per 24 hours per org. Jira and Zendesk limit per minute. GraphQL APIs often limit by query cost.</li>
  <li><strong>Backoff with jitter:</strong> wait <code>base * 2^attempt</code> plus a random amount, with a cap. Jitter stops many workers retrying at the same instant.</li>
  <li><strong>Respect Retry-After first.</strong> If the server tells you how long to wait, use that.</li>
  <li><strong>What to retry:</strong> 429, 502, 503, 504, connection resets, timeouts. Not 400, 401, 403, 404, 422 (those will fail again; fix the request or the credential).</li>
  <li><strong>Only retry safe calls.</strong> A POST without an idempotency key can create duplicates on retry.</li>
  <li><strong>Budget per tenant.</strong> Use a token bucket or a concurrency limit per customer connection, so one big tenant's backfill does not burn the shared limit or starve others.</li>
  <li><strong>Circuit breaker:</strong> after many failures in a row, stop calling for a while and alert. See <a href="#/topic/be-resilience">Resilience</a>.</li>
</ul>

<h3>6. OAuth 2.0: which flow when</h3>
<table>
  <thead><tr><th>Flow</th><th>Who is acting</th><th>Use it for</th><th>Notes</th></tr></thead>
  <tbody>
    <tr><td><strong>Client credentials</strong></td><td>Your service, no user</td><td>Backend sync jobs, server-to-server APIs, Microsoft Graph app permissions</td><td>Client id + secret (or certificate) → access token. No refresh token; just request a new one. Scopes are granted by an admin once.</td></tr>
    <tr><td><strong>Authorization code + PKCE</strong></td><td>A real user who grants consent</td><td>Mobile apps, SPAs, "connect your Google Drive" buttons, acting as the user</td><td>Redirect to the IdP, user logs in, you get a code, exchange it (with the PKCE verifier) for tokens. Gives a refresh token for offline access.</td></tr>
    <tr><td>Refresh token</td><td>Continuing a user grant</td><td>Getting new access tokens without re-login</td><td>Store encrypted. Many IdPs rotate refresh tokens on use; save the new one every time.</td></tr>
    <tr><td>Device code</td><td>User on a device with no browser</td><td>CLIs, TVs, kiosks</td><td>User enters a short code on another device.</td></tr>
    <tr><td>JWT bearer / token exchange</td><td>Service acting for a user, delegated</td><td>Google service accounts with domain-wide delegation, on-behalf-of in Entra ID</td><td>Powerful. Needs careful admin approval and narrow scopes.</td></tr>
    <tr><td><s>Implicit</s>, <s>password</s></td><td>—</td><td>Do not use</td><td>Deprecated in OAuth 2.1. Tokens leak in URLs; password grant exposes user passwords.</td></tr>
  </tbody>
</table>
<p><strong>What PKCE does:</strong> the app makes a random <code>code_verifier</code>, sends its SHA-256 hash (<code>code_challenge</code>) on the authorize request, and sends the original verifier when exchanging the code. An attacker who steals the code cannot exchange it without the verifier. It replaces the client secret for public clients (mobile, SPA) that cannot keep a secret.</p>

<h3>7. Service accounts, API keys and secrets</h3>
<ul>
  <li><strong>Service account:</strong> a non-human identity in the customer's system, with its own narrow permissions. Ask for a dedicated one per integration, so you can audit and revoke it without touching a person.</li>
  <li><strong>API keys:</strong> simple but usually broad and long-lived. Prefer OAuth where available. If you must use keys, scope them, set expiry, and rotate.</li>
  <li><strong>Where secrets live:</strong> a secrets manager (AWS Secrets Manager, Azure Key Vault, GCP Secret Manager, HashiCorp Vault). Path per tenant and environment, like <code>prod/tenant-acme/salesforce</code>. Load at runtime, cache briefly, never put them in code, env files in git, logs, or error messages.</li>
  <li><strong>Rotation:</strong> support two valid secrets at once during rotation (old and new), so you can switch without downtime.</li>
  <li><strong>Better than secrets:</strong> workload identity (AWS IAM roles, Azure managed identity) and certificate-based client auth, where no long-lived secret exists at all.</li>
</ul>

<h3>8. Enterprise SSO: SAML vs OIDC</h3>
<table>
  <thead><tr><th></th><th>SAML 2.0</th><th>OIDC (OpenID Connect)</th></tr></thead>
  <tbody>
    <tr><td>Built on</td><td>XML, signed assertions</td><td>OAuth 2.0, JSON, JWT</td></tr>
    <tr><td>Token</td><td>SAML assertion (XML) posted by the browser to your ACS URL</td><td>ID token (JWT) plus access token, via the auth code flow</td></tr>
    <tr><td>Clients</td><td>Browser web apps only</td><td>Web, SPA, mobile, CLI, APIs</td></tr>
    <tr><td>Setup</td><td>Exchange metadata XML: entity id, ACS URL, IdP signing certificate</td><td>Issuer URL with <code>/.well-known/openid-configuration</code>, client id, redirect URI</td></tr>
    <tr><td>Common in</td><td>Large and older enterprises, government, many Okta and ADFS setups</td><td>Newer apps, Entra ID, Keycloak, Google, mobile</td></tr>
    <tr><td>Main risks</td><td>XML signature wrapping attacks, so always use a well-tested library; clock skew; certificate expiry</td><td>Not validating <code>iss</code>, <code>aud</code>, <code>exp</code>, <code>nonce</code>; using the access token as proof of identity</td></tr>
  </tbody>
</table>
<p><strong>SP-initiated vs IdP-initiated:</strong> SP-initiated means the user starts at your app and gets redirected to the IdP (safer, carries state). IdP-initiated means the user clicks your tile in the Okta dashboard and the IdP posts an assertion to you unprompted. Support it if customers ask, but it is more open to injection, so validate strictly.</p>
<p><strong>Home realm discovery:</strong> with many tenants, your login page asks for the email, looks up the domain (<code>@acme.com</code> → Acme's Okta), and redirects to the right IdP.</p>

<h3>9. IdPs you will meet</h3>
<ul>
  <li><strong>Okta:</strong> very common in US tech and mid-market. Good SAML, OIDC and SCIM support. Groups claim must be configured with a filter.</li>
  <li><strong>Microsoft Entra ID (Azure AD):</strong> default for Microsoft 365 companies. Groups come as object GUIDs. If a user is in too many groups (about 200 for JWT), the token has an "overage" claim instead, and you must call Microsoft Graph to get the list. Uses <code>tid</code> (tenant id) and <code>oid</code> (user object id); use <code>oid</code>, not email, as the stable key.</li>
  <li><strong>Ping Identity:</strong> common in banks and large regulated firms. Mostly SAML.</li>
  <li><strong>Keycloak:</strong> open source, self-hosted, popular with companies that want control. Realms, clients, roles and groups. Speaks OIDC and SAML.</li>
  <li><strong>Google Workspace:</strong> OIDC and SAML, often for smaller companies. Group info needs the Directory API.</li>
  <li><strong>Auth0, AWS Cognito, ADFS:</strong> also seen. ADFS is the on-prem Microsoft option, SAML-heavy.</li>
</ul>

<h3>10. SCIM provisioning</h3>
<p>SCIM 2.0 is a standard REST API that <em>your app exposes</em> and the IdP calls. When HR adds someone to the "Acme-Analysts" group in Okta, Okta calls your SCIM endpoint to create the user and add them to the group. When they leave, Okta sets <code>active: false</code>.</p>
<ul>
  <li><strong>Endpoints:</strong> <code>/scim/v2/Users</code> and <code>/scim/v2/Groups</code> with GET (with filter like <code>userName eq "a@acme.com"</code>), POST, PUT, PATCH, DELETE.</li>
  <li><strong>Auth:</strong> a long-lived bearer token per tenant, generated in your admin UI and pasted into the IdP. Store it hashed.</li>
  <li><strong>Deactivate, do not delete:</strong> on <code>active: false</code>, block login, revoke sessions and tokens, keep the data for audit.</li>
  <li><strong>Why it matters:</strong> SSO alone checks identity at login. Without SCIM, someone fired today can keep using a long session or an API token. Security teams ask about this.</li>
  <li><strong>Just-in-time (JIT) provisioning:</strong> the cheaper option, where a user is created on first SSO login from the token claims. Easy, but no deprovisioning. Use JIT plus SCIM, or JIT plus short sessions.</li>
</ul>

<h3>11. Mapping IdP groups to RBAC and ABAC</h3>
<ul>
  <li><strong>RBAC:</strong> roles like <code>viewer</code>, <code>editor</code>, <code>admin</code>. The tenant admin maps IdP groups to roles in your settings page: <code>Okta group 00g1abc → editor</code>.</li>
  <li><strong>Map by group id, not name.</strong> Names get renamed; ids do not. Show the name in the UI for humans.</li>
  <li><strong>ABAC:</strong> decisions based on attributes, such as <code>department = Finance</code> or <code>region = EU</code>, from token claims or SCIM. Useful for row-level rules: "EU analysts only see EU tickets".</li>
  <li><strong>Deny by default.</strong> A user in no mapped group gets no access, not viewer access.</li>
  <li><strong>Refresh:</strong> recompute roles on each login and on SCIM group changes. Do not cache roles forever.</li>
  <li><strong>Break-glass admin:</strong> keep one non-SSO admin per tenant (strong MFA, alerted on use) for when the IdP is misconfigured or down.</li>
</ul>
<p>More on role models: <a href="#/topic/api-auth-rbac">Auth &amp; RBAC</a>.</p>

<h3>12. Multi-tenancy</h3>
<ul>
  <li><strong>Tenant id everywhere:</strong> on every DB row, cache key, queue message, file path, secret path, metric and log line.</li>
  <li><strong>Isolation choice:</strong> shared tables with a tenant column (cheapest, enforce with row-level security), schema per tenant, or database per tenant (strongest, most ops work). Regulated customers may demand dedicated infrastructure.</li>
  <li><strong>Noisy neighbour:</strong> per-tenant rate limits, queues or worker concurrency, so one tenant's backfill does not slow everyone.</li>
  <li><strong>Per-tenant config:</strong> IdP settings, role mapping, field mappings, sync schedule, feature flags. Stored as data, editable without a deploy.</li>
  <li><strong>Data residency:</strong> some customers need data in a region (EU, India). Tenant config decides which region's stack serves them.</li>
</ul>

<h3>13. Network constraints</h3>
<table>
  <thead><tr><th>Constraint</th><th>What it means</th><th>Typical answer</th></tr></thead>
  <tbody>
    <tr><td>IP allow-list</td><td>The customer only accepts calls from known IPs</td><td>Send egress through a NAT gateway with static IPs and give them the list</td></tr>
    <tr><td>VPN</td><td>The system is only on their private network</td><td>Site-to-site VPN from your VPC, or an agent installed inside their network</td></tr>
    <tr><td>Private link</td><td>Private connection across cloud accounts without the public internet</td><td>AWS PrivateLink, Azure Private Link / Private Endpoints, GCP Private Service Connect</td></tr>
    <tr><td>Outbound-only networks</td><td>They allow no inbound connections at all</td><td>An on-prem connector that dials out to you (like a relay), polling for work</td></tr>
    <tr><td>Proxy / TLS inspection</td><td>Corporate proxy rewrites certificates</td><td>Support proxy settings and custom CA bundles in your client</td></tr>
    <tr><td>Webhooks blocked</td><td>Their system cannot call the internet</td><td>Fall back to polling from your side</td></tr>
  </tbody>
</table>
<p>Ask about the network on the first call. A three-week firewall ticket is the most common reason a POC misses its date.</p>

<h3>14. Testing integrations</h3>
<ul>
  <li><strong>Vendor sandboxes:</strong> Salesforce sandboxes and developer orgs, ServiceNow personal developer instances, Slack test workspaces, Jira and Zendesk trial instances, Okta developer tenants.</li>
  <li><strong>Recorded fixtures:</strong> save real (scrubbed) API responses as JSON and replay them in unit tests. Python <code>vcrpy</code> or <code>respx</code>/<code>responses</code> help.</li>
  <li><strong>Fake server for failures:</strong> a small local server that returns 429 with Retry-After, 500s, slow responses, broken pagination and bad signatures. Real sandboxes rarely let you test these.</li>
  <li><strong>Contract tests:</strong> check that the fields you depend on still exist and have the expected types. Run them daily against the sandbox to catch vendor changes.</li>
  <li><strong>SSO testing:</strong> an Okta or Keycloak dev tenant with test users in several groups; test expired assertions, wrong audience, user in no group, and a user removed via SCIM.</li>
  <li><strong>Webhook testing:</strong> tunnel tools (ngrok, Cloudflare Tunnel) to expose a local receiver, plus the provider's "resend event" button.</li>
</ul>

<h3>15. Common connectors at a glance</h3>
<table>
  <thead><tr><th>System</th><th>API</th><th>Auth</th><th>Things to know</th></tr></thead>
  <tbody>
    <tr><td>Salesforce</td><td>REST, SOQL queries, Bulk API, Streaming / Change Data Capture</td><td>OAuth (connected app), JWT bearer for servers</td><td>Daily API call limit per org; custom objects and fields end in <code>__c</code>; use Bulk API for big pulls</td></tr>
    <tr><td>ServiceNow</td><td>Table API (REST), Scripted REST</td><td>Basic auth or OAuth, often a service account</td><td>Tables like <code>incident</code>; heavy customisation per customer; often behind IP allow-lists</td></tr>
    <tr><td>Slack</td><td>Web API, Events API, Socket Mode</td><td>OAuth app install, bot token</td><td>Events must be acknowledged within 3 seconds; tiered rate limits per method; signing secret for verification</td></tr>
    <tr><td>Microsoft 365 / SharePoint / Teams</td><td>Microsoft Graph</td><td>Entra ID app registration; app or delegated permissions</td><td>Admin consent needed; change notifications (subscriptions) expire and must be renewed; delta queries for sync</td></tr>
    <tr><td>Google Workspace</td><td>Drive, Gmail, Directory APIs</td><td>OAuth; service account with domain-wide delegation</td><td>Delegation is very powerful; customers' admins approve exact scopes</td></tr>
    <tr><td>Zendesk</td><td>REST, incremental export API</td><td>API token or OAuth</td><td>Incremental export is the right way to sync tickets; per-minute rate limits by plan</td></tr>
    <tr><td>Jira</td><td>REST, JQL search, webhooks</td><td>OAuth 2.0 (3LO) or API token (Cloud)</td><td>Cloud and Data Center APIs differ; custom fields are <code>customfield_10042</code>-style ids per instance</td></tr>
  </tbody>
</table>
<p>Before building a connector from scratch, check if the customer already has an iPaaS (MuleSoft, Boomi, Workato) or a unified API vendor. Sometimes the fastest path is to plug into what their integration team already runs.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — A webhook receiver that is safe to retry (FastAPI)</h3>
<p>This receiver verifies an HMAC signature over the raw body, rejects old timestamps, dedupes on event id, stores the event, queues it, and returns quickly.</p>
<pre><code class="language-python">import hmac, hashlib, time, json
from fastapi import FastAPI, Request, HTTPException, Response

app = FastAPI()
MAX_AGE_SECONDS = 300

def verify_signature(secret: bytes, timestamp: str, raw_body: bytes, signature: str) -&gt; bool:
    # Many providers sign "timestamp.body". Check your provider's docs for the exact format.
    message = timestamp.encode() + b"." + raw_body
    expected = hmac.new(secret, message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)   # constant-time compare

@app.post("/webhooks/{tenant_id}/zendesk")
async def zendesk_webhook(tenant_id: str, request: Request):
    raw = await request.body()                         # raw bytes, NOT parsed JSON
    ts = request.headers.get("X-Timestamp", "")
    sig = request.headers.get("X-Signature", "")

    secret = secrets_cache.get(f"prod/{tenant_id}/zendesk/webhook_secret")
    if not ts or not verify_signature(secret, ts, raw, sig):
        raise HTTPException(status_code=401, detail="bad signature")
    if abs(time.time() - int(ts)) &gt; MAX_AGE_SECONDS:
        raise HTTPException(status_code=401, detail="stale event")

    event = json.loads(raw)
    inserted = db.insert_ignore(                        # unique (tenant_id, event_id)
        "webhook_events",
        tenant_id=tenant_id, event_id=event["id"], payload=raw, status="queued",
    )
    if inserted:
        queue.send({"tenant_id": tenant_id, "event_id": event["id"]})
    return Response(status_code=202)                    # ack fast; work happens in a worker
</code></pre>
<p>Notes: the duplicate path still returns 2xx, otherwise the provider keeps retrying. The worker re-reads the payload from the table, so the queue message stays small. If the worker fails many times, the message goes to a dead-letter queue and alerts.</p>

<h3>Example 2 — A paginated, rate-limit-aware client</h3>
<pre><code class="language-python">import random, time
import httpx

RETRYABLE = {429, 502, 503, 504}

class VendorClient:
    def __init__(self, base_url: str, token_provider, max_retries: int = 5):
        self.base_url = base_url
        self.token_provider = token_provider          # returns a valid access token
        self.max_retries = max_retries
        self.http = httpx.Client(timeout=30)

    def _request(self, method: str, path: str, **kwargs) -&gt; httpx.Response:
        for attempt in range(self.max_retries + 1):
            headers = {"Authorization": f"Bearer {self.token_provider()}"}
            try:
                resp = self.http.request(method, self.base_url + path, headers=headers, **kwargs)
            except (httpx.ConnectError, httpx.ReadTimeout):
                resp = None
            if resp is not None and resp.status_code not in RETRYABLE:
                resp.raise_for_status()                # 4xx other than 429: do not retry
                return resp
            if attempt == self.max_retries:
                raise RuntimeError(f"gave up on {method} {path}")
            retry_after = resp.headers.get("Retry-After") if resp is not None else None
            if retry_after and retry_after.isdigit():
                delay = int(retry_after)
            else:
                delay = min(60, 2 ** attempt) + random.uniform(0, 1)   # backoff + jitter
            time.sleep(delay)

    def iter_tickets(self, updated_since: str):
        cursor = None
        while True:
            params = {"updated_since": updated_since, "limit": 100}
            if cursor:
                params["cursor"] = cursor
            data = self._request("GET", "/tickets", params=params).json()
            yield from data["items"]
            cursor = data.get("next_cursor")
            if not cursor:
                break
</code></pre>
<p>Only GET is retried freely here. For a POST you would pass an <code>Idempotency-Key</code> header built from a stable job id, so a retry never creates a second record.</p>

<h3>Example 3 — Client credentials token with caching</h3>
<pre><code class="language-python">import time, threading, httpx

class ClientCredentialsToken:
    def __init__(self, token_url: str, client_id: str, client_secret: str, scope: str):
        self.token_url, self.client_id = token_url, client_id
        self.client_secret, self.scope = client_secret, scope
        self._token, self._expires_at = None, 0.0
        self._lock = threading.Lock()                 # one refresh at a time

    def __call__(self) -&gt; str:
        if self._token and time.time() &lt; self._expires_at - 60:   # refresh 60s early
            return self._token
        with self._lock:
            if self._token and time.time() &lt; self._expires_at - 60:
                return self._token                    # another thread already refreshed
            resp = httpx.post(self.token_url, data={
                "grant_type": "client_credentials",
                "client_id": self.client_id,
                "client_secret": self.client_secret,
                "scope": self.scope,
            }, timeout=15)
            resp.raise_for_status()
            body = resp.json()
            self._token = body["access_token"]
            self._expires_at = time.time() + body.get("expires_in", 3600)
            return self._token
</code></pre>
<p>The double check inside the lock is the same idea as a single-flight refresh on mobile: many callers, one refresh. For Entra ID the token URL is <code>https://login.microsoftonline.com/&lt;tenant-id&gt;/oauth2/v2.0/token</code> and the scope for Graph is <code>https://graph.microsoft.com/.default</code>.</p>

<h3>Example 4 — Auth code + PKCE with a single-flight refresh (TypeScript, mobile or SPA)</h3>
<pre><code class="language-ts">// PKCE: make a verifier, send its SHA-256 hash as the challenge
async function makePkce() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const verifier = base64Url(bytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64Url(new Uint8Array(digest)) };
}

// Single-flight refresh: many 401s, one refresh call, everyone waits on the same promise
let refreshing: Promise&lt;string&gt; | null = null;

async function getFreshAccessToken(): Promise&lt;string&gt; {
  if (!refreshing) {
    refreshing = (async () =&gt; {
      const refreshToken = await secureStore.get('refresh_token');
      const res = await fetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: CLIENT_ID }),
      });
      if (!res.ok) throw new Error('refresh_failed');      // send user to login
      const body = await res.json();
      await secureStore.set('access_token', body.access_token);
      if (body.refresh_token) await secureStore.set('refresh_token', body.refresh_token); // rotation
      return body.access_token as string;
    })().finally(() =&gt; { refreshing = null; });
  }
  return refreshing;
}

async function apiFetch(url: string, init: RequestInit = {}): Promise&lt;Response&gt; {
  const token = await secureStore.get('access_token');
  let res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: 'Bearer ' + token } });
  if (res.status === 401) {
    const fresh = await getFreshAccessToken();              // queued behind one refresh
    res = await fetch(url, { ...init, headers: { ...init.headers, Authorization: 'Bearer ' + fresh } });
  }
  return res;
}
</code></pre>

<h3>Example 5 — Validating an OIDC ID token on the server</h3>
<pre><code class="language-python">import jwt                                   # PyJWT
from jwt import PyJWKClient

ISSUER = "https://acme.okta.com/oauth2/default"
AUDIENCE = "our-app-client-id"
jwks = PyJWKClient(ISSUER + "/v1/keys")      # read from the discovery document in real code

def validate_id_token(id_token: str, expected_nonce: str) -&gt; dict:
    key = jwks.get_signing_key_from_jwt(id_token).key
    claims = jwt.decode(
        id_token, key, algorithms=["RS256"],         # never accept "none"
        audience=AUDIENCE, issuer=ISSUER,
        leeway=60,                                    # small clock skew allowance
    )
    if claims.get("nonce") != expected_nonce:
        raise ValueError("nonce mismatch")
    return claims    # use claims["sub"] (or Entra "oid") as the stable user key, not email
</code></pre>

<h3>Example 6 — Group-to-role mapping as tenant config</h3>
<pre><code class="language-json">{
  "tenant_id": "acme",
  "idp": { "type": "oidc", "issuer": "https://login.microsoftonline.com/9f1c.../v2.0", "client_id": "..." },
  "groups_claim": "groups",
  "role_mapping": [
    { "idp_group_id": "3b2a7c10-...", "display": "SW-Ops-Admins",  "role": "admin" },
    { "idp_group_id": "a91f04de-...", "display": "SW-Ops-Analysts", "role": "editor" },
    { "idp_group_id": "77c0e512-...", "display": "SW-All-Staff",    "role": "viewer" }
  ],
  "default_role": null,
  "abac": { "region_claim": "extension_region", "restrict_rows_by_region": true }
}
</code></pre>
<pre><code class="language-python">ROLE_RANK = {"viewer": 1, "editor": 2, "admin": 3}

def resolve_role(tenant_cfg: dict, user_group_ids: set[str]) -&gt; str | None:
    roles = [m["role"] for m in tenant_cfg["role_mapping"] if m["idp_group_id"] in user_group_ids]
    if not roles:
        return tenant_cfg.get("default_role")       # None means: deny by default
    return max(roles, key=lambda r: ROLE_RANK[r])    # highest role wins
</code></pre>

<h3>Example 7 — SCIM deactivate handler</h3>
<pre><code class="language-python">@app.patch("/scim/v2/Users/{user_id}")
async def scim_patch_user(user_id: str, body: dict, tenant=Depends(scim_tenant_from_bearer)):
    for op in body.get("Operations", []):
        # Okta and Entra send slightly different shapes; handle both
        value = op.get("value")
        active = None
        if op.get("path") == "active":
            active = value
        elif isinstance(value, dict) and "active" in value:
            active = value["active"]
        if active is False:
            users.deactivate(tenant.id, user_id)     # block login, keep data
            sessions.revoke_all(tenant.id, user_id)  # kill web sessions
            api_tokens.revoke_all(tenant.id, user_id)
            audit.log(tenant.id, actor="scim", action="user.deactivated", target=user_id)
    return users.to_scim(tenant.id, user_id)
</code></pre>

<h3>Example 8 — Integration design template (fill this before you code)</h3>
<pre><code class="language-bash"># INTEGRATION: &lt;our product&gt; &lt;-&gt; &lt;customer system&gt;   owner: &lt;name&gt;   tenant: &lt;id&gt;

1. Goal        What business outcome? Which records, which direction, how fresh?
2. System      Product + version, cloud or on-prem, API style (REST/GraphQL/SOAP), docs link
3. Auth        Flow (client creds / auth code+PKCE / API key / service account)
               Scopes requested (minimum), who grants consent, expiry and rotation
               Where the secret lives: secrets manager path per tenant + env
4. Data flow   Pull (poll interval, cursor/checkpoint) | Push (webhook events) | both
               Field mapping table (theirs -&gt; ours), custom fields, ID strategy
               Write-back: which fields, conflict rule (who wins)
5. Volume      Records today, daily change rate, backfill size, peak events/min
6. Limits      Rate limit, daily quota, payload size, pagination type
7. Failure     Retryable codes, backoff, idempotency key, dedupe key,
               DLQ + alert, reconcile job schedule, what the user sees on failure
8. Access      SSO (OIDC/SAML), SCIM yes/no, group -&gt; role map, row-level rules
9. Network     Public / IP allow-list (our egress IPs) / VPN / private link / proxy
10. Security   Data classification, PII fields, retention, audit events, DPA needs
11. Testing    Sandbox available? fixtures, fake server cases, contract tests
12. Runbook    Dashboards, alerts, how to re-sync one record, how to rotate creds,
               customer contacts (IT, security, system owner)
</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Out-of-order webhooks</h3>
<p>"Ticket closed" arrives before "ticket updated", and your copy ends up open. Compare a version or <code>updated_at</code> before applying, or treat each webhook as "go re-fetch this record" so you always store the latest state.</p>

<h3>2. Missed webhooks</h3>
<p>Your receiver was down for an hour and the provider gave up retrying, or the customer disabled the subscription. Nothing errors; data just goes stale. A periodic reconcile poll ("give me everything updated in the last 2 hours") catches the gap. Microsoft Graph subscriptions also expire and must be renewed on a schedule.</p>

<h3>3. Signature verification fails only in production</h3>
<p>A proxy or framework middleware parsed and re-encoded the JSON, or changed line endings. Always verify against the raw bytes, before any parsing.</p>

<h3>4. Time-window sync losing records</h3>
<p>You sync <code>updated_after = last_run</code>. Two records share the boundary timestamp, or a slow transaction commits with an earlier timestamp after your query. Overlap the window by a few minutes and dedupe on id.</p>

<h3>5. Entra ID group overage</h3>
<p>A user in hundreds of groups gets a token with no <code>groups</code> claim, only an overage pointer. Your role mapping says "no groups → no access" and a senior manager is locked out. Handle the overage by calling Microsoft Graph, or configure the app to emit only assigned groups.</p>

<h3>6. Email as the user key</h3>
<p>People change names and emails, and some IdPs let users edit email. Key users on the IdP's stable subject (<code>sub</code>, or <code>oid</code> in Entra) plus the issuer. Use email only for display and matching on first login.</p>

<h3>7. Clock skew and certificate expiry in SAML</h3>
<p>Assertions have <code>NotBefore</code> and <code>NotOnOrAfter</code>. A server a few minutes off rejects valid logins. IdP signing certificates expire, usually yearly, and the whole tenant gets locked out on that day. Allow small skew, support two certificates during rollover, and alert before expiry.</p>

<h3>8. Refresh token rotation race</h3>
<p>Two parallel calls both refresh with the same refresh token. The IdP rotates on the first, treats the second as reuse, and revokes the whole session. Make refresh single-flight per user or connection, and save the new refresh token every time.</p>

<h3>9. Custom fields everywhere</h3>
<p>Your Jira integration works for customer A and breaks on customer B because "Story Points" is <code>customfield_10016</code> in one and <code>customfield_10042</code> in the other. Discover field ids per tenant via the metadata API and store the mapping in config.</p>

<h3>10. One tenant exhausting a shared limit</h3>
<p>A backfill for a large customer uses the whole Salesforce daily API quota, and their live sync stops for the rest of the day. Use the Bulk API for backfills, schedule them off-hours, and keep a reserve of the daily quota for live traffic.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>11. Doing the work inside the webhook request</h3>
<p>The handler calls an LLM, writes to three systems and then returns. It takes 20 seconds, the provider times out at 10, retries, and you process everything twice. Store, queue, return 2xx.</p>

<h3>12. Retrying non-idempotent POSTs blindly</h3>
<p>A timeout on "create invoice" does not mean it failed. Retrying without an idempotency key creates two invoices. Use idempotency keys, or search for an external id before creating.</p>

<h3>13. A fresh UUID per retry as the "idempotency key"</h3>
<p>Each retry has a new key, so the server sees each as a new request. The key must be stable across retries of the same logical operation.</p>

<h3>14. Using the access token to identify the user</h3>
<p>Access tokens are for the API they were issued to. Some are opaque, and their audience is not your app. Identify the user from a validated ID token (OIDC) or a validated SAML assertion.</p>

<h3>15. Skipping JWT checks</h3>
<p>Decoding the JWT without verifying the signature, or not checking <code>iss</code>, <code>aud</code> and <code>exp</code>. Use a maintained library, pin algorithms, and fetch keys from the issuer's JWKS URL.</p>

<h3>16. Hand-rolled SAML parsing</h3>
<p>XML signature wrapping lets an attacker add an unsigned element that your parser reads instead of the signed one. Use a proven SAML library, and keep it patched.</p>

<h3>17. Over-broad scopes</h3>
<p>Asking for <code>Files.ReadWrite.All</code> or full domain-wide delegation "to be safe". The customer's security review rejects it, or worse, approves it and you hold a skeleton key. Ask for the minimum, explain each scope in a table, and use site-specific or resource-specific permissions where the platform supports them.</p>

<h3>18. Secrets in logs</h3>
<p>Logging the full request for debugging prints the <code>Authorization</code> header or a token in a query string. Redact headers and known secret fields in your HTTP client's logging, and never put tokens in URLs.</p>

<h3>19. SSO with no deprovisioning story</h3>
<p>JIT provisioning only, plus 30-day sessions and long-lived API tokens. A leaver keeps access for weeks. Add SCIM, shorter sessions, and revoke tokens on deactivate.</p>

<h3>20. Hard-coding one customer's setup</h3>
<p>Group names, field ids, base URLs and schedules in code. Each new customer becomes a code change and a release. Put them in per-tenant config with validation and an admin screen.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. A customer wants our product to sync tickets from their Zendesk. Walk me through how you would build it.</div>
  <div class="qa-answer">
    <p>First I fill a short design: what fields, which direction, how fresh, how many tickets, and who owns the Zendesk admin. For auth I would use OAuth or a scoped API token stored in a secrets manager under the tenant's path. For data flow I do an initial backfill with the incremental export API, saving a checkpoint after each page, then keep it fresh with webhooks for speed plus a reconcile poll every 15–30 minutes for correctness. The webhook receiver verifies the signature, dedupes on event id, stores, queues and returns 2xx. Workers handle 429 with Retry-After and backoff, and write with upserts keyed on the Zendesk ticket id so retries are safe. I add a dead-letter queue, a sync-lag metric and an alert, and I test against a Zendesk sandbox plus a fake server for 429s and timeouts.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Client credentials vs authorization code with PKCE. When do you use each?</div>
  <div class="qa-answer">
    <p>Client credentials is machine to machine: our backend authenticates as itself, with no user involved. I use it for background sync jobs and server-to-server APIs, with scopes an admin approves once. Authorization code with PKCE is for when a real user logs in or grants access, and we act on their behalf: a mobile app login, an SPA, or a "connect your Google Drive" button. PKCE protects the code exchange for clients that cannot keep a secret. I have used it in a mobile app with Keycloak, along with secure token storage and a single-flight refresh. The implicit and password grants should not be used at all.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. SAML vs OIDC. Which would you implement first for enterprise SSO?</div>
  <div class="qa-answer">
    <p>Both answer "who is this user" via the customer's IdP. SAML is XML assertions posted through the browser and is still the default in many large and older enterprises. OIDC is built on OAuth 2.0 with JWT ID tokens, works for web, mobile and APIs, and is easier to implement well. If I had to pick one I would start with OIDC, because Entra ID, Okta, Google and Keycloak all support it. But for enterprise sales you usually need SAML too, so I would plan for both behind one internal "identity" interface, use well-tested libraries for each, and never hand-parse SAML XML.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do you make a webhook consumer reliable?</div>
  <div class="qa-answer">
    <p>Assume events arrive twice, out of order, or not at all. Verify the HMAC signature on the raw body and reject old timestamps to block replays. Insert the event id into a table with a unique constraint to dedupe. Store the event and put a job on a queue, then return 2xx quickly so the provider does not time out and retry. Workers process with retries and backoff, send poison messages to a dead-letter queue, and alert. For ordering, compare versions or simply re-fetch the current record. And run a reconcile poll to catch anything missed during outages.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. What is an idempotency key and how do you choose one?</div>
  <div class="qa-answer">
    <p>It is a unique value sent with a non-idempotent request, like a create or a payment, so the server can recognise a retry and return the first result instead of doing the work again. The key must be stable across retries of the same logical operation, so I derive it from the business operation, for example tenant id plus job id plus step name, not a new random UUID per attempt. On the receiving side I do the same thing with a processed-events table. If the remote API has no idempotency support, I store our id in an external-id field and search before creating.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. The customer's API rate-limits you at 100 requests per minute and you need to backfill 2 million records. What do you do?</div>
  <div class="qa-answer">
    <p>First check for a bulk or export API, because most big vendors have one (Salesforce Bulk API, Zendesk incremental export) and it changes the maths completely. If not: use the largest page size allowed, request only the fields I need, and run a rate-limited worker that respects Retry-After with backoff and jitter. I checkpoint the cursor after each page so a crash resumes instead of restarting. I keep part of the quota free so live sync keeps working, schedule the backfill off-hours, and tell the customer how long it will take, since 2 million at 100 per page and 100 pages per minute is around 3–4 hours.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. What is SCIM and why would a customer's security team ask for it?</div>
  <div class="qa-answer">
    <p>SCIM 2.0 is a standard REST API that our app exposes and the customer's IdP calls to create, update and deactivate users and groups. SSO only checks identity at login time. Without SCIM, when someone leaves, they may keep access through an open session or an API token until it expires. With SCIM, the IdP sends <code>active: false</code> the moment HR offboards them, and we block login, revoke sessions and tokens, and keep the data for audit. Security teams care about offboarding more than onboarding, so SCIM often decides an enterprise deal.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How do you map the customer's IdP groups to roles in your product?</div>
  <div class="qa-answer">
    <p>The customer's admin maps IdP groups to our roles in a settings page, stored as per-tenant config. I map by group id, not display name, because names change. Access is deny-by-default: no mapped group means no access. If a user is in several groups, the highest role wins, or roles combine as permissions. Roles are recomputed on every login and on SCIM group updates. For finer rules I use attributes like department or region (ABAC) to filter rows. I also handle IdP quirks, like Entra ID's group overage claim, and keep one break-glass admin outside SSO.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. The customer's ServiceNow is only reachable inside their corporate network. How do you connect?</div>
  <div class="qa-answer">
    <p>I ask what they already allow, because their network team has standard patterns. Options in order of effort: IP allow-listing our static egress IPs if it is internet-facing but restricted; a private link (AWS PrivateLink, Azure Private Endpoint) if both sides are in the cloud; a site-to-site VPN; or a small connector agent we ship that runs inside their network and dials out to us, so they open no inbound ports. I raise this in week one, because firewall changes often take weeks and are the most common reason POCs slip.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you store and manage credentials for many customers' integrations?</div>
  <div class="qa-answer">
    <p>One credential per customer per system per environment, in a secrets manager such as AWS Secrets Manager or Azure Key Vault, at a path like <code>prod/tenant-acme/salesforce</code>. Services load them at runtime with a short cache, so a rotation takes effect without a redeploy. Access to secrets is limited by IAM to the services that need them, and every read is auditable. I prefer OAuth with refresh tokens or certificates over static API keys, prefer workload identity where possible, support two valid secrets during rotation, and redact tokens from all logs. I have done a migration like this before, moving secrets for seven backend services into AWS Secrets Manager.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How do you test an integration when you cannot touch the customer's production system?</div>
  <div class="qa-answer">
    <p>Four layers. Unit tests with recorded, scrubbed fixtures of real responses. A small fake server for the failure cases sandboxes cannot produce: 429 with Retry-After, 500s, slow responses, broken pagination, bad signatures, expired tokens. Integration tests against the vendor sandbox or developer instance (Salesforce sandbox, ServiceNow PDI, Okta dev tenant). And contract tests that run daily and check the fields we rely on still exist with the same types. Before go-live I run a dry-run mode against production that reads but does not write, and compare counts.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you keep one customer from hurting others in a multi-tenant integration platform?</div>
  <div class="qa-answer">
    <p>Tenant id travels on every row, message, secret path, metric and log line, and the DB enforces it with row-level security or separate schemas. Each tenant gets its own rate limit and worker concurrency, so a big backfill or a misbehaving API only slows that tenant. Circuit breakers are per tenant connection: if Acme's Salesforce is down, we stop calling it and alert, while other tenants continue. Config is per tenant, so one customer's custom fields never leak into another's code path. Dashboards are sliced by tenant so I can see which one is unhealthy.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. Polling vs webhooks: which would you choose?</div>
  <div class="qa-answer">
    <p>Usually both. Webhooks give low latency and less load, but they can be lost, duplicated, reordered, or blocked by the customer's network. Polling with a cursor is simple, works through firewalls and gives you control, but it is slower and uses quota. So I use webhooks as the fast path and a reconcile poll as the safety net. If the customer cannot send webhooks at all, polling alone is fine with a sensible interval and incremental queries.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. A customer's SSO logins suddenly fail for everyone at 9 a.m. What do you check?</div>
  <div class="qa-answer">
    <p>First, the IdP signing certificate: they often expire yearly, and if the customer rotated it, our stored certificate no longer validates. Then clock skew on our servers, a changed issuer or entity id, a changed redirect or ACS URL, and recent deploys on our side. I check our logs for the exact validation error (signature, audience, expiry, nonce). To recover I use the break-glass admin, update the IdP metadata, and then add an alert that warns 30 days before certificate expiry and support for two certificates at once so rollovers are smooth.</p>
  </div>
</div>
` },

  ]
});
