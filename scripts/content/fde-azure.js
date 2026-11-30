window.PREP_SITE.registerTopic({
  id: "fde-azure",
  module: "fde-cloud",
  title: "Azure for FDEs (vs AWS)",
  estimatedReadTime: "45 min",
  tags: ["fde","azure","aws","entra-id","rbac","managed-identity","container-apps","aks","key-vault","private-endpoint","azure-openai","ai-search","bicep","terraform"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Azure is Microsoft's cloud. Most of it maps one-to-one to AWS ideas: VMs, functions, containers, object storage, queues, managed Postgres, a secrets vault. The big differences are <strong>identity</strong> (everything runs through Entra ID, the same directory the company uses for staff logins), the <strong>resource hierarchy</strong> (tenant → subscription → resource group), and how <strong>locked down</strong> enterprise tenants usually are.</p>
  <p class="interview-say-why"><span>Why it matters</span> Many enterprise customers already run on Microsoft 365 and Azure. An FDE who can deploy into their tenant, call Azure OpenAI with a managed identity, and pass their security review ships in weeks instead of months.</p>
  <p class="interview-say-stop"><span>Stop here</span> "I've worked mostly on AWS, so I learn Azure by mapping each service to its AWS twin and then studying the identity and networking differences. Happy to walk through how I'd deploy a containerised API into a customer's tenant."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Same building blocks, different identity and hierarchy.</strong> Tenant (Entra ID) → management groups → subscriptions → resource groups → resources; RBAC role assignments at a scope; managed identities instead of keys; private endpoints instead of public URLs; Azure OpenAI + AI Search for enterprise RAG.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Service map:</strong> IAM ↔ Entra ID + Azure RBAC, EC2 ↔ Virtual Machines, Lambda ↔ Functions, ECS/Fargate ↔ Container Apps, EKS ↔ AKS, S3 ↔ Blob Storage, SQS ↔ Service Bus / Storage Queues, RDS ↔ Azure Database for PostgreSQL Flexible Server, Secrets Manager ↔ Key Vault, CloudWatch ↔ Azure Monitor + Application Insights, API Gateway ↔ API Management, VPC ↔ VNet, PrivateLink ↔ Private Endpoint, ECR ↔ Azure Container Registry.</li>
    <li><strong>Hierarchy:</strong> one <em>tenant</em> = one Entra ID directory (one company). <em>Subscriptions</em> are billing and access boundaries (roughly an AWS account). <em>Resource groups</em> are folders of resources that share a lifecycle. Every resource lives in exactly one resource group.</li>
    <li><strong>RBAC = who + what role + at which scope.</strong> A role assignment on a subscription is inherited by every resource group and resource under it. Built-in roles: Owner, Contributor, Reader, plus data-plane roles like "Storage Blob Data Reader" and "Key Vault Secrets User".</li>
    <li><strong>Control plane vs data plane:</strong> Contributor can create a storage account but cannot read its blobs without a data role. This surprises AWS people.</li>
    <li><strong>Managed identity</strong> = an Entra identity attached to your app (system-assigned or user-assigned). The app gets tokens with no secret in code. It is the Azure answer to an IAM role on an EC2 instance or ECS task.</li>
    <li><strong>Key Vault</strong> holds secrets, keys and certificates. Apps read it with a managed identity. Container Apps can reference Key Vault secrets directly.</li>
    <li><strong>Container Apps</strong> is the fast path for a containerised API: serverless containers on managed Kubernetes, scale to zero, HTTPS ingress, revisions for safe rollouts. AKS is for when the customer already runs Kubernetes.</li>
    <li><strong>Locked-down tenants:</strong> public network access disabled, private endpoints + private DNS zones, egress through a firewall, Azure Policy denying public IPs. Plan networking on day one.</li>
    <li><strong>Azure OpenAI</strong> (inside Azure AI Foundry): you call a <em>deployment name</em> you created, not a model name; quota is tokens-per-minute per region; data stays in the customer's tenant and region; auth with Entra ID instead of API keys.</li>
    <li><strong>Azure AI Search</strong> = managed hybrid search (keyword + vector + semantic re-ranker). The default retrieval layer for RAG at Microsoft-shop customers.</li>
    <li><strong>Cost:</strong> tags + budgets + alerts per resource group; scale to zero for dev; watch always-on items (AKS nodes, AI Search units, provisioned throughput, NAT gateways, Log Analytics ingestion).</li>
    <li><strong>Infrastructure as code:</strong> Bicep is Azure's native language (compiles to ARM JSON). Terraform (azurerm provider) when the customer is multi-cloud. Never click-ops production.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Treating Azure like AWS with new names and asking for keys.</strong> Asking the customer for a storage account key or an OpenAI API key in an env var fails most enterprise security reviews. Fix: use managed identities, request the narrowest data-plane role at the narrowest scope, keep secrets in Key Vault, and assume public endpoints will be disabled.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"My cloud background is AWS: I've used SQS and S3, and I moved the secrets for seven backend services into AWS Secrets Manager. On Azure I'd map the same ideas: Key Vault for secrets, Service Bus for queues, Blob Storage for files, with a managed identity instead of access keys."</div>
  <div class="revision-say">"In a customer's tenant I'd first ask three things: which subscription and resource group I deploy into, what roles I get, and whether public network access is allowed. Those answers decide the whole design."</div>
  <div class="revision-say">"For enterprise RAG on Azure the default stack is Azure OpenAI for the model, AI Search for retrieval, Blob Storage for documents, all behind private endpoints and called with managed identities."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why an FDE needs Azure</h3>
<ul>
  <li><strong>Where the customers are:</strong> roughly a quarter of FDE job posts mention Azure. Banks, insurers, manufacturers, governments and hospitals often standardise on Microsoft: Microsoft 365, Teams, Entra ID logins, and an Azure "landing zone" run by a central IT team.</li>
  <li><strong>Data gravity:</strong> the customer's documents sit in SharePoint and Blob Storage, their data in Azure SQL or Postgres, their identities in Entra ID. Running your service in their Azure tenant means the data never leaves their boundary, which is often the only way legal will say yes.</li>
  <li><strong>Committed spend:</strong> large customers have prepaid Azure commitments (a Microsoft Azure Consumption Commitment). Deploying inside their Azure, or buying through the Azure Marketplace, can draw down that commitment. Procurement likes this a lot.</li>
  <li><strong>Azure OpenAI:</strong> many enterprises got approval for "OpenAI models via Azure" years before they approved any other AI vendor. If your product needs an LLM, the customer may require that you use <em>their</em> Azure OpenAI deployment.</li>
</ul>

<h3>What is actually different from AWS</h3>
<table>
  <thead><tr><th>Area</th><th>AWS</th><th>Azure</th></tr></thead>
  <tbody>
    <tr><td>Top-level container</td><td>Organization → accounts</td><td>Tenant (Entra ID) → management groups → subscriptions → resource groups</td></tr>
    <tr><td>Grouping resources</td><td>Tags, CloudFormation stacks</td><td>Resource groups (mandatory) + tags</td></tr>
    <tr><td>Identity for people</td><td>IAM users / IAM Identity Center</td><td>Entra ID users and groups (the same accounts staff use for Outlook and Teams)</td></tr>
    <tr><td>Identity for workloads</td><td>IAM roles attached to EC2 / ECS / Lambda</td><td>Managed identities (system- or user-assigned)</td></tr>
    <tr><td>Permissions</td><td>JSON policies attached to principals or resources</td><td>Role assignments: principal + role definition + scope</td></tr>
    <tr><td>Data access</td><td>Same IAM policy covers S3 API calls</td><td>Separate data-plane roles (Contributor ≠ can read blobs)</td></tr>
    <tr><td>Regions</td><td>Regions + AZs</td><td>Regions + availability zones + "region pairs" for disaster recovery</td></tr>
    <tr><td>CLI</td><td><code>aws</code></td><td><code>az</code> (plus Azure Portal and Cloud Shell)</td></tr>
    <tr><td>Native IaC</td><td>CloudFormation / CDK</td><td>ARM templates / Bicep</td></tr>
  </tbody>
</table>

<h3>AWS → Azure service map (memorise this)</h3>
<table>
  <thead><tr><th>Need</th><th>AWS</th><th>Azure</th><th>Notes</th></tr></thead>
  <tbody>
    <tr><td>Identity &amp; permissions</td><td>IAM</td><td>Entra ID + Azure RBAC</td><td>Entra ID was called Azure Active Directory until 2023. RBAC controls Azure resources.</td></tr>
    <tr><td>Virtual machines</td><td>EC2</td><td>Virtual Machines / VM Scale Sets</td><td>Scale Sets ≈ Auto Scaling Groups.</td></tr>
    <tr><td>Functions</td><td>Lambda</td><td>Azure Functions</td><td>Consumption / Flex Consumption plans scale to zero. Triggers and bindings.</td></tr>
    <tr><td>Serverless containers</td><td>ECS on Fargate, App Runner</td><td>Azure Container Apps</td><td>Built on Kubernetes + KEDA + Envoy, but you never see the cluster.</td></tr>
    <tr><td>Web apps (PaaS)</td><td>Elastic Beanstalk</td><td>App Service</td><td>Older, very common in enterprises. Runs code or containers.</td></tr>
    <tr><td>Managed Kubernetes</td><td>EKS</td><td>AKS</td><td>Control plane free on the Free tier; you pay for nodes.</td></tr>
    <tr><td>Container registry</td><td>ECR</td><td>Azure Container Registry (ACR)</td><td>Pull with the <code>AcrPull</code> role on a managed identity.</td></tr>
    <tr><td>Object storage</td><td>S3</td><td>Blob Storage (in a Storage Account)</td><td>Bucket ≈ container. Tiers: Hot, Cool, Cold, Archive.</td></tr>
    <tr><td>Simple queue</td><td>SQS</td><td>Storage Queues</td><td>Cheap, simple, 64 KB messages.</td></tr>
    <tr><td>Enterprise messaging</td><td>SQS FIFO / SNS / Amazon MQ</td><td>Service Bus (queues, topics, sessions)</td><td>Dead-letter queue built in. Sessions give ordered processing.</td></tr>
    <tr><td>Event streaming</td><td>Kinesis / MSK</td><td>Event Hubs</td><td>Has a Kafka-compatible endpoint.</td></tr>
    <tr><td>Event routing</td><td>EventBridge</td><td>Event Grid</td><td>"A blob was created" → trigger something.</td></tr>
    <tr><td>Managed Postgres</td><td>RDS / Aurora for PostgreSQL</td><td>Azure Database for PostgreSQL – Flexible Server</td><td>pgvector extension is available (allow-list it first).</td></tr>
    <tr><td>Managed SQL Server</td><td>RDS for SQL Server</td><td>Azure SQL Database / Managed Instance</td><td>Very common at Microsoft-shop customers.</td></tr>
    <tr><td>NoSQL</td><td>DynamoDB</td><td>Cosmos DB</td><td>Multi-model, request-unit (RU) pricing.</td></tr>
    <tr><td>Secrets</td><td>Secrets Manager / SSM Parameter Store</td><td>Key Vault (+ App Configuration for non-secret config)</td><td>Secrets, keys and certificates in one service.</td></tr>
    <tr><td>Logs &amp; metrics</td><td>CloudWatch</td><td>Azure Monitor + Log Analytics + Application Insights</td><td>Query with KQL. App Insights = APM and traces.</td></tr>
    <tr><td>API gateway</td><td>API Gateway</td><td>API Management (APIM)</td><td>Policies for auth, rate limits, transforms. Often a central team owns it.</td></tr>
    <tr><td>Private network</td><td>VPC</td><td>Virtual Network (VNet)</td><td>Subnets, NSGs (≈ security groups + NACLs).</td></tr>
    <tr><td>Private access to PaaS</td><td>PrivateLink / VPC endpoints</td><td>Private Endpoint (+ Private DNS zone)</td><td>Service endpoints are the older, weaker option.</td></tr>
    <tr><td>CDN / edge</td><td>CloudFront</td><td>Azure Front Door</td><td>Also global load balancer + WAF.</td></tr>
    <tr><td>Load balancer (L7)</td><td>ALB</td><td>Application Gateway</td><td>Regional, with optional WAF.</td></tr>
    <tr><td>DNS</td><td>Route 53</td><td>Azure DNS (public and private zones)</td><td>Private DNS zones matter for private endpoints.</td></tr>
    <tr><td>Infra as code</td><td>CloudFormation</td><td>ARM / Bicep</td><td>Terraform works on both.</td></tr>
    <tr><td>Guardrail policies</td><td>SCPs / AWS Config</td><td>Azure Policy</td><td>"Deny" policies can block your deployment.</td></tr>
    <tr><td>LLM APIs</td><td>Bedrock</td><td>Azure OpenAI in Azure AI Foundry</td><td>Foundry also hosts other models (Llama, Mistral and more).</td></tr>
    <tr><td>Search for RAG</td><td>OpenSearch / Kendra</td><td>Azure AI Search</td><td>Hybrid + vector + semantic ranker.</td></tr>
  </tbody>
</table>
<p>For the AWS side of each row, see <a href="#/topic/cloud-aws-foundations">AWS Foundations</a>, <a href="#/topic/cloud-s3">S3</a>, <a href="#/topic/cloud-sqs">SQS</a>, <a href="#/topic/cloud-rds">RDS</a> and <a href="#/topic/cloud-cloudwatch">CloudWatch</a>.</p>

<h3>When you will meet Azure as an FDE</h3>
<ul>
  <li><strong>Customer-hosted deployment:</strong> "run it in our subscription". You get a resource group and some roles and deploy there.</li>
  <li><strong>Integration only:</strong> your product runs in your cloud but reads from their Blob Storage, sends to their Service Bus, or signs users in through their Entra ID (see <a href="#/topic/fde-integrations">Enterprise Integrations &amp; SSO</a>).</li>
  <li><strong>Bring-your-own-model:</strong> your app calls the customer's Azure OpenAI deployment so prompts and data stay under their contract.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The resource hierarchy</h3>
<div class="diagram">
<pre>
 Tenant  (one Entra ID directory = one company: users, groups, app registrations)
   │
   ├── Management group "Contoso"            ◄── Azure Policy + RBAC set here flow down
   │     ├── Management group "Prod"
   │     │     └── Subscription "contoso-prod-ai"     ◄── billing + access boundary (≈ AWS account)
   │     │           ├── Resource group "rg-assistant-prod"   ◄── lifecycle folder
   │     │           │     ├── Container App   "ca-assistant-api"
   │     │           │     ├── Container Apps environment
   │     │           │     ├── Key Vault       "kv-assistant-prod"
   │     │           │     ├── Storage account "stassistantprod"
   │     │           │     └── User-assigned managed identity "id-assistant"
   │     │           └── Resource group "rg-network-hub"  (owned by central IT, not you)
   │     └── Management group "Non-prod"
   │           └── Subscription "contoso-dev-ai"
</pre>
</div>
<p>Two rules make most Azure behaviour predictable:</p>
<ol>
  <li><strong>Everything inherits downward.</strong> A role assignment or policy at the management group applies to every subscription, resource group and resource below it. So a "deny public IP" policy set by central IT will block you even if you are Owner of your resource group.</li>
  <li><strong>Resource groups share a lifecycle.</strong> Put things that are created and deleted together in one resource group. Deleting the resource group deletes everything inside it. This makes cleanup after a pilot easy and safe.</li>
</ol>

<h3>RBAC in one picture</h3>
<div class="diagram">
<pre>
 role assignment  =  WHO (security principal)  +  WHAT (role definition)  +  WHERE (scope)

   WHO                         WHAT                                  WHERE
   ─────────────────           ──────────────────────────────        ────────────────────────────
   user / group                Owner, Contributor, Reader            management group
   service principal           AcrPull                               subscription
   managed identity  ──────►   Key Vault Secrets User       ──────►  resource group
                               Storage Blob Data Reader              single resource (one vault)
                               Cognitive Services OpenAI User
</pre>
</div>
<p>Ask for the <strong>narrowest role at the narrowest scope</strong>. "Key Vault Secrets User on one vault" is easy for security to approve. "Contributor on the subscription" is not.</p>

<h3>Control plane vs data plane</h3>
<div class="diagram">
<pre>
 Control plane (Azure Resource Manager, management.azure.com)
   "create / update / delete the storage account"     ◄── Owner, Contributor
 Data plane (the service's own endpoint, e.g. stassistant.blob.core.windows.net)
   "read / write the blobs inside it"                 ◄── Storage Blob Data Reader / Contributor
</pre>
</div>
<p>AWS mixes both in IAM policies. In Azure they are separate roles. A deployment pipeline usually needs control-plane roles. The running app usually needs only data-plane roles.</p>

<h3>How a request flows in a locked-down tenant</h3>
<div class="diagram">
<pre>
 Employee browser ──► Front Door / App Gateway (WAF) ──► Container App (internal ingress)
                                                              │  managed identity token
                                                              ▼
              ┌──────────── VNet (customer's spoke) ──────────────────────────────┐
              │  private endpoint ─► Key Vault        (public access: disabled)  │
              │  private endpoint ─► Blob Storage     (public access: disabled)  │
              │  private endpoint ─► Azure OpenAI     (public access: disabled)  │
              │  private endpoint ─► AI Search        (public access: disabled)  │
              │  private endpoint ─► PostgreSQL Flexible Server                   │
              └───────────────────────────────────────────────────────────────────┘
                    │ egress: user-defined route ─► hub firewall (allow-list only)
</pre>
</div>
<p>Nothing talks over the public internet. DNS names like <code>kv-assistant-prod.vault.azure.net</code> resolve to private IPs through <em>private DNS zones</em> linked to the VNet. Most first-week problems in customer tenants are DNS or firewall problems, not code problems.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"I'm Owner of the resource group, so I can do anything in it." Azure Policy at a higher scope can still deny you (no public IPs, only approved regions, required tags, no key-based auth on storage). Read the deny message: it names the policy. Then ask the platform team, or change your design to comply.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Entra ID: users, app registrations, service principals</h3>
<ul>
  <li><strong>Users and groups:</strong> the company's staff accounts. You grant roles to groups, not to people one by one.</li>
  <li><strong>App registration:</strong> the definition of an application in Entra ID (client ID, redirect URIs, API permissions). Used for SSO into your app (OIDC) and for calling Microsoft Graph.</li>
  <li><strong>Service principal:</strong> the instance of that app inside a tenant. This is what you assign roles to. A multi-tenant SaaS app has one app registration and one service principal per customer tenant.</li>
  <li><strong>Managed identity:</strong> a special service principal that Azure creates and rotates for you. No client secret ever exists. Use it for anything running <em>inside</em> Azure.</li>
  <li><strong>Workload identity federation:</strong> lets an outside system (GitHub Actions, a Kubernetes service account) exchange its own OIDC token for an Entra token. No stored secrets in CI. Prefer it over client secrets for pipelines.</li>
</ul>

<h3>2. Managed identities</h3>
<table>
  <thead><tr><th></th><th>System-assigned</th><th>User-assigned</th></tr></thead>
  <tbody>
    <tr><td>Lifecycle</td><td>Created and deleted with the resource</td><td>Its own resource; survives redeploys</td></tr>
    <tr><td>Shared?</td><td>One resource only</td><td>Can be attached to many resources</td></tr>
    <tr><td>Good for</td><td>Simple single-app setups</td><td>Pre-approving roles before the app exists; blue/green; IaC</td></tr>
  </tbody>
</table>
<p>In code you never handle the token directly. The Azure SDKs use <code>DefaultAzureCredential</code>, which tries environment variables, then managed identity, then your local <code>az login</code>. The same code works on your laptop and in production.</p>
<pre><code class="language-python">from azure.identity import DefaultAzureCredential
from azure.keyvault.secrets import SecretClient
from azure.storage.blob import BlobServiceClient

cred = DefaultAzureCredential()  # managed identity in Azure, az login on a laptop

secrets = SecretClient("https://kv-assistant-prod.vault.azure.net", cred)
db_url = secrets.get_secret("DATABASE-URL").value

blobs = BlobServiceClient("https://stassistantprod.blob.core.windows.net", cred)
for b in blobs.get_container_client("contracts").list_blobs():
    print(b.name)</code></pre>
<p>If you use a user-assigned identity, set <code>AZURE_CLIENT_ID</code> to its client ID so the SDK picks the right one.</p>

<h3>3. Key Vault (≈ Secrets Manager)</h3>
<ul>
  <li>Holds <strong>secrets</strong> (strings), <strong>keys</strong> (for encryption and signing) and <strong>certificates</strong>.</li>
  <li>Use the <strong>RBAC permission model</strong> (newer), not old "access policies". Grant "Key Vault Secrets User" to the app's identity.</li>
  <li>Soft delete and purge protection are usually forced on by policy. A deleted vault name stays reserved for the retention period (7–90 days), so redeploying with the same name can fail.</li>
  <li>Secret names allow only letters, digits and dashes. <code>DATABASE_URL</code> is not valid; use <code>DATABASE-URL</code>.</li>
  <li>Container Apps and App Service can reference Key Vault secrets directly, so the value never appears in your deployment config.</li>
</ul>

<h3>4. Compute choices</h3>
<table>
  <thead><tr><th>Option</th><th>Pick it when</th><th>Avoid when</th></tr></thead>
  <tbody>
    <tr><td>Container Apps</td><td>You have a Docker image and want HTTPS, autoscaling and revisions with little ops work</td><td>You need privileged containers or custom node setups</td></tr>
    <tr><td>App Service</td><td>The customer already standardises on it; simple web apps</td><td>Many microservices or event-driven scale-to-zero</td></tr>
    <tr><td>Functions</td><td>Event handlers: blob uploaded, queue message, timer</td><td>Long-running requests or heavy dependencies</td></tr>
    <tr><td>AKS</td><td>Customer runs Kubernetes and wants your workload there; need full control</td><td>Small team with no Kubernetes operators</td></tr>
    <tr><td>VMs</td><td>Legacy software, GPU boxes, licensed appliances</td><td>Anything a managed service can do</td></tr>
  </tbody>
</table>
<p>Container Apps concepts: an <strong>environment</strong> (shared network boundary and Log Analytics workspace, ≈ a cluster), <strong>apps</strong> inside it, immutable <strong>revisions</strong> created on each change, <strong>ingress</strong> (external or internal-only), <strong>scale rules</strong> (HTTP concurrency, CPU, queue length through KEDA), and <strong>jobs</strong> for batch or scheduled work. See <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a> for the container basics underneath.</p>

<h3>5. Storage and messaging</h3>
<ul>
  <li><strong>Storage account</strong> = a namespace that holds Blob containers, Queues, Tables and File shares. Names are global, 3–24 lowercase letters and digits, no dashes.</li>
  <li><strong>Blob access:</strong> Entra ID roles (best), SAS tokens (signed, time-limited URLs, ≈ S3 presigned URLs), or account keys (avoid; many tenants disable them with "allowSharedKeyAccess = false").</li>
  <li><strong>Service Bus:</strong> queues and topics with subscriptions. Messages are received in <em>peek-lock</em> mode: you complete, abandon or dead-letter them. Same idea as SQS visibility timeout + DLQ. <em>Sessions</em> give FIFO per key.</li>
  <li><strong>Storage Queues:</strong> the cheap, simple option. Good enough for many background jobs.</li>
  <li><strong>Event Grid:</strong> push events like "BlobCreated" to a Function, a webhook or a Service Bus queue. Common pattern for document-ingest pipelines (see <a href="#/topic/fde-data-pipelines">Data Pipelines</a>).</li>
</ul>

<h3>6. Databases</h3>
<ul>
  <li><strong>Azure Database for PostgreSQL – Flexible Server:</strong> the default for new Postgres. Choose <em>public access with firewall rules</em> or <em>private access (VNet integration)</em> at creation time; you cannot switch later without recreating. Decide early.</li>
  <li>Supports Entra ID authentication, so your app can log in with its managed identity and a short-lived token instead of a password.</li>
  <li>Extensions like <code>vector</code> (pgvector) must be allow-listed in the server parameter <code>azure.extensions</code> before <code>CREATE EXTENSION</code> works.</li>
  <li>Azure SQL is very common in Microsoft shops. Your SQL skills transfer (see <a href="#/topic/fde-sql">SQL for FDEs</a>); watch for T-SQL syntax differences.</li>
</ul>

<h3>7. Observability</h3>
<ul>
  <li><strong>Log Analytics workspace</strong> stores logs. Query with <strong>KQL</strong> (Kusto Query Language).</li>
  <li><strong>Application Insights</strong> = APM on top of the workspace: requests, dependencies, exceptions, traces. Use the Azure Monitor OpenTelemetry distro (one call: <code>configure_azure_monitor()</code> in Python).</li>
  <li>Container Apps sends console logs to the environment's workspace (table <code>ContainerAppConsoleLogs_CL</code>).</li>
</ul>
<pre><code class="language-text">// KQL: errors per minute from the API in the last hour
ContainerAppConsoleLogs_CL
| where ContainerAppName_s == "ca-assistant-api"
| where TimeGenerated &gt; ago(1h)
| where Log_s has "ERROR"
| summarize errors = count() by bin(TimeGenerated, 1m)
| order by TimeGenerated asc</code></pre>
<p>More on logs, metrics and traces in <a href="#/topic/be-observability">Observability</a>.</p>

<h3>8. Azure OpenAI and Azure AI Foundry</h3>
<ul>
  <li><strong>Azure AI Foundry</strong> (being renamed Microsoft Foundry) is the portal and resource for AI work: model deployments, agents, evaluations, content safety. Azure OpenAI models live inside it.</li>
  <li><strong>Deployments:</strong> you deploy a model (for example a GPT-4o-class or GPT-5-class model) under a name you choose, then call that deployment name. Different customers may name the same model differently, so make it config.</li>
  <li><strong>Deployment types:</strong> Standard (pay per token, regional), Global Standard (Microsoft routes to any region; higher quota but data may be processed outside the region), Data Zone (stays in a zone such as EU or US), and Provisioned (PTU: reserved throughput, fixed monthly cost, predictable latency).</li>
  <li><strong>Quota</strong> is tokens-per-minute (TPM) per model per region per subscription. Expect 429 errors under load; retry with backoff and respect the <code>retry-after</code> header.</li>
  <li><strong>Content filters</strong> run on prompts and completions by default. A blocked call returns an error with a <code>content_filter</code> reason. Handle it in your UI.</li>
  <li><strong>Auth:</strong> prefer Entra ID with the "Cognitive Services OpenAI User" role over API keys. Many tenants disable local (key) auth.</li>
  <li><strong>Data:</strong> prompts and outputs are not used to train models, and stay in the customer's Azure boundary (subject to the deployment type). This is usually the reason the customer picked Azure.</li>
</ul>
<pre><code class="language-python">from azure.identity import DefaultAzureCredential, get_bearer_token_provider
from openai import AzureOpenAI

token_provider = get_bearer_token_provider(
    DefaultAzureCredential(), "https://cognitiveservices.azure.com/.default"
)
client = AzureOpenAI(
    azure_endpoint="https://aoai-contoso-prod.openai.azure.com",
    azure_ad_token_provider=token_provider,   # no API key
    api_version="2024-10-21",
)
resp = client.chat.completions.create(
    model="gpt-4o-prod",   # the DEPLOYMENT name, not the model family
    messages=[{"role": "user", "content": "Summarise clause 4.2"}],
)
print(resp.choices[0].message.content)</code></pre>

<h3>9. Azure AI Search for RAG</h3>
<ul>
  <li>An <strong>index</strong> has fields (text, filters, vectors). You fill it by pushing documents or with an <strong>indexer</strong> that pulls from Blob Storage, SQL or Cosmos DB on a schedule.</li>
  <li><strong>Integrated vectorization:</strong> a skillset can chunk documents and call an Azure OpenAI embedding deployment during indexing, so you need less custom pipeline code.</li>
  <li><strong>Hybrid search</strong> = keyword (BM25) + vector, merged with Reciprocal Rank Fusion. Add the <strong>semantic ranker</strong> to re-rank the top results. Hybrid + semantic is the usual best default.</li>
  <li><strong>Security trimming:</strong> store allowed group IDs per chunk and filter on the user's Entra group claims, so people only retrieve documents they may see. This is a must at enterprise customers.</li>
  <li>Pricing is per <strong>search unit</strong> (replicas × partitions), billed every hour even when idle. Basic tier for pilots, Standard for production.</li>
</ul>
<p>See <a href="#/topic/ai-rag">RAG</a> for chunking, retrieval quality and evaluation.</p>

<h3>10. Networking</h3>
<ul>
  <li><strong>VNet</strong> with subnets. <strong>NSGs</strong> (network security groups) filter traffic on subnets and NICs.</li>
  <li><strong>Hub-and-spoke:</strong> central IT owns the hub (firewall, VPN or ExpressRoute to the office, DNS). Your workload gets a spoke VNet peered to the hub.</li>
  <li><strong>Private endpoint:</strong> a network interface with a private IP in your subnet that maps to one PaaS resource (one vault, one storage account). Pair it with a <strong>private DNS zone</strong> such as <code>privatelink.vaultcore.azure.net</code>, linked to the VNet, so the normal hostname resolves to the private IP.</li>
  <li><strong>Service endpoint</strong> (older): traffic stays on the Azure backbone but the resource still has a public IP. Security teams increasingly want private endpoints instead.</li>
  <li><strong>Egress:</strong> a user-defined route (UDR) often sends all outbound traffic (0.0.0.0/0) to a firewall. Your container cannot reach PyPI, Docker Hub or your SaaS API until someone allow-lists the FQDNs. Ask for the list up front.</li>
  <li><strong>Container Apps in a VNet:</strong> create the environment with your own subnet (workload profiles need a /27 or larger dedicated subnet) and choose internal-only ingress for private apps.</li>
</ul>
<p>General networking background is in <a href="#/topic/linux-networking-sysadmin">Linux Networking</a>.</p>

<h3>11. Cost basics</h3>
<ul>
  <li><strong>Always-on costs</strong> are the surprise: AKS node VMs, AI Search units, Provisioned (PTU) deployments, Application Gateway, Azure Firewall, NAT gateway, Postgres compute, and Log Analytics ingestion per GB.</li>
  <li><strong>Scale-to-zero</strong> options: Container Apps (min replicas 0), Functions consumption plans, pay-per-token OpenAI.</li>
  <li>Tag everything (<code>project</code>, <code>owner</code>, <code>env</code>, <code>costCenter</code>). Create a <strong>budget with alerts</strong> on the resource group in Cost Management on day one.</li>
  <li>Reservations and savings plans cut steady compute cost by roughly a third or more for 1–3 year commitments. The customer's finance team decides those, not you.</li>
  <li>Cap Log Analytics with a daily ingestion limit in dev and avoid logging full LLM prompts at high volume.</li>
</ul>

<h3>12. Infrastructure as code: Bicep and Terraform</h3>
<ul>
  <li><strong>Bicep</strong>: Azure's own language. Compiles to ARM JSON. Day-zero support for new Azure features, no state file (Azure is the state). Deploy with <code>az deployment group create</code>. Use <code>what-if</code> to preview changes.</li>
  <li><strong>Terraform</strong> (<code>azurerm</code> provider): best when the customer is multi-cloud or already uses it. Needs a remote state backend (usually a Storage Account).</li>
  <li>Rule of thumb: <em>use whatever the customer's platform team uses</em>. Handing them a Bicep module they can review and run themselves often unblocks a security review faster than asking for broad permissions.</li>
</ul>
<pre><code class="language-text">// main.bicep (small excerpt): a Key Vault using RBAC, no public access
param location string = resourceGroup().location
param vaultName string

resource kv 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: vaultName
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    publicNetworkAccess: 'Disabled'
    enablePurgeProtection: true
  }
  tags: { project: 'assistant', env: 'prod' }
}</code></pre>
<pre><code class="language-bash"># preview, then apply
az deployment group what-if  -g rg-assistant-prod -f main.bicep -p vaultName=kv-assistant-prod
az deployment group create   -g rg-assistant-prod -f main.bicep -p vaultName=kv-assistant-prod</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1: Deploy a containerised API to Azure Container Apps, step by step</h3>
<p>Goal: a FastAPI service (see <a href="#/topic/fde-fastapi">FastAPI</a>) packaged as a Docker image, running on Container Apps with HTTPS, a managed identity, secrets from Key Vault and logs in Log Analytics. All with the <code>az</code> CLI so it can go into a script or a pipeline.</p>

<h4>Step 0: sign in and pick the subscription</h4>
<pre><code class="language-bash">az login                                   # opens a browser; use --tenant TENANT_ID for a customer tenant
az account list -o table                   # see which subscriptions you can use
az account set --subscription "contoso-dev-ai"
az extension add --name containerapp --upgrade
az provider register --namespace Microsoft.App
az provider register --namespace Microsoft.OperationalInsights</code></pre>
<p>Provider registration is a one-time step per subscription. In a customer tenant you may not have permission to do it; ask the platform team.</p>

<h4>Step 1: variables and a resource group</h4>
<pre><code class="language-bash">RG=rg-assistant-dev
LOC=westeurope
ACR=acrassistantdev01          # globally unique, lowercase letters and digits
ENV=cae-assistant-dev
APP=ca-assistant-api
KV=kv-assistant-dev-01
ID=id-assistant-dev

az group create -n $RG -l $LOC --tags project=assistant env=dev owner=fde</code></pre>

<h4>Step 2: a container registry, and build the image in Azure</h4>
<pre><code class="language-bash">az acr create -g $RG -n $ACR --sku Basic
# build in the cloud from the local folder (no local Docker needed, also works on an ARM Mac)
az acr build -r $ACR -t assistant-api:1.0.0 .</code></pre>
<p><code>az acr build</code> builds for linux/amd64 inside Azure, which avoids the "built on an Apple Silicon Mac, crashes with exec format error" problem.</p>

<h4>Step 3: a user-assigned identity with only the roles it needs</h4>
<pre><code class="language-bash">az identity create -g $RG -n $ID
ID_RES=$(az identity show -g $RG -n $ID --query id -o tsv)
ID_PRINCIPAL=$(az identity show -g $RG -n $ID --query principalId -o tsv)
ID_CLIENT=$(az identity show -g $RG -n $ID --query clientId -o tsv)

ACR_ID=$(az acr show -n $ACR --query id -o tsv)
az role assignment create --assignee-object-id $ID_PRINCIPAL \
  --assignee-principal-type ServicePrincipal --role AcrPull --scope $ACR_ID</code></pre>

<h4>Step 4: Key Vault with a secret, and give the identity read access</h4>
<pre><code class="language-bash">az keyvault create -g $RG -n $KV -l $LOC --enable-rbac-authorization true
KV_ID=$(az keyvault show -n $KV --query id -o tsv)

# you need a data-plane role yourself to write the secret
ME=$(az ad signed-in-user show --query id -o tsv)
az role assignment create --assignee $ME --role "Key Vault Secrets Officer" --scope $KV_ID
az keyvault secret set --vault-name $KV -n DATABASE-URL --value "postgresql://..."

az role assignment create --assignee-object-id $ID_PRINCIPAL \
  --assignee-principal-type ServicePrincipal --role "Key Vault Secrets User" --scope $KV_ID</code></pre>
<p>Role assignments can take a minute or two to apply. A 403 right after assigning is often just that delay.</p>

<h4>Step 5: the Container Apps environment and the app</h4>
<pre><code class="language-bash">az containerapp env create -g $RG -n $ENV -l $LOC     # also creates a Log Analytics workspace

az containerapp create -g $RG -n $APP --environment $ENV \
  --image $ACR.azurecr.io/assistant-api:1.0.0 \
  --user-assigned $ID_RES \
  --registry-server $ACR.azurecr.io --registry-identity $ID_RES \
  --target-port 8000 --ingress external \
  --cpu 0.5 --memory 1.0Gi \
  --min-replicas 0 --max-replicas 5 \
  --secrets "db-url=keyvaultref:https://$KV.vault.azure.net/secrets/DATABASE-URL,identityref:$ID_RES" \
  --env-vars "DATABASE_URL=secretref:db-url" "AZURE_CLIENT_ID=$ID_CLIENT" "LOG_LEVEL=info"

az containerapp show -g $RG -n $APP --query properties.configuration.ingress.fqdn -o tsv</code></pre>
<p>What each part does:</p>
<ul>
  <li><code>--registry-identity</code>: pull the image with the managed identity, no registry password.</li>
  <li><code>keyvaultref:</code> secret: Container Apps fetches the value from Key Vault with the identity. Your config never contains the value.</li>
  <li><code>secretref:</code>: exposes that secret as an environment variable to the container.</li>
  <li><code>--target-port 8000</code>: the port your app listens on inside the container (uvicorn on 0.0.0.0:8000).</li>
  <li><code>--min-replicas 0</code>: scales to zero when idle (cheap for dev; first request has a cold start). Use 1 or more in production.</li>
</ul>

<h4>Step 6: add a health probe and scale rule, then roll out a new version</h4>
<pre><code class="language-bash"># scale on concurrent HTTP requests per replica
az containerapp update -g $RG -n $APP \
  --scale-rule-name http-rule --scale-rule-type http --scale-rule-http-concurrency 50

# new version: build, then update the image -&gt; creates a new revision
az acr build -r $ACR -t assistant-api:1.0.1 .
az containerapp update -g $RG -n $APP --image $ACR.azurecr.io/assistant-api:1.0.1

az containerapp revision list -g $RG -n $APP -o table
az containerapp logs show -g $RG -n $APP --follow --tail 50</code></pre>
<p>Health probes (liveness, readiness, startup) are set in the app's YAML template (<code>az containerapp update --yaml app.yaml</code>) the same way as in Kubernetes.</p>

<h4>Step 7: safe rollout with traffic splitting</h4>
<pre><code class="language-bash">az containerapp revision set-mode -g $RG -n $APP --mode multiple
# send 10% to the new revision, keep 90% on the old one
az containerapp ingress traffic set -g $RG -n $APP \
  --revision-weight ca-assistant-api--v101=10 ca-assistant-api--v100=90
# rollback = put 100% back on the old revision
az containerapp ingress traffic set -g $RG -n $APP --revision-weight ca-assistant-api--v100=100</code></pre>
<p>Revision names come from <code>az containerapp revision list</code> (or set a suffix with <code>--revision-suffix v101</code> on update).</p>

<h4>Step 8: CI with GitHub Actions and no stored secrets</h4>
<p>Create an app registration with a <em>federated credential</em> for your repo and branch, give it AcrPush on the registry and "Container Apps Contributor" (or Contributor) on the resource group, then use <code>azure/login</code> with OIDC. The workflow keeps the client, tenant and subscription IDs (not secrets) as repository variables. More on pipelines in <a href="#/topic/cloud-cicd">CI/CD</a>.</p>
<pre><code class="language-yaml">permissions:
  id-token: write      # lets the job request an OIDC token
  contents: read
steps:
  - uses: actions/checkout@v4
  - uses: azure/login@v2
    with:
      client-id: \${{ vars.AZURE_CLIENT_ID }}
      tenant-id: \${{ vars.AZURE_TENANT_ID }}
      subscription-id: \${{ vars.AZURE_SUBSCRIPTION_ID }}
  - run: |
      az acr build -r acrassistantdev01 -t assistant-api:\${{ github.sha }} .
      az containerapp update -g rg-assistant-dev -n ca-assistant-api \
        --image acrassistantdev01.azurecr.io/assistant-api:\${{ github.sha }}</code></pre>

<h3>Example 2: the same app in a locked-down customer tenant</h3>
<p>The customer says: "No public endpoints. Everything private. Our firewall controls egress." The changes:</p>
<ol>
  <li><strong>Environment in their spoke VNet:</strong> <code>az containerapp env create ... --infrastructure-subnet-resource-id SUBNET_ID --internal-only true</code>. The app gets a private IP; their Application Gateway or Front Door (with Private Link) publishes it to staff.</li>
  <li><strong>Private endpoints</strong> for ACR (Premium SKU needed), Key Vault, Storage, Postgres, Azure OpenAI and AI Search, each with its private DNS zone linked to the VNet (often central IT creates the zones in the hub).</li>
  <li><strong>Disable public network access</strong> on each of those resources once the private path works.</li>
  <li><strong>Egress allow-list:</strong> send the firewall team the exact FQDNs your app needs (for example your licence server or telemetry endpoint). Nothing else will work.</li>
  <li><strong>Build agents:</strong> a GitHub-hosted runner cannot reach a private ACR. Use a self-hosted runner inside the VNet, ACR Tasks with a dedicated agent pool, or ask the customer to import a signed image you publish.</li>
</ol>
<pre><code class="language-bash"># private endpoint for the Key Vault (DNS zone link usually already in the hub)
az network private-endpoint create -g $RG -n pe-kv-assistant \
  --vnet-name vnet-spoke-ai --subnet snet-private-endpoints \
  --private-connection-resource-id $KV_ID --group-id vault \
  --connection-name kv-conn

# test from inside the VNet (e.g. a jump box or a debug container)
nslookup kv-assistant-dev-01.vault.azure.net      # should return 10.x.x.x, not a public IP</code></pre>

<h3>Example 3: enterprise RAG on Azure</h3>
<div class="diagram">
<pre>
 SharePoint / Blob "policies" container
        │  (indexer on a schedule, or Event Grid on BlobCreated)
        ▼
 AI Search skillset: crack PDF → chunk → embed (Azure OpenAI embedding deployment)
        ▼
 AI Search index: content, contentVector, title, url, allowedGroups[]
        ▲
        │ hybrid query + semantic ranker + filter allowedGroups/any(g: search.in(g, userGroups))
 FastAPI on Container Apps (managed identity) ──► Azure OpenAI chat deployment ──► answer + citations
        ▲
 Employee signs in with Entra ID (OIDC) → token carries group IDs
</pre>
</div>
<ul>
  <li>Identity: the API's managed identity has "Search Index Data Reader" on the search service and "Cognitive Services OpenAI User" on the OpenAI resource. The indexer's identity has "Storage Blob Data Reader" on the source.</li>
  <li>Security trimming with group filters, so retrieval respects who can see what.</li>
  <li>Evaluate retrieval separately from answers (see <a href="#/topic/ai-rag">RAG</a>).</li>
</ul>

<h3>Example 4: mapping my AWS setup to Azure</h3>
<table>
  <thead><tr><th>What I used on AWS</th><th>Azure equivalent</th><th>What changes</th></tr></thead>
  <tbody>
    <tr><td>Secrets Manager for backend service secrets</td><td>Key Vault</td><td>Names use dashes; read with managed identity; Container Apps can reference them directly</td></tr>
    <tr><td>SQS for background jobs</td><td>Service Bus queue or Storage Queue</td><td>Peek-lock + complete instead of delete-after-receive; built-in DLQ</td></tr>
    <tr><td>S3 for files</td><td>Blob Storage</td><td>SAS tokens instead of presigned URLs; data-plane roles</td></tr>
    <tr><td>Docker Compose + Caddy on a VM</td><td>Container Apps</td><td>Platform gives HTTPS, scaling and revisions; no reverse proxy to run</td></tr>
    <tr><td>GitHub Actions with stored keys</td><td>GitHub Actions + OIDC federated credential</td><td>No long-lived secret in the repo</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Role assignment delay</h3>
<p>You assign "Key Vault Secrets User" and the app still gets 403 for a few minutes. Role assignments propagate with a delay (and cached tokens keep old claims). Wait, restart the revision, and only then debug further.</p>

<h3>2. Azure Policy denies your deployment</h3>
<p>"RequestDisallowedByPolicy" on create. A policy higher up forbids public IPs, a region, a SKU, or requires tags. Read the policy name in the error, then comply (add tags, use an allowed region) or ask the platform team for an exemption.</p>

<h3>3. Private endpoint works, DNS does not</h3>
<p>The endpoint exists, but the hostname still resolves to a public IP because the private DNS zone is missing, not linked to your VNet, or the customer uses custom DNS servers that do not forward to Azure DNS (168.63.129.16). Always test with <code>nslookup</code> from inside the VNet.</p>

<h3>4. Region and model availability</h3>
<p>The model or feature you need (a new GPT version, semantic ranker, a GPU SKU) is not in the customer's approved region, or has no quota there. Check model availability and quota in the target region before you promise a date.</p>

<h3>5. Global deployments and data residency</h3>
<p>Global Standard OpenAI deployments can process data in any region. An EU customer with strict residency rules may require Data Zone EU or regional Standard deployments. Ask legal's requirement before choosing.</p>

<h3>6. Postgres networking chosen at create time</h3>
<p>Flexible Server's public vs private (VNet-integrated) access cannot be switched later. Choosing wrong means recreate and migrate. Confirm the network design first.</p>

<h3>7. Soft-deleted names</h3>
<p>Key Vaults and Azure OpenAI / AI services resources are soft-deleted. Recreating with the same name fails until you purge (if allowed) or wait. Use unique suffixes in dev.</p>

<h3>8. Image architecture</h3>
<p>Image built on an Apple Silicon Mac is linux/arm64; Container Apps runs linux/amd64. Symptom: revision fails with "exec format error". Build with <code>az acr build</code> or <code>docker buildx build --platform linux/amd64</code>.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>9. Keys and connection strings in env vars</h3>
<p>Storage account keys, OpenAI API keys and client secrets pasted into app settings. They leak into logs, screenshots and support tickets, and many tenants disable key auth anyway. Use managed identity + RBAC; where a secret is unavoidable, keep it in Key Vault and reference it.</p>

<h3>10. Asking for Owner or Contributor on the subscription</h3>
<p>It slows approval by weeks and fails least-privilege review. Ask for a dedicated resource group, Contributor on that resource group only, and "Role Based Access Control Administrator" limited to assigning specific roles, or hand them IaC to run themselves.</p>

<h3>11. Click-ops in the portal</h3>
<p>Works for a demo, then nobody can reproduce prod or create a second environment. Capture everything in Bicep, Terraform or at least a reviewed <code>az</code> script from the start.</p>

<h3>12. One resource group for everything</h3>
<p>Dev and prod in one group, shared with other teams. You cannot delete cleanly, budgets mix, and RBAC is too broad. One resource group per app per environment.</p>

<h3>13. Forgetting always-on costs after a pilot</h3>
<p>The pilot ends but AI Search, a Provisioned deployment, Application Gateway and Log Analytics keep billing. Put an end date tag on pilot resources and delete the resource group when done.</p>

<h3>14. Ignoring 429s from Azure OpenAI</h3>
<p>Load test hits the TPM quota and the app shows raw errors. Implement retry with exponential backoff that honours <code>retry-after</code>, queue long jobs, ask for more quota, or spread across regions/deployments behind API Management.</p>

<h3>15. Logging full prompts with customer data</h3>
<p>Application Insights ends up holding sensitive documents with broad read access and long retention. Redact, sample, and agree a retention period with the customer.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. You know AWS. How would you get productive on Azure quickly?</div>
  <div class="qa-answer">
    <p>I map services first: IAM to Entra ID plus Azure RBAC, ECS/Fargate to Container Apps, S3 to Blob Storage, SQS to Service Bus or Storage Queues, Secrets Manager to Key Vault, CloudWatch to Azure Monitor and App Insights, VPC to VNet, PrivateLink to Private Endpoint. Then I spend real time on the parts that do not map cleanly: the tenant → subscription → resource group hierarchy, role assignments with scopes, control plane vs data plane roles, managed identities, and Azure Policy. Finally I deploy one small containerised API end to end with the <code>az</code> CLI, because doing it once teaches more than reading. I'm honest that my production work so far is on AWS (SQS, S3, Secrets Manager); the concepts carry over.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain tenant, subscription and resource group.</div>
  <div class="qa-answer">
    <p>A tenant is one Entra ID directory, usually one company, holding users, groups and app registrations. Subscriptions sit under the tenant (often grouped in management groups) and are the billing and access boundary, roughly an AWS account. Resource groups are folders inside a subscription for resources that share a lifecycle; every resource is in exactly one. Role assignments and policies set at a higher level inherit downwards, so a policy on a management group can block what you do in your own resource group.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What is a managed identity and why does a security team prefer it?</div>
  <div class="qa-answer">
    <p>It is an identity in Entra ID that Azure attaches to a resource like a Container App, Function or VM. The app asks the local identity endpoint for a token and uses it to call Key Vault, Storage or Azure OpenAI. No secret exists in code, config or CI, Azure rotates the credentials, and access is controlled with normal role assignments that show up in audits. System-assigned lives and dies with the resource; user-assigned is a separate resource you can pre-approve and share. It is the same idea as an IAM role attached to an ECS task.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. Your app gets 403 reading blobs even though it has Contributor on the storage account. Why?</div>
  <div class="qa-answer">
    <p>Contributor is a control-plane role: it can manage the storage account but cannot read the data with Entra ID auth. The app needs a data-plane role such as "Storage Blob Data Reader" on the account or, better, on the one container. Other things to check: the role was just assigned and has not propagated, the app uses a different identity than expected (set <code>AZURE_CLIENT_ID</code> for a user-assigned one), or a firewall / disabled public access blocks the call (that usually shows as 403 with an authorization or network message, so read it).</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Walk me through deploying a containerised API to Azure.</div>
  <div class="qa-answer">
    <p>Resource group with tags. Azure Container Registry, and build the image with <code>az acr build</code> so it is amd64. A user-assigned managed identity with AcrPull on the registry and Key Vault Secrets User on the vault. Secrets in Key Vault. A Container Apps environment (which brings a Log Analytics workspace), then <code>az containerapp create</code> with the image, the identity for registry pull, Key Vault secret references exposed as env vars, target port, ingress, CPU/memory, min/max replicas, and probes. New versions create new revisions; I can split traffic for a canary and roll back by moving traffic. CI uses GitHub Actions with an OIDC federated credential, so no secret lives in the repo. I'd capture it all in Bicep or Terraform once it works.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Container Apps, App Service, Functions or AKS: how do you choose?</div>
  <div class="qa-answer">
    <p>Container Apps for most new containerised APIs and workers: HTTPS, autoscaling incl. scale to zero, revisions, little ops. App Service when the customer already standardises on it for web apps. Functions for small event handlers (blob uploaded, queue message, timer). AKS when the customer already runs Kubernetes, wants our workload in their cluster, or we need full control (custom operators, GPUs with specific setups, sidecars). I also ask who will operate it after we leave; a team without Kubernetes skills should not inherit an AKS cluster.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. The customer's tenant has public network access disabled everywhere. What changes in your design?</div>
  <div class="qa-answer">
    <p>The Container Apps environment goes into a subnet of their spoke VNet with internal-only ingress, published through their Application Gateway or Front Door. Every PaaS dependency (ACR Premium, Key Vault, Storage, Postgres, Azure OpenAI, AI Search) gets a private endpoint with the right private DNS zone linked to the VNet. Egress goes through their firewall, so I give them an FQDN allow-list early. CI cannot push from a public runner to a private registry, so I need a self-hosted runner in the VNet or an image import process. I test DNS from inside the VNet with <code>nslookup</code> before debugging code.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How is Azure OpenAI different from calling OpenAI directly?</div>
  <div class="qa-answer">
    <p>You create a resource in the customer's subscription and region, deploy specific models under deployment names, and call those names with an <code>api-version</code>. Quota is TPM per model, region and subscription. Auth can use Entra ID with the "Cognitive Services OpenAI User" role instead of keys. Content filters are on by default and return their own error. Data stays within the customer's Azure agreement and is not used for training; the deployment type (Standard, Data Zone, Global, Provisioned) controls where processing happens and whether throughput is reserved. New models can arrive later than on OpenAI's own API, and not in every region.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. Design RAG over a customer's SharePoint and Blob documents on Azure.</div>
  <div class="qa-answer">
    <p>Documents land in Blob Storage (or are pulled from SharePoint). An AI Search indexer with a skillset cracks, chunks and embeds them using an Azure OpenAI embedding deployment, and stores content, vector, metadata and allowed group IDs per chunk. At query time the API (managed identity) runs a hybrid keyword + vector query with the semantic ranker, filtered by the user's Entra group claims, then sends the top chunks to a chat deployment with instructions to cite sources. Everything behind private endpoints. I measure retrieval recall and answer faithfulness on a set of their real questions before going live.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. What will the customer's IT and security team ask you?</div>
  <div class="qa-answer">
    <ul>
      <li>Which resources will you create, in which region, and what will they cost per month?</li>
      <li>What permissions do you need, at what scope, for how long? (Bring a list of role + scope.)</li>
      <li>How does the app authenticate to each service? (Managed identity, no keys.)</li>
      <li>Is anything exposed publicly? What are the inbound and outbound network flows? (Bring a diagram and an FQDN list.)</li>
      <li>Where does data go, is it stored, for how long, and is it used for training?</li>
      <li>How are secrets managed and rotated? How are images built, scanned and signed?</li>
      <li>Logging, monitoring and who gets alerted; how do we audit access?</li>
      <li>How do we patch, upgrade, back up, and remove it at the end?</li>
    </ul>
    <p>Having these answers written down before the first meeting is often the difference between a two-week and a three-month approval.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. Bicep or Terraform?</div>
  <div class="qa-answer">
    <p>Whatever the customer's platform team already uses, because they will own it. If it is my choice for an Azure-only deployment, Bicep: native, no state file, new features immediately, <code>what-if</code> previews. Terraform if the customer is multi-cloud or already has Terraform modules and a state backend. Either way, nothing in production should be created by hand in the portal.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you keep Azure costs under control during a pilot?</div>
  <div class="qa-answer">
    <p>One resource group per environment with tags, and a budget with alerts on it from day one. Prefer pay-per-use (Container Apps scaling to zero in dev, pay-per-token OpenAI) over always-on (Provisioned throughput, large AI Search tiers, AKS node pools). Cap Log Analytics ingestion in dev. Put an end-date tag on pilot resources and delete the resource group when the pilot ends. Show the customer a monthly estimate from the pricing calculator before creating anything big.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. Your Container App revision is stuck "Activation failed". How do you debug?</div>
  <div class="qa-answer">
    <p>Check <code>az containerapp revision list</code> and the system logs (<code>az containerapp logs show --type system</code>) for pull errors versus crash errors. Image pull failures: wrong image name or tag, identity missing AcrPull, or private registry unreachable. Container exits: look at console logs; common causes are wrong target port, app listening on 127.0.0.1 instead of 0.0.0.0, a missing env var or Key Vault reference the identity cannot read, an arm64 image, or a probe hitting a path that does not exist. Fix, update, and a new revision is created.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Maps AWS services to Azure without hesitation, and names where the mapping breaks (identity, hierarchy, data-plane roles).</li>
    <li>Defaults to managed identities, Key Vault and least-privilege role assignments at narrow scopes.</li>
    <li>Plans for private endpoints, private DNS and egress firewalls in customer tenants.</li>
    <li>Knows the Azure OpenAI specifics: deployments, quota, content filters, deployment types and data residency.</li>
    <li>Thinks about cost, IaC and handover to the customer's own team.</li>
    <li>Is honest about what is new to them and shows a clear way to learn it.</li>
  </ul>
</div>
` },

  ]
});
