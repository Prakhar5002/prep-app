window.PREP_SITE.registerTopic({
  id: "fde-deployment-playbook",
  module: "fde",
  title: "Customer Deployment Playbook (POC → Production)",
  estimatedReadTime: "45 min",
  tags: ["fde","deployment","poc","pilot","production","security-review","sso","compliance","observability","rollback","runbooks","handover","roi","change-management"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A customer deployment moves through clear stages: <strong>discovery, POC, pilot, production, handover</strong>. Each stage has its own goal, its own success criteria, and a gate the customer signs off before the next one starts.</p>
  <p class="interview-say-why"><span>Why it matters</span> Most enterprise projects do not fail on the model or the code. They stall on security review, access, data quality, adoption or a missing owner after go-live. A playbook makes those risks visible from week one.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the overview. I can go deeper on security review, the go-live checklist or handover, whichever is most useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Prove it, pilot it, harden it, hand it over, measure it.</strong> Agree success metrics before building, start security and access work in week one, ship behind a rollback plan with monitoring and runbooks, drive adoption with real training, and leave the customer able to run it without you.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Stages:</strong> POC proves it <em>can</em> work (days–weeks, sample data). Pilot proves it <em>does</em> work for real users (weeks, real data, small group). Production proves it works <em>at scale, safely, every day</em>. Handover proves <em>they</em> can run it.</li>
    <li><strong>Success metrics</strong> are agreed before the POC: baseline, target, date, guardrail, and who measures. Each stage has an exit gate.</li>
    <li><strong>Security &amp; compliance:</strong> start in week one. SSO (SAML/OIDC), data flow diagram, data residency, PII handling, retention, encryption, audit logs, SOC 2 report and questionnaires, DPA, pen test results.</li>
    <li><strong>Environment access:</strong> VPN, bastion/jump hosts, customer cloud accounts, service accounts with least privilege, secrets in a vault. Access is the most common schedule killer.</li>
    <li><strong>Deployment checklist:</strong> infra as code, config per environment, secrets, SSO, monitoring, alerts, backups, load test, rollback tested, runbook written, owners named, comms sent.</li>
    <li><strong>Observability:</strong> logs, metrics, traces, health checks, dashboards for both tech health and business metrics, alerts with an owner.</li>
    <li><strong>Rollback:</strong> decide the trigger, the method (feature flag, previous version, DNS switch) and the data plan before go-live. Practise it once.</li>
    <li><strong>Runbooks:</strong> for each known failure: symptom, check, fix, escalation path.</li>
    <li><strong>Change management &amp; adoption:</strong> champions per team, training in the user's workflow, office hours, usage tracking, fast fixes in the first two weeks.</li>
    <li><strong>Handover:</strong> architecture, runbooks, access list, known issues, support model, contacts, and a walkthrough session with the team that will own it.</li>
    <li><strong>ROI:</strong> same measurement before and after, translated into time, money or risk the buyer cares about.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Treating a successful POC as "nearly done".</strong> A POC on sample data with an engineer watching proves very little about production. Real data, SSO, security review, monitoring, support and training usually take more time than the POC itself. Fix: plan pilot and production work, and start security and access, while the POC is still running.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Each stage has an exit gate the customer signs: POC proves feasibility, pilot proves value with real users, production proves it is safe and supportable, and handover proves they can run it without me."</div>
  <div class="revision-say">"I start security and access in week one. In my experience the code is rarely the long pole; SSO, reviews and approvals are."</div>
  <div class="revision-say">"I have written a handover pack covering 14 projects, so I plan handover from the start: architecture, runbooks, access, known issues and named owners."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What a deployment playbook is</h3>
<p>A deployment playbook is a repeatable plan for taking a customer from the first call to a system running in production that the customer can own. It lists the stages, the work in each stage, the people involved, and the checks that must pass before moving on.</p>
<p>An FDE uses it to:</p>
<ul>
  <li><strong>Set expectations</strong> with the customer about how long things really take.</li>
  <li><strong>Start long tasks early</strong> (security review, access, data agreements).</li>
  <li><strong>Avoid forgetting</strong> the boring parts that cause outages: backups, alerts, rollback, support.</li>
  <li><strong>Make progress visible</strong> to the economic buyer with clear gates.</li>
</ul>

<h3>The stages at a glance</h3>
<table>
  <thead><tr><th>Stage</th><th>Question it answers</th><th>Typical length</th><th>Data</th><th>Users</th><th>Exit gate</th></tr></thead>
  <tbody>
    <tr><td>Discovery</td><td>What problem, and is it worth solving?</td><td>1–3 weeks</td><td>Samples</td><td>Stakeholders</td><td>Signed scope with success metrics</td></tr>
    <tr><td>POC</td><td>Can it work on their data?</td><td>1–4 weeks</td><td>Sample or masked</td><td>Champion, SMEs</td><td>Feasibility shown on agreed test set</td></tr>
    <tr><td>Pilot</td><td>Does it deliver value for real users?</td><td>4–12 weeks</td><td>Real, limited</td><td>10–50 users</td><td>Success metrics met; security approved</td></tr>
    <tr><td>Production</td><td>Does it work safely at scale, every day?</td><td>Ongoing</td><td>Real, full</td><td>All target users</td><td>Go-live checklist passed; stable for N weeks</td></tr>
    <tr><td>Handover</td><td>Can the customer run it without us?</td><td>2–4 weeks</td><td>—</td><td>Customer ops team</td><td>Handover sign-off; support model live</td></tr>
  </tbody>
</table>
<p>Lengths vary a lot by company size and industry. A regulated bank or a public-sector body can spend months in security review alone.</p>

<h3>Why deployments stall</h3>
<ul>
  <li><strong>Access:</strong> waiting weeks for VPN, accounts or firewall rules.</li>
  <li><strong>Security review:</strong> started late, or questionnaires answered vaguely and sent back.</li>
  <li><strong>Data:</strong> worse quality than described, or nobody owns it.</li>
  <li><strong>Unclear success:</strong> no baseline, so nobody can say if the pilot worked.</li>
  <li><strong>No owner after go-live:</strong> the customer team never took responsibility.</li>
  <li><strong>Adoption:</strong> the system works but people keep using the old way.</li>
</ul>

<h3>How this links to other topics</h3>
<ul>
  <li>Discovery and scoping in depth: <a href="#/topic/fde-role">The FDE Role &amp; Customer Discovery</a>.</li>
  <li>SSO, SAML, OIDC, SCIM and connectors: <a href="#/topic/fde-integrations">Enterprise Integrations &amp; SSO</a> and <a href="#/topic/api-auth-rbac">Auth &amp; RBAC</a>.</li>
  <li>Containers and clusters in customer environments: <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a>.</li>
  <li>Pipelines and release automation: <a href="#/topic/cloud-cicd">CI/CD</a>.</li>
  <li>Logs, metrics and traces: <a href="#/topic/be-observability">Observability</a>.</li>
  <li>Evaluating AI features before and after go-live: <a href="#/topic/ai-evals">Evals &amp; Guardrails</a>.</li>
  <li>Cloud basics: <a href="#/topic/cloud-aws-foundations">AWS Foundations</a> and <a href="#/topic/fde-azure">Azure for FDEs</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Stages with gates, and parallel tracks</h3>
<div class="diagram">
<pre>
 WEEK →   1    2    3    4    5    6    7    8    9   10   11   12
          ├─DISCOVERY─┤
               ├────POC────┤
                         ├──────────PILOT──────────┤
                                               ├──PROD ROLLOUT──┤──HANDOVER──►
 GATES:        ▲scope         ▲feasibility        ▲pilot success  ▲go-live   ▲sign-off

 PARALLEL TRACKS (start early, run underneath everything):
 security  ├══ questionnaire ══ architecture review ══ pen test / approval ══┤
 access    ├══ accounts ══ VPN/bastion ══ service accounts ══ prod access ══┤
 data      ├══ sample ══ data agreement ══ full access ══ refresh process ══┤
 adoption                 ├══ champions ══ training ══ office hours ══ usage ══►
 handover  ├══ docs written as you build ══ runbooks ══ walkthrough ══════════►
</pre>
</div>
<p>The key idea: <strong>the slow tracks start on day one</strong>, not after the POC succeeds. If security starts in week 8, go-live moves by however long security takes.</p>

<h3>What changes from POC to production</h3>
<div class="diagram">
<pre>
              POC                    PILOT                   PRODUCTION
 data         sample / masked        real, limited scope     real, full scope
 auth         test accounts          customer SSO            SSO + roles + SCIM/offboarding
 infra        your sandbox / laptop  customer env (non-prod) customer prod, IaC, HA
 secrets      .env file (local)      vault                   vault + rotation
 monitoring   you watch it           basic logs + alerts     dashboards, alerts, on-call
 support      you, on Slack          you + champion          customer team + escalation to you
 rollback     n/a                    redeploy                tested plan, flags, data backup
 docs         README                 setup + known issues    runbooks, architecture, handover pack
</pre>
</div>

<h3>Who owns what (RACI-lite)</h3>
<table>
  <thead><tr><th>Area</th><th>FDE (us)</th><th>Customer champion</th><th>Customer IT / Security</th><th>Customer ops / support</th></tr></thead>
  <tbody>
    <tr><td>Success metrics</td><td>Proposes, measures</td><td>Agrees, owns</td><td>—</td><td>—</td></tr>
    <tr><td>Security review</td><td>Answers, provides docs</td><td>Pushes for priority</td><td>Decides</td><td>—</td></tr>
    <tr><td>Access</td><td>Requests exactly what is needed</td><td>Escalates delays</td><td>Grants</td><td>—</td></tr>
    <tr><td>Build &amp; deploy</td><td>Owns</td><td>Reviews demos</td><td>Approves prod changes</td><td>Shadows</td></tr>
    <tr><td>Training &amp; adoption</td><td>Builds material, runs first sessions</td><td>Owns rollout comms</td><td>—</td><td>Runs later sessions</td></tr>
    <tr><td>Run after handover</td><td>Escalation only</td><td>Business owner</td><td>Platform / infra</td><td>First-line support</td></tr>
  </tbody>
</table>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Production is just the pilot with more users." Production adds things the pilot could skip: high availability, backups, user offboarding, alerts that wake someone up, a support process, change approvals, and an owner on the customer side. Plan them as real work with real time.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. First call to POC</h3>
<ul>
  <li><strong>Agree success metrics in writing</strong> before building: baseline, target, date, guardrail, who measures. (See the scope template in <a href="#/topic/fde-role">FDE Role</a>.)</li>
  <li><strong>Define the POC test set:</strong> 30–100 real examples the customer agrees represent the problem. This stops "it worked on your demo, not on our cases".</li>
  <li><strong>Pick the smallest end-to-end slice:</strong> one input source, one workflow, one output, ideally read-only.</li>
  <li><strong>Kick off the slow tracks</strong> in the same week: security questionnaire, access requests, data agreement.</li>
  <li><strong>Time-box it.</strong> A POC that runs for three months is a pilot without a plan.</li>
</ul>

<h3>2. POC → Pilot</h3>
<ul>
  <li><strong>Feasibility gate:</strong> results on the agreed test set, known limits, and an honest list of what is not yet solved.</li>
  <li><strong>Pilot plan:</strong> which 10–50 users, which dates, what training, what support channel, how you will measure.</li>
  <li><strong>Move into the customer's environment</strong> (non-prod first). Use their SSO from now on; test accounts hide real auth problems.</li>
  <li><strong>Instrument everything:</strong> usage, errors, latency, and the business metric. You need pilot numbers to argue for production.</li>
  <li><strong>Weekly check-in</strong> with the champion: metrics, issues, next week's plan.</li>
</ul>

<h3>3. Pilot → Production</h3>
<ul>
  <li><strong>Pilot success gate:</strong> metrics vs baseline, adoption numbers, user feedback, incidents, open risks. Get sign-off from the economic buyer.</li>
  <li><strong>Hardening:</strong> high availability where needed, backups, rate limits, timeouts and retries, load test at expected peak plus margin.</li>
  <li><strong>Security approval</strong> for production data and scale (it may differ from pilot approval).</li>
  <li><strong>Operational readiness:</strong> monitoring, alerts with owners, runbooks, on-call or support rota, rollback tested.</li>
  <li><strong>Rollout plan:</strong> phased by team, region or percentage, with go/no-go criteria per phase.</li>
</ul>

<h3>4. Security &amp; compliance review</h3>
<table>
  <thead><tr><th>Topic</th><th>What they ask</th><th>What you prepare</th></tr></thead>
  <tbody>
    <tr><td>Identity / SSO</td><td>Do you support our IdP? SAML or OIDC? MFA? How are users removed?</td><td>SSO setup guide, supported IdPs, role mapping, SCIM or offboarding process. See <a href="#/topic/fde-integrations">Integrations &amp; SSO</a>.</td></tr>
    <tr><td>Data flow</td><td>What data goes where? Who can see it?</td><td>A data-flow diagram: sources, processing, storage, third parties, regions</td></tr>
    <tr><td>Data residency</td><td>Does data stay in our country/region?</td><td>Region of every store and processor (including model providers and logs)</td></tr>
    <tr><td>PII</td><td>What personal data is processed? Is it minimised, masked, deleted?</td><td>PII inventory, redaction approach, retention and deletion policy</td></tr>
    <tr><td>Encryption</td><td>At rest? In transit? Who holds the keys?</td><td>TLS versions, storage encryption, key management (customer-managed keys if needed)</td></tr>
    <tr><td>Access control &amp; audit</td><td>Least privilege? Audit logs? How long kept?</td><td>Role model, admin access policy, audit log contents and retention</td></tr>
    <tr><td>Vendor assurance</td><td>SOC 2 Type II? ISO 27001? Pen test?</td><td>Current reports (under NDA), pen test summary, security contact</td></tr>
    <tr><td>Legal</td><td>DPA, subprocessors, breach notification</td><td>Standard DPA, subprocessor list, incident response process</td></tr>
    <tr><td>AI-specific</td><td>Is our data used for training? Prompt logging? Model region?</td><td>Provider terms, data-retention settings, guardrails, eval results</td></tr>
  </tbody>
</table>
<p><strong>SOC 2 questionnaires:</strong> expect 100–300 questions, often in a spreadsheet or a vendor portal. Keep a library of approved answers maintained with your security team. Answer precisely; vague answers come back as follow-up questions and add weeks. Never guess on a security answer. Say "confirming with our security team" and follow up.</p>

<h3>5. Environment access</h3>
<ul>
  <li><strong>VPN:</strong> customer-issued, sometimes only on a customer laptop. Ask in week one which device policy applies.</li>
  <li><strong>Bastion / jump host:</strong> a single hardened server you SSH or RDP into before reaching internal systems. Often has no internet access, so plan how you will get packages (internal mirrors, pre-built images).</li>
  <li><strong>Customer cloud:</strong> you get a role in their AWS/Azure/GCP account, often limited to one resource group or project. Ask for exactly the permissions needed and write them down.</li>
  <li><strong>Service accounts:</strong> for the system itself, separate from your personal access, with least privilege and an owner on the customer side.</li>
  <li><strong>Secrets:</strong> in the customer's vault (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault), never in code, tickets or chat.</li>
  <li><strong>Air-gapped / on-prem:</strong> container images and dependencies shipped as signed artifacts; no calls home; licence checks offline.</li>
  <li><strong>Access request template:</strong> what, why, scope, duration, who approves. Clear requests get approved faster.</li>
</ul>

<h3>6. Deployment checklist (go-live)</h3>
<table>
  <thead><tr><th>Area</th><th>Check</th></tr></thead>
  <tbody>
    <tr><td>Build</td><td>Version tagged; images built in CI from a clean commit; dependencies pinned; image scanned</td></tr>
    <tr><td>Infra</td><td>Defined as code (Terraform/Bicep/CloudFormation/Helm); sized for peak; HA where agreed</td></tr>
    <tr><td>Config</td><td>Per-environment config reviewed; no dev URLs or test keys in prod</td></tr>
    <tr><td>Secrets</td><td>In vault; least privilege; rotation plan</td></tr>
    <tr><td>Identity</td><td>SSO working with real prod IdP; roles mapped; offboarding tested</td></tr>
    <tr><td>Data</td><td>Migrations tested on a copy; backups configured and a restore tested</td></tr>
    <tr><td>Observability</td><td>Logs, metrics, traces flowing; dashboards built; alerts with named owners</td></tr>
    <tr><td>Performance</td><td>Load test at peak + margin; timeouts, retries and rate limits set</td></tr>
    <tr><td>Rollback</td><td>Trigger, method and data plan written; rehearsed in staging</td></tr>
    <tr><td>Runbooks</td><td>Written for known failure modes; linked from alerts</td></tr>
    <tr><td>Support</td><td>Who users contact; escalation path; hours covered</td></tr>
    <tr><td>Change approval</td><td>Customer change ticket (CAB) approved; deploy window agreed</td></tr>
    <tr><td>Comms</td><td>Users told what changes, when, and where to get help</td></tr>
  </tbody>
</table>

<h3>7. Observability</h3>
<ul>
  <li><strong>Health checks:</strong> liveness and readiness endpoints, plus a synthetic check of the main user flow.</li>
  <li><strong>Technical metrics:</strong> request rate, error rate, latency (p50/p95/p99), saturation (CPU, memory, queue depth), dependency health.</li>
  <li><strong>Business metrics:</strong> the success metric itself (tasks completed, time saved), daily active users, feature usage. The economic buyer reads these.</li>
  <li><strong>Logs:</strong> structured JSON, correlation id per request, no secrets or unneeded PII.</li>
  <li><strong>Alerts:</strong> on symptoms users feel (error rate, latency, failed jobs), each with an owner and a runbook link. Too many alerts and people ignore all of them.</li>
  <li><strong>Where data goes:</strong> often the customer's own tool (Azure Monitor, CloudWatch, Datadog, Splunk). Ask early. Detail in <a href="#/topic/be-observability">Observability</a>.</li>
</ul>

<h3>8. Rollback</h3>
<ul>
  <li><strong>Decide the trigger in advance:</strong> e.g. error rate above 2% for 10 minutes, or a P1 user-facing bug.</li>
  <li><strong>Methods:</strong> feature flag off (fastest), redeploy previous image tag, blue-green switch back, DNS or routing change.</li>
  <li><strong>Data is the hard part:</strong> make schema changes backward compatible (expand, then contract), so old code still works on new data. Take a backup before migrations.</li>
  <li><strong>Who can decide:</strong> name the person who can call a rollback without a meeting.</li>
  <li><strong>Practise once</strong> in staging. An untested rollback is a hope, not a plan.</li>
</ul>

<h3>9. Runbooks</h3>
<p>A runbook is a short guide for one known situation. Good runbooks are written for someone tired, at night, who did not build the system.</p>
<ul>
  <li><strong>Title:</strong> the alert or symptom name.</li>
  <li><strong>Impact:</strong> what users see.</li>
  <li><strong>Checks:</strong> exact commands, dashboards, queries.</li>
  <li><strong>Fixes:</strong> step by step, safest first.</li>
  <li><strong>Escalation:</strong> who to call, when, with what information.</li>
</ul>

<h3>10. Change management</h3>
<ul>
  <li><strong>Technical change control:</strong> many enterprises require a change ticket and CAB approval for production changes, with a deploy window. Plan releases around it.</li>
  <li><strong>People change:</strong> new tools change how people work. Explain why, show what is in it for them, and give them a way to raise problems.</li>
  <li><strong>Phased rollout:</strong> by team or region, so issues stay small and you learn before scaling.</li>
  <li><strong>Release notes</strong> in plain language for users and for the support team.</li>
</ul>

<h3>11. Adoption and training</h3>
<ul>
  <li><strong>Champions per team:</strong> one trained person each team can ask first.</li>
  <li><strong>Training in context:</strong> short sessions using their real tasks, not a generic feature tour. Record them.</li>
  <li><strong>Office hours</strong> in the first 2–4 weeks; fix top complaints fast and tell users you did.</li>
  <li><strong>Measure adoption:</strong> weekly active users vs target users, task completion, drop-off points. Low usage is a signal to investigate, not to blame users.</li>
  <li><strong>Remove the old path</strong> only when the new one is clearly better and agreed with the business.</li>
</ul>

<h3>12. Handover and documentation</h3>
<table>
  <thead><tr><th>Handover pack item</th><th>Contents</th></tr></thead>
  <tbody>
    <tr><td>Overview</td><td>What the system does, who uses it, business owner, success metrics and current values</td></tr>
    <tr><td>Architecture</td><td>Diagram, components, data flow, regions, third parties</td></tr>
    <tr><td>Environments</td><td>Where each runs, how to deploy, config locations</td></tr>
    <tr><td>Access</td><td>Who has what access, service accounts, secret locations (not values), how to grant and revoke</td></tr>
    <tr><td>Operations</td><td>Dashboards, alerts, runbooks, backup and restore, rollback</td></tr>
    <tr><td>Known issues</td><td>Open bugs, limits, workarounds, planned fixes</td></tr>
    <tr><td>Support model</td><td>First line, second line, escalation to vendor, response times</td></tr>
    <tr><td>Contacts</td><td>Names and roles on both sides</td></tr>
    <tr><td>Roadmap</td><td>Agreed next phases and product requests filed</td></tr>
  </tbody>
</table>
<p>Run a live walkthrough, then let the customer team do a deploy and a runbook drill while you watch. Handover is done when they can operate it, not when the document is sent.</p>

<h3>13. Measuring ROI</h3>
<ul>
  <li><strong>Same measurement method</strong> before and after, on comparable periods.</li>
  <li><strong>Translate to what the buyer cares about:</strong> hours saved × loaded hourly cost, errors avoided × cost per error, faster cycle time, revenue protected.</li>
  <li><strong>Subtract costs:</strong> licences, infra, model usage, support time.</li>
  <li><strong>Be conservative and show the method.</strong> A believable modest number beats an impressive one nobody trusts.</li>
  <li><strong>Include non-money outcomes</strong> where real: compliance risk reduced, faster onboarding, staff satisfaction.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — Stage gate checklist as code</h3>
<p>Some FDE teams keep gates as data so status reports are generated, not hand-written.</p>
<pre><code class="language-python">from dataclasses import dataclass


@dataclass
class Check:
    name: str
    done: bool
    owner: str
    blocking: bool = True


GATES: dict[str, list[Check]] = {
    "pilot_to_prod": [
        Check("Success metrics met vs baseline", True, "FDE"),
        Check("Economic buyer sign-off", False, "Champion"),
        Check("Security approval for prod data", False, "Customer Security"),
        Check("SSO with prod IdP + offboarding tested", True, "FDE + IT"),
        Check("Load test at 2x expected peak", True, "FDE"),
        Check("Backup restore tested", False, "FDE"),
        Check("Rollback rehearsed in staging", False, "FDE"),
        Check("Runbooks for top 5 alerts", True, "FDE"),
        Check("Support rota agreed", False, "Customer Ops"),
        Check("User training dates booked", True, "Champion", blocking=False),
    ]
}


def gate_status(gate: str) -&gt; tuple[bool, list[str]]:
    open_items = [f"{c.name} (owner: {c.owner})"
                  for c in GATES[gate] if c.blocking and not c.done]
    return (len(open_items) == 0, open_items)


ready, missing = gate_status("pilot_to_prod")
print("GO" if ready else "NO-GO")
for item in missing:
    print(" -", item)</code></pre>

<h3>Example 2 — Health and readiness endpoints (FastAPI)</h3>
<pre><code class="language-python">from fastapi import FastAPI, Response, status
import httpx

app = FastAPI()
VERSION = "1.4.2"   # injected at build time in real deployments


@app.get("/healthz")
def liveness():
    # Process is up. Keep this cheap: no dependency calls.
    return {"status": "ok", "version": VERSION}


@app.get("/readyz")
async def readiness(response: Response):
    # Can we serve real traffic? Check the dependencies we cannot work without.
    checks = {}
    try:
        await db.execute("SELECT 1")
        checks["database"] = "ok"
    except Exception:
        checks["database"] = "fail"
    try:
        async with httpx.AsyncClient(timeout=2.0) as client:
            r = await client.get(IDP_DISCOVERY_URL)
            checks["identity_provider"] = "ok" if r.status_code == 200 else "fail"
    except httpx.HTTPError:
        checks["identity_provider"] = "fail"

    ok = all(v == "ok" for v in checks.values())
    response.status_code = status.HTTP_200_OK if ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return {"ready": ok, "checks": checks, "version": VERSION}</code></pre>
<p>Liveness says "restart me if I fail". Readiness says "don't send me traffic yet". Mixing them up causes restart loops when a dependency is briefly down. More on FastAPI: <a href="#/topic/fde-fastapi">FastAPI &amp; Pydantic</a>.</p>

<h3>Example 3 — Reading secrets from a vault, not from code</h3>
<pre><code class="language-python">import json
import boto3
from functools import lru_cache


@lru_cache(maxsize=None)
def get_secret(name: str, region: str = "ap-south-1") -&gt; dict:
    """Fetch a JSON secret once per process. The IAM role decides who can read it."""
    client = boto3.client("secretsmanager", region_name=region)
    value = client.get_secret_value(SecretId=name)["SecretString"]
    return json.loads(value)


db = get_secret("prod/policy-assistant/db")
# use db["host"], db["user"], db["password"] — never print or log these values</code></pre>
<p>On Azure the same pattern uses Key Vault with a managed identity. I moved secrets for 7 services into AWS Secrets Manager; the hard part was not the code but finding every place a secret was copied (CI variables, env files, docs) and rotating after the move.</p>

<h3>Example 4 — Rollback plan (one page)</h3>
<pre><code class="language-markdown"># Rollback plan — Policy Assistant v1.4 go-live (Sat 06:00 IST)

Trigger (any one):
- 5xx rate &gt; 2% for 10 min on /api/answer
- p95 latency &gt; 8 s for 15 min
- P1 bug reported by 2+ users (wrong policy shown with citation)

Decision: on-call FDE OR Support Ops lead. No meeting needed.

Method (fastest first):
1. Feature flag \`policy_assistant_enabled\` = false  (users see old search; ~1 min)
2. Redeploy previous image tag v1.3.7 via pipeline "deploy-prod" (~8 min)
3. DB: v1.4 migration is additive only (new table + new nullable column).
   v1.3.7 runs fine on the new schema. No data rollback needed.

After rollback:
- Post in #policy-assistant-status within 15 min
- Open incident ticket; collect logs for the window
- Root cause + fix before re-attempt; new go/no-go

Rehearsed: staging, Thu 28 Nov — flag off 40 s, redeploy 7 min. OK.</code></pre>

<h3>Example 5 — Runbook entry</h3>
<pre><code class="language-markdown">## ALERT: identity_provider readiness failing

Impact: new logins fail; users already signed in keep working until token expiry (~1 h).

Checks:
1. Dashboard "Policy Assistant / Auth": login success rate, IdP latency.
2. curl -s -o /dev/null -w "%{http_code}" https://login.customer.example/.well-known/openid-configuration
3. Is the problem only us? Ask in #it-identity-status whether other apps are affected.

Fixes:
- IdP down for everyone: nothing to fix on our side. Post status, wait, monitor.
- Only our app fails: check the client secret / certificate expiry in Key Vault
  (secret "policy-assistant-oidc"). If expired, follow "Rotate OIDC secret" runbook.
- Clock skew errors in logs: check NTP on the nodes; restart affected pods.

Escalate: if not resolved in 30 min, page FDE on-call (+91 ...) and customer IT identity team.</code></pre>

<h3>Example 6 — Security questionnaire answers (good vs vague)</h3>
<table>
  <thead><tr><th>Question</th><th>Vague (comes back)</th><th>Precise (closes)</th></tr></thead>
  <tbody>
    <tr><td>Is data encrypted at rest?</td><td>"Yes, we use industry-standard encryption."</td><td>"Yes. Database and object storage use AES-256 via the cloud provider's managed keys. Customer-managed keys are supported through Azure Key Vault."</td></tr>
    <tr><td>Where is data stored?</td><td>"In the cloud."</td><td>"All application data, logs and backups are in Azure Central India. The model endpoint is deployed in the same region. No data leaves India."</td></tr>
    <tr><td>How is access removed?</td><td>"Admins can remove users."</td><td>"Access is via your Entra ID SSO only. Disabling a user in Entra blocks new sessions immediately; existing sessions expire within 60 minutes. SCIM deprovisioning removes the app profile."</td></tr>
    <tr><td>Is our data used to train models?</td><td>"No."</td><td>"No. The model provider's enterprise terms exclude customer data from training. Prompts are retained for 0 days at the provider; our own logs keep redacted prompts for 30 days."</td></tr>
  </tbody>
</table>
<p>Check every claim with your security team before sending. A wrong answer in a questionnaire can become a contractual problem.</p>

<h3>Example 7 — ROI calculation</h3>
<pre><code class="language-python">def annual_roi(
    tasks_per_week: int,
    minutes_saved_per_task: float,
    loaded_cost_per_hour: float,
    adoption_rate: float,       # share of tasks actually done with the new tool
    annual_running_cost: float,
) -&gt; dict:
    hours_saved = tasks_per_week * 52 * adoption_rate * minutes_saved_per_task / 60
    value = hours_saved * loaded_cost_per_hour
    return {
        "hours_saved": round(hours_saved),
        "gross_value": round(value),
        "net_value": round(value - annual_running_cost),
        "roi_multiple": round(value / annual_running_cost, 1),
    }


# Measured in pilot: 6.0 min -&gt; 1.2 min per lookup; 80% of tickets use it.
print(annual_roi(1200, 4.8, 15.0, 0.8, 40_000))
# {'hours_saved': 3994, 'gross_value': 59904, 'net_value': 19904, 'roi_multiple': 1.5}</code></pre>
<p>Notice the conservative inputs: measured (not estimated) time saved, real adoption, and full running cost. Show the formula to the buyer so they can change the inputs themselves.</p>

<h3>Example 8 — Field experience as a playbook story</h3>
<p>For behavioural rounds, map real experience onto the stages. Using only facts that are true for you:</p>
<ul>
  <li><strong>Pilot and rollout:</strong> ran field rollouts and UAT for workplace apps used by 70,000+ people across 5 countries.</li>
  <li><strong>Identity:</strong> integrated Keycloak SSO with OIDC and PKCE.</li>
  <li><strong>Security review:</strong> triaged a 22-ticket VAPT audit into frontend vs backend fixes so each team owned its part.</li>
  <li><strong>Secrets:</strong> moved secrets for 7 services into AWS Secrets Manager.</li>
  <li><strong>Handover:</strong> wrote a handover pack covering 14 projects.</li>
</ul>
<p>Shape each into STAR: <a href="#/topic/beh-star">STAR method</a>, <a href="#/topic/beh-stories">story bank</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. The pilot never ends</h3>
<p>No exit criteria, so the pilot drifts for months and loses budget. Fix: a dated pilot with success metrics and a go/no-go meeting booked in advance.</p>

<h3>2. Pilot approval is not production approval</h3>
<p>Security approved 20 users on masked data. Production with full PII needs another review. Ask early what changes between the two.</p>

<h3>3. Data residency surprises</h3>
<p>App data is in-region, but logs, backups, the model endpoint or a monitoring vendor are not. List every place data goes, including third-party tools.</p>

<h3>4. Bastion has no internet</h3>
<p>You cannot pip install or pull images. Plan for internal mirrors, pre-built images or an approved artifact transfer process.</p>

<h3>5. Offboarding is forgotten</h3>
<p>SSO login works, but leavers keep access through long sessions or local accounts. Test removal, not just sign-in.</p>

<h3>6. Change freeze</h3>
<p>Go-live lands in the customer's year-end freeze. Ask about freeze windows and CAB schedules when you plan dates.</p>

<h3>7. Model or API limits at scale</h3>
<p>Rate limits, quotas or costs that were fine in the pilot fail at full rollout. Load test, request quota increases early, and add backoff and queueing.</p>

<h3>8. The champion leaves</h3>
<p>Your only supporter changes job mid-project. Build relationships with at least two people and keep the business owner informed directly.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Security last</h3>
<p>Starting the security review after the pilot. It becomes the critical path. Start in week one with a data-flow diagram.</p>

<h3>Anti-pattern 2 — POC code goes to production</h3>
<p>Hard-coded paths, secrets in env files, no tests, no logs. Rebuild or harden deliberately; don't just "scale up the POC".</p>

<h3>Anti-pattern 3 — Shared admin accounts</h3>
<p>One login used by the whole team to save time. No audit trail and a security finding waiting to happen. Use named accounts and service accounts.</p>

<h3>Anti-pattern 4 — Rollback that was never tested</h3>
<p>The plan says "redeploy previous version", but the migration was not backward compatible. Make schema changes additive and rehearse rollback.</p>

<h3>Anti-pattern 5 — Alert floods</h3>
<p>Fifty alerts, none with an owner or runbook. People mute the channel and miss the real outage. Alert on user-visible symptoms, each with an owner.</p>

<h3>Anti-pattern 6 — Training as a one-hour feature tour</h3>
<p>Users forget it by next week and go back to the old way. Train on real tasks, use champions, hold office hours, and watch usage.</p>

<h3>Anti-pattern 7 — Handover by email</h3>
<p>A document sent on the last day. The customer team has never deployed or debugged it. Do a walkthrough and let them run a deploy and a drill while you watch.</p>

<h3>Anti-pattern 8 — ROI by guesswork</h3>
<p>"Saves 10 hours a week per person" with no measurement. The buyer does not believe it at renewal. Measure before and after with the same method.</p>

<h3>Anti-pattern 9 — Vague questionnaire answers</h3>
<p>"Industry-standard security" gets sent back and adds weeks. Answer precisely, and confirm with your security team.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. Walk me through how you take a customer from first call to production.</div>
  <div class="qa-answer">
    <p>Discovery ends in a signed one-page scope with success metrics. The POC proves feasibility on an agreed test set of their real examples, time-boxed to a few weeks. The pilot puts it in front of 10–50 real users in their environment, with SSO and monitoring, and measures the business metric against the baseline. Production adds hardening, security approval for full data, runbooks, rollback, support and a phased rollout. Handover leaves their team able to run it. Underneath, security, access, data and adoption run as parallel tracks that start in week one. Each stage has a gate the customer signs.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. What is the difference between a POC and a pilot?</div>
  <div class="qa-answer">
    <p>A POC answers "can this work?" on sample or masked data, usually with the engineer driving. A pilot answers "does this deliver value for real users?" with real data, real SSO, a small group of real users using it in their daily work, and measured results. A POC can succeed while a pilot fails, for example on adoption, latency, or data the sample did not include.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. How do you handle a customer's security review?</div>
  <div class="qa-answer">
    <p>Start it in week one. Send an architecture and data-flow diagram early, showing every place data goes, including logs, backups and model providers. Answer questionnaires precisely from an approved answer library, and confirm anything uncertain with our security team instead of guessing. Cover SSO and offboarding, data residency, PII handling and retention, encryption, audit logs, SOC 2 and pen test reports, and the DPA. Ask early whether production needs a separate approval from the pilot.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. What is on your go-live checklist?</div>
  <div class="qa-answer">
    <p>Tagged build from CI with scanned images; infra as code sized for peak; per-environment config reviewed; secrets in a vault; SSO working with the production IdP and offboarding tested; migrations tested and a backup restore tested; logs, metrics, dashboards and owned alerts; load test at peak plus margin; rollback written and rehearsed; runbooks linked from alerts; support path and hours; customer change approval and deploy window; and user comms sent.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. How do you plan a rollback?</div>
  <div class="qa-answer">
    <p>Decide the trigger in numbers before go-live, name who can call it without a meeting, and choose the fastest safe method: feature flag off, then redeploy the previous image, then routing switch. The hard part is data, so schema changes are additive and backward compatible, with a backup before migration. I rehearse it in staging and record how long it took.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. You need access to a customer's systems but it's taking weeks. What do you do?</div>
  <div class="qa-answer">
    <p>Make the request easy to approve: exactly which systems, which permissions, why, for how long, and who on their side owns it. Escalate through the champion with the schedule impact in plain numbers. Meanwhile, keep moving with what I can: build against masked samples, prepare infra as code, write runbooks. And next time, raise access requests in the first week, because this is the most common delay.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. What do you monitor after go-live?</div>
  <div class="qa-answer">
    <p>Technical health: request rate, error rate, latency percentiles, saturation, dependency health, and synthetic checks of the main flow. Business health: the agreed success metric, active users, task completion. For AI features, quality signals too: sampled evals, guardrail triggers, cost per task. Alerts fire on user-visible symptoms, each with an owner and a runbook. Ideally it all lands in the customer's own monitoring tool so their team can see it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. The system works, but users aren't adopting it. What do you do?</div>
  <div class="qa-answer">
    <p>Find out why before pushing harder. Look at usage data for drop-off points, sit with a few users, and ask what they do instead. Common causes: it lives outside their main tool, it needs an extra login, it is slower than the old way for some cases, or nobody trained them on real tasks. Fix the top cause, use team champions, run office hours, and tell users what changed because of their feedback. Retire the old path only when the business agrees the new one is better.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. What goes into a good handover?</div>
  <div class="qa-answer">
    <p>An overview with business owner and current metrics; architecture and data flow; environments and how to deploy; an access list with service accounts and secret locations; dashboards, alerts, runbooks, backup, restore and rollback; known issues; the support model with response times; contacts; and the agreed roadmap. Then a live walkthrough, and the customer team does a deploy and a runbook drill while I watch. I wrote a handover pack covering 14 projects, and the drill is what showed whether the docs actually worked.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you measure and present ROI?</div>
  <div class="qa-answer">
    <p>Measure the same metric the same way before and after. Turn it into money or risk the buyer cares about, for example hours saved times loaded cost, times real adoption, minus running costs. Use measured, conservative inputs and show the formula so the buyer can change assumptions. Add non-money outcomes like compliance risk or onboarding time where they are real. A modest, believable number is worth more at renewal than a big one nobody trusts.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. What are the most common reasons enterprise deployments fail?</div>
  <div class="qa-answer">
    <p>Security review or access started too late; no baseline, so nobody can prove value; data worse than described; a pilot without exit criteria; POC code pushed to production without hardening; no customer owner after go-live; and low adoption because the tool sits outside the user's workflow. Almost none of these are about the core technology, which is why the slow tracks start on day one.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you work inside a customer's change management process?</div>
  <div class="qa-answer">
    <p>Learn it early: change tickets, CAB meeting days, deploy windows, and freeze periods. Plan releases around them, keep changes small and well described, attach the rollback plan and test evidence to the change ticket, and build trust so routine changes can move to a lighter process over time. For urgent fixes, know the emergency change path before you need it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. How do you handle secrets in a customer deployment?</div>
  <div class="qa-answer">
    <p>Store them in the customer's vault (AWS Secrets Manager, Azure Key Vault, HashiCorp Vault), read them at runtime through a workload identity or role, never put them in code, tickets, chat or logs, and plan rotation. I moved secrets for 7 services into AWS Secrets Manager; the main work was finding every copy of each secret in CI variables, env files and docs, and rotating after the move so old copies became useless.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Names stages with clear exit gates and customer sign-off.</li>
    <li>Starts security, access and data work in week one.</li>
    <li>Talks about rollback, runbooks and alert ownership without being asked.</li>
    <li>Treats adoption and training as engineering work, not an afterthought.</li>
    <li>Plans handover from the start and tests it with a drill.</li>
    <li>Measures ROI conservatively with a shown method.</li>
  </ul>
</div>
` },

  ]
});
