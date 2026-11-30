window.PREP_SITE.registerTopic({
  id: "fde-docker-k8s",
  module: "fde-cloud",
  title: "Docker & Kubernetes",
  estimatedReadTime: "50 min",
  tags: ["fde","docker","dockerfile","compose","containers","kubernetes","k8s","helm","kubectl","aks","eks","gke","deployment","ingress","hpa"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Docker packages an app and everything it needs into an <strong>image</strong>, and runs it as an isolated process called a <strong>container</strong>. Kubernetes runs many containers across many machines: you describe the <strong>desired state</strong> in YAML ("3 copies of this image, reachable on this URL") and its controllers keep reality matching it, restarting and rescheduling as needed.</p>
  <p class="interview-say-why"><span>Why it matters</span> An FDE ships software into environments they do not control. A container image runs the same on a laptop, in CI and in the customer's cluster, and Kubernetes is the most common place large customers want it to run.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core. I can go into how I'd write a production Dockerfile, the Kubernetes objects I'd use to deploy an API, or how I debug a pod that won't start."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Image = recipe output, container = running instance, Kubernetes = a control loop over desired state.</strong> Small, non-root, multi-stage images pushed to a registry with immutable tags; a Deployment for replicas and rollouts, a Service for a stable address, an Ingress for HTTP routing, ConfigMaps/Secrets for config, probes for health, requests/limits for fair scheduling, HPA for scaling.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Image vs container:</strong> an image is a read-only stack of layers plus metadata; a container is a running process from that image with a thin writable layer. Many containers can run from one image.</li>
    <li><strong>Dockerfile best practices:</strong> slim or distroless base, multi-stage build (build tools stay out of the final image), copy dependency files first for layer caching, <code>.dockerignore</code>, run as a non-root user, one process per container, exec-form <code>CMD</code>, pin versions, no secrets in layers.</li>
    <li><strong>Compose</strong> = several containers + networks + volumes for local development, defined in one YAML file. Not a production orchestrator for multi-node setups.</li>
    <li><strong>Registry:</strong> Docker Hub, ECR, ACR, GHCR. Tag with the git SHA or a version, never deploy <code>:latest</code>. Pin by digest for full immutability.</li>
    <li><strong>Pod</strong> = smallest unit, one or more containers sharing network and volumes. You almost never create pods directly.</li>
    <li><strong>Deployment</strong> manages a ReplicaSet which manages pods: replica count, rolling updates, rollback. <strong>Service</strong> gives pods a stable DNS name and IP. <strong>Ingress</strong> routes HTTP hosts and paths to Services through an ingress controller.</li>
    <li><strong>ConfigMap</strong> for non-secret config, <strong>Secret</strong> for sensitive values (base64, not encrypted by default; often synced from a vault).</li>
    <li><strong>Probes:</strong> startup (is it booted?), readiness (send traffic?), liveness (restart it?). Liveness must not depend on the database.</li>
    <li><strong>Requests</strong> drive scheduling, <strong>limits</strong> cap usage. Memory over limit → OOMKilled. CPU over limit → throttled.</li>
    <li><strong>HPA</strong> scales replicas on CPU, memory or custom metrics; needs requests set and metrics-server installed.</li>
    <li><strong>Debug loop:</strong> <code>get</code> → <code>describe</code> (events!) → <code>logs</code> (and <code>--previous</code>) → <code>exec</code> / <code>port-forward</code>. Know CrashLoopBackOff, ImagePullBackOff, OOMKilled, Pending.</li>
    <li><strong>Helm</strong> = templated, versioned bundles of Kubernetes YAML with a values file per environment. The usual way to hand an app to a customer's platform team.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Thinking "it runs in Docker on my laptop" means it will run in the customer's cluster.</strong> Their cluster may block root containers, require resource limits, pull only from an approved registry, run amd64 nodes, and deny all egress. Fix: build multi-arch or amd64 images, run as non-root with a read-only root filesystem, set requests/limits and probes, make the registry and every URL configurable, and ship a Helm chart with a documented values file.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"For my own product, AUMVerse, I set up Docker Compose environments for a NestJS and PostgreSQL stack, with Caddy as the reverse proxy, a deploy script, and GitHub Actions for CI. So I'm comfortable with images, multi-service setups and automated deploys."</div>
  <div class="revision-say">"Kubernetes I've learned rather than run in production. The way I approach it: Deployment for the pods, Service for a stable address, Ingress for the URL, config and secrets injected, probes and resource limits set, and then I debug with describe, events and logs."</div>
  <div class="revision-say">"In a customer's cluster I'd ask first about their registry, ingress controller, namespace rules, security policies and egress. Those decide whether my chart installs cleanly or fails on day one."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The problem containers solve</h3>
<ul>
  <li><strong>"Works on my machine":</strong> different Python versions, system libraries and OS packages between laptop, CI and server. An image pins all of that.</li>
  <li><strong>Isolation without a full VM:</strong> a container is just a Linux process with its own view of the filesystem, network and process list (namespaces) and resource caps (cgroups). It starts in milliseconds and shares the host kernel. See <a href="#/topic/linux-processes-services">Linux Processes &amp; Services</a>.</li>
  <li><strong>One artifact everywhere:</strong> the same image digest goes through test, staging and production. Only config changes.</li>
</ul>

<h3>The problem Kubernetes solves</h3>
<p>Running one container on one server is easy (Docker Compose, a systemd unit). Running dozens of services across many servers needs answers to: where does each container run, what happens when a node dies, how do services find each other, how do I roll out a new version without downtime, how do I scale with load. Kubernetes answers all of these with one API and a set of controllers.</p>

<h3>Containers vs VMs</h3>
<table>
  <thead><tr><th></th><th>Virtual machine</th><th>Container</th></tr></thead>
  <tbody>
    <tr><td>Isolation</td><td>Full guest OS on a hypervisor</td><td>Process on the host kernel (namespaces + cgroups)</td></tr>
    <tr><td>Start time</td><td>Tens of seconds to minutes</td><td>Milliseconds to seconds</td></tr>
    <tr><td>Size</td><td>GBs</td><td>Tens to hundreds of MBs</td></tr>
    <tr><td>Security boundary</td><td>Strong</td><td>Weaker; shared kernel, so harden it (non-root, no privileges)</td></tr>
    <tr><td>Typical use</td><td>Legacy apps, different OS, strict isolation</td><td>Microservices, APIs, workers, batch jobs</td></tr>
  </tbody>
</table>

<h3>Docker Compose vs Kubernetes</h3>
<table>
  <thead><tr><th></th><th>Docker Compose</th><th>Kubernetes</th></tr></thead>
  <tbody>
    <tr><td>Scope</td><td>One host</td><td>A cluster of many nodes</td></tr>
    <tr><td>Self-healing</td><td>Restart policy only</td><td>Reschedules pods on other nodes, replaces failed ones</td></tr>
    <tr><td>Rolling updates</td><td>Basic</td><td>Built in, with rollback</td></tr>
    <tr><td>Scaling</td><td>Manual <code>--scale</code></td><td>HPA on metrics, cluster autoscaler for nodes</td></tr>
    <tr><td>Learning curve</td><td>Low</td><td>High</td></tr>
    <tr><td>Good for</td><td>Local dev, small single-server products, demos</td><td>Large customers, many services, high availability</td></tr>
  </tbody>
</table>
<p>A single VM with Compose and a reverse proxy like Caddy is a perfectly good setup for a small product. Kubernetes is worth its cost when you have many services, many teams or strict uptime needs, or when the customer already runs it and wants everything there.</p>

<h3>Why FDEs specifically need this</h3>
<ul>
  <li>Customers often say "we run everything on Kubernetes, give us a Helm chart". Your job is to make that install boring.</li>
  <li>You will debug in an environment you don't own, often over a screen share, with limited permissions. Knowing <code>kubectl describe</code> and reading events is the core skill.</li>
  <li>Managed Kubernetes is the same API on every cloud: EKS on AWS, AKS on Azure (see <a href="#/topic/fde-azure">Azure for FDEs</a>), GKE on Google Cloud, plus OpenShift and Rancher on-prem.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>From source to running container</h3>
<div class="diagram">
<pre>
 Dockerfile + source ──docker build──► image (layers, tagged api:1.4.2, digest sha256:ab12…)
                                         │
                                    docker push
                                         ▼
                                registry (ECR / ACR / GHCR / Docker Hub)
                                         │
                       docker pull / kubelet pulls on a node
                                         ▼
                 container = process + writable layer + network namespace + cgroup limits
</pre>
</div>

<h3>Image layers and the build cache</h3>
<div class="diagram">
<pre>
 FROM python:3.12-slim                 layer 1  (base, cached for months)
 COPY requirements.txt .               layer 2  (changes rarely)
 RUN pip install -r requirements.txt   layer 3  (slow, but cached while layer 2 is unchanged)
 COPY . .                              layer 4  (changes every commit, cheap)
 CMD ["uvicorn", ...]                  metadata

 Change one line of app code → only layer 4 rebuilds.
 Put COPY . . before pip install → every commit reinstalls all dependencies.
</pre>
</div>

<h3>Kubernetes: desired state and control loops</h3>
<div class="diagram">
<pre>
 you: kubectl apply -f deploy.yaml   ("I want 3 replicas of api:1.4.2")
                │
                ▼
 ┌──────────── control plane ────────────────────────────────────┐
 │ API server ◄──► etcd (stores desired + current state)        │
 │      ▲                                                        │
 │      ├── Deployment controller: creates a ReplicaSet          │
 │      ├── ReplicaSet controller: creates 3 Pod objects         │
 │      └── Scheduler: picks a node for each Pod (fits requests?)│
 └───────────────────────────────────────────────────────────────┘
                │
                ▼
 ┌── node 1 ──────────┐  ┌── node 2 ──────────┐  ┌── node 3 ──────────┐
 │ kubelet: pull image│  │ kubelet            │  │ kubelet            │
 │ start container    │  │ pod api-7d9f-x2k   │  │ pod api-7d9f-p8q   │
 │ run probes, report │  │                    │  │                    │
 │ pod api-7d9f-a1b   │  │ kube-proxy / CNI   │  │ kube-proxy / CNI   │
 └────────────────────┘  └────────────────────┘  └────────────────────┘

 A node dies → pods go missing → ReplicaSet sees 2 of 3 → creates a new pod → scheduled elsewhere.
</pre>
</div>
<p>The key idea: you never tell Kubernetes "start a container". You declare what should exist, and controllers keep working until it does. This is why the same YAML can be applied again and again safely.</p>

<h3>How traffic reaches a pod</h3>
<div class="diagram">
<pre>
 user ──► DNS api.customer.com ──► cloud load balancer
                                          │
                                          ▼
                     Ingress controller (NGINX / Traefik / App Gateway / ALB)
                       rule: host api.customer.com, path / → service "api", port 80
                                          │
                                          ▼
                     Service "api" (ClusterIP 10.0.12.7, DNS api.my-ns.svc.cluster.local)
                       selector: app=api   → only READY pods are endpoints
                                          │
                          ┌───────────────┼───────────────┐
                          ▼               ▼               ▼
                    pod (8000)      pod (8000)      pod (8000)
</pre>
</div>

<h3>The objects you need for one API</h3>
<table>
  <thead><tr><th>Object</th><th>Answers the question</th></tr></thead>
  <tbody>
    <tr><td>Namespace</td><td>Where does it live, and whose quota and permissions apply?</td></tr>
    <tr><td>Deployment</td><td>Which image, how many copies, how to roll out?</td></tr>
    <tr><td>Service</td><td>What stable name do other things use to reach it?</td></tr>
    <tr><td>Ingress</td><td>Which URL routes to it from outside?</td></tr>
    <tr><td>ConfigMap / Secret</td><td>What config and credentials does it get?</td></tr>
    <tr><td>HorizontalPodAutoscaler</td><td>When does it scale out and in?</td></tr>
    <tr><td>ServiceAccount</td><td>What identity does it use for the K8s API and cloud APIs?</td></tr>
  </tbody>
</table>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Kubernetes restarts my app, so it is highly available." Only if you run 2 or more replicas, on different nodes, with readiness probes so traffic avoids unready pods, and a PodDisruptionBudget so node upgrades don't take all copies at once. One replica on Kubernetes is still one replica.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Docker commands you use every day</h3>
<pre><code class="language-bash">docker build -t api:dev .                       # build from ./Dockerfile
docker build --platform linux/amd64 -t api:dev . # build for amd64 servers from an ARM Mac
docker run --rm -p 8000:8000 --env-file .env api:dev
docker ps                                        # running containers
docker logs -f CONTAINER                         # follow logs
docker exec -it CONTAINER sh                     # shell inside a running container
docker images ; docker image history api:dev     # list images; see layer sizes
docker system df ; docker system prune           # disk usage; clean up</code></pre>

<h3>2. Dockerfile best practices</h3>
<ul>
  <li><strong>Small base image:</strong> <code>python:3.12-slim</code> instead of <code>python:3.12</code> (hundreds of MB smaller, fewer CVEs). Distroless or Chainguard images go further (no shell, which is safer but harder to debug). Alpine uses musl libc, which can break Python wheels; slim is usually the safer default for Python.</li>
  <li><strong>Multi-stage builds:</strong> compile and install in a "builder" stage, then copy only the results into a clean runtime stage. Compilers and build caches never ship.</li>
  <li><strong>Layer order for caching:</strong> least-changing first. Copy the lockfile, install dependencies, then copy source code.</li>
  <li><strong>.dockerignore:</strong> exclude <code>.git</code>, <code>node_modules</code>, <code>.venv</code>, <code>.env</code>, test data. Smaller build context, faster builds, no secret leaks.</li>
  <li><strong>Non-root user:</strong> create a user and switch with <code>USER</code>. Many clusters reject root containers.</li>
  <li><strong>Exec-form CMD:</strong> <code>CMD ["uvicorn", "app.main:app", ...]</code> so your process is PID 1 and receives SIGTERM for graceful shutdown. Shell form wraps it in <code>/bin/sh -c</code>, which may not forward signals.</li>
  <li><strong>No secrets in images:</strong> anything in a layer can be read by anyone who pulls the image, even if a later layer deletes it. Pass secrets at runtime, or use BuildKit <code>--mount=type=secret</code> for build-time secrets.</li>
  <li><strong>Pin versions:</strong> base image tag (or digest) and dependency lockfiles, so builds are repeatable.</li>
  <li><strong>One concern per container:</strong> the API in one, the worker in another, the database separate.</li>
  <li><strong>Log to stdout/stderr:</strong> the platform collects it. Don't write log files inside the container.</li>
</ul>
<pre><code class="language-text"># .dockerignore
.git
.venv
__pycache__/
*.pyc
.env
.env.*
tests/
node_modules/
Dockerfile
docker-compose*.yml</code></pre>

<h3>3. Docker Compose for local multi-service setups</h3>
<pre><code class="language-yaml"># compose.yaml: API + worker + Postgres + Redis for local dev
services:
  api:
    build: .
    ports: ["8000:8000"]
    env_file: .env
    environment:
      DATABASE_URL: postgresql://app:app@db:5432/app   # "db" = service name = DNS name
      REDIS_URL: redis://redis:6379/0
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
  worker:
    build: .
    command: ["python", "-m", "app.worker"]
    env_file: .env
    depends_on: [db, redis]
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app"]
      interval: 5s
      retries: 10
  redis:
    image: redis:7-alpine
volumes:
  pgdata:</code></pre>
<pre><code class="language-bash">docker compose up -d --build     # build and start everything
docker compose logs -f api       # follow one service
docker compose exec db psql -U app
docker compose down              # stop (add -v to also delete the volume)</code></pre>
<p>Compose creates a private network where each service is reachable by its name. <code>depends_on</code> with <code>service_healthy</code> waits for the healthcheck, not just for the container to start.</p>

<h3>4. Registries and tags</h3>
<ul>
  <li>Image reference: <code>REGISTRY/REPOSITORY:TAG</code> or <code>@sha256:DIGEST</code>. Example: <code>myacr.azurecr.io/assistant-api:1.4.2</code>.</li>
  <li><strong>Tags are mutable, digests are not.</strong> Tag with the git SHA and a semantic version; never deploy <code>:latest</code> because you cannot tell what is running or roll back reliably.</li>
  <li>Private registries need pull credentials: an <code>imagePullSecret</code> in Kubernetes, or (better) the node's cloud identity (ECR on EKS, ACR with AcrPull on AKS).</li>
  <li>Scan images for vulnerabilities in CI (Trivy, Grype, or the registry's built-in scanner). Customers will ask for scan results and an SBOM.</li>
  <li>Multi-arch images (<code>docker buildx build --platform linux/amd64,linux/arm64 --push</code>) avoid "exec format error" on mixed clusters.</li>
</ul>

<h3>5. Kubernetes core objects</h3>
<h4>Pod</h4>
<p>One or more containers that share an IP address, ports and volumes, scheduled together on one node. Extra containers are <em>sidecars</em> (log shippers, proxies) or <em>init containers</em> (run once before the app, for example to wait for a database or run migrations). Pods are disposable: they get new names and IPs when replaced.</p>

<h4>Deployment and ReplicaSet</h4>
<p>A Deployment declares the pod template and replica count. Each change to the template creates a new ReplicaSet; the old one is scaled down gradually. This history is what makes rollback possible.</p>
<ul>
  <li><code>strategy.rollingUpdate.maxSurge</code>: how many extra pods may exist during an update.</li>
  <li><code>strategy.rollingUpdate.maxUnavailable</code>: how many may be missing. <code>maxUnavailable: 0</code> + readiness probe = zero-downtime rollout.</li>
  <li>Use a <strong>StatefulSet</strong> instead for things needing stable identity and storage (databases, Kafka). For most FDE work, use a managed database outside the cluster instead.</li>
  <li><strong>Job</strong> / <strong>CronJob</strong> for run-to-completion work: migrations, nightly syncs (see <a href="#/topic/fde-automation">Workflow Automation</a>).</li>
</ul>

<h4>Service</h4>
<table>
  <thead><tr><th>Type</th><th>Reachable from</th><th>Use for</th></tr></thead>
  <tbody>
    <tr><td>ClusterIP (default)</td><td>Inside the cluster only</td><td>Most services; put Ingress in front for HTTP</td></tr>
    <tr><td>NodePort</td><td>Each node's IP on a high port</td><td>Rarely; testing or special load balancers</td></tr>
    <tr><td>LoadBalancer</td><td>A cloud load balancer IP</td><td>Non-HTTP traffic, or one service exposed directly</td></tr>
    <tr><td>Headless (clusterIP: None)</td><td>DNS returns pod IPs directly</td><td>StatefulSets, client-side load balancing</td></tr>
  </tbody>
</table>
<p>A Service finds pods by <strong>label selector</strong>. If the selector does not match the pod labels, the Service has no endpoints and every request fails. Check with <code>kubectl get endpoints NAME</code>.</p>

<h4>Ingress</h4>
<p>HTTP(S) routing rules: host and path → Service. An Ingress object does nothing on its own; an <strong>ingress controller</strong> (ingress-nginx, Traefik, AWS Load Balancer Controller, Azure Application Gateway for Containers) must be installed and named via <code>ingressClassName</code>. TLS certificates are usually managed by cert-manager or the cloud. The newer <strong>Gateway API</strong> (Gateway + HTTPRoute) is replacing Ingress in many clusters; ask which one the customer uses.</p>

<h4>ConfigMap and Secret</h4>
<ul>
  <li>Inject as environment variables (<code>envFrom</code>) or mount as files. Mounted files update when the object changes; env vars only change on pod restart.</li>
  <li>Secrets are base64-encoded, <strong>not encrypted</strong>, unless the cluster enables encryption at rest. Limit who can read them with RBAC.</li>
  <li>In production, sync from a real vault: External Secrets Operator or the Secrets Store CSI driver pulling from AWS Secrets Manager, Azure Key Vault or HashiCorp Vault. Never commit Secret YAML with real values to git.</li>
</ul>

<h4>Namespace</h4>
<p>A folder for objects, with its own RBAC, resource quotas, limit ranges and network policies. Customers usually give you one namespace, not the whole cluster. Service DNS across namespaces: <code>SERVICE.NAMESPACE.svc.cluster.local</code>.</p>

<h3>6. Probes</h3>
<table>
  <thead><tr><th>Probe</th><th>Question</th><th>On failure</th><th>Typical check</th></tr></thead>
  <tbody>
    <tr><td>startupProbe</td><td>Has the app finished booting?</td><td>Keeps other probes off until it passes; kills after the threshold</td><td>Same endpoint as liveness, generous <code>failureThreshold</code></td></tr>
    <tr><td>readinessProbe</td><td>Should it receive traffic now?</td><td>Removed from Service endpoints (not restarted)</td><td><code>/ready</code>: dependencies reachable, warm-up done</td></tr>
    <tr><td>livenessProbe</td><td>Is it stuck beyond recovery?</td><td>Container restarted</td><td><code>/healthz</code>: process responds; no external calls</td></tr>
  </tbody>
</table>
<p>A liveness probe that checks the database turns a database blip into every pod restarting at once. Keep liveness local and cheap.</p>

<h3>7. Resources: requests and limits</h3>
<ul>
  <li><strong>requests</strong>: what the scheduler reserves. A pod is only placed on a node with enough unreserved CPU and memory. HPA percentages are relative to requests.</li>
  <li><strong>limits</strong>: the ceiling. Memory over limit → the kernel kills the container (<strong>OOMKilled</strong>, exit code 137). CPU over limit → throttled (slow, not killed).</li>
  <li>Units: CPU in cores or millicores (<code>250m</code> = a quarter core). Memory in <code>Mi</code>/<code>Gi</code>.</li>
  <li>Common practice: set memory request = memory limit (predictable), set a CPU request, and either no CPU limit or a generous one to avoid throttling latency-sensitive APIs. Follow the customer's policy; many require limits.</li>
  <li>QoS classes: Guaranteed (requests = limits for all), Burstable, BestEffort (none set, evicted first).</li>
</ul>

<h3>8. Autoscaling</h3>
<ul>
  <li><strong>HPA</strong> (HorizontalPodAutoscaler): changes replica count based on CPU/memory utilisation (relative to requests) or custom metrics. Needs metrics-server.</li>
  <li><strong>KEDA</strong>: event-driven scaling on queue length (SQS, Service Bus, Kafka), including to zero. Good for workers.</li>
  <li><strong>Cluster autoscaler / Karpenter</strong>: adds nodes when pods are Pending for lack of capacity. HPA without node autoscaling just creates Pending pods.</li>
  <li>VPA (vertical) suggests or sets requests; do not combine with HPA on the same metric.</li>
</ul>

<h3>9. Rolling updates and rollback</h3>
<pre><code class="language-bash">kubectl set image deployment/api api=REGISTRY/api:1.4.3 -n assistant   # or edit YAML and apply
kubectl rollout status deployment/api -n assistant      # waits; fails if pods don't become ready
kubectl rollout history deployment/api -n assistant
kubectl rollout undo deployment/api -n assistant         # back to previous ReplicaSet
kubectl rollout undo deployment/api --to-revision=3 -n assistant
kubectl rollout restart deployment/api -n assistant      # restart pods, e.g. to pick up new Secret values</code></pre>
<p>If the new pods never pass readiness, a rolling update with <code>maxUnavailable: 0</code> stalls instead of taking the service down. That is the safety net, as long as readiness is meaningful.</p>

<h3>10. Helm basics</h3>
<ul>
  <li>A <strong>chart</strong> is a folder of templated YAML plus <code>Chart.yaml</code> (name, version) and <code>values.yaml</code> (defaults).</li>
  <li>A <strong>release</strong> is an installed instance of a chart in a namespace. Helm keeps release history so you can roll back.</li>
  <li>Per-environment differences go into values files: image tag, replicas, ingress host, resources, registry.</li>
  <li>Templates use Go template syntax with double curly braces, for example <code>{{ .Values.image.tag }}</code>.</li>
</ul>
<pre><code class="language-bash">helm create assistant                    # scaffold a chart
helm lint ./assistant
helm template ./assistant -f values-prod.yaml | less    # render YAML locally, review before installing
helm upgrade --install assistant ./assistant -n assistant --create-namespace \
  -f values-prod.yaml --set image.tag=1.4.2 --atomic --timeout 5m
helm list -n assistant
helm history assistant -n assistant
helm rollback assistant 3 -n assistant</code></pre>
<p><code>--atomic</code> rolls back automatically if the upgrade fails, which is what you want during a customer change window.</p>

<h3>11. The kubectl debugging workflow</h3>
<pre><code class="language-bash"># 0. right cluster and namespace?
kubectl config current-context
kubectl config set-context --current --namespace=assistant

# 1. what is the state?
kubectl get pods -o wide                 # STATUS, RESTARTS, NODE
kubectl get deploy,rs,svc,ingress,hpa

# 2. why? -- events at the bottom are usually the answer
kubectl describe pod api-7d9f-x2k
kubectl get events --sort-by=.lastTimestamp | tail -20

# 3. what did the app say?
kubectl logs api-7d9f-x2k                # current container
kubectl logs api-7d9f-x2k --previous     # the crashed container before the restart
kubectl logs deploy/api -f --all-containers

# 4. look inside / test from inside
kubectl exec -it api-7d9f-x2k -- sh
kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- sh   # then: wget -qO- http://api/healthz
kubectl debug -it api-7d9f-x2k --image=busybox:1.36 --target=api      # ephemeral debug container for distroless images

# 5. bypass ingress and test the service from your laptop
kubectl port-forward svc/api 8080:80     # then curl http://localhost:8080/healthz

# 6. networking and config checks
kubectl get endpoints api                # empty = selector mismatch or no ready pods
kubectl get pod api-7d9f-x2k -o yaml     # the full spec as Kubernetes sees it
kubectl top pods                         # CPU / memory (needs metrics-server)
kubectl auth can-i create deployments -n assistant   # do I have permission?</code></pre>

<h3>12. Managed Kubernetes: EKS, AKS, GKE</h3>
<table>
  <thead><tr><th></th><th>EKS (AWS)</th><th>AKS (Azure)</th><th>GKE (Google)</th></tr></thead>
  <tbody>
    <tr><td>Get credentials</td><td><code>aws eks update-kubeconfig --name C</code></td><td><code>az aks get-credentials -g RG -n C</code></td><td><code>gcloud container clusters get-credentials C</code></td></tr>
    <tr><td>Cluster auth</td><td>IAM (access entries)</td><td>Entra ID + Kubernetes or Azure RBAC</td><td>Google IAM</td></tr>
    <tr><td>Pod → cloud identity</td><td>IRSA / EKS Pod Identity</td><td>Entra Workload Identity</td><td>Workload Identity</td></tr>
    <tr><td>Registry</td><td>ECR</td><td>ACR</td><td>Artifact Registry</td></tr>
    <tr><td>Ingress</td><td>AWS Load Balancer Controller (ALB)</td><td>App Gateway for Containers, managed NGINX</td><td>GKE Ingress / Gateway</td></tr>
    <tr><td>"No nodes" mode</td><td>Fargate profiles / Auto Mode</td><td>AKS Automatic, virtual nodes</td><td>Autopilot</td></tr>
  </tbody>
</table>
<p>The provider runs the control plane; you or the customer still own node upgrades (unless using the automatic modes), add-ons, and everything inside the cluster.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Worked example: containerise a FastAPI app and deploy it to Kubernetes</h3>
<p>App layout (see <a href="#/topic/fde-fastapi">FastAPI</a> for the app itself):</p>
<pre><code class="language-text">assistant-api/
├── app/
│   ├── __init__.py
│   └── main.py
├── requirements.txt
├── .dockerignore
├── Dockerfile
└── k8s/
    ├── namespace.yaml
    ├── configmap.yaml
    ├── deployment.yaml
    ├── service.yaml
    ├── ingress.yaml
    └── hpa.yaml</code></pre>

<h4>Step 1: health endpoints in the app</h4>
<pre><code class="language-python"># app/main.py
import os
from fastapi import FastAPI, Response

app = FastAPI()
ready = {"ok": False}

@app.on_event("startup")
async def startup() -&gt; None:
    # connect to the DB, load models, warm caches ...
    ready["ok"] = True

@app.get("/healthz")            # liveness: is the process alive? no external calls
def healthz() -&gt; dict:
    return {"status": "ok"}

@app.get("/ready")              # readiness: can we serve traffic right now?
def ready_check(response: Response) -&gt; dict:
    if not ready["ok"]:
        response.status_code = 503
    return {"ready": ready["ok"]}

@app.get("/hello")
def hello() -&gt; dict:
    return {"msg": "hello", "env": os.getenv("APP_ENV", "dev")}</code></pre>

<h4>Step 2: a production Dockerfile (multi-stage, slim, non-root)</h4>
<pre><code class="language-dockerfile"># ---------- builder: install dependencies into a virtualenv ----------
FROM python:3.12-slim AS builder
ENV PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
WORKDIR /src
COPY requirements.txt .
RUN pip install -r requirements.txt          # cached until requirements.txt changes

# ---------- runtime: only the venv and the app ----------
FROM python:3.12-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PATH="/opt/venv/bin:$PATH"
RUN groupadd --system app &amp;&amp; useradd --system --gid app --uid 10001 app
WORKDIR /app
COPY --from=builder /opt/venv /opt/venv
COPY --chown=app:app app/ ./app/
USER 10001
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]</code></pre>
<ul>
  <li>Build tools and pip caches stay in the builder stage.</li>
  <li>Numeric <code>USER 10001</code> lets Kubernetes verify <code>runAsNonRoot</code>.</li>
  <li><code>--host 0.0.0.0</code>: listening on 127.0.0.1 makes the app unreachable from outside the container.</li>
  <li><code>PYTHONUNBUFFERED=1</code> so logs appear immediately in <code>kubectl logs</code>.</li>
</ul>

<h4>Step 3: build, test locally, push</h4>
<pre><code class="language-bash">REG=myregistry.azurecr.io         # or ACCOUNT.dkr.ecr.REGION.amazonaws.com, ghcr.io/ORG
TAG=$(git rev-parse --short HEAD)

docker buildx build --platform linux/amd64 -t $REG/assistant-api:$TAG .
docker run --rm -p 8000:8000 $REG/assistant-api:$TAG &amp;
curl -s localhost:8000/healthz &amp;&amp; curl -s localhost:8000/ready

az acr login -n myregistry          # or: aws ecr get-login-password | docker login ...
docker push $REG/assistant-api:$TAG</code></pre>

<h4>Step 4: namespace and config</h4>
<pre><code class="language-yaml"># k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: assistant
---
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
  namespace: assistant
data:
  APP_ENV: "prod"
  LOG_LEVEL: "info"</code></pre>
<pre><code class="language-bash"># secret created from the command line (or synced by External Secrets) -- never committed to git
kubectl create secret generic api-secrets -n assistant \
  --from-literal=DATABASE_URL='postgresql://user:pass@db.internal:5432/app'</code></pre>

<h4>Step 5: the Deployment</h4>
<pre><code class="language-yaml"># k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: assistant
  labels: { app: api }
spec:
  replicas: 3
  revisionHistoryLimit: 5
  selector:
    matchLabels: { app: api }
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }   # zero-downtime rollout
  template:
    metadata:
      labels: { app: api }
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 10001
        seccompProfile: { type: RuntimeDefault }
      containers:
        - name: api
          image: myregistry.azurecr.io/assistant-api:3f9c2ab   # immutable tag, never :latest
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 8000
          envFrom:
            - configMapRef: { name: api-config }
            - secretRef: { name: api-secrets }
          resources:
            requests: { cpu: 250m, memory: 256Mi }
            limits:   { memory: 512Mi }
          startupProbe:
            httpGet: { path: /healthz, port: http }
            periodSeconds: 5
            failureThreshold: 24          # up to 2 minutes to boot
          readinessProbe:
            httpGet: { path: /ready, port: http }
            periodSeconds: 5
            failureThreshold: 3
          livenessProbe:
            httpGet: { path: /healthz, port: http }
            periodSeconds: 10
            failureThreshold: 3
          securityContext:
            allowPrivilegeEscalation: false
            readOnlyRootFilesystem: true
            capabilities: { drop: ["ALL"] }
          volumeMounts:
            - { name: tmp, mountPath: /tmp }   # writable scratch space
      volumes:
        - name: tmp
          emptyDir: {}
      terminationGracePeriodSeconds: 30</code></pre>

<h4>Step 6: the Service</h4>
<pre><code class="language-yaml"># k8s/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: api
  namespace: assistant
spec:
  type: ClusterIP
  selector: { app: api }        # must match the pod labels exactly
  ports:
    - name: http
      port: 80                  # what clients call
      targetPort: http          # the named containerPort (8000)</code></pre>

<h4>Step 7: the Ingress</h4>
<pre><code class="language-yaml"># k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api
  namespace: assistant
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod       # only if the cluster uses cert-manager
    nginx.ingress.kubernetes.io/proxy-body-size: "20m"     # controller-specific
spec:
  ingressClassName: nginx            # ask the customer which class exists
  tls:
    - hosts: [assistant.customer.com]
      secretName: assistant-tls
  rules:
    - host: assistant.customer.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: api
                port: { name: http }</code></pre>

<h4>Step 8: autoscaling</h4>
<pre><code class="language-yaml"># k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api
  namespace: assistant
spec:
  scaleTargetRef: { apiVersion: apps/v1, kind: Deployment, name: api }
  minReplicas: 3
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target: { type: Utilization, averageUtilization: 70 }   # 70% of the CPU request</code></pre>

<h4>Step 9: apply and verify</h4>
<pre><code class="language-bash">kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/ -n assistant
kubectl rollout status deploy/api -n assistant
kubectl get pods,svc,ingress,hpa -n assistant
kubectl get endpoints api -n assistant          # 3 pod IPs expected
kubectl port-forward -n assistant svc/api 8080:80 &amp;
curl -s localhost:8080/hello
curl -s https://assistant.customer.com/hello   # once DNS points at the ingress load balancer</code></pre>

<h4>Step 10: ship a new version and roll back</h4>
<pre><code class="language-bash">kubectl set image deploy/api api=myregistry.azurecr.io/assistant-api:8b1e0d4 -n assistant
kubectl rollout status deploy/api -n assistant --timeout=180s || kubectl rollout undo deploy/api -n assistant</code></pre>
<p>In a real pipeline the image tag is updated in the YAML or Helm values in git, and CI (or a GitOps tool like Argo CD or Flux) applies it. See <a href="#/topic/cloud-cicd">CI/CD</a> and the <a href="#/topic/fde-deployment-playbook">Customer Deployment Playbook</a>.</p>

<h3>Example 2: the same app as a Helm chart for a customer</h3>
<pre><code class="language-yaml"># values.yaml (defaults) -- the customer overrides these in values-customer.yaml
image:
  registry: myregistry.azurecr.io
  repository: assistant-api
  tag: "1.4.2"
imagePullSecrets: []
replicaCount: 3
resources:
  requests: { cpu: 250m, memory: 256Mi }
  limits:   { memory: 512Mi }
ingress:
  enabled: true
  className: nginx
  host: assistant.example.com
  tls: true
existingSecret: api-secrets      # customer creates it, or their External Secrets syncs it
proxy:
  httpsProxy: ""                 # corporate proxy, if egress requires it
  noProxy: ".svc,.cluster.local,10.0.0.0/8"
podSecurityContext:
  runAsNonRoot: true
  runAsUser: 10001</code></pre>
<p>Everything that differs between customers is a value: registry (many customers mirror images into their own), ingress class and host, secret names, proxy settings, resources, node selectors and tolerations. Document every value in a README.</p>

<h3>Example 3: debugging a pod that won't start</h3>
<pre><code class="language-text">$ kubectl get pods -n assistant
NAME                   READY   STATUS             RESTARTS      AGE
api-6c8f7d9b4-k2x9p    0/1     CrashLoopBackOff   5 (40s ago)   4m

$ kubectl logs api-6c8f7d9b4-k2x9p -n assistant --previous
KeyError: 'DATABASE_URL'

$ kubectl describe pod api-6c8f7d9b4-k2x9p -n assistant | tail -5
  Warning  Failed  ...  Error: secret "api-secret" not found</code></pre>
<p>The Deployment referenced <code>api-secret</code> but the Secret is called <code>api-secrets</code>. Fix the name, apply, and the rollout continues. The pattern is always the same: status → describe (events) → logs <code>--previous</code>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. CrashLoopBackOff</h3>
<p>The container starts and exits again and again; Kubernetes waits longer between each restart. Causes: app error at startup (missing env var, bad config, cannot reach DB and exits), wrong command, liveness probe killing a slow-starting app. Debug: <code>kubectl logs POD --previous</code>, check the exit code in <code>describe</code>, add a startupProbe if boot is slow.</p>

<h3>2. ImagePullBackOff / ErrImagePull</h3>
<p>The node cannot pull the image. Causes: typo in image or tag, tag never pushed, private registry without pull credentials or identity, registry blocked by firewall, or architecture mismatch (shows later as exec format error). <code>describe pod</code> events show the exact registry error.</p>

<h3>3. OOMKilled (exit code 137)</h3>
<p>The container exceeded its memory limit and the kernel killed it. Causes: limit too low, memory leak, loading a large file or model fully into memory, too many uvicorn/gunicorn workers per pod. Fix: measure with <code>kubectl top</code>, raise the limit or reduce workers, stream large data.</p>

<h3>4. Pending pods</h3>
<p>The scheduler cannot place the pod. <code>describe</code> says why: "Insufficient cpu/memory" (requests too big or cluster full; need node autoscaling), node selector or taint not matched, PersistentVolumeClaim not bound, or namespace ResourceQuota exceeded.</p>

<h3>5. Running but not reachable</h3>
<p>Pods are Running but requests fail. Check in order: is the pod Ready (readiness probe)? Does <code>kubectl get endpoints</code> list IPs (selector matches labels)? Does <code>targetPort</code> match the container port? Is the app listening on 0.0.0.0? Does the Ingress use the right <code>ingressClassName</code>, host and service port? Is a NetworkPolicy blocking it?</p>

<h3>6. CreateContainerConfigError</h3>
<p>A referenced ConfigMap, Secret or key does not exist. The pod never starts, and there are no app logs. Only <code>describe</code> shows it.</p>

<h3>7. Exec format error</h3>
<p>An arm64 image (built on an Apple Silicon Mac) on amd64 nodes, or the reverse. Build with <code>--platform linux/amd64</code> or publish multi-arch images.</p>

<h3>8. Graceful shutdown</h3>
<p>On rollout, pods get SIGTERM and are removed from endpoints at about the same time, so some requests can still arrive. Handle SIGTERM (exec-form CMD), finish in-flight work within <code>terminationGracePeriodSeconds</code>, and consider a short <code>preStop</code> sleep.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>9. Deploying :latest</h3>
<p>You cannot tell which code is running, nodes may cache different versions, and rollback does nothing. Use immutable tags (git SHA) or digests.</p>

<h3>10. Secrets baked into images or committed as YAML</h3>
<p>Anyone with pull access or repo access has them. Inject at runtime; sync from a vault; scan repos for secrets.</p>

<h3>11. No requests or limits</h3>
<p>Pods become BestEffort, get evicted first, one noisy pod starves others, and HPA on CPU cannot work. Many customer clusters reject such pods via policy anyway.</p>

<h3>12. Liveness probe checks dependencies</h3>
<p>Database has a 30-second hiccup, every pod's liveness fails, Kubernetes restarts the whole fleet, and recovery is slower. Dependencies belong in readiness, not liveness.</p>

<h3>13. Running database migrations in every pod at startup</h3>
<p>Three replicas race to migrate the same schema. Run migrations once: a Kubernetes Job, a Helm pre-upgrade hook, or a CI step, before the new pods roll out.</p>

<h3>14. Huge images</h3>
<p>A 3 GB image with compilers, test data and the <code>.git</code> folder: slow pulls, slow scaling, more CVEs to explain to the security team. Multi-stage, slim base, <code>.dockerignore</code>.</p>

<h3>15. Running as root</h3>
<p>Fails customer policies (Pod Security Admission "restricted", OpenShift's random UIDs, Kyverno/Gatekeeper rules) and increases blast radius. Non-root user, no privilege escalation, drop capabilities, read-only root filesystem with an emptyDir for <code>/tmp</code>.</p>

<h3>16. Hard-coded cluster assumptions</h3>
<p>Fixed ingress class, registry URL, storage class or internet access baked into templates. The chart fails in every cluster except yours. Make them values.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. What is the difference between an image and a container?</div>
  <div class="qa-answer">
    <p>An image is a read-only, layered filesystem plus metadata (entrypoint, env, ports), built from a Dockerfile and stored in a registry. A container is a running process started from that image, with its own writable layer, network namespace and resource limits. Many containers can run from one image; deleting a container loses its writable layer, which is why state goes into volumes or external databases.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. How do you write a good production Dockerfile?</div>
  <div class="qa-answer">
    <p>Slim or distroless base with a pinned version. Multi-stage build so compilers and caches stay out of the final image. Copy dependency manifests and install before copying source, so the slow layer is cached. A <code>.dockerignore</code> to keep the context small and secrets out. Create and switch to a non-root numeric user. Exec-form <code>CMD</code> so the app gets SIGTERM. Log to stdout. No secrets in any layer. Build for the target architecture, and scan the result in CI.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. When would you use Docker Compose and when Kubernetes?</div>
  <div class="qa-answer">
    <p>Compose for local development and for small products on a single server: it's simple, fast and easy to reason about. For my own product, AUMVerse, I used Compose environments with Caddy in front, a deploy script and GitHub Actions, and that was the right size. Kubernetes when there are many services, a need for high availability across nodes, autoscaling, or when the customer already runs a cluster and wants everything there. The cost of Kubernetes is real: operations, upgrades, a steep learning curve.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. Explain Pod, Deployment, Service and Ingress.</div>
  <div class="qa-answer">
    <p>A Pod is one or more containers sharing network and storage, the smallest unit Kubernetes schedules. A Deployment declares the pod template and replica count and handles rolling updates and rollback through ReplicaSets. A Service gives a stable virtual IP and DNS name in front of pods selected by labels, and only routes to ready pods. An Ingress defines HTTP host and path rules that an ingress controller uses to route external traffic to Services, usually with TLS.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Liveness vs readiness vs startup probes?</div>
  <div class="qa-answer">
    <p>Startup: has the app finished booting? Until it passes, the other probes are paused, which protects slow starters. Readiness: should this pod get traffic right now? Failing removes it from Service endpoints without restarting it, good for warm-up or a lost dependency. Liveness: is the process stuck? Failing restarts the container. Liveness should be cheap and local; if it checks the database, a database blip restarts every pod at once.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. What are requests and limits, and what happens when they're exceeded?</div>
  <div class="qa-answer">
    <p>Requests are what the scheduler reserves on a node; a pod is only placed where its requests fit, and HPA utilisation is measured against them. Limits are ceilings. Going over the memory limit gets the container OOMKilled (exit 137). Going over the CPU limit throttles it, which shows up as latency, not crashes. Without requests, pods are BestEffort and are evicted first under pressure.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. A pod is in CrashLoopBackOff. Walk me through debugging it.</div>
  <div class="qa-answer">
    <p><code>kubectl get pods</code> to see restarts. <code>kubectl describe pod</code> for the last state, exit code and events (OOMKilled, probe failures, missing config). <code>kubectl logs POD --previous</code> for the output of the crashed container. Common causes: missing env var or Secret key, wrong command, can't reach a dependency and exits, liveness probe too aggressive for a slow boot, OOM. If the image has a shell I may <code>exec</code> in during the short window, or override the command to <code>sleep</code> to inspect; for distroless images, <code>kubectl debug</code> with an ephemeral container.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. ImagePullBackOff: what are the likely causes?</div>
  <div class="qa-answer">
    <p>Wrong image name or tag, or the tag was never pushed. Private registry with no pull credentials: missing <code>imagePullSecret</code>, or the node identity lacks pull rights (AcrPull on AKS, ECR permissions on EKS). Registry unreachable because of egress firewall or private endpoint DNS. Customer policy allowing only their own registry, which means mirroring the image there. <code>describe pod</code> shows the exact error, such as "not found", "unauthorized" or a timeout.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you do a zero-downtime deploy and a rollback?</div>
  <div class="qa-answer">
    <p>Rolling update with <code>maxUnavailable: 0</code> and <code>maxSurge: 1</code>, at least two replicas, a real readiness probe, and graceful SIGTERM handling. Kubernetes only removes an old pod after a new one is ready. If new pods never become ready, the rollout stalls and the old version keeps serving. Rollback is <code>kubectl rollout undo</code> (or <code>helm rollback</code>), which switches back to the previous ReplicaSet. Database migrations must be backward compatible so old and new versions can run side by side during the rollout.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you handle configuration and secrets in Kubernetes?</div>
  <div class="qa-answer">
    <p>Non-secret config in ConfigMaps, sensitive values in Secrets, injected as env vars or mounted files. Kubernetes Secrets are only base64-encoded, so I limit RBAC access and prefer syncing from a real secret store with External Secrets Operator or the CSI driver, from AWS Secrets Manager, Azure Key Vault or Vault. Nothing with real values goes into git. I've moved the secrets for seven backend services into AWS Secrets Manager, so I'd want the same single source of truth in Kubernetes rather than values copied into YAML.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How does autoscaling work?</div>
  <div class="qa-answer">
    <p>The HPA watches metrics (CPU or memory as a percentage of requests, or custom metrics like requests per second) and changes the Deployment's replica count between min and max. For queue workers, KEDA scales on queue length, including to zero. If new pods can't fit, they sit Pending until the cluster autoscaler or Karpenter adds nodes. HPA needs requests set and metrics-server running.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. The customer says "deploy into our cluster". What do you ask before you start?</div>
  <div class="qa-answer">
    <ul>
      <li>Which cluster, version and distribution (EKS, AKS, GKE, OpenShift, Rancher)? Node architecture?</li>
      <li>Which namespace, and what RBAC do I get? Are there resource quotas?</li>
      <li>Which registry may images come from? Do they mirror and scan images first?</li>
      <li>Which ingress controller or Gateway class, which hostname, who issues TLS certificates?</li>
      <li>Security policies: Pod Security level, required securityContext, Kyverno/Gatekeeper rules, NetworkPolicies?</li>
      <li>Secrets: External Secrets, CSI driver, or plain Secrets? Which vault?</li>
      <li>Egress: is there a proxy or firewall allow-list? How do pods get cloud identities?</li>
      <li>Do they deploy with Helm, Kustomize, or GitOps (Argo CD / Flux)? Change windows and approvals?</li>
      <li>Logging and monitoring stack, and who is on call?</li>
    </ul>
    <p>Then I ship a Helm chart where all of these are values, test it on a similar cluster first, and install with <code>--atomic</code>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. What is Helm and why use it?</div>
  <div class="qa-answer">
    <p>Helm packages Kubernetes YAML as templated charts with a <code>values.yaml</code>. One chart can be installed in many environments and customers with different values (registry, host, resources, secrets). Helm tracks releases, so upgrade and rollback are single commands, and <code>--atomic</code> rolls back a failed upgrade. Charts are also how platform teams like to receive third-party apps, because they can review the rendered YAML with <code>helm template</code> before installing.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. Your service works with port-forward but not through the Ingress. Where do you look?</div>
  <div class="qa-answer">
    <p>Port-forward to the Service working means pods and Service are fine, so the problem is at the edge. Check the Ingress has the right <code>ingressClassName</code> and the controller has picked it up (<code>kubectl describe ingress</code> shows an address and events). Check the host header and path rules match what I'm calling, the backend service name and port are right, DNS points to the controller's load balancer, and the TLS secret exists. Then check controller logs and any WAF or firewall in front.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Writes small, non-root, multi-stage images with immutable tags and no secrets.</li>
    <li>Explains Kubernetes as desired state plus controllers, not as "a way to run Docker".</li>
    <li>Sets probes, requests and limits on purpose, and knows what happens when they fail.</li>
    <li>Debugs methodically: get → describe and events → logs --previous → exec / port-forward.</li>
    <li>Knows the four failure modes by name and their usual causes.</li>
    <li>Thinks about the customer's cluster: registry, ingress, policies, egress, GitOps, handover.</li>
    <li>Is honest about Kubernetes experience level and shows a clear method.</li>
  </ul>
</div>
` },

  ]
});
