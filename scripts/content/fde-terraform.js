window.PREP_SITE.registerTopic({
  id: "fde-terraform",
  module: "fde-cloud",
  title: "Infrastructure as Code (Terraform)",
  estimatedReadTime: "50 min",
  tags: ["fde","terraform","iac","hcl","state","modules","opentofu","pulumi","bicep","cloudformation","ci-cd","oidc","policy-as-code","gcp","aws"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Terraform lets you describe cloud infrastructure in code (HCL). You write the <strong>desired state</strong>; Terraform compares it with the <strong>state file</strong> and the real cloud, shows a <strong>plan</strong> of what it will create, change or destroy, and then <strong>applies</strong> it through provider plugins (Google, AWS, Azure and hundreds more).</p>
  <p class="interview-say-why"><span>Why it matters</span> An FDE deploys the same stack into many customer accounts. Code makes every deployment repeatable, reviewable by the customer's security team before anything runs, easy to tear down after a pilot, and easy to hand over to the customer's own platform team.</p>
  <p class="interview-say-stop"><span>Stop here</span> "I have not run Terraform in production yet; my infrastructure work has been Docker Compose, a deploy script and GitHub Actions. My approach would be: remote state with locking, small modules, plan on every PR, apply on merge through OIDC, and nothing created by hand in the console."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Code → plan → apply, with state as Terraform's memory.</strong> Providers talk to cloud APIs; resources are things Terraform owns; data sources read things it does not own; variables in, outputs out, locals in between; state lives in a remote, locked, encrypted backend; modules make it reusable; CI runs plan on PR and apply on merge.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Declarative:</strong> you say "this bucket should exist with these settings", not "run create-bucket". Terraform works out the order from references between resources (a dependency graph).</li>
    <li><strong>Core workflow:</strong> <code>init</code> (download providers, set up backend) → <code>fmt</code> / <code>validate</code> → <code>plan</code> (diff) → <code>apply</code> (make it so) → <code>destroy</code> (remove it all).</li>
    <li><strong>State</strong> maps your code to real resource IDs. Keep it in a <strong>remote backend</strong> (GCS bucket, S3 bucket, Azure Storage, HCP Terraform) with <strong>locking</strong>, versioning and encryption. Never commit it; it can contain secrets.</li>
    <li><strong>Drift</strong> = someone changed the real resource outside Terraform. <code>terraform plan</code> shows it; fix by updating code or letting apply revert it.</li>
    <li><strong>Modules</strong> = folders of <code>.tf</code> files with inputs and outputs. Use them for repeated patterns (a "cloud run service" module). Pin versions.</li>
    <li><strong>Environments:</strong> prefer one folder (and one state) per environment calling shared modules. CLI workspaces exist but are easy to misuse.</li>
    <li><strong>Import</strong> existing resources with an <code>import</code> block (Terraform 1.5+) instead of recreating them.</li>
    <li><strong>Secrets:</strong> <code>sensitive = true</code> hides values in output but they are still in state in plain text. Keep secret values in Secret Manager / Secrets Manager and protect state access.</li>
    <li><strong>CI/CD:</strong> plan on pull request (post it as a comment), apply on merge from the saved plan, cloud access through OIDC (no stored keys), manual approval for prod.</li>
    <li><strong>Alternatives:</strong> OpenTofu (open-source fork, near drop-in), Pulumi (real programming languages), CloudFormation (AWS only), Bicep (Azure only). Use whatever the customer's platform team already uses.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Local state on a laptop and "quick fixes" in the console.</strong> Two people apply at once and corrupt state, or someone edits a resource by hand and the next apply silently reverts it. Fix: remote backend with locking from day one, all changes through pull requests, read the plan before every apply, and run a scheduled plan to detect drift.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"For a customer deployment I'd write the stack as a Terraform module with clear variables: project or account, region, network IDs, names. The customer's team can read the plan before anything is created, and I can tear it all down cleanly after the pilot."</div>
  <div class="revision-say">"I'd keep state in a bucket inside the customer's own cloud with versioning and locking, give CI access through OIDC federation instead of keys, and run plan on every pull request so reviewers see exactly what changes."</div>
  <div class="revision-say">"My own deployments so far are Docker Compose with Caddy, a deploy script and GitHub Actions CI. Terraform is the next step up from that: the same 'everything in Git, reviewed, repeatable' idea, applied to the cloud resources themselves."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why infrastructure as code (IaC)</h3>
<ul>
  <li><strong>Repeatable:</strong> dev, staging and prod come from the same code, so "works in dev, fails in prod" because of a forgotten setting is much rarer.</li>
  <li><strong>Reviewable:</strong> changes go through pull requests. A security reviewer reads the code and the plan before anything happens in their cloud.</li>
  <li><strong>Auditable:</strong> Git history shows who changed what and why.</li>
  <li><strong>Recoverable:</strong> if a region or project is lost, you can rebuild it from code (data still needs backups).</li>
  <li><strong>Disposable:</strong> <code>terraform destroy</code> removes everything a pilot created. No forgotten always-on database billing for months.</li>
  <li><strong>Documentation that cannot go stale:</strong> the code <em>is</em> the description of what exists.</li>
</ul>

<h3>Why it matters for an FDE in particular</h3>
<ul>
  <li><strong>Many customers, one product.</strong> You deploy the same stack into customer A's GCP project, customer B's AWS account and customer C's Azure subscription. A module with variables beats a 40-step runbook.</li>
  <li><strong>Security review is faster.</strong> "Here is the Terraform and the plan output" answers most of "what will you create and what permissions do you need".</li>
  <li><strong>Handover.</strong> When the engagement ends, the customer's platform team owns the code and the state. Clean IaC is a deliverable.</li>
  <li><strong>Customers often require it.</strong> Many enterprise platform teams do not allow manual changes in production at all.</li>
</ul>

<h3>Where Terraform sits among the tools</h3>
<table>
  <thead><tr><th>Tool</th><th>Clouds</th><th>Language</th><th>State</th><th>Pick it when</th></tr></thead>
  <tbody>
    <tr><td>Terraform</td><td>Any (providers for AWS, GCP, Azure, Kubernetes, GitHub, Datadog, Cloudflare and many more)</td><td>HCL</td><td>State file you manage (or HCP Terraform)</td><td>Multi-cloud, or the customer already uses it. The most common choice.</td></tr>
    <tr><td>OpenTofu</td><td>Same as Terraform</td><td>HCL</td><td>Same; adds built-in state encryption</td><td>Customer wants an open-source (MPL) licence. Near drop-in for Terraform 1.5-era code.</td></tr>
    <tr><td>Pulumi</td><td>Any</td><td>TypeScript, Python, Go, C#, Java</td><td>Pulumi Cloud or self-managed backend</td><td>Team wants loops, classes and tests in a real language.</td></tr>
    <tr><td>CloudFormation / CDK</td><td>AWS only</td><td>YAML/JSON; CDK in TS, Python and others</td><td>Managed by AWS (stacks)</td><td>AWS-only shop that standardised on it.</td></tr>
    <tr><td>Bicep / ARM</td><td>Azure only</td><td>Bicep (compiles to ARM JSON)</td><td>None; Azure is the state</td><td>Azure-only shop. See <a href="#/topic/fde-azure">Azure for FDEs</a>.</td></tr>
    <tr><td>Infrastructure Manager</td><td>Google Cloud</td><td>Terraform HCL</td><td>Managed by Google</td><td>GCP customer wants Google to run Terraform for them (check current docs).</td></tr>
    <tr><td>Ansible / scripts</td><td>Any</td><td>YAML / bash</td><td>None</td><td>Configuring software on servers, not creating cloud resources.</td></tr>
  </tbody>
</table>
<p><strong>Licence note:</strong> HashiCorp moved Terraform from MPL to the Business Source License in 2023 (Terraform 1.6 onwards). OpenTofu was forked from the last MPL version and is run under the Linux Foundation. IBM acquired HashiCorp in 2025. For normal use inside a company, both are fine; the BSL limits building a competing product. Check current terms if the customer's legal team asks.</p>

<h3>Declarative vs imperative</h3>
<table>
  <thead><tr><th></th><th>Imperative (a deploy script)</th><th>Declarative (Terraform)</th></tr></thead>
  <tbody>
    <tr><td>You write</td><td>Steps: create bucket, then set policy, then...</td><td>The end result: a bucket with this policy</td></tr>
    <tr><td>Run it twice</td><td>Second run may fail ("already exists") or duplicate things</td><td>Second run does nothing (idempotent)</td></tr>
    <tr><td>Change a setting</td><td>Write a new step to update it</td><td>Edit the value; plan shows an in-place update</td></tr>
    <tr><td>Remove something</td><td>Write a delete step</td><td>Delete the block; plan shows a destroy</td></tr>
    <tr><td>Preview</td><td>Usually none</td><td><code>terraform plan</code></td></tr>
  </tbody>
</table>
<p>A deploy script and GitHub Actions (what Prakhar has used) is the imperative version. Terraform is the declarative version for cloud resources. The two work together: Terraform creates the infrastructure, the CI pipeline builds and ships the app image onto it. See <a href="#/topic/cloud-cicd">CI/CD</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Three things Terraform compares</h3>
<div class="diagram">
<pre>
   ┌───────────────────┐      ┌───────────────────┐      ┌───────────────────┐
   │  CODE (*.tf)      │      │  STATE            │      │  REAL CLOUD       │
   │  what you want    │      │  what Terraform   │      │  what actually    │
   │                   │      │  last knew about  │      │  exists now       │
   └─────────┬─────────┘      └─────────┬─────────┘      └─────────┬─────────┘
             │                          │   refresh (read APIs)    │
             │                          │◄─────────────────────────┤
             └────────────► plan = diff(code, refreshed state) ◄───┘
                                        │
                 + create    ~ update in place    -/+ replace    - destroy
                                        │
                                   apply (calls provider APIs, then writes new state)
</pre>
</div>
<ul>
  <li><strong>Code only</strong> (new block) → create.</li>
  <li><strong>State only</strong> (you deleted the block) → destroy.</li>
  <li><strong>Both, values differ</strong> → update in place, or replace if the attribute cannot change (for example a database's region or a bucket's name).</li>
  <li><strong>Real cloud differs from state</strong> (someone clicked in the console) → drift. Plan shows it and apply reverts it to match code.</li>
  <li><strong>Exists in the cloud but not in state</strong> → Terraform does not know about it at all. Import it, or reference it with a data source.</li>
</ul>

<h3>How the pieces fit</h3>
<div class="diagram">
<pre>
 terraform/
 ├── modules/
 │   └── cloud-run-service/          ◄── reusable: variables in, outputs out
 │       ├── main.tf   variables.tf   outputs.tf
 └── envs/
     ├── dev/
     │   ├── backend.tf    ──► state: gs://acme-tfstate/assistant/dev
     │   ├── main.tf       ──► module "api" { source = "../../modules/cloud-run-service" ... }
     │   └── dev.tfvars    ──► project_id = "acme-genai-dev", min_instances = 0
     └── prod/
         ├── backend.tf    ──► state: gs://acme-tfstate/assistant/prod
         ├── main.tf
         └── prod.tfvars   ──► project_id = "acme-genai-prod", min_instances = 1

 terraform init ─► providers (google, aws, random...) downloaded into .terraform/
                   exact versions recorded in .terraform.lock.hcl (commit this file)
</pre>
</div>

<h3>The dependency graph</h3>
<div class="diagram">
<pre>
 google_project_service.run ──┐
                              ▼
 google_service_account.api ──► google_cloud_run_v2_service.api ◄── google_sql_database_instance.pg
              │                              ▲
              ▼                              │
 google_secret_manager_secret_iam_member ────┘   (explicit depends_on: IAM must exist before start)

 Terraform builds this graph from references like google_service_account.api.email,
 creates independent things in parallel, and destroys in reverse order.
</pre>
</div>
<p>You rarely write the order yourself. When resource B refers to an attribute of resource A, Terraform knows A must exist first. Use <code>depends_on</code> only for hidden dependencies, such as "the IAM grant must exist before the service starts".</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Terraform reads my whole cloud." It does not. It only manages what is in its state. A bucket created by hand is invisible to Terraform until you import it. And deleting a resource block does not "forget" it; it <strong>destroys</strong> it. To stop managing something without deleting it, use a <code>removed</code> block or <code>terraform state rm</code>.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Providers and version pinning</h3>
<pre><code class="language-hcl">terraform {
  required_version = "&gt;= 1.6"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~&gt; 6.0"      # any 6.x, never 7.0 without a deliberate upgrade
    }
    random = {
      source  = "hashicorp/random"
      version = "~&gt; 3.6"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
  default_labels = { app = "assistant", managed_by = "terraform" }
}</code></pre>
<ul>
  <li>A <strong>provider</strong> is a plugin that turns HCL into API calls for one platform.</li>
  <li><code>~&gt; 6.0</code> means "6.x but not 7". Major versions can rename or remove attributes.</li>
  <li><code>.terraform.lock.hcl</code> records exact provider versions and checksums. Commit it so CI and teammates use the same versions.</li>
  <li><strong>Several configurations of one provider</strong> (two regions, two accounts) use <code>alias</code>: <code>provider "aws" { alias = "us" region = "us-east-1" }</code>, then <code>provider = aws.us</code> on a resource.</li>
  <li>Authentication comes from the environment, not the code: Application Default Credentials for Google, the AWS credential chain, Azure CLI or OIDC. Never put keys in <code>.tf</code> files.</li>
</ul>

<h3>2. Resources and data sources</h3>
<pre><code class="language-hcl"># RESOURCE: Terraform creates and owns it
resource "google_storage_bucket" "docs" {
  name                        = "\${var.project_id}-docs"
  location                    = var.region
  uniform_bucket_level_access = true
  force_destroy               = false
  versioning { enabled = true }
}

# DATA SOURCE: read something Terraform does not own (made by another team)
data "google_compute_network" "shared" {
  name    = "shared-vpc"
  project = var.network_project_id
}

# reference syntax: TYPE.NAME.ATTRIBUTE  /  data.TYPE.NAME.ATTRIBUTE
output "network_id" { value = data.google_compute_network.shared.id }</code></pre>
<p>In a customer's cloud, data sources are how you plug into things you must not touch: their VPC, their DNS zone, their KMS key. You reference them; you never manage them.</p>

<h3>3. Variables, outputs and locals</h3>
<pre><code class="language-hcl"># variables.tf: inputs
variable "project_id" {
  type        = string
  description = "GCP project to deploy into"
}

variable "env" {
  type = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.env)
    error_message = "env must be dev, staging or prod."
  }
}

variable "min_instances" {
  type    = number
  default = 0
}

# locals: computed values used in many places
locals {
  name   = "assistant-\${var.env}"
  labels = { app = "assistant", env = var.env, owner = "fde" }
}

# outputs.tf: values other code or people need
output "service_url" {
  value = google_cloud_run_v2_service.api.uri
}</code></pre>
<p>Ways to set variables, from lowest to highest priority: defaults in the variable block, environment variables (<code>TF_VAR_env=prod</code>), <code>terraform.tfvars</code>, <code>*.auto.tfvars</code>, and finally <code>-var-file=prod.tfvars</code> / <code>-var="env=prod"</code> on the command line. Keep secrets out of tfvars files in Git.</p>

<h3>4. Expressions you will use daily</h3>
<pre><code class="language-hcl"># count: N copies, or 0/1 to make a resource optional
resource "google_monitoring_uptime_check_config" "api" {
  count        = var.env == "prod" ? 1 : 0
  display_name = "\${local.name}-uptime"
  # ...
}

# for_each: one resource per map key (stable addresses; preferred over count for lists of things)
variable "secrets" {
  type    = set(string)
  default = ["db-url", "partner-api-key"]
}

resource "google_secret_manager_secret" "s" {
  for_each  = var.secrets
  secret_id = "\${local.name}-\${each.key}"
  replication {
    auto {}
  }
}

# for expressions and string templates
locals {
  secret_ids = { for k, s in google_secret_manager_secret.s : k =&gt; s.id }
}</code></pre>
<ul>
  <li><strong>count vs for_each:</strong> with <code>count</code>, removing the first item of a list shifts every index and Terraform wants to recreate the rest. <code>for_each</code> keys by name, so removing one item removes only that one.</li>
  <li><strong>dynamic blocks</strong> generate repeated nested blocks (for example several <code>env</code> blocks in a container) from a map.</li>
  <li><strong>Useful functions:</strong> <code>merge</code>, <code>lookup</code>, <code>try</code>, <code>coalesce</code>, <code>jsonencode</code>, <code>templatefile</code>, <code>cidrsubnet</code>, <code>toset</code>. Try them in <code>terraform console</code>.</li>
</ul>

<h3>5. Lifecycle and meta-arguments</h3>
<pre><code class="language-hcl">resource "google_sql_database_instance" "pg" {
  # ...
  deletion_protection = true            # provider-level guard (GCP)

  lifecycle {
    prevent_destroy = true              # Terraform refuses any plan that destroys this
    ignore_changes  = [settings[0].disk_size]   # auto-grown disk: do not fight it
  }
}

resource "google_cloud_run_v2_service" "api" {
  # ...
  lifecycle {
    ignore_changes = [template[0].containers[0].image]   # CI deploys new images, not Terraform
  }
}</code></pre>
<ul>
  <li><code>create_before_destroy</code>: build the replacement first, then delete the old one (avoid downtime for replaced resources).</li>
  <li><code>prevent_destroy</code>: a safety catch on databases and buckets with real data.</li>
  <li><code>ignore_changes</code>: let something else own an attribute (CI owns the image tag; an autoscaler owns the replica count).</li>
  <li><code>replace_triggered_by</code>: force replacement when another resource changes.</li>
  <li><code>depends_on</code>: only for hidden dependencies Terraform cannot see from references.</li>
</ul>

<h3>6. State, backends and locking</h3>
<ul>
  <li><strong>What state holds:</strong> every managed resource's address (<code>google_storage_bucket.docs</code>), real ID, and all attributes, including generated passwords and connection strings.</li>
  <li><strong>Remote backend:</strong> store state in a shared place so CI and teammates use the same copy.</li>
  <li><strong>Locking:</strong> only one <code>apply</code> at a time. The GCS and Azure backends lock natively. The S3 backend supports native lock files (<code>use_lockfile = true</code>, Terraform 1.10+); the older DynamoDB lock table is deprecated (check current docs).</li>
  <li><strong>Protect it:</strong> versioning on the bucket (undo a bad write), encryption, and IAM so only CI and a few admins can read it.</li>
  <li><strong>One state per environment and per component.</strong> Smaller states mean faster plans and a smaller blast radius.</li>
</ul>
<pre><code class="language-hcl"># GCP: state in a GCS bucket (locking built in)
terraform {
  backend "gcs" {
    bucket = "acme-tfstate"
    prefix = "assistant/dev"
  }
}

# AWS: state in S3 with native locking
terraform {
  backend "s3" {
    bucket       = "acme-tfstate"
    key          = "assistant/dev/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}</code></pre>
<p>The backend block cannot use variables. Pass values at init time instead: <code>terraform init -backend-config="prefix=assistant/prod"</code>. The state bucket itself is created once, by hand or by a small separate "bootstrap" config.</p>
<p>State commands (use with care, always with a backup):</p>
<pre><code class="language-bash">terraform state list                         # what Terraform manages
terraform state show google_storage_bucket.docs
terraform state mv  google_storage_bucket.docs module.storage.google_storage_bucket.docs
terraform state rm  google_storage_bucket.legacy   # stop managing, do NOT delete
terraform force-unlock LOCK_ID               # only if a crashed run left a stale lock</code></pre>
<p>Prefer <code>moved</code> and <code>removed</code> blocks in code over <code>state mv</code> and <code>state rm</code>: they are reviewed in a PR and run in CI like any other change.</p>
<pre><code class="language-hcl">moved {
  from = google_storage_bucket.docs
  to   = module.storage.google_storage_bucket.docs
}

removed {
  from = google_storage_bucket.legacy
  lifecycle { destroy = false }   # forget it, keep the real bucket
}</code></pre>

<h3>7. Plan and apply workflow</h3>
<pre><code class="language-bash">terraform init                      # providers + backend
terraform fmt -check -recursive     # formatting (CI fails if not formatted)
terraform validate                  # syntax and types
terraform plan -var-file=dev.tfvars -out=tfplan
terraform show tfplan               # read it; look for "destroy" and "must be replaced"
terraform apply tfplan              # applies exactly what you reviewed
terraform output -json              # values for scripts or the next stage</code></pre>
<ul>
  <li><strong>Read the summary line:</strong> "Plan: 3 to add, 1 to change, 0 to destroy." Any unexpected destroy or <code>-/+</code> (replace) on a database is a stop sign.</li>
  <li><strong>Saved plans:</strong> <code>apply tfplan</code> does exactly what was reviewed. If state changed since the plan, apply refuses and you re-plan.</li>
  <li><code>terraform plan -refresh-only</code>: show drift without proposing code changes; <code>apply -refresh-only</code> accepts the real values into state.</li>
  <li><code>terraform apply -replace=ADDRESS</code>: force-recreate one resource (replaces the old <code>taint</code> command).</li>
  <li><code>terraform plan -detailed-exitcode</code>: exit 0 = no changes, 2 = changes, 1 = error. Handy for drift detection jobs.</li>
</ul>

<h3>8. Modules</h3>
<pre><code class="language-hcl">module "api" {
  source = "../../modules/cloud-run-service"     # local path
  # source  = "git::https://github.com/acme/tf-modules.git//cloud-run-service?ref=v1.4.0"
  # source  = "terraform-google-modules/..."      # public registry (pin version =)

  name          = local.name
  project_id    = var.project_id
  region        = var.region
  image         = var.image
  min_instances = var.min_instances
  labels        = local.labels
}

output "url" { value = module.api.url }</code></pre>
<ul>
  <li>A module is just a folder. The root folder you run <code>terraform</code> in is the <em>root module</em>; the ones it calls are <em>child modules</em>.</li>
  <li><strong>Good module:</strong> one job (a service, a database, a network), few required inputs with sensible defaults, outputs for what callers need, a README with an example.</li>
  <li><strong>Pin versions</strong> (<code>?ref=v1.4.0</code> or <code>version = "1.4.0"</code>). Unpinned modules change under you.</li>
  <li><strong>Avoid deep nesting</strong> (modules inside modules inside modules). Two levels is usually plenty.</li>
  <li>Public registry modules (for VPCs, EKS, GKE) save weeks, but read what they create.</li>
</ul>

<h3>9. Environments: folders vs workspaces</h3>
<table>
  <thead><tr><th></th><th>Folder per environment</th><th>CLI workspaces</th></tr></thead>
  <tbody>
    <tr><td>How</td><td><code>envs/dev</code>, <code>envs/prod</code>, each with its own backend and tfvars, calling shared modules</td><td>One folder; <code>terraform workspace new prod</code> gives a separate state under the same backend</td></tr>
    <tr><td>Differences between envs</td><td>Explicit, visible in each folder</td><td>Hidden in <code>terraform.workspace</code> conditionals</td></tr>
    <tr><td>Access control</td><td>Different backends, different credentials for prod</td><td>Same backend and usually same credentials</td></tr>
    <tr><td>Risk</td><td>Some duplication</td><td>Easy to apply to the wrong workspace</td></tr>
    <tr><td>Good for</td><td>Long-lived dev/staging/prod (recommended)</td><td>Short-lived copies, such as a per-branch preview stack</td></tr>
  </tbody>
</table>
<p>Tools like Terragrunt reduce folder duplication. HCP Terraform "workspaces" are a different, richer concept (one workspace = one state + variables + runs).</p>

<h3>10. Importing existing resources</h3>
<p>Common in customer work: "we created the bucket and VPC by hand last year, please bring them under Terraform".</p>
<pre><code class="language-hcl"># import.tf (Terraform 1.5+): reviewed in a PR like any change
import {
  to = google_storage_bucket.docs
  id = "acme-genai-prod-docs"
}</code></pre>
<pre><code class="language-bash"># let Terraform draft the resource block for you, then clean it up
terraform plan -generate-config-out=generated.tf
# iterate until plan shows: 1 to import, 0 to add, 0 to change, 0 to destroy
terraform apply</code></pre>
<p>The goal is a plan with <strong>zero changes</strong> after import. If plan wants to change the resource, your code does not yet match reality; fix the code, not the resource. The older command form <code>terraform import ADDRESS ID</code> still works but is not reviewable in a PR.</p>

<h3>11. Secrets in Terraform</h3>
<ul>
  <li><code>sensitive = true</code> on a variable or output hides it in plan and apply output. It is <strong>still stored in state in plain text</strong>.</li>
  <li>Anything a resource generates (a <code>random_password</code>, a database password, a service account key) ends up in state. So the state bucket must be treated like a secret store: encrypted, versioned, tightly restricted.</li>
  <li><strong>Better patterns:</strong>
    <ul>
      <li>Let the cloud generate and keep the secret: AWS RDS <code>manage_master_user_password = true</code> stores the password in Secrets Manager and Terraform never sees it.</li>
      <li>Create the <em>secret container</em> (name, IAM) in Terraform; set the <em>value</em> outside Terraform (a one-off command or a rotation function).</li>
      <li>Use IAM authentication instead of passwords where possible (Cloud SQL IAM auth, RDS IAM auth).</li>
      <li>Newer Terraform has <strong>ephemeral</strong> values and <strong>write-only</strong> arguments (1.10 / 1.11) that are never written to state; provider support is growing (check current docs).</li>
    </ul>
  </li>
  <li>Never commit <code>*.tfstate</code>, <code>*.tfvars</code> with secrets, or <code>.terraform/</code>. Add them to <code>.gitignore</code>. Run a secret scanner in CI.</li>
</ul>
<p>Prakhar's real experience moving seven services' secrets into AWS Secrets Manager is the same principle: secrets live in the secret store, code only references them by name.</p>

<h3>12. CI/CD for Terraform</h3>
<div class="diagram">
<pre>
 feature branch ──► pull request
                     │  CI job (read-only cloud role via OIDC):
                     │    fmt -check ─► validate ─► tflint / checkov ─► plan -out=tfplan
                     │    post plan summary as PR comment; upload tfplan as artifact
                     ▼
               human review of code + plan  (security reviews IAM / network changes)
                     │ merge to main
                     ▼
               CI job (write role via OIDC, "prod" environment needs approval):
                    plan again (or reuse artifact) ─► apply ─► post result
                     │
 nightly job:  plan -detailed-exitcode ─► exit 2 = drift ─► alert the team
</pre>
</div>
<ul>
  <li><strong>OIDC to the cloud:</strong> GitHub Actions requests an OIDC token; AWS (<code>aws-actions/configure-aws-credentials</code> with <code>role-to-assume</code>), Google (<code>google-github-actions/auth</code> with Workload Identity Federation) or Azure (<code>azure/login</code> with a federated credential) swaps it for short-lived credentials. No access keys in GitHub secrets.</li>
  <li><strong>Two roles:</strong> plan uses a read-only role (it can run on any PR); apply uses a write role restricted to the <code>main</code> branch and a protected environment.</li>
  <li><strong>Concurrency:</strong> one apply per state at a time (<code>concurrency:</code> group in GitHub Actions) on top of state locking.</li>
  <li><strong>Tools that do this for you:</strong> HCP Terraform, Atlantis (plan/apply from PR comments), Spacelift, env0. Plain GitHub Actions is fine for small teams.</li>
</ul>
<pre><code class="language-yaml">name: terraform
on:
  pull_request:
    paths: ["infra/**"]
  push:
    branches: [main]
    paths: ["infra/**"]

permissions:
  id-token: write          # needed for OIDC
  contents: read
  pull-requests: write     # to comment the plan

concurrency: terraform-dev

jobs:
  terraform:
    runs-on: ubuntu-latest
    environment: \${{ github.event_name == 'push' &amp;&amp; 'dev-apply' || 'dev-plan' }}
    defaults:
      run:
        working-directory: infra/envs/dev
    steps:
      - uses: actions/checkout@v4
      - uses: google-github-actions/auth@v2
        with:
          workload_identity_provider: \${{ vars.WIF_PROVIDER }}
          service_account: \${{ vars.TF_SERVICE_ACCOUNT }}
      - uses: hashicorp/setup-terraform@v3
      - run: terraform init -input=false
      - run: terraform fmt -check -recursive
      - run: terraform validate
      - run: terraform plan -input=false -out=tfplan
      - if: github.event_name == 'push'
        run: terraform apply -input=false tfplan</code></pre>
<p>The pipeline basics (triggers, environments, approvals) are in <a href="#/topic/cloud-cicd">CI/CD</a>.</p>

<h3>13. Policy as code</h3>
<ul>
  <li><strong>Static checks on code:</strong> <code>tflint</code> (provider-aware lint), Checkov or Trivy (formerly tfsec) for security mistakes: public buckets, open security groups, missing encryption.</li>
  <li><strong>Checks on the plan:</strong> <code>terraform show -json tfplan &gt; plan.json</code>, then evaluate it with Open Policy Agent (OPA) / Conftest rules in Rego, or Sentinel / OPA in HCP Terraform. Examples: "every resource must have an owner label", "no Cloud Run service may allow allUsers", "only these regions".</li>
  <li><strong>Cloud-side guardrails</strong> still apply after Terraform: GCP Organization Policies, Azure Policy, AWS SCPs. Your plan can be valid and still be denied at apply time.</li>
  <li><strong>Native checks in HCL:</strong> variable <code>validation</code> blocks, resource <code>precondition</code> / <code>postcondition</code>, and <code>check</code> blocks for assertions after apply. <code>terraform test</code> (1.6+) runs test files against modules.</li>
</ul>
<pre><code class="language-text"># policy/labels.rego (Conftest): every new GCS bucket needs an "owner" label
package main

deny[msg] {
  rc := input.resource_changes[_]
  rc.type == "google_storage_bucket"
  rc.change.actions[_] == "create"
  not rc.change.after.labels.owner
  msg := sprintf("%s is missing the 'owner' label", [rc.address])
}</code></pre>

<h3>14. Deploying into a customer's cloud account</h3>
<table>
  <thead><tr><th>Model</th><th>How</th><th>Trade-off</th></tr></thead>
  <tbody>
    <tr><td>Customer runs it</td><td>You ship a versioned module + example tfvars; their platform team runs plan and apply in their pipeline</td><td>Easiest security approval; slower iteration; you depend on their team</td></tr>
    <tr><td>You run it with delegated access</td><td>They create a role (AWS) or service account (GCP) you can assume/impersonate, with least privilege, often time-bound</td><td>Faster for you; needs a clear permission list and audit trail</td></tr>
    <tr><td>Hybrid</td><td>You run dev/staging; they run prod from the same module version</td><td>Common in practice; prod stays under their change control</td></tr>
  </tbody>
</table>
<p>Rules of thumb:</p>
<ul>
  <li><strong>State lives in the customer's cloud</strong>, in their bucket. It contains their resource IDs and maybe secrets; it should not sit in your company's account.</li>
  <li><strong>Make everything a variable:</strong> project or account ID, region, name prefix, network and subnet IDs, KMS key, labels or tags. Different customers name things differently.</li>
  <li><strong>Use data sources for their things</strong> (VPC, DNS zone, KMS key) and never manage them.</li>
  <li><strong>Publish the exact permission list</strong> the apply needs. Run once with that role in a sandbox to prove it is enough.</li>
  <li><strong>Version and tag releases</strong> of the module so each customer is on a known version, and write an upgrade note when inputs change.</li>
  <li><strong>Tag or label everything</strong> (<code>managed_by = terraform</code>, <code>vendor = yourco</code>) so their cost and audit reports are clear.</li>
  <li><strong>Plan the exit:</strong> <code>terraform destroy</code> for a pilot, or a clean handover of code + state + README for production.</li>
</ul>
<p>See <a href="#/topic/fde-deployment-playbook">FDE Deployment Playbook</a> and <a href="#/topic/fde-security-compliance">Security &amp; Compliance</a> for the wider process.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1: Cloud Run + Cloud SQL on Google Cloud</h3>
<p>Goal: a containerised API on Cloud Run with its own service account, a PostgreSQL database on Cloud SQL, the database URL in Secret Manager, and an Artifact Registry repo for images. The same stack as the step-by-step <code>gcloud</code> walkthrough in <a href="#/topic/fde-gcp">Google Cloud for FDEs</a>, but as code.</p>

<h4>versions.tf and backend.tf</h4>
<pre><code class="language-hcl">terraform {
  required_version = "&gt;= 1.6"
  required_providers {
    google = { source = "hashicorp/google", version = "~&gt; 6.0" }
    random = { source = "hashicorp/random", version = "~&gt; 3.6" }
  }
  backend "gcs" {
    bucket = "acme-tfstate"          # created once, versioning on
    prefix = "assistant/dev"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}</code></pre>

<h4>variables.tf</h4>
<pre><code class="language-hcl">variable "project_id" { type = string }
variable "region" {
  type    = string
  default = "asia-south1"
}
variable "env"        { type = string }
variable "image" {
  type        = string
  description = "Full image URL, e.g. asia-south1-docker.pkg.dev/PROJECT/apps/assistant-api:1.0.0"
}
variable "db_tier" {
  type    = string
  default = "db-custom-1-3840"
}
variable "min_instances" {
  type    = number
  default = 0
}

locals {
  name   = "assistant-\${var.env}"
  labels = { app = "assistant", env = var.env, managed_by = "terraform" }
}</code></pre>

<h4>main.tf: APIs, registry, identity</h4>
<pre><code class="language-hcl">resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "secretmanager.googleapis.com",
    "artifactregistry.googleapis.com",
    "aiplatform.googleapis.com",
  ])
  service            = each.key
  disable_on_destroy = false     # do not switch APIs off for other users of the project
}

resource "google_artifact_registry_repository" "apps" {
  location      = var.region
  repository_id = "apps"
  format        = "DOCKER"
  labels        = local.labels
  depends_on    = [google_project_service.apis]
}

resource "google_service_account" "api" {
  account_id   = "\${local.name}-api"
  display_name = "Assistant API runtime (\${var.env})"
}

# project-level roles the app needs
resource "google_project_iam_member" "api_roles" {
  for_each = toset(["roles/cloudsql.client", "roles/aiplatform.user"])
  project  = var.project_id
  role     = each.key
  member   = "serviceAccount:\${google_service_account.api.email}"
}</code></pre>

<h4>database.tf: Cloud SQL for PostgreSQL</h4>
<pre><code class="language-hcl">resource "google_sql_database_instance" "pg" {
  name             = "\${local.name}-pg"
  database_version = "POSTGRES_16"
  region           = var.region

  settings {
    tier              = var.db_tier
    availability_type = var.env == "prod" ? "REGIONAL" : "ZONAL"
    disk_autoresize   = true
    user_labels       = local.labels

    backup_configuration {
      enabled                        = true
      point_in_time_recovery_enabled = var.env == "prod"
    }
    ip_configuration {
      ipv4_enabled = true       # prod at a strict customer: false + private_network = VPC id
      ssl_mode     = "ENCRYPTED_ONLY"
    }
  }

  deletion_protection = var.env == "prod"
  depends_on          = [google_project_service.apis]
}

resource "google_sql_database" "app" {
  name     = "appdb"
  instance = google_sql_database_instance.pg.name
}

resource "random_password" "db" {
  length  = 32
  special = false
}

resource "google_sql_user" "app" {
  name     = "app"
  instance = google_sql_database_instance.pg.name
  password = random_password.db.result      # note: ends up in state; protect the state bucket
}</code></pre>

<h4>secrets.tf: database URL in Secret Manager</h4>
<pre><code class="language-hcl">resource "google_secret_manager_secret" "db_url" {
  secret_id = "\${local.name}-db-url"
  labels    = local.labels
  replication {
    auto {}
  }
  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_version" "db_url" {
  secret      = google_secret_manager_secret.db_url.id
  secret_data = "postgresql://app:\${random_password.db.result}@/appdb?host=/cloudsql/\${google_sql_database_instance.pg.connection_name}"
}

# only this service account, only this secret
resource "google_secret_manager_secret_iam_member" "api_reads_db_url" {
  secret_id = google_secret_manager_secret.db_url.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:\${google_service_account.api.email}"
}</code></pre>

<h4>service.tf: Cloud Run</h4>
<pre><code class="language-hcl">resource "google_cloud_run_v2_service" "api" {
  name                = "\${local.name}-api"
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"   # strict customer: INTERNAL_LOAD_BALANCER
  deletion_protection = var.env == "prod"
  labels              = local.labels

  template {
    service_account = google_service_account.api.email
    timeout         = "300s"
    max_instance_request_concurrency = 40

    scaling {
      min_instance_count = var.min_instances
      max_instance_count = 10
    }

    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [google_sql_database_instance.pg.connection_name]
      }
    }

    containers {
      image = var.image
      ports { container_port = 8080 }
      resources {
        limits = { cpu = "1", memory = "1Gi" }
      }
      env {
        name  = "GOOGLE_CLOUD_PROJECT"
        value = var.project_id
      }
      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.db_url.secret_id
            version = "latest"
          }
        }
      }
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }
      startup_probe {
        http_get { path = "/healthz" }
      }
    }
  }

  # IAM must exist before the first revision starts, or it fails to read the secret
  depends_on = [
    google_secret_manager_secret_iam_member.api_reads_db_url,
    google_project_iam_member.api_roles,
  ]
}

# who may call it: a group, not allUsers (org policies often block allUsers)
resource "google_cloud_run_v2_service_iam_member" "invokers" {
  name     = google_cloud_run_v2_service.api.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "group:assistant-users@acme.example"
}</code></pre>

<h4>outputs.tf and running it</h4>
<pre><code class="language-hcl">output "service_url"          { value = google_cloud_run_v2_service.api.uri }
output "db_connection_name"   { value = google_sql_database_instance.pg.connection_name }
output "runtime_service_account" { value = google_service_account.api.email }</code></pre>
<pre><code class="language-bash">cd infra/envs/dev
terraform init
terraform plan -var-file=dev.tfvars -out=tfplan
#   Plan: 14 to add, 0 to change, 0 to destroy.
terraform apply tfplan
terraform output service_url</code></pre>
<p>Notes on the design:</p>
<ul>
  <li>Exact attribute names vary between provider versions (for example <code>deletion_protection</code> on Cloud Run v2 and the <code>replication { auto {} }</code> syntax in provider 5+). Check the provider docs for the version you pin.</li>
  <li>If CI deploys new images with <code>gcloud run deploy</code>, add <code>ignore_changes</code> on the image, or every Terraform apply will roll the service back to <code>var.image</code>. Decide which tool owns the image tag.</li>
  <li>For a strict customer: <code>ipv4_enabled = false</code> with a private network, internal ingress behind a load balancer with IAP, and the project inside their VPC Service Controls perimeter.</li>
  <li>The generated password lives in state. Alternatives: Cloud SQL IAM database authentication (no password), or set the secret value outside Terraform.</li>
</ul>

<h3>Example 2: ECS on Fargate + RDS on AWS</h3>
<p>Goal: the same kind of API on AWS: VPC with public and private subnets, an Application Load Balancer, ECS Fargate service in private subnets, PostgreSQL on RDS with the master password managed by AWS in Secrets Manager. Uses the popular community VPC module to keep the example short. (AWS background: <a href="#/topic/cloud-aws-foundations">AWS Foundations</a>, <a href="#/topic/cloud-rds">RDS</a>.)</p>

<h4>Providers, state and network</h4>
<pre><code class="language-hcl">terraform {
  required_version = "&gt;= 1.10"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~&gt; 5.0" }   # check current major version
  }
  backend "s3" {
    bucket       = "acme-tfstate"
    key          = "assistant/dev/terraform.tfstate"
    region       = "ap-south-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region
  default_tags {
    tags = { app = "assistant", env = var.env, managed_by = "terraform" }
  }
}

variable "region" {
  type    = string
  default = "ap-south-1"
}
variable "env"   { type = string }
variable "image" { type = string }

locals {
  name = "assistant-\${var.env}"
}

module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "~&gt; 5.0"

  name               = local.name
  cidr               = "10.20.0.0/16"
  azs                = ["ap-south-1a", "ap-south-1b"]
  public_subnets     = ["10.20.0.0/24", "10.20.1.0/24"]
  private_subnets    = ["10.20.10.0/24", "10.20.11.0/24"]
  enable_nat_gateway = true
  single_nat_gateway = var.env != "prod"    # one NAT in dev to save money
}
# In a customer's account you would usually NOT create a VPC:
# data "aws_vpc" "existing" { id = var.vpc_id } and pass their subnet IDs in.</code></pre>

<h4>Security groups: ALB → app → database only</h4>
<pre><code class="language-hcl">resource "aws_security_group" "alb" {
  name   = "\${local.name}-alb"
  vpc_id = module.vpc.vpc_id
  ingress {
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "app" {
  name   = "\${local.name}-app"
  vpc_id = module.vpc.vpc_id
  ingress {
    from_port       = 8000
    to_port         = 8000
    protocol        = "tcp"
    security_groups = [aws_security_group.alb.id]   # only from the load balancer
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

resource "aws_security_group" "db" {
  name   = "\${local.name}-db"
  vpc_id = module.vpc.vpc_id
  ingress {
    from_port       = 5432
    to_port         = 5432
    protocol        = "tcp"
    security_groups = [aws_security_group.app.id]   # only from the app
  }
}</code></pre>

<h4>RDS PostgreSQL with an AWS-managed password</h4>
<pre><code class="language-hcl">resource "aws_db_subnet_group" "db" {
  name       = local.name
  subnet_ids = module.vpc.private_subnets
}

resource "aws_db_instance" "pg" {
  identifier                  = "\${local.name}-pg"
  engine                      = "postgres"
  engine_version              = "16"
  instance_class              = "db.t4g.micro"
  allocated_storage           = 20
  max_allocated_storage       = 100
  db_name                     = "appdb"
  username                    = "app"
  manage_master_user_password = true      # AWS generates it and stores it in Secrets Manager
  db_subnet_group_name        = aws_db_subnet_group.db.name
  vpc_security_group_ids      = [aws_security_group.db.id]
  storage_encrypted           = true
  multi_az                    = var.env == "prod"
  backup_retention_period     = 7
  deletion_protection         = var.env == "prod"
  skip_final_snapshot         = var.env != "prod"
  final_snapshot_identifier   = "\${local.name}-final"
}</code></pre>
<p><code>manage_master_user_password</code> means Terraform never sees the password, so it is not in state. The secret's ARN is available as <code>aws_db_instance.pg.master_user_secret[0].secret_arn</code>.</p>

<h4>IAM roles for the task</h4>
<pre><code class="language-hcl">data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

# execution role: used by ECS itself to pull the image, write logs, read secrets at start
resource "aws_iam_role" "execution" {
  name               = "\${local.name}-exec"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "execution_base" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "read_db_secret" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [aws_db_instance.pg.master_user_secret[0].secret_arn]
  }
}

resource "aws_iam_role_policy" "execution_secret" {
  role   = aws_iam_role.execution.id
  policy = data.aws_iam_policy_document.read_db_secret.json
}

# task role: what YOUR CODE may call (S3, SQS, Bedrock...). Empty here = least privilege.
resource "aws_iam_role" "task" {
  name               = "\${local.name}-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}</code></pre>

<h4>ECS cluster, task definition, service and load balancer</h4>
<pre><code class="language-hcl">resource "aws_cloudwatch_log_group" "api" {
  name              = "/ecs/\${local.name}-api"
  retention_in_days = 30
}

resource "aws_ecs_cluster" "main" {
  name = local.name
}

resource "aws_ecs_task_definition" "api" {
  family                   = "\${local.name}-api"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "512"
  memory                   = "1024"
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.task.arn
  runtime_platform {
    cpu_architecture        = "X86_64"
    operating_system_family = "LINUX"
  }

  container_definitions = jsonencode([{
    name         = "api"
    image        = var.image
    essential    = true
    portMappings = [{ containerPort = 8000, protocol = "tcp" }]
    environment = [
      { name = "DB_HOST", value = aws_db_instance.pg.address },
      { name = "DB_NAME", value = "appdb" },
    ]
    secrets = [
      # the managed secret is JSON {"username": ..., "password": ...}; pick one key
      { name = "DB_PASSWORD", valueFrom = "\${aws_db_instance.pg.master_user_secret[0].secret_arn}:password::" },
    ]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.api.name
        awslogs-region        = var.region
        awslogs-stream-prefix = "api"
      }
    }
  }])
}

resource "aws_lb" "api" {
  name               = "\${local.name}-alb"
  load_balancer_type = "application"
  subnets            = module.vpc.public_subnets
  security_groups    = [aws_security_group.alb.id]
}

resource "aws_lb_target_group" "api" {
  name        = "\${local.name}-tg"
  port        = 8000
  protocol    = "HTTP"
  target_type = "ip"                 # required for Fargate (awsvpc)
  vpc_id      = module.vpc.vpc_id
  health_check {
    path    = "/healthz"
    matcher = "200"
  }
}

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.api.arn
  port              = 443
  protocol          = "HTTPS"
  certificate_arn   = var.certificate_arn       # ACM certificate for the domain
  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.api.arn
  }
}

resource "aws_ecs_service" "api" {
  name            = "\${local.name}-api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = var.env == "prod" ? 2 : 1
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = module.vpc.private_subnets
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 8000
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true             # failed deploy rolls back automatically
  }

  depends_on = [aws_lb_listener.https]
}

variable "certificate_arn" { type = string }

output "alb_dns_name" { value = aws_lb.api.dns_name }</code></pre>
<p>Notes on the design:</p>
<ul>
  <li>Three security groups form a chain: internet → ALB → app → database. Nothing else can reach the database.</li>
  <li><strong>Execution role vs task role</strong> is a classic interview question: the execution role is for ECS (pull image, logs, inject secrets); the task role is for your application code.</li>
  <li>Image arch: build <code>linux/amd64</code> (or set <code>ARM64</code> and build for arm) to match <code>runtime_platform</code>, or the task fails with "exec format error".</li>
  <li>Cost: the NAT gateway and the ALB bill every hour even with zero traffic. In dev, one NAT gateway; destroy the stack after the pilot.</li>
</ul>

<h3>Example 3: turning the GCP stack into a reusable module</h3>
<pre><code class="language-hcl"># envs/customer-a/main.tf
module "assistant" {
  source = "git::https://github.com/yourco/assistant-infra.git//modules/gcp-stack?ref=v2.3.0"

  project_id     = "custa-genai-prod"
  region         = "europe-west3"           # their approved region
  env            = "prod"
  image          = "europe-west3-docker.pkg.dev/custa-genai-prod/apps/assistant-api:2.3.0"
  network_id     = data.google_compute_network.shared.id    # their Shared VPC, read only
  invoker_group  = "group:ai-pilot@customer-a.example"
  labels         = { cost_center = "cc-4410", vendor = "yourco" }
}

data "google_compute_network" "shared" {
  project = "custa-net-host"
  name    = "shared-vpc-prod"
}</code></pre>
<p>Each customer gets a small folder with their own backend (in their bucket), their tfvars and a pinned module version. Upgrading customer A is a one-line PR: <code>ref=v2.3.0</code> → <code>ref=v2.4.0</code>, with the plan attached for their review.</p>

<h3>Example 4: from my deploy script to Terraform</h3>
<table>
  <thead><tr><th>What I have today (personal product)</th><th>Terraform version</th></tr></thead>
  <tbody>
    <tr><td>Docker Compose file describing app + PostgreSQL + Caddy</td><td>Resources for the managed service (Cloud Run / ECS), managed database (Cloud SQL / RDS), load balancer</td></tr>
    <tr><td>Deploy script that runs commands in order</td><td><code>terraform plan</code> + <code>apply</code>; order comes from the dependency graph</td></tr>
    <tr><td>GitHub Actions CI</td><td>Same CI, plus plan-on-PR and apply-on-merge jobs using OIDC</td></tr>
    <tr><td>Secrets in AWS Secrets Manager</td><td>Secret resources and IAM in Terraform; values set outside or managed by the cloud</td></tr>
  </tbody>
</table>
<p>This is framed as approach, not past experience: Prakhar has not yet run Terraform in production.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. A harmless-looking change replaces a database</h3>
<p>You change an attribute that cannot be updated in place (a name, a region, a subnet group), and the plan shows <code>-/+ must be replaced</code>. Apply would delete the database. Always read plans for replacements, put <code>prevent_destroy</code> and provider-level deletion protection on stateful resources, and back up first.</p>

<h3>2. Stale state lock</h3>
<p>A CI job was cancelled mid-apply and left the lock behind. Every run now fails with "Error acquiring the state lock". Confirm nothing is running, then <code>terraform force-unlock LOCK_ID</code>. Never force-unlock while another apply is really in progress.</p>

<h3>3. count index shift</h3>
<p>Resources created with <code>count</code> from a list. Remove the first item and every later resource gets a new index, so Terraform plans to destroy and recreate them. Use <code>for_each</code> with stable keys, and <code>moved</code> blocks when refactoring.</p>

<h3>4. Eventual consistency</h3>
<p>Terraform creates an IAM grant and then the service, but the service fails to start because the grant has not propagated yet, or an API was just enabled. Add <code>depends_on</code>, and simply re-run apply; the second run usually succeeds. Some teams add a short <code>time_sleep</code> resource for known cases.</p>

<h3>5. Two tools own the same attribute</h3>
<p>CI deploys new images with <code>gcloud run deploy</code> or <code>aws ecs update-service</code>, and every Terraform apply rolls the image back. Decide one owner per attribute and use <code>ignore_changes</code> for the other.</p>

<h3>6. Provider upgrade surprises</h3>
<p>No version constraint, a new major provider version is released, and CI suddenly shows dozens of changes or errors. Pin providers with <code>~&gt;</code>, commit the lock file, and upgrade deliberately on a branch with a reviewed plan.</p>

<h3>7. Customer guardrails deny the apply</h3>
<p>The plan is fine but apply fails: an org policy, Azure Policy or SCP blocks a public IP, a region or a missing tag. Policy as code in your own pipeline catches some of these early; for the rest, read the denial message and adjust the design or ask for an exemption.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>8. State on a laptop or in Git</h3>
<p>Local state means only one person can work, and a lost laptop means lost state. State in Git leaks secrets and causes merge conflicts. Remote backend with locking, versioning, encryption and restricted access from the first commit.</p>

<h3>9. Secrets in tfvars, code or outputs</h3>
<p>Passwords in <code>terraform.tfvars</code> committed to Git, or printed in CI logs through outputs. Keep values in a secret manager, mark variables and outputs <code>sensitive</code>, let the cloud manage passwords where it can, and run a secret scanner.</p>

<h3>10. Click-ops "just this once"</h3>
<p>Someone fixes prod in the console during an incident. The next apply silently reverts the fix, or the drift piles up. After any manual change, bring it back into code the same day. Run a scheduled drift-detection plan.</p>

<h3>11. One giant state for everything</h3>
<p>Network, databases, every service and every environment in one state. Plans take minutes, one mistake can touch everything, and only one person can apply at a time. Split by environment and by component (network, data, apps).</p>

<h3>12. Long-lived cloud keys in CI</h3>
<p>An AWS access key or GCP service account key stored as a GitHub secret with admin rights. Use OIDC federation, separate read-only (plan) and write (apply) roles, and restrict apply to the main branch.</p>

<h3>13. Applying without a saved plan</h3>
<p>Running <code>terraform apply -auto-approve</code> in CI without the reviewed plan. Something merged in between, and apply does more than reviewers saw. Apply the saved plan file, or re-plan and require approval for prod.</p>

<h3>14. Over-abstracted modules</h3>
<p>A "universal" module with 80 variables and deep nesting that nobody can read. Customers' platform teams reject what they cannot review. Prefer small, boring modules with clear inputs and a README.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. What is Terraform state and why does it matter?</div>
  <div class="qa-answer">
    <p>State is Terraform's record of which real resource each block in the code maps to, with all its attributes. Plan compares code with state (refreshed from the cloud) to decide what to create, change or destroy. Without state, Terraform would not know that a bucket already exists and belongs to it. It matters because losing or corrupting state means Terraform either tries to recreate everything or loses track of resources, and because state can contain secrets. So I keep it in a remote backend (GCS or S3) with locking, versioning and encryption, restricted to CI and a few admins, and one state per environment and component.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Walk me through what happens when you run terraform plan and apply.</div>
  <div class="qa-answer">
    <p><code>init</code> downloads providers and configures the backend. <code>plan</code> reads the code, takes the state lock, refreshes state by reading the real resources through provider APIs, builds the dependency graph, and computes the diff: create, update in place, replace, destroy. Saved with <code>-out</code>, the plan can be reviewed. <code>apply</code> executes that plan in graph order, running independent changes in parallel, calls the provider APIs, writes the new state after each resource, and releases the lock. If anything fails partway, state reflects what succeeded, and the next plan picks up from there.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What is drift and how do you handle it?</div>
  <div class="qa-answer">
    <p>Drift is when the real resource no longer matches state and code, usually because someone changed it by hand. <code>terraform plan</code> shows it as a change that would revert the manual edit. Handling: decide if the manual change was right. If yes, update the code to match (and <code>apply -refresh-only</code> if needed); if no, apply to revert it. To catch it early, run a scheduled <code>plan -detailed-exitcode</code> and alert on exit code 2. And reduce the cause: read-only console access for most people, all changes through PRs.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. Resource vs data source vs module?</div>
  <div class="qa-answer">
    <p>A resource is something Terraform creates and manages for its whole life. A data source only reads something that exists already, managed elsewhere, such as the customer's VPC, a DNS zone or the latest image ID. A module is a reusable folder of resources, data sources, variables and outputs, called with inputs, like a function. In customer work I use data sources heavily for their shared infrastructure so my code never modifies what their platform team owns.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. How do you structure Terraform for dev, staging and prod?</div>
  <div class="qa-answer">
    <p>Shared modules for the building blocks, and one small root folder per environment (<code>envs/dev</code>, <code>envs/prod</code>), each with its own backend key, its own tfvars and ideally its own cloud project or account and credentials. Differences between environments are explicit in tfvars (instance sizes, min instances, high availability). Promotion means the same module version moves from dev to prod. I avoid CLI workspaces for long-lived environments because the differences hide in conditionals and it is too easy to apply to the wrong one; they are fine for short-lived preview stacks.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. The customer created resources by hand. How do you bring them under Terraform?</div>
  <div class="qa-answer">
    <p>Write <code>import</code> blocks (Terraform 1.5+) with the target address and the real resource ID, run <code>terraform plan -generate-config-out=generated.tf</code> to draft the resource blocks, then clean the code up (variables, references instead of hard-coded IDs). Iterate until plan shows only imports and zero changes, then apply. The imports go through a PR like any change. If something should stay outside Terraform, I reference it with a data source instead of importing it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. How do you handle secrets in Terraform?</div>
  <div class="qa-answer">
    <p>First, know that <code>sensitive = true</code> only hides values in output; anything Terraform reads or generates is in state in plain text. So: keep secret values out of code and tfvars; prefer letting the cloud manage them (RDS <code>manage_master_user_password</code>, Cloud SQL IAM authentication); create the secret resource and its IAM in Terraform but set the value outside, or use newer write-only arguments where the provider supports them. Treat the state backend like a secret store: encrypted, versioned, restricted. And scan the repo for secrets in CI.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. Design a CI/CD pipeline for Terraform.</div>
  <div class="qa-answer">
    <p>On every pull request that touches infra: <code>fmt -check</code>, <code>validate</code>, tflint and a security scanner like Checkov, then <code>plan -out</code> with a read-only role, and post the plan summary as a PR comment. Policy checks (OPA/Conftest) run on the JSON plan. A human reviews code and plan; IAM and network changes need a security reviewer. On merge to main: apply the reviewed plan (or re-plan) with a write role available only to the main branch, behind a protected environment with approval for prod. Credentials come from OIDC federation to AWS, GCP or Azure, so no keys are stored. A concurrency group stops two applies on one state, and a nightly plan detects drift.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How does OIDC from GitHub Actions to a cloud work, and why is it better than keys?</div>
  <div class="qa-answer">
    <p>GitHub issues a short-lived signed OIDC token to the job (when <code>id-token: write</code> is set) with claims such as repository, branch and environment. The cloud trusts GitHub's issuer: AWS through an IAM OIDC provider and a role whose trust policy checks the <code>sub</code> claim; GCP through a Workload Identity Federation pool and provider with an attribute condition; Azure through a federated credential. The job swaps the token for temporary cloud credentials. Nothing long-lived is stored, so there is nothing to leak or rotate, and access can be locked to one repo and one branch.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. Terraform vs CloudFormation vs Bicep vs Pulumi vs OpenTofu?</div>
  <div class="qa-answer">
    <p>Terraform: multi-cloud, huge provider ecosystem, HCL, you manage state. OpenTofu: open-source fork, near drop-in, adds state encryption; chosen for licence reasons. CloudFormation (and CDK): AWS-only, AWS manages state, good AWS integration. Bicep: Azure-only, no state file, new Azure features first. Pulumi: real programming languages with loops, classes and unit tests. My rule as an FDE: use what the customer's platform team already uses, because they will own it after I leave. If it is my choice and the stack spans clouds or SaaS (DNS, monitoring), Terraform or OpenTofu.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How would you deploy your product into a customer's cloud account with Terraform?</div>
  <div class="qa-answer">
    <p>Package the stack as a versioned module where everything customer-specific is a variable: project or account, region, name prefix, network and subnet IDs, KMS key, tags. Their existing infrastructure comes in through data sources and is never managed by my code. State lives in a bucket in their account. I give them the exact permission list for apply, and either their platform team runs it in their pipeline, or they give me a least-privilege, time-bound role to assume or service account to impersonate. They review the plan before every apply. I tag everything, document the outputs and upgrade path, and at the end of a pilot either destroy it or hand over code, state and a README.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. A plan shows your production database will be replaced. What do you do?</div>
  <div class="qa-answer">
    <p>Stop; do not apply. Find which attribute forces replacement (the plan marks it with "forces replacement"). Often it is an accidental change: a renamed resource (fix with a <code>moved</code> block), a changed name or subnet group, or a provider upgrade that changed a default. Revert or adjust the code until the plan shows no replacement. If the change is really needed, plan a migration: snapshot, create the new one alongside, migrate data, switch traffic, then remove the old one. And make sure <code>prevent_destroy</code> and deletion protection are on so this cannot happen by accident.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. count or for_each?</div>
  <div class="qa-answer">
    <p><code>for_each</code> for collections of distinct things (secrets, buckets, users), because each instance is keyed by a stable name, so adding or removing one item touches only that item. <code>count</code> for "N identical copies" or for making a resource optional with <code>count = var.enabled ? 1 : 0</code>. With <code>count</code> over a list, removing an early item shifts every index and causes needless destroy-and-recreate.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. You have not used Terraform in production. How would you get productive?</div>
  <div class="qa-answer">
    <p>I'd be honest about that. My infrastructure work so far is Docker Compose with Caddy, a deploy script and GitHub Actions CI for a NestJS + PostgreSQL product, and moving secrets for seven services into AWS Secrets Manager. My plan: build one small real stack (Cloud Run + Cloud SQL, or ECS + RDS) end to end with remote state and a CI pipeline using OIDC; practise import, <code>moved</code> blocks and a provider upgrade, since those are where real problems happen; and read the customer's existing modules before writing new ones. The concepts I already use (everything in Git, reviewed, repeatable, secrets in a secret store) carry straight over.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Explains state clearly, and keeps it remote, locked, versioned and protected.</li>
    <li>Reads plans carefully and treats replacements of stateful resources as a stop sign.</li>
    <li>Structures code as small modules plus one root per environment.</li>
    <li>Knows secrets end up in state and designs around it.</li>
    <li>Runs plan on PR and apply on merge with OIDC, not stored keys.</li>
    <li>Thinks about the customer's account: data sources for their infra, state in their cloud, clear permission list, clean handover.</li>
    <li>Is honest about experience level and shows a concrete learning plan.</li>
  </ul>
</div>
` },

  ]
});
