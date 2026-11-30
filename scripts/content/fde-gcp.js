window.PREP_SITE.registerTopic({
  id: "fde-gcp",
  module: "fde-cloud",
  title: "Google Cloud (GCP) for FDEs",
  estimatedReadTime: "50 min",
  tags: ["fde","gcp","google-cloud","iam","service-accounts","workload-identity-federation","cloud-run","gke","pub-sub","cloud-sql","bigquery","vertex-ai","gemini","vpc-service-controls","private-service-connect"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Google Cloud is built around <strong>projects</strong>. Every resource lives in a project, projects sit in folders under an organization, and <strong>IAM policies inherit downward</strong>. Apps run as <strong>service accounts</strong>, not with keys. For GenAI the centre is <strong>Vertex AI</strong>: Gemini models, embeddings, RAG, agents and evaluation, all inside the customer's project. Cloud Run is the fast path to ship a container, and <strong>BigQuery</strong> is where the customer's data usually already lives.</p>
  <p class="interview-say-why"><span>Why it matters</span> A Google Cloud GenAI FDE takes a customer from "we want an agent" to a secure, running system in their own project. That means knowing IAM, networking guardrails (VPC Service Controls), Cloud Run and Vertex AI well enough to build fast and still pass the customer's security review.</p>
  <p class="interview-say-stop"><span>Stop here</span> "My hands-on cloud work is on AWS, so I learn GCP by mapping each service to its AWS twin, then studying where GCP is really different: projects, IAM inheritance, service accounts, global VPCs and VPC Service Controls. Happy to walk through deploying a FastAPI agent to Cloud Run that calls Gemini on Vertex AI."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Projects hold everything; IAM inherits; workloads run as service accounts.</strong> Organization → folders → projects → resources; roles granted to principals on a resource; Workload Identity Federation instead of keys; Cloud Run for containers; Vertex AI (Gemini, embeddings, RAG Engine, Agent Engine, Vertex AI Search) for GenAI; BigQuery for analytics; VPC Service Controls to stop data leaving.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Service map:</strong> Lambda ↔ Cloud Run functions, ECS/Fargate ↔ Cloud Run, EKS ↔ GKE, S3 ↔ Cloud Storage, SQS/SNS ↔ Pub/Sub, RDS ↔ Cloud SQL (AlloyDB for heavy Postgres), Secrets Manager ↔ Secret Manager, CloudWatch ↔ Cloud Logging + Cloud Monitoring, Redshift ↔ BigQuery, ECR ↔ Artifact Registry, Bedrock ↔ Vertex AI, SCPs ↔ Organization Policies.</li>
    <li><strong>Hierarchy:</strong> organization (tied to the company's domain) → folders (teams, environments) → projects (the unit of billing, APIs and quotas) → resources. A project has a name, a globally unique <em>project ID</em> and a <em>project number</em>.</li>
    <li><strong>IAM = principal + role + resource.</strong> Roles are basic (Owner/Editor/Viewer, avoid), predefined (<code>roles/run.invoker</code>, <code>roles/aiplatform.user</code>) or custom. Grants on a folder flow to every project below.</li>
    <li><strong>Service accounts</strong> are identities for code. Attach one to a Cloud Run service and Google client libraries pick it up through <em>Application Default Credentials</em>. Do not download JSON keys.</li>
    <li><strong>Workload Identity Federation</strong> lets GitHub Actions, AWS or Azure workloads swap their own token for short-lived Google credentials. No keys in CI.</li>
    <li><strong>APIs must be enabled</strong> per project (<code>gcloud services enable run.googleapis.com</code>). "API not enabled" is the most common first error.</li>
    <li><strong>Cloud Run:</strong> give it a container that listens on <code>$PORT</code>; you get HTTPS, autoscaling (to zero), revisions and traffic splitting. Build with Cloud Build, store images in Artifact Registry.</li>
    <li><strong>Vertex AI:</strong> Gemini via the Google Gen AI SDK, Model Garden for other models, embeddings, RAG Engine, Vertex AI Search, Agent Builder / Agent Engine for agents, Gen AI evaluation service. Product names change often: check current docs.</li>
    <li><strong>Networking:</strong> a VPC is <em>global</em> with regional subnets. Private Service Connect gives private IPs for Google APIs and services. <strong>VPC Service Controls</strong> draws a perimeter around projects so data in BigQuery or Cloud Storage cannot be copied out.</li>
    <li><strong>Cost:</strong> labels + budgets with alerts (alerts do not stop spend), scale to zero, watch always-on items (GKE nodes, Cloud SQL, AlloyDB, Vertex endpoints, Provisioned Throughput) and BigQuery bytes scanned.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Creating a service account key and pasting it into CI or an env var.</strong> Many customer organizations block key creation with an org policy, and security teams treat leaked keys as incidents. Fix: attach a service account to the workload, use Workload Identity Federation for GitHub Actions, grant the narrowest predefined role on the narrowest resource, and keep secrets in Secret Manager.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"My cloud background is AWS: I've used SQS and S3, and I moved the secrets for seven backend services into AWS Secrets Manager. On GCP I'd map the same ideas: Secret Manager for secrets, Pub/Sub for queues, Cloud Storage for files, and a service account attached to the workload instead of keys."</div>
  <div class="revision-say">"In a customer's Google Cloud org I'd first ask: which project do I deploy into, which roles do I get, is there a VPC Service Controls perimeter, and which org policies apply. Those four answers shape the whole design."</div>
  <div class="revision-say">"For a GenAI pilot on GCP my default is a FastAPI service on Cloud Run, calling Gemini on Vertex AI with its own service account, retrieval through RAG Engine or Vertex AI Search, data from BigQuery and Cloud Storage, and an evaluation set before anything goes live."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why an FDE needs Google Cloud</h3>
<ul>
  <li><strong>The role itself:</strong> a Google Cloud GenAI FDE works on Google Cloud by definition. The customer pays for Vertex AI and Gemini; your job is to make them succeed with it.</li>
  <li><strong>Data gravity:</strong> many retailers, media companies, telcos and digital natives keep their analytics in BigQuery. A GenAI app that can read BigQuery directly (and stay inside the same security perimeter) is much easier to approve than one that copies data out.</li>
  <li><strong>Committed spend:</strong> large customers have Google Cloud commitments. Building on their GCP draws down that commitment, which their finance team likes.</li>
  <li><strong>Security model:</strong> enterprises on GCP often use VPC Service Controls and strict organization policies. You must design for these from day one, or the pilot stalls at the security review.</li>
</ul>

<h3>What a Google Cloud GenAI FDE does</h3>
<p>Job posts change, so read the actual posting. In general, the work looks like this:</p>
<ul>
  <li><strong>Embed with a strategic customer</strong> for weeks or months. Understand their business problem, data and constraints.</li>
  <li><strong>Build</strong> GenAI solutions on Gemini and Vertex AI: RAG over company documents, agents that call the customer's APIs, data analysis over BigQuery, document processing, customer-service bots.</li>
  <li><strong>Take it to production</strong>: IAM, networking, CI/CD, monitoring, evaluation, cost. Not just a demo notebook.</li>
  <li><strong>Unblock</strong>: debug quota errors, org policy denials, VPC-SC violations, latency and quality issues.</li>
  <li><strong>Feed back to product</strong>: write up gaps and bugs so Google's product teams can fix them. Write reusable assets (templates, Terraform modules, reference architectures).</li>
</ul>

<h3>What the interview usually tests</h3>
<table>
  <thead><tr><th>Round type</th><th>What they look for</th><th>How to prepare</th></tr></thead>
  <tbody>
    <tr><td>Coding</td><td>Clean, working Python (sometimes other languages); data structures; clear thinking out loud</td><td><a href="#/topic/fde-python">Python for FDEs</a>, DSA basics</td></tr>
    <tr><td>GenAI system design</td><td>RAG or agent architecture on GCP; retrieval quality; evaluation; security; cost; latency</td><td>This page, <a href="#/topic/ai-rag">RAG</a>, <a href="#/topic/ai-agents-tools">Agents &amp; Tools</a>, <a href="#/topic/ai-evals">Evals</a></td></tr>
    <tr><td>Customer scenario / role-play</td><td>Discovery questions, scoping, handling pushback, explaining trade-offs to non-engineers</td><td><a href="#/topic/fde-case-interviews">FDE case interviews</a>, <a href="#/topic/fde-communication">Communication</a></td></tr>
    <tr><td>Cloud and deployment</td><td>IAM, service accounts, networking, Cloud Run/GKE, CI/CD, IaC</td><td>This page, <a href="#/topic/fde-terraform">Terraform</a>, <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a></td></tr>
    <tr><td>Behavioral ("Googleyness", leadership)</td><td>Ownership, ambiguity, collaboration, learning fast, customer focus</td><td><a href="#/topic/beh-stories">Behavioral stories</a></td></tr>
  </tbody>
</table>
<p>The exact loop is set by the recruiter. Ask them which rounds to expect and whether the coding round is general DSA or practical.</p>

<h3>AWS / Azure → GCP service map (memorise this)</h3>
<table>
  <thead><tr><th>Need</th><th>AWS</th><th>Azure</th><th>Google Cloud</th><th>Notes</th></tr></thead>
  <tbody>
    <tr><td>Identity &amp; permissions</td><td>IAM</td><td>Entra ID + RBAC</td><td>Cloud IAM (+ Cloud Identity / Workspace for people)</td><td>People come from Google Workspace or a federated IdP.</td></tr>
    <tr><td>Account boundary</td><td>Account</td><td>Subscription</td><td>Project</td><td>Projects are cheap; one per app per environment is normal.</td></tr>
    <tr><td>Guardrails</td><td>SCPs, AWS Config</td><td>Azure Policy</td><td>Organization Policy Service</td><td>Constraints like "no external IPs", "allowed regions".</td></tr>
    <tr><td>Functions</td><td>Lambda</td><td>Azure Functions</td><td>Cloud Run functions</td><td>Formerly Cloud Functions (2nd gen); now runs on Cloud Run. Check current docs.</td></tr>
    <tr><td>Serverless containers</td><td>ECS on Fargate, App Runner</td><td>Container Apps</td><td>Cloud Run (services and jobs)</td><td>Scale to zero, HTTPS URL, revisions.</td></tr>
    <tr><td>Managed Kubernetes</td><td>EKS</td><td>AKS</td><td>GKE (Autopilot or Standard)</td><td>Autopilot: Google manages nodes; pay per pod.</td></tr>
    <tr><td>Virtual machines</td><td>EC2</td><td>Virtual Machines</td><td>Compute Engine</td><td>Managed instance groups ≈ Auto Scaling Groups.</td></tr>
    <tr><td>Container registry</td><td>ECR</td><td>ACR</td><td>Artifact Registry</td><td>Container Registry (gcr.io) is retired; use Artifact Registry.</td></tr>
    <tr><td>Object storage</td><td>S3</td><td>Blob Storage</td><td>Cloud Storage (GCS)</td><td>Buckets; classes Standard, Nearline, Coldline, Archive.</td></tr>
    <tr><td>Queues / pub-sub</td><td>SQS, SNS</td><td>Service Bus, Storage Queues</td><td>Pub/Sub (Cloud Tasks for per-task HTTP dispatch)</td><td>Topic + subscriptions; at-least-once; dead-letter topics.</td></tr>
    <tr><td>Event routing</td><td>EventBridge</td><td>Event Grid</td><td>Eventarc</td><td>"Object finalized in bucket" → trigger Cloud Run.</td></tr>
    <tr><td>Scheduler</td><td>EventBridge Scheduler</td><td>Logic Apps / timer triggers</td><td>Cloud Scheduler</td><td>Cron that calls an HTTP endpoint or Pub/Sub.</td></tr>
    <tr><td>Workflow orchestration</td><td>Step Functions</td><td>Logic Apps / Durable Functions</td><td>Workflows</td><td>YAML steps calling APIs.</td></tr>
    <tr><td>Managed relational DB</td><td>RDS / Aurora</td><td>Azure Database for PostgreSQL / Azure SQL</td><td>Cloud SQL; AlloyDB for PostgreSQL</td><td>AlloyDB: Postgres-compatible, faster, built-in vector search.</td></tr>
    <tr><td>Global relational DB</td><td>Aurora DSQL / none</td><td>Cosmos DB (partly)</td><td>Spanner</td><td>Horizontally scaled, strongly consistent SQL.</td></tr>
    <tr><td>NoSQL</td><td>DynamoDB</td><td>Cosmos DB</td><td>Firestore, Bigtable</td><td>Firestore for apps; Bigtable for huge wide-column workloads.</td></tr>
    <tr><td>Secrets</td><td>Secrets Manager</td><td>Key Vault</td><td>Secret Manager</td><td>Versions, IAM per secret, mount into Cloud Run.</td></tr>
    <tr><td>Encryption keys</td><td>KMS</td><td>Key Vault keys</td><td>Cloud KMS</td><td>Customer-managed encryption keys (CMEK) are a common ask.</td></tr>
    <tr><td>Logs &amp; metrics</td><td>CloudWatch</td><td>Azure Monitor + App Insights</td><td>Cloud Logging + Cloud Monitoring (+ Cloud Trace)</td><td>Formerly "Stackdriver". Logs Explorer for search.</td></tr>
    <tr><td>Audit logs</td><td>CloudTrail</td><td>Activity Log</td><td>Cloud Audit Logs</td><td>Admin activity always on; data access logs opt-in.</td></tr>
    <tr><td>Data warehouse</td><td>Redshift</td><td>Synapse / Fabric</td><td>BigQuery</td><td>Serverless; pay per bytes scanned or for slots.</td></tr>
    <tr><td>Stream / batch processing</td><td>Kinesis, Glue, EMR</td><td>Event Hubs, Data Factory, HDInsight</td><td>Pub/Sub + Dataflow, Dataproc</td><td>Dataflow = managed Apache Beam.</td></tr>
    <tr><td>Private network</td><td>VPC (regional)</td><td>VNet (regional)</td><td>VPC (global, regional subnets)</td><td>One VPC can span regions.</td></tr>
    <tr><td>Private access to services</td><td>PrivateLink, VPC endpoints</td><td>Private Endpoint</td><td>Private Service Connect; Private Google Access</td><td>See Mechanics.</td></tr>
    <tr><td>Data exfiltration guard</td><td>VPC endpoint policies (partly)</td><td>Private endpoints + policies (partly)</td><td>VPC Service Controls</td><td>Unique to GCP; very common at regulated customers.</td></tr>
    <tr><td>Load balancer / CDN</td><td>ALB, CloudFront</td><td>App Gateway, Front Door</td><td>Cloud Load Balancing, Cloud CDN, Cloud Armor (WAF)</td><td>The external Application LB is global.</td></tr>
    <tr><td>API gateway</td><td>API Gateway</td><td>API Management</td><td>API Gateway, Apigee</td><td>Apigee is the enterprise option.</td></tr>
    <tr><td>DNS</td><td>Route 53</td><td>Azure DNS</td><td>Cloud DNS</td><td>Private zones too.</td></tr>
    <tr><td>Native IaC</td><td>CloudFormation / CDK</td><td>ARM / Bicep</td><td>Infrastructure Manager (runs Terraform)</td><td>Terraform is the de facto standard on GCP. Check current docs.</td></tr>
    <tr><td>LLM platform</td><td>Bedrock</td><td>Azure OpenAI / AI Foundry</td><td>Vertex AI (Gemini + Model Garden)</td><td>Third-party models (Claude, Llama, Mistral) are also available.</td></tr>
    <tr><td>Enterprise search for RAG</td><td>Kendra, OpenSearch</td><td>Azure AI Search</td><td>Vertex AI Search; Vertex AI Vector Search</td><td>Search = managed end to end; Vector Search = ANN index only.</td></tr>
  </tbody>
</table>
<p>For the AWS side, see <a href="#/topic/cloud-aws-foundations">AWS Foundations</a>, <a href="#/topic/cloud-s3">S3</a>, <a href="#/topic/cloud-sqs">SQS</a>, <a href="#/topic/cloud-rds">RDS</a> and <a href="#/topic/cloud-cloudwatch">CloudWatch</a>. For Azure, see <a href="#/topic/fde-azure">Azure for FDEs</a>. Firebase (which you may know from mobile work) is part of Google Cloud: a Firebase project <em>is</em> a GCP project (see <a href="#/topic/cloud-firebase">Firebase</a>).</p>

<h3>What is really different from AWS</h3>
<ul>
  <li><strong>Projects instead of accounts.</strong> Creating a project takes seconds and costs nothing. Teams create many.</li>
  <li><strong>IAM is resource-centric.</strong> You attach an <em>allow policy</em> (a list of bindings) to a resource. AWS attaches JSON policies mostly to principals.</li>
  <li><strong>Global VPC.</strong> Subnets are regional, but the network and its firewall rules are global.</li>
  <li><strong>APIs are off by default.</strong> Each service API must be enabled in each project.</li>
  <li><strong>VPC Service Controls</strong> has no exact AWS twin: it blocks Google API calls that cross a perimeter, even with valid credentials.</li>
  <li><strong>BigQuery is serverless</strong>: no cluster to size. You pay for data scanned (or slots), so query design is a cost topic.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The resource hierarchy</h3>
<div class="diagram">
<pre>
 Organization  "example.com"   (tied to the company's Google Workspace / Cloud Identity domain)
   │   ◄── Organization Policies + IAM set here flow down to everything
   │
   ├── Folder "prod"
   │     ├── Project "acme-genai-prod"     ◄── billing, enabled APIs, quotas, IAM boundary (≈ AWS account)
   │     │     ├── Cloud Run service  "assistant-api"
   │     │     ├── Service account    "assistant-api@acme-genai-prod.iam.gserviceaccount.com"
   │     │     ├── Secret Manager     "db-url"
   │     │     ├── Cloud SQL          "assistant-pg"
   │     │     └── Vertex AI          (Gemini calls, RAG corpus, Agent Engine)
   │     └── Project "acme-data-prod"      ◄── BigQuery datasets owned by the data team
   │
   ├── Folder "non-prod"
   │     └── Project "acme-genai-dev"
   │
   └── Folder "shared"
         └── Project "acme-net-host"      ◄── Shared VPC host project (network team owns it)

 Billing account ──► linked to many projects (pays for them)
</pre>
</div>
<p>Three rules make GCP predictable:</p>
<ol>
  <li><strong>IAM and org policies inherit downward.</strong> A role on a folder applies to every project in it. You cannot remove an inherited grant at a lower level with an allow policy (only deny policies can block it).</li>
  <li><strong>The project is the unit of everything.</strong> APIs, quotas, billing link, default service accounts and most IAM live at project level. One project per app per environment is a clean default.</li>
  <li><strong>Deleting a project deletes everything in it</strong> (after a 30-day recovery window). That makes pilot cleanup easy.</li>
</ol>

<h3>IAM in one picture</h3>
<div class="diagram">
<pre>
 allow policy on a RESOURCE  =  list of bindings
   binding  =  ROLE  +  MEMBERS  (+ optional condition)

   ROLE (set of permissions)          MEMBERS (principals)
   ──────────────────────────          ─────────────────────────────────────────
   roles/run.invoker                   user:priya@example.com
   roles/aiplatform.user               group:genai-devs@example.com
   roles/secretmanager.secretAccessor  serviceAccount:assistant-api@PROJECT.iam.gserviceaccount.com
   roles/bigquery.dataViewer           principalSet://iam.googleapis.com/.../attribute.repository/org/repo
   roles/cloudsql.client               domain:example.com

   attached at:  organization ─► folder ─► project ─► single resource (one bucket, one secret)
</pre>
</div>
<p>Ask for the <strong>narrowest predefined role on the narrowest resource</strong>. "Secret Accessor on one secret" is easy for security to approve. "Editor on the project" is not.</p>

<h3>Who is calling? Credentials in one picture</h3>
<div class="diagram">
<pre>
 Your code:  google.auth.default()  /  any Google client library
                     │  Application Default Credentials (ADC) looks in order:
                     ▼
   1. GOOGLE_APPLICATION_CREDENTIALS env var   (a key file or a WIF config file)
   2. gcloud auth application-default login     (your laptop)
   3. attached service account via metadata server   (Cloud Run, GKE, Compute Engine)
                     │
                     ▼
   short-lived OAuth access token ──► Vertex AI / BigQuery / Secret Manager / GCS

 Outside Google Cloud (GitHub Actions, AWS, Azure, on-prem):
   external OIDC/SAML token ──► Workload Identity Federation (pool + provider)
                            ──► STS federated token ──► (optional) impersonate service account
</pre>
</div>
<p>The same code works on your laptop and in production. This is GCP's version of Azure's <code>DefaultAzureCredential</code> or the AWS SDK credential chain.</p>

<h3>A GenAI request in a locked-down customer project</h3>
<div class="diagram">
<pre>
 Employee ─► Global external Application LB + Cloud Armor + IAP (Google sign-in)
               │
               ▼
          Cloud Run "assistant-api"  (ingress: internal + load balancer only)
               │ runs as service account assistant-api@...
               │ egress: Direct VPC egress into the customer's subnet
               ▼
 ┌──────────────── VPC Service Controls perimeter ───────────────────────────────┐
 │  Vertex AI (Gemini, embeddings, RAG Engine)   BigQuery (sales data)            │
 │  Cloud Storage (documents)                     Secret Manager                  │
 │  Cloud SQL / AlloyDB (private IP)                                              │
 └────────────────────────────────────────────────────────────────────────────────┘
   API calls from outside the perimeter (e.g. a personal laptop, another org) ─► DENIED
</pre>
</div>
<p>Inside the perimeter, the app can read BigQuery and send it to Gemini. A copy of that data to a bucket in another project outside the perimeter is blocked, even with valid credentials. That is why regulated customers love VPC-SC and why it surprises engineers.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"I'm Owner of the project, so I can do anything." Organization Policies (for example "no public Cloud Run services", "only these regions", "no service account keys") and VPC Service Controls still apply to Owners. Read the error: it names the constraint or gives a VPC-SC violation ID you can send to the platform team.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. gcloud basics</h3>
<pre><code class="language-bash">gcloud auth login                          # you, for gcloud commands
gcloud auth application-default login      # you, for code using client libraries (ADC)
gcloud config set project acme-genai-dev
gcloud config set run/region asia-south1   # Mumbai; asia-south2 = Delhi
gcloud projects list
gcloud services list --enabled
gcloud services enable run.googleapis.com aiplatform.googleapis.com secretmanager.googleapis.com</code></pre>
<ul>
  <li>Use <strong>named configurations</strong> (<code>gcloud config configurations create customer-a</code>) when you work across several customers. It stops you running a command in the wrong project.</li>
  <li><strong>Cloud Shell</strong> in the browser has <code>gcloud</code>, Docker and an editor ready, and is often allowed when your laptop is not.</li>
</ul>

<h3>2. IAM, roles and service accounts</h3>
<ul>
  <li><strong>Basic roles</strong> (Owner, Editor, Viewer) are very broad. Avoid them for workloads.</li>
  <li><strong>Predefined roles</strong> are per service: <code>roles/run.invoker</code>, <code>roles/run.developer</code>, <code>roles/aiplatform.user</code>, <code>roles/bigquery.dataViewer</code>, <code>roles/bigquery.jobUser</code>, <code>roles/storage.objectViewer</code>, <code>roles/secretmanager.secretAccessor</code>, <code>roles/cloudsql.client</code>.</li>
  <li><strong>Custom roles</strong> when no predefined role is narrow enough.</li>
  <li><strong>IAM Conditions</strong> add rules to a binding, for example "only until 31 March" or "only secrets whose name starts with <code>assistant-</code>". Great for temporary FDE access.</li>
  <li><strong>Deny policies</strong> can block permissions even if a role grants them. Rare, but they explain "I have the role and still get 403".</li>
</ul>
<pre><code class="language-bash"># create a dedicated service account for the app
gcloud iam service-accounts create assistant-api --display-name="Assistant API runtime"
SA=assistant-api@acme-genai-dev.iam.gserviceaccount.com

# project-level role (Vertex AI calls are project-scoped)
gcloud projects add-iam-policy-binding acme-genai-dev \
  --member="serviceAccount:$SA" --role="roles/aiplatform.user"

# resource-level role: only this one secret
gcloud secrets add-iam-policy-binding db-url \
  --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"

# BigQuery: read one dataset + permission to run query jobs in this project
bq add-iam-policy-binding --member="serviceAccount:$SA" \
  --role="roles/bigquery.dataViewer" acme-data-prod:sales
gcloud projects add-iam-policy-binding acme-genai-dev \
  --member="serviceAccount:$SA" --role="roles/bigquery.jobUser"</code></pre>
<p>Service account facts that come up in interviews:</p>
<ul>
  <li>A service account is both an <strong>identity</strong> (it calls APIs) and a <strong>resource</strong> (others need <code>roles/iam.serviceAccountUser</code> on it to attach it to a Cloud Run service, and <code>roles/iam.serviceAccountTokenCreator</code> to impersonate it).</li>
  <li><strong>Default service accounts</strong> (like the Compute Engine default) were historically granted Editor on the project. Do not let your app run as them. Always pass <code>--service-account</code>.</li>
  <li><strong>Impersonation</strong> lets you act as a service account without a key: <code>gcloud ... --impersonate-service-account=$SA</code>. Useful to test exactly what the app can do.</li>
  <li><strong>Keys</strong> are long-lived JSON files. Many orgs enforce <code>iam.disableServiceAccountKeyCreation</code>. Treat keys as a last resort.</li>
  <li><strong>Google-managed service agents</strong> (like the Cloud Run or Vertex AI service agent) are created by Google and act on your behalf, for example to pull images. If you see their address in an error, they are missing a role, not your app.</li>
</ul>

<h3>3. Workload Identity Federation</h3>
<p>Problem: GitHub Actions (or an app in AWS, or an on-prem server) needs to call Google Cloud. Old answer: a service account key in a CI secret. New answer: federation.</p>
<ol>
  <li>Create a <strong>workload identity pool</strong> (a container for external identities).</li>
  <li>Add a <strong>provider</strong> to it: OIDC (GitHub, GitLab, Kubernetes), AWS, or SAML. Map attributes from the external token (for GitHub: <code>repository</code>, <code>ref</code>) and add an <strong>attribute condition</strong> so only your repo can use it.</li>
  <li>Grant access: either give roles directly to the federated principal (<code>principalSet://...</code>), or let it impersonate a service account by granting <code>roles/iam.workloadIdentityUser</code> on that service account.</li>
  <li>In the workflow, <code>google-github-actions/auth</code> swaps GitHub's OIDC token for short-lived Google credentials.</li>
</ol>
<pre><code class="language-bash">PROJECT_ID=acme-genai-dev
PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')

gcloud iam workload-identity-pools create github --location=global --display-name="GitHub"
gcloud iam workload-identity-pools providers create-oidc my-repo \
  --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository=='acme/assistant-api'"

# let that repo impersonate the deployer service account
gcloud iam service-accounts add-iam-policy-binding deployer@$PROJECT_ID.iam.gserviceaccount.com \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/github/attribute.repository/acme/assistant-api"</code></pre>
<p>Inside GKE, <strong>Workload Identity Federation for GKE</strong> does the same for Kubernetes service accounts, so pods get Google credentials without keys. Same principle as AWS IRSA or Azure workload identity.</p>

<h3>4. Cloud Run</h3>
<ul>
  <li><strong>Services</strong> handle HTTP requests (including streaming responses, WebSockets and gRPC). <strong>Jobs</strong> run to completion (batch, migrations, ingestion). <strong>Cloud Run functions</strong> are source-deployed functions on the same platform.</li>
  <li><strong>Container contract:</strong> listen on <code>0.0.0.0:$PORT</code> (default 8080), be stateless, start fast. Local disk is in-memory and lost on restart.</li>
  <li><strong>Concurrency:</strong> one instance handles many requests at once (default 80, max 1000). This is different from Lambda's one-request-per-instance. Good for I/O-heavy LLM calls.</li>
  <li><strong>Scaling:</strong> <code>--min-instances</code> (0 = scale to zero, cold starts) and <code>--max-instances</code> (protect your database and your Gemini quota).</li>
  <li><strong>Timeouts:</strong> request timeout up to 60 minutes for services. Long agent runs often fit; very long work belongs in a Cloud Run job or a queue.</li>
  <li><strong>Revisions and traffic:</strong> every deploy creates an immutable revision. Split traffic by percent or by tag for canaries; roll back by moving traffic.</li>
  <li><strong>Auth:</strong> by default a service requires an identity token and <code>roles/run.invoker</code>. <code>--allow-unauthenticated</code> grants invoker to <code>allUsers</code>, which an org policy (domain restricted sharing) often blocks. Use IAP or a load balancer for staff-facing apps.</li>
  <li><strong>Ingress settings:</strong> <code>all</code>, <code>internal</code>, or <code>internal-and-cloud-load-balancing</code>.</li>
  <li><strong>Egress into a VPC:</strong> Direct VPC egress (newer, recommended) or a Serverless VPC Access connector. Needed to reach private IPs (Cloud SQL private IP, on-prem over VPN).</li>
  <li><strong>Secrets:</strong> mount Secret Manager secrets as env vars or files with <code>--set-secrets</code>.</li>
  <li><strong>Cloud SQL:</strong> <code>--add-cloudsql-instances PROJECT:REGION:INSTANCE</code> gives a Unix socket at <code>/cloudsql/PROJECT:REGION:INSTANCE</code>, using the built-in Cloud SQL Auth Proxy.</li>
</ul>
<p>See <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a> for container basics and <a href="#/topic/fde-fastapi">FastAPI</a> for the app itself.</p>

<h3>5. GKE in brief</h3>
<ul>
  <li><strong>Autopilot:</strong> Google runs the nodes; you pay per pod resource request. Good default.</li>
  <li><strong>Standard:</strong> you manage node pools. Needed for special hardware setups or full control.</li>
  <li>Choose GKE when the customer already runs Kubernetes, needs GPUs for self-hosted models, or has many services with sidecars. Otherwise Cloud Run is less work.</li>
</ul>

<h3>6. Storage, messaging and databases</h3>
<ul>
  <li><strong>Cloud Storage:</strong> bucket names are global. Use <em>uniform bucket-level access</em> (IAM only, no object ACLs). Signed URLs ≈ S3 presigned URLs. CLI: <code>gcloud storage cp ./docs gs://acme-docs --recursive</code>.</li>
  <li><strong>Pub/Sub:</strong> publishers send to a <em>topic</em>; each <em>subscription</em> gets every message. Pull or push (push can call a Cloud Run URL with an OIDC token). At-least-once delivery, so make consumers idempotent. Ack deadline ≈ SQS visibility timeout. Dead-letter topic after N attempts. Ordering keys for per-key order. More in <a href="#/topic/be-queues">Queues</a>.</li>
  <li><strong>Cloud Tasks:</strong> when you want "call this URL later, with retries and rate limits" for individual tasks.</li>
  <li><strong>Cloud SQL:</strong> managed PostgreSQL, MySQL and SQL Server. Public IP with authorized networks, or private IP via Private Service Access. Connect with the Cloud SQL Auth Proxy or language connectors, and optionally IAM database authentication (no password). <code>pgvector</code> is supported.</li>
  <li><strong>AlloyDB for PostgreSQL:</strong> Postgres-compatible, higher performance, columnar engine for analytics, and built-in vector search (ScaNN index). Pick it for heavy Postgres or vector workloads; Cloud SQL for ordinary apps.</li>
  <li><strong>Firestore / Bigtable / Spanner:</strong> document DB, wide-column at huge scale, globally consistent SQL.</li>
</ul>

<h3>7. Secret Manager</h3>
<pre><code class="language-bash">gcloud secrets create db-url --replication-policy=automatic
printf 'postgresql://app:PASS@/appdb?host=/cloudsql/acme-genai-dev:asia-south1:assistant-pg' \
  | gcloud secrets versions add db-url --data-file=-
gcloud secrets versions access latest --secret=db-url     # needs secretAccessor</code></pre>
<ul>
  <li>Secrets have <strong>versions</strong>. Pin a version number in prod for repeatable deploys, or use <code>latest</code> with care (a new version is only picked up on new instances, or at each access when mounted as a file).</li>
  <li>Grant <code>roles/secretmanager.secretAccessor</code> on <em>each secret</em>, not the whole project.</li>
  <li>Replication can be automatic or user-managed (pick regions for data residency).</li>
</ul>

<h3>8. Observability</h3>
<ul>
  <li><strong>Cloud Logging:</strong> anything a Cloud Run container writes to stdout or stderr is captured. Write <strong>JSON lines</strong> with a <code>severity</code> field and they become structured, filterable logs.</li>
  <li><strong>Logs Explorer</strong> query example: <code>resource.type="cloud_run_revision" AND resource.labels.service_name="assistant-api" AND severity&gt;=ERROR</code>.</li>
  <li><strong>Log sinks</strong> route logs to BigQuery, Cloud Storage or Pub/Sub. Exclusion filters cut cost.</li>
  <li><strong>Cloud Monitoring:</strong> built-in metrics (request count, latency, instance count), uptime checks, alerting policies, dashboards. <strong>Cloud Trace</strong> for distributed traces (OpenTelemetry works).</li>
  <li><strong>Error Reporting</strong> groups stack traces automatically.</li>
</ul>
<pre><code class="language-python">import json, sys

def log(severity: str, message: str, **fields):
    # one JSON object per line -&gt; structured entry in Cloud Logging
    print(json.dumps({"severity": severity, "message": message, **fields}), file=sys.stdout, flush=True)

log("INFO", "rag_query", latency_ms=812, chunks=6, model="gemini-2.5-flash")</code></pre>
<p>More on logs, metrics and traces in <a href="#/topic/be-observability">Observability</a>.</p>

<h3>9. Vertex AI: the GenAI platform</h3>
<p>Product names in this area change often. The ideas below are stable; check current docs for exact names and model versions.</p>
<table>
  <thead><tr><th>Piece</th><th>What it does</th><th>When you use it</th></tr></thead>
  <tbody>
    <tr><td>Gemini models</td><td>Google's multimodal LLMs (text, images, audio, video, PDFs in one call). Pro = strongest, Flash = fast and cheap, Flash-Lite = cheapest.</td><td>Default model for most customer work on GCP.</td></tr>
    <tr><td>Google Gen AI SDK</td><td>One SDK (<code>google-genai</code>) for Gemini on Vertex AI or the Gemini Developer API.</td><td>All new code. Older <code>vertexai.generative_models</code> code is being phased out (check current docs).</td></tr>
    <tr><td>Model Garden</td><td>Catalogue of Google, partner (for example Anthropic Claude) and open models (Llama, Gemma, Mistral). Some are API calls, some you deploy to an endpoint.</td><td>Customer wants a non-Gemini model, or an open model in their project.</td></tr>
    <tr><td>Embeddings</td><td>Text and multimodal embedding models (for example <code>gemini-embedding-001</code>, <code>text-embedding-005</code>; check current docs).</td><td>Vector search, clustering, dedup.</td></tr>
    <tr><td>Vertex AI Vector Search</td><td>Managed approximate nearest neighbour index at large scale.</td><td>You run your own RAG pipeline and need a big, fast vector index.</td></tr>
    <tr><td>Vertex AI RAG Engine</td><td>Managed RAG: create a corpus, import files from GCS or Drive, it chunks, embeds, indexes and retrieves. Can plug into Gemini as a retrieval tool.</td><td>Fast RAG pilot with less custom code.</td></tr>
    <tr><td>Vertex AI Search</td><td>Google-quality search over websites, documents and structured data; returns results, snippets and grounded answers. Part of Agent Builder / "AI Applications" (check current docs).</td><td>Enterprise document search, customer wants Google search quality without tuning a pipeline.</td></tr>
    <tr><td>Grounding</td><td>Ground Gemini answers in Google Search, Vertex AI Search or your own data, with citations.</td><td>Reduce hallucinations; answers must cite sources.</td></tr>
    <tr><td>Agent Builder, Agent Development Kit (ADK), Vertex AI Agent Engine</td><td>Build agents in code (ADK, LangGraph, LangChain and others) and deploy them to Agent Engine, a managed runtime with sessions, memory and scaling. Formerly "Reasoning Engine" (check current docs).</td><td>Multi-step agents that call tools and the customer's APIs.</td></tr>
    <tr><td>Gen AI evaluation service</td><td>Computes metrics (groundedness, fluency, safety, custom rubrics, model-based pairwise comparisons) over a dataset.</td><td>Compare prompts, models or RAG settings before go-live. See <a href="#/topic/ai-evals">Evals</a>.</td></tr>
    <tr><td>Tuning</td><td>Supervised fine-tuning of Gemini on your examples.</td><td>Only after prompting + RAG are not enough.</td></tr>
    <tr><td>Provisioned Throughput</td><td>Reserved capacity for a model; predictable latency, fixed cost.</td><td>Production at steady high volume.</td></tr>
  </tbody>
</table>
<p>Calling Gemini on Vertex AI with the Google Gen AI SDK (credentials come from ADC, so no API key):</p>
<pre><code class="language-python">from google import genai
from google.genai import types

client = genai.Client(vertexai=True, project="acme-genai-dev", location="asia-south1")

resp = client.models.generate_content(
    model="gemini-2.5-flash",                       # check current model names and regions
    contents="Summarise clause 4.2 of the attached contract in 3 bullets.",
    config=types.GenerateContentConfig(temperature=0.2, max_output_tokens=512),
)
print(resp.text)
print(resp.usage_metadata)   # prompt / output token counts, for cost tracking

emb = client.models.embed_content(model="gemini-embedding-001", contents=["refund policy"])
print(len(emb.embeddings[0].values))</code></pre>
<ul>
  <li><strong>Location matters.</strong> A model may be in some regions only, or available through the <code>global</code> endpoint. Data residency rules may forbid <code>global</code>. Check before promising.</li>
  <li><strong>Quota</strong> is per project, per region, per model. Expect HTTP 429 <code>RESOURCE_EXHAUSTED</code> under load; retry with exponential backoff and jitter, cap <code>--max-instances</code>, and request a quota increase early.</li>
  <li><strong>Safety settings</strong> can block a response; check the finish reason and handle it in the UI.</li>
  <li><strong>Structured output:</strong> set a response schema (JSON) so the model returns parseable data. Useful for extraction and tool calling.</li>
  <li><strong>Data governance:</strong> Google states customer prompts and outputs on Vertex AI are not used to train its models. Point security teams to the official data governance page rather than paraphrasing.</li>
  <li><strong>IAM:</strong> <code>roles/aiplatform.user</code> on the project lets the service account call models.</li>
</ul>
<p>See <a href="#/topic/ai-llm-integration">LLM Integration</a>, <a href="#/topic/ai-vector-search">Vector Search</a> and <a href="#/topic/ai-rag">RAG</a> for the provider-neutral basics.</p>

<h3>10. BigQuery and BigQuery ML</h3>
<ul>
  <li><strong>Structure:</strong> project → dataset (has a location, like <code>asia-south1</code> or <code>US</code>) → tables and views. Query across projects with <code>project.dataset.table</code>.</li>
  <li><strong>Serverless:</strong> no cluster. On-demand pricing charges per TiB scanned; capacity pricing (editions) charges for slots. Check current prices.</li>
  <li><strong>Cost control:</strong> select only needed columns (it is columnar, <code>SELECT *</code> scans everything), <strong>partition</strong> by date, <strong>cluster</strong> by common filter columns, use <code>--dry_run</code> to see bytes before running, and set <code>maximum_bytes_billed</code>.</li>
  <li><strong>IAM split:</strong> <code>bigquery.dataViewer</code> to read data, <code>bigquery.jobUser</code> to run queries in a project. Jobs are billed to the project that runs them.</li>
  <li><strong>BigQuery ML:</strong> train and run models with SQL (<code>CREATE MODEL</code>, <code>ML.PREDICT</code>). Also <em>remote models</em> that call Vertex AI, so analysts can call Gemini or create embeddings from SQL (<code>ML.GENERATE_TEXT</code>, <code>ML.GENERATE_EMBEDDING</code>, newer <code>AI.*</code> functions; check current docs). <code>VECTOR_SEARCH</code> runs similarity search inside BigQuery.</li>
</ul>
<pre><code class="language-sql">-- 1. classic BigQuery ML: churn model in SQL
CREATE OR REPLACE MODEL analytics.churn_model
OPTIONS (model_type = 'logistic_reg', input_label_cols = ['churned']) AS
SELECT tenure_months, plan, monthly_spend, support_tickets, churned
FROM analytics.customers
WHERE signup_date &lt; '2026-01-01';

SELECT customer_id, predicted_churned_probs
FROM ML.PREDICT(MODEL analytics.churn_model,
                (SELECT * FROM analytics.customers WHERE signup_date &gt;= '2026-01-01'));

-- 2. remote model: call Gemini from SQL to classify support tickets
CREATE OR REPLACE MODEL analytics.gemini
  REMOTE WITH CONNECTION \`acme-data-prod.asia-south1.vertex-conn\`
  OPTIONS (endpoint = 'gemini-2.5-flash');

SELECT ticket_id, ml_generate_text_llm_result AS category
FROM ML.GENERATE_TEXT(
  MODEL analytics.gemini,
  (SELECT ticket_id,
          CONCAT('Classify as billing, bug or other: ', body) AS prompt
   FROM support.tickets WHERE created_at &gt; '2026-11-01'),
  STRUCT(0.0 AS temperature, TRUE AS flatten_json_output));</code></pre>
<p>The remote model needs a BigQuery <em>connection</em> resource whose service account has <code>roles/aiplatform.user</code>. More SQL practice in <a href="#/topic/fde-sql">SQL for FDEs</a>; warehouse design in <a href="#/topic/fde-warehouses">Warehouses</a>.</p>

<h3>11. Networking</h3>
<ul>
  <li><strong>VPC:</strong> global; subnets are regional; firewall rules apply to the VPC and target instances by network tags or service accounts. Default VPC exists in new projects but enterprises delete it.</li>
  <li><strong>Shared VPC:</strong> a <em>host project</em> (owned by the network team) shares subnets with <em>service projects</em> (your app). Very common in enterprises; you ask for a subnet, you do not create the VPC.</li>
  <li><strong>Cloud NAT:</strong> outbound internet for private resources. Often the only path to external APIs, and the customer may restrict it.</li>
  <li><strong>Private Google Access:</strong> lets VMs without public IPs reach Google APIs.</li>
  <li><strong>Private Service Access:</strong> a VPC peering used by Cloud SQL, AlloyDB and some others to give them private IPs in your network.</li>
  <li><strong>Private Service Connect (PSC):</strong> creates an endpoint (a private IP in your VPC) that maps to Google APIs, to a Google managed service, or to a service published by another organization. Like AWS PrivateLink. It is also how a SaaS vendor (you) can expose your service privately to a customer's VPC.</li>
  <li><strong>VPC Service Controls (VPC-SC):</strong> a <em>service perimeter</em> around a set of projects and services (BigQuery, Cloud Storage, Vertex AI and more). Calls from outside the perimeter are denied; data cannot be copied to projects outside it. <em>Access levels</em> (IP ranges, device policy) and <em>ingress/egress rules</em> make controlled exceptions. Always test new rules in <strong>dry-run mode</strong> first.</li>
</ul>
<table>
  <thead><tr><th>Question</th><th>Tool</th></tr></thead>
  <tbody>
    <tr><td>How does my Cloud Run service reach a private Cloud SQL IP?</td><td>Direct VPC egress (or connector) + Private Service Access</td></tr>
    <tr><td>How do I call Vertex AI without touching the public internet?</td><td>Private Service Connect endpoint for Google APIs (or Private Google Access)</td></tr>
    <tr><td>How do I stop someone with valid credentials copying BigQuery data out?</td><td>VPC Service Controls perimeter</td></tr>
    <tr><td>How do I expose my product privately to a customer's VPC?</td><td>Publish a PSC service; customer creates a PSC endpoint</td></tr>
    <tr><td>How do staff sign in to an internal web app?</td><td>External Application LB + Identity-Aware Proxy (IAP)</td></tr>
  </tbody>
</table>
<p>General networking background is in <a href="#/topic/linux-networking-sysadmin">Linux Networking</a>.</p>

<h3>12. Organization policies you will hit</h3>
<table>
  <thead><tr><th>Constraint (examples)</th><th>Effect on you</th></tr></thead>
  <tbody>
    <tr><td><code>iam.allowedPolicyMemberDomains</code> (domain restricted sharing)</td><td><code>--allow-unauthenticated</code> fails, because <code>allUsers</code> is not in the customer's domain.</td></tr>
    <tr><td><code>iam.disableServiceAccountKeyCreation</code></td><td>No JSON keys. Use attached service accounts and Workload Identity Federation.</td></tr>
    <tr><td><code>gcp.resourceLocations</code></td><td>Only approved regions. A model only in <code>us-central1</code> may be unusable.</td></tr>
    <tr><td><code>compute.vmExternalIpAccess</code></td><td>VMs cannot have public IPs.</td></tr>
    <tr><td><code>run.allowedIngress</code></td><td>Cloud Run services must use internal or load-balancer ingress.</td></tr>
    <tr><td><code>gcp.restrictNonCmekServices</code></td><td>Resources must use customer-managed encryption keys (CMEK).</td></tr>
  </tbody>
</table>

<h3>13. Cost basics</h3>
<ul>
  <li><strong>Billing account</strong> pays for linked projects. <strong>Budgets and alerts</strong> notify at thresholds; they do <em>not</em> stop spending unless you wire an alert to automation.</li>
  <li><strong>Labels</strong> (<code>env</code>, <code>owner</code>, <code>app</code>, <code>cost-center</code>) on resources, and <strong>billing export to BigQuery</strong> for real cost analysis.</li>
  <li><strong>Pay-per-use:</strong> Cloud Run (request-based billing; min instances 0), Cloud Run functions, Gemini per token, BigQuery on-demand.</li>
  <li><strong>Always-on costs</strong> to watch: Cloud SQL and AlloyDB instances, GKE nodes, Vertex AI online prediction endpoints (deployed open models), Vector Search index endpoints, Provisioned Throughput, Cloud NAT, load balancers, and Cloud Logging ingestion above the free allotment.</li>
  <li><strong>Discounts:</strong> sustained use discounts (automatic, Compute Engine), committed use discounts (1 or 3 years). Finance decides commitments, not the FDE.</li>
  <li><strong>GenAI cost levers:</strong> pick Flash over Pro where quality allows, context caching for repeated long prompts, batch prediction for offline jobs (cheaper), trim retrieved context, cap output tokens. Log token counts per request.</li>
  <li>Use the <strong>pricing calculator</strong> and show the customer a monthly estimate before creating anything big.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1: Deploy a FastAPI container to Cloud Run, step by step</h3>
<p>Goal: a FastAPI service (see <a href="#/topic/fde-fastapi">FastAPI</a>) that calls Gemini on Vertex AI, packaged as a container, built by Cloud Build, stored in Artifact Registry, running on Cloud Run with its own service account and a secret from Secret Manager. All with <code>gcloud</code> so it can go into a script or pipeline.</p>

<h4>The app</h4>
<pre><code class="language-python"># main.py
import os
from fastapi import FastAPI
from pydantic import BaseModel
from google import genai

app = FastAPI()
client = genai.Client(
    vertexai=True,
    project=os.environ["GOOGLE_CLOUD_PROJECT"],
    location=os.environ.get("VERTEX_LOCATION", "asia-south1"),
)
MODEL = os.environ.get("MODEL", "gemini-2.5-flash")

class Ask(BaseModel):
    question: str

@app.get("/healthz")
def healthz():
    return {"ok": True}

@app.post("/ask")
def ask(body: Ask):
    resp = client.models.generate_content(model=MODEL, contents=body.question)
    return {"answer": resp.text}</code></pre>
<pre><code class="language-dockerfile"># Dockerfile
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
# Cloud Run sets PORT (default 8080); listen on all interfaces
CMD exec uvicorn main:app --host 0.0.0.0 --port \${PORT:-8080}</code></pre>
<p><code>requirements.txt</code>: <code>fastapi</code>, <code>uvicorn[standard]</code>, <code>google-genai</code> (pin versions).</p>

<h4>Step 0: pick the project and enable APIs</h4>
<pre><code class="language-bash">PROJECT_ID=acme-genai-dev
REGION=asia-south1
gcloud config set project $PROJECT_ID
gcloud services enable run.googleapis.com artifactregistry.googleapis.com \
  cloudbuild.googleapis.com secretmanager.googleapis.com aiplatform.googleapis.com</code></pre>
<p>In a customer org you may not have <code>serviceusage.services.enable</code>. Send the API list to the platform team in advance.</p>

<h4>Step 1: an Artifact Registry repository</h4>
<pre><code class="language-bash">gcloud artifacts repositories create apps --repository-format=docker \
  --location=$REGION --description="App images"
IMAGE=$REGION-docker.pkg.dev/$PROJECT_ID/apps/assistant-api</code></pre>

<h4>Step 2: build the image with Cloud Build</h4>
<pre><code class="language-bash">gcloud builds submit --tag $IMAGE:1.0.0 .</code></pre>
<p>Cloud Build uploads the folder, builds on linux/amd64 in Google Cloud and pushes the image. No local Docker needed, and no "built on an Apple Silicon Mac, crashes with exec format error" problem. For multi-step builds (tests, then build, then deploy) use a <code>cloudbuild.yaml</code> (below).</p>

<h4>Step 3: a runtime service account with only what it needs</h4>
<pre><code class="language-bash">gcloud iam service-accounts create assistant-api --display-name="Assistant API runtime"
SA=assistant-api@$PROJECT_ID.iam.gserviceaccount.com

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:$SA" --role="roles/aiplatform.user"</code></pre>

<h4>Step 4: a secret, readable only by that service account</h4>
<pre><code class="language-bash">printf 'sk-partner-api-key-value' | gcloud secrets create partner-api-key --data-file=-
gcloud secrets add-iam-policy-binding partner-api-key \
  --member="serviceAccount:$SA" --role="roles/secretmanager.secretAccessor"</code></pre>

<h4>Step 5: deploy to Cloud Run</h4>
<pre><code class="language-bash">gcloud run deploy assistant-api \
  --image=$IMAGE:1.0.0 \
  --region=$REGION \
  --service-account=$SA \
  --no-allow-unauthenticated \
  --set-env-vars=GOOGLE_CLOUD_PROJECT=$PROJECT_ID,VERTEX_LOCATION=$REGION,MODEL=gemini-2.5-flash \
  --set-secrets=PARTNER_API_KEY=partner-api-key:latest \
  --cpu=1 --memory=1Gi \
  --concurrency=40 \
  --min-instances=0 --max-instances=10 \
  --timeout=300 \
  --labels=app=assistant,env=dev,owner=fde

URL=$(gcloud run services describe assistant-api --region=$REGION --format='value(status.url)')</code></pre>
<p>What each part does:</p>
<ul>
  <li><code>--service-account</code>: the app runs as this identity. The Gen AI SDK picks it up through ADC. No key anywhere.</li>
  <li><code>--no-allow-unauthenticated</code>: callers need an identity token and <code>roles/run.invoker</code>. Safe default, and it does not fight the domain restricted sharing org policy.</li>
  <li><code>--set-secrets</code>: Cloud Run reads the secret with the service account and exposes it as an env var. Your deploy config never contains the value.</li>
  <li><code>--concurrency=40</code>: LLM calls are slow I/O, so one instance can serve many at once. Tune with a load test.</li>
  <li><code>--max-instances=10</code>: protects your Gemini quota and any database behind the app.</li>
  <li><code>--min-instances=0</code>: cheap for dev, cold starts on first request. Use 1 or more in production.</li>
</ul>

<h4>Step 6: call it</h4>
<pre><code class="language-bash">curl -s -X POST "$URL/ask" \
  -H "Authorization: Bearer $(gcloud auth print-identity-token)" \
  -H "Content-Type: application/json" \
  -d '{"question":"What is Cloud Run in one sentence?"}'

gcloud run services logs read assistant-api --region=$REGION --limit=50</code></pre>
<p>Your user needs <code>roles/run.invoker</code> on the service (Owners have it). Service-to-service callers fetch an ID token for the service URL as the audience.</p>

<h4>Step 7: a new version with a canary</h4>
<pre><code class="language-bash">gcloud builds submit --tag $IMAGE:1.0.1 .
# deploy without sending traffic; give the new revision a tag URL for testing
gcloud run deploy assistant-api --image=$IMAGE:1.0.1 --region=$REGION \
  --no-traffic --tag=canary
# send 10% of traffic to the tagged revision
gcloud run services update-traffic assistant-api --region=$REGION --to-tags=canary=10
# all good: move everything to the latest revision
gcloud run services update-traffic assistant-api --region=$REGION --to-latest
# rollback: route 100% to a known-good revision
gcloud run services update-traffic assistant-api --region=$REGION \
  --to-revisions=assistant-api-00001-abc=100</code></pre>

<h4>Step 8: the pipeline in cloudbuild.yaml</h4>
<pre><code class="language-yaml">steps:
  - name: python:3.12-slim
    entrypoint: bash
    args: ["-c", "pip install -r requirements.txt pytest &amp;&amp; pytest -q"]
  - name: gcr.io/cloud-builders/docker
    args: ["build", "-t", "$_IMAGE:$SHORT_SHA", "."]
  - name: gcr.io/cloud-builders/docker
    args: ["push", "$_IMAGE:$SHORT_SHA"]
  - name: gcr.io/google.com/cloudsdktool/cloud-sdk
    entrypoint: gcloud
    args: ["run", "deploy", "assistant-api", "--image", "$_IMAGE:$SHORT_SHA",
           "--region", "asia-south1", "--service-account", "$_RUNTIME_SA"]
substitutions:
  _IMAGE: asia-south1-docker.pkg.dev/acme-genai-dev/apps/assistant-api
  _RUNTIME_SA: assistant-api@acme-genai-dev.iam.gserviceaccount.com
images: ["$_IMAGE:$SHORT_SHA"]</code></pre>
<p>Run it with a Cloud Build trigger on pushes to <code>main</code>. The Cloud Build service account needs <code>roles/run.developer</code> plus <code>roles/iam.serviceAccountUser</code> on the runtime service account (to "act as" it).</p>

<h4>Step 8 (alternative): GitHub Actions with Workload Identity Federation</h4>
<pre><code class="language-yaml">permissions:
  id-token: write        # lets the job request a GitHub OIDC token
  contents: read
steps:
  - uses: actions/checkout@v4
  - uses: google-github-actions/auth@v2
    with:
      workload_identity_provider: projects/123456789/locations/global/workloadIdentityPools/github/providers/my-repo
      service_account: deployer@acme-genai-dev.iam.gserviceaccount.com
  - uses: google-github-actions/setup-gcloud@v2
  - run: |
      gcloud builds submit --tag asia-south1-docker.pkg.dev/acme-genai-dev/apps/assistant-api:\${{ github.sha }} .
      gcloud run deploy assistant-api --region asia-south1 \
        --image asia-south1-docker.pkg.dev/acme-genai-dev/apps/assistant-api:\${{ github.sha }}</code></pre>
<p>No JSON key in GitHub secrets. The provider path and service account email are identifiers, not secrets. More on pipelines in <a href="#/topic/cloud-cicd">CI/CD</a>. To manage all of this as code, see <a href="#/topic/fde-terraform">Terraform</a>.</p>

<h3>Example 2: RAG over company documents on GCP</h3>
<div class="diagram">
<pre>
 Cloud Storage "gs://acme-policies"  (PDF, DOCX, HTML)
        │  Eventarc: object finalized ─► Cloud Run job "ingest"
        ▼
 Option A: Vertex AI RAG Engine corpus  (managed chunk + embed + index)
 Option B: own pipeline: parse ─► chunk ─► embed (gemini-embedding) ─► AlloyDB pgvector / Vector Search
 Option C: Vertex AI Search data store  (managed search + grounded answers)
        ▲
        │ retrieve top-k with metadata filter (department, access group)
 Cloud Run "assistant-api" (service account) ─► Gemini (grounded prompt) ─► answer + citations
        ▲
 Employee via load balancer + IAP (Google / SSO sign-in) → identity → allowed groups
</pre>
</div>
<ul>
  <li><strong>Pick the option by control vs speed.</strong> Vertex AI Search: fastest, best out-of-box quality, least control. RAG Engine: managed but more configurable (chunk size, embedding model, vector DB choice). Own pipeline: full control over parsing, chunking, hybrid search and permissions, but more code to own.</li>
  <li><strong>Permissions:</strong> store allowed groups per chunk and filter at query time, so users only retrieve what they may see.</li>
  <li><strong>Evaluate:</strong> build a set of 50–200 real questions with expected sources; measure retrieval recall and answer groundedness with the Gen AI evaluation service or your own harness before going live. See <a href="#/topic/ai-evals">Evals</a> and <a href="#/topic/ai-rag">RAG</a>.</li>
</ul>
<h3>Example 3: an agent that answers questions over BigQuery</h3>
<p>A sales team wants "ask the data" in plain English. A safe shape:</p>
<ol>
  <li>The agent (built with ADK or LangGraph, deployed to Agent Engine or Cloud Run) has <strong>tools</strong>: <code>list_tables</code>, <code>get_schema</code>, <code>run_query</code>.</li>
  <li><code>run_query</code> runs as a service account with <code>bigquery.dataViewer</code> on <em>only</em> the approved dataset, uses a dry run first, refuses queries over a byte limit (<code>maximum_bytes_billed</code>), and allows only <code>SELECT</code>.</li>
  <li>Gemini writes SQL, the tool runs it, Gemini summarises the result and shows the SQL it used so the user can check it.</li>
  <li>Golden set of questions with known correct answers to measure accuracy before rollout.</li>
</ol>
<pre><code class="language-python">from google.cloud import bigquery

bq = bigquery.Client()

def run_query(sql: str) -&gt; list[dict]:
    if not sql.lstrip().lower().startswith("select"):
        raise ValueError("Only SELECT queries are allowed")
    dry = bq.query(sql, job_config=bigquery.QueryJobConfig(dry_run=True, use_query_cache=False))
    if dry.total_bytes_processed &gt; 5 * 1024**3:          # 5 GiB guard
        raise ValueError("Query would scan too much data; add filters")
    job = bq.query(sql, job_config=bigquery.QueryJobConfig(maximum_bytes_billed=5 * 1024**3))
    return [dict(row) for row in job.result(max_results=200)]</code></pre>
<p>Tool design and agent loops are covered in <a href="#/topic/ai-agents-tools">Agents &amp; Tools</a>.</p>

<h3>Example 4: mapping my AWS setup to GCP</h3>
<table>
  <thead><tr><th>What I used</th><th>GCP equivalent</th><th>What changes</th></tr></thead>
  <tbody>
    <tr><td>AWS Secrets Manager for seven services' secrets</td><td>Secret Manager</td><td>IAM per secret; mount into Cloud Run with <code>--set-secrets</code></td></tr>
    <tr><td>SQS for background jobs</td><td>Pub/Sub (or Cloud Tasks)</td><td>Topic + subscription; ack deadline instead of visibility timeout; push to Cloud Run possible</td></tr>
    <tr><td>S3 for files</td><td>Cloud Storage</td><td>Uniform bucket-level access; signed URLs</td></tr>
    <tr><td>Docker Compose + Caddy + deploy script</td><td>Cloud Run</td><td>Platform gives HTTPS, scaling and revisions; no reverse proxy to run</td></tr>
    <tr><td>NestJS + PostgreSQL</td><td>Cloud Run + Cloud SQL for PostgreSQL</td><td>Connect via the Cloud SQL socket or connector</td></tr>
    <tr><td>GitHub Actions CI</td><td>GitHub Actions + Workload Identity Federation (or Cloud Build)</td><td>No long-lived keys in the repo</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. "API has not been used in project ... or it is disabled"</h3>
<p>Every service API must be enabled per project. The error includes a link. Enable it (<code>gcloud services enable</code>) and wait a minute. In a customer org, list all needed APIs up front.</p>

<h3>2. Org policy blocks <code>--allow-unauthenticated</code></h3>
<p>Deploy succeeds but the IAM step fails with "One or more users named in the policy do not belong to a permitted customer". Domain restricted sharing forbids <code>allUsers</code>. Use IAP behind a load balancer, or authenticated calls with ID tokens.</p>

<h3>3. VPC Service Controls violation</h3>
<p>403 with "Request is prohibited by organization's policy" and a <code>vpcServiceControlsUniqueIdentifier</code>. Your caller (laptop, CI runner, other project) is outside the perimeter. Send the identifier to the platform team; they can see the exact rule in the logs. Ask for an ingress rule or run from inside the perimeter. Do not try to work around it.</p>

<h3>4. Model not available in the approved region</h3>
<p>The newest Gemini model or feature launched in <code>us-central1</code> or <code>global</code> first, but the customer's org policy allows only <code>asia-south1</code> or <code>europe-west</code> regions. Check model locations and quotas before you promise a feature or a date.</p>

<h3>5. 429 RESOURCE_EXHAUSTED from Vertex AI</h3>
<p>Quota is per project, region and model. Load tests hit it quickly. Retry with exponential backoff and jitter, cap Cloud Run <code>--max-instances</code>, queue batch work, request quota early, and consider Provisioned Throughput for steady production load.</p>

<h3>6. Cloud Run container fails to start</h3>
<p>"The user-provided container failed to start and listen on the port defined by PORT". Causes: listening on 127.0.0.1 or a hard-coded port, an arm64 image, a crash at import (missing env var or secret), or slow startup. Read the revision logs first.</p>

<h3>7. IAM change does not take effect immediately</h3>
<p>New role bindings usually apply within a couple of minutes but can take longer. Cached tokens keep old permissions. Wait, retry, and test with impersonation before deeper debugging.</p>

<h3>8. BigQuery dataset location mismatch</h3>
<p>A query joins a dataset in <code>US</code> with one in <code>asia-south1</code> and fails: datasets must be in the same location for one query. Decide dataset locations early, and match the BigQuery connection region for remote models.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>9. Service account keys in CI or env vars</h3>
<p>Long-lived JSON keys leak into repos, logs and laptops. Many orgs block key creation anyway. Use attached service accounts in Google Cloud and Workload Identity Federation outside it.</p>

<h3>10. Running as the default service account</h3>
<p>Forgetting <code>--service-account</code> means the app runs as the default compute service account, which may have Editor on the whole project. One bug or prompt injection then has broad power. Always create a dedicated service account per workload.</p>

<h3>11. Asking for Owner or Editor</h3>
<p>Slows approval and fails least-privilege review. Ask for a dedicated project (or folder) and specific predefined roles, time-bound with IAM Conditions, or hand the platform team Terraform to run themselves.</p>

<h3>12. <code>SELECT *</code> on a huge BigQuery table</h3>
<p>BigQuery is columnar and on-demand billing charges for bytes scanned. A <code>SELECT *</code> in an agent tool can scan terabytes per question. Select columns, filter on partition columns, dry run, and set <code>maximum_bytes_billed</code>.</p>

<h3>13. Click-ops in the console</h3>
<p>Fine for exploring, but then nobody can rebuild prod or create a second environment. Capture everything in Terraform or at least a reviewed <code>gcloud</code> script.</p>

<h3>14. Forgetting always-on costs after a pilot</h3>
<p>Cloud SQL, AlloyDB, Vector Search endpoints, deployed open models on GPUs and Provisioned Throughput keep billing after the demo. Label pilot resources with an end date, and delete the pilot project when done.</p>

<h3>15. Logging full prompts with customer data</h3>
<p>Cloud Logging ends up holding sensitive documents with broad read access and default retention. Redact, sample, set retention, and use log exclusions. Agree this with the customer's security team.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. You know AWS. How would you get productive on Google Cloud quickly?</div>
  <div class="qa-answer">
    <p>I map services first: Lambda to Cloud Run functions, ECS/Fargate to Cloud Run, EKS to GKE, S3 to Cloud Storage, SQS to Pub/Sub, RDS to Cloud SQL or AlloyDB, Secrets Manager to Secret Manager, CloudWatch to Cloud Logging and Monitoring, Redshift to BigQuery, Bedrock to Vertex AI. Then I study what does not map cleanly: the org → folder → project hierarchy, resource-level IAM with inheritance, service accounts and Workload Identity Federation, global VPCs, and VPC Service Controls. Then I deploy one small FastAPI service to Cloud Run that calls Gemini, end to end with <code>gcloud</code>. I'm honest that my production cloud work is on AWS (SQS, S3, Secrets Manager); the concepts transfer.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain organization, folders and projects. Why does it matter?</div>
  <div class="qa-answer">
    <p>The organization is the root, tied to the company's domain. Folders group projects by team or environment. Projects hold resources and are the boundary for billing, enabled APIs, quotas and most IAM, roughly an AWS account. IAM grants and organization policies inherit downward, so a folder-level grant gives access to every project below, and an org policy can block something even for a project Owner. It matters because it decides where I ask for access, where policies come from when I am blocked, and how I clean up (delete the pilot project).</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What is a service account, and how should a Cloud Run app authenticate to Vertex AI?</div>
  <div class="qa-answer">
    <p>A service account is an identity for code. I create a dedicated one, grant it <code>roles/aiplatform.user</code> (plus whatever else it needs, on the narrowest resource), and deploy the Cloud Run service with <code>--service-account</code>. The Gen AI SDK uses Application Default Credentials, which fetch short-lived tokens from the metadata server. No key file, nothing to rotate, and every call is in the audit logs under that identity. On my laptop the same code uses my <code>gcloud auth application-default login</code> credentials.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do you deploy from GitHub Actions to GCP without storing keys?</div>
  <div class="qa-answer">
    <p>Workload Identity Federation. Create a workload identity pool and an OIDC provider for <code>token.actions.githubusercontent.com</code>, map <code>repository</code> and <code>ref</code> attributes, and add an attribute condition so only our repo (and maybe only <code>main</code>) can use it. Grant that principal <code>roles/iam.workloadIdentityUser</code> on a deployer service account, which has only the roles it needs (Cloud Run developer, Artifact Registry writer, act-as on the runtime service account). In the workflow, <code>id-token: write</code> plus <code>google-github-actions/auth</code> swaps GitHub's token for short-lived Google credentials.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Walk me through deploying a FastAPI service to Cloud Run.</div>
  <div class="qa-answer">
    <p>Enable APIs (Run, Artifact Registry, Cloud Build, Secret Manager, Vertex AI). Create an Artifact Registry Docker repo. Build with <code>gcloud builds submit --tag</code> so the image is amd64. Create a runtime service account with only the roles it needs; put secrets in Secret Manager and grant Secret Accessor per secret. Deploy with <code>gcloud run deploy</code>: image, region, service account, <code>--no-allow-unauthenticated</code>, env vars, <code>--set-secrets</code>, CPU and memory, concurrency, min and max instances, timeout, labels. The container listens on <code>0.0.0.0:$PORT</code>. New versions create new revisions; I deploy with <code>--no-traffic --tag canary</code>, shift 10%, then all, and roll back by moving traffic. CI with Cloud Build triggers or GitHub Actions with Workload Identity Federation. Then capture it in Terraform.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Cloud Run, Cloud Run functions, GKE or Compute Engine: how do you choose?</div>
  <div class="qa-answer">
    <p>Cloud Run for most containerised APIs and workers: HTTPS, autoscaling with scale to zero, revisions, concurrency per instance, little ops. Cloud Run functions for small event handlers (a file landed in a bucket, a Pub/Sub message) when I just want to deploy source. GKE (Autopilot first) when the customer already runs Kubernetes, needs GPUs for self-hosted open models, or has many services needing sidecars and custom networking. Compute Engine for legacy software or special appliances. I also ask who operates it after we leave.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. What are VPC Service Controls, and how do they affect a GenAI project?</div>
  <div class="qa-answer">
    <p>A service perimeter around a set of projects and Google APIs such as BigQuery, Cloud Storage and Vertex AI. Requests that cross the perimeter are denied even with valid IAM, which stops data exfiltration, for example copying a BigQuery table to a bucket in another org. For a GenAI project it means the app, the data and Vertex AI must be inside the same perimeter (or connected with explicit ingress/egress rules), my laptop and CI may be outside it, and some services or features may not be supported inside a perimeter yet. I'd ask about the perimeter on day one, test changes in dry-run mode, and share the violation ID with the platform team when blocked.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. Private Service Connect vs Private Service Access vs Private Google Access?</div>
  <div class="qa-answer">
    <p>Private Google Access lets resources without public IPs reach Google APIs over Google's network. Private Service Access is a VPC peering that gives managed services like Cloud SQL and AlloyDB private IPs in your network. Private Service Connect creates an endpoint with a private IP in your VPC for Google APIs, a Google managed service, or a service another organization publishes. PSC is also how a vendor exposes its product privately to a customer's VPC, like AWS PrivateLink.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. Design a RAG assistant over a customer's documents on GCP.</div>
  <div class="qa-answer">
    <p>Documents in Cloud Storage. Ingestion as a Cloud Run job triggered by Eventarc when files land. For retrieval I pick by control vs speed: Vertex AI Search for the fastest high-quality start, RAG Engine for a managed but tunable pipeline, or my own parse → chunk → embed → AlloyDB pgvector or Vector Search for full control. Each chunk carries metadata including allowed groups. At query time a FastAPI service on Cloud Run (own service account) retrieves top-k with a permissions filter, sends the chunks to Gemini with instructions to answer only from them and cite sources. Staff sign in through a load balancer with IAP. Everything inside the customer's VPC-SC perimeter. Before go-live I evaluate on a set of real questions: retrieval recall, groundedness, and answer correctness, and track latency and cost per question.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. What is BigQuery ML and when would you use it in a GenAI engagement?</div>
  <div class="qa-answer">
    <p>BigQuery ML lets you train and run models with SQL, like logistic regression or time-series forecasting, without moving data out of BigQuery. It also supports remote models that call Vertex AI, so analysts can run Gemini or create embeddings directly from SQL, and <code>VECTOR_SEARCH</code> for similarity search on embeddings stored in tables. I'd use it when the data and the team live in BigQuery: classifying millions of support tickets in batch, embedding product catalogues, or a quick baseline model. It keeps data in place, which helps with governance, and analysts can maintain it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. Your service gets 429 errors from Gemini under load. What do you do?</div>
  <div class="qa-answer">
    <p>First confirm it is quota (<code>RESOURCE_EXHAUSTED</code>) and which model and region. Short term: retry with exponential backoff and jitter, cap Cloud Run max instances and concurrency so we do not stampede, and move non-interactive work to a queue or batch prediction. Medium term: request a quota increase, use a cheaper or faster model where quality allows, cut prompt tokens (less retrieved context, context caching), and consider the global endpoint if residency rules allow. For steady high volume, Provisioned Throughput. I'd also add a metric on 429 rate and token usage so we see it before users do.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you keep GCP costs under control in a pilot?</div>
  <div class="qa-answer">
    <p>A dedicated pilot project with labels on everything, a budget with alerts at 50/90/100% from day one, and billing export to BigQuery. Prefer pay-per-use: Cloud Run scaling to zero in dev, Gemini per token, BigQuery on-demand with <code>maximum_bytes_billed</code>. Be careful with always-on items: Cloud SQL, AlloyDB, Vector Search endpoints, GPU endpoints, Provisioned Throughput. Log tokens per request to know cost per conversation. Show the customer an estimate before creating anything big, and delete the project when the pilot ends.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. What will a customer's platform and security team ask you before approving the deployment?</div>
  <div class="qa-answer">
    <ul>
      <li>Which project, which region, which services and APIs, and what monthly cost?</li>
      <li>Which roles do you need, on which resources, for how long? (Bring a list; offer IAM Conditions with an expiry.)</li>
      <li>How does each workload authenticate? (Dedicated service accounts, no keys, Workload Identity Federation for CI.)</li>
      <li>Is anything public? Inbound and outbound flows? Does it fit our VPC-SC perimeter and org policies?</li>
      <li>Where do prompts and data go, are they stored or logged, and are they used for training?</li>
      <li>How are secrets stored and rotated? Is CMEK needed? How are images built and scanned?</li>
      <li>Monitoring, alerting, audit logs, backups, and how we remove it at the end.</li>
    </ul>
    <p>Having this written down before the first meeting shortens approval a lot.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. When would you choose Vertex AI Search over building your own RAG pipeline?</div>
  <div class="qa-answer">
    <p>When speed to a good result matters more than fine control: the customer wants enterprise document search or a support bot over their website and PDFs, and Google-quality ranking out of the box is good enough. I build my own (or use RAG Engine with custom settings) when I need special parsing (complex tables, scanned forms), custom chunking, my own hybrid search or re-ranking, strict per-document permissions logic, or a vector store the customer already runs. Either way I evaluate on the customer's real questions, because the choice should be driven by measured quality, not by preference.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Maps AWS and Azure services to GCP quickly, and names where the mapping breaks (projects, IAM inheritance, global VPC, VPC-SC).</li>
    <li>Defaults to dedicated service accounts, no keys, Workload Identity Federation, and narrow predefined roles.</li>
    <li>Plans for org policies, VPC Service Controls and region limits before promising dates.</li>
    <li>Knows the Vertex AI building blocks (Gemini, embeddings, RAG Engine, Vertex AI Search, Agent Engine, evaluation) and when to use each.</li>
    <li>Treats BigQuery cost and Gemini quota as design inputs.</li>
    <li>Is honest about what is new to them and shows a clear way to learn it.</li>
  </ul>
</div>
` },

  ]
});
