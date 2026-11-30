window.PREP_SITE.registerTopic({
  id: "fde-role",
  module: "fde",
  title: "The FDE Role & Customer Discovery",
  estimatedReadTime: "40 min",
  tags: ["fde","forward-deployed-engineer","customer-discovery","scoping","stakeholders","demos","product-feedback","interview-loop","case-round","role-play"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A Forward Deployed Engineer is a <strong>software engineer who works inside the customer's problem</strong>. You sit with the customer, find out what they really need, build and ship working software in their environment, and bring what you learn back to the product team.</p>
  <p class="interview-say-why"><span>Why it matters</span> Most enterprise deals fail in the gap between "the product can do this" and "this works in our company, with our data, under our security rules". The FDE closes that gap with code, not slides.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the short version. I can walk through how I'd run a discovery call and turn a vague ask into a scoped first deliverable, if that helps."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Discover, scope, build, ship, feed back.</strong> An FDE turns a vague customer ask into a written, measurable scope, ships a working slice in the customer's real environment, and turns every workaround into product feedback.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>FDE vs neighbours:</strong> a solutions engineer mostly demos and answers pre-sales questions; a consultant advises and often hands off; a core SWE builds one product for many customers. The FDE <em>writes production code</em> for one customer at a time, and owns the outcome.</li>
    <li><strong>How companies frame it:</strong> Palantir made the role famous (engineers embedded with customers, plus a separate "deployment strategist" type role). OpenAI, Anthropic and Databricks use FDE-style teams to get their AI platforms into real enterprise workflows. Titles vary; read the JD, not the title.</li>
    <li><strong>Market signal (Nov 2026, directional):</strong> customer-facing skills in nearly every top JD; Python in ~61% of postings, APIs 35%, AWS 31%, Azure 25%, SQL core; travel 25–50% in about half of top JDs. Experience asks: OpenAI 5+ yrs, Anthropic 4+, Databricks 7+, Palantir 1–4.</li>
    <li><strong>Discovery first:</strong> ask about the current process, the pain, who feels it, how it is measured today, and what "done" looks like. Ask for real examples and real data early.</li>
    <li><strong>Vague ask → scoped problem:</strong> restate the problem in one sentence, pick one user and one workflow, define a baseline and a target number, list what is out of scope, and get it in writing.</li>
    <li><strong>One-page scope:</strong> problem, users, current baseline, success criteria, in scope / out of scope, data and access needed, risks, timeline, owners, sign-off.</li>
    <li><strong>Stakeholder map:</strong> champion (wants it to work), economic buyer (signs the cheque), end users (use it daily), IT/security (can block it), and the blocker you have not met yet.</li>
    <li><strong>Demos:</strong> use the customer's data and workflow, show the one thing that matters, and end with a clear next step. A generic feature tour wastes the meeting.</li>
    <li><strong>Saying no:</strong> say no to scope, not to the person. Offer the smallest yes, a trade-off, or a later phase. Write it down.</li>
    <li><strong>Product feedback:</strong> every hack you write for a customer is a signal. Log it with the customer, the impact and the workaround, and push it to core engineering.</li>
    <li><strong>Interview loop:</strong> usually a decomposition/case round, a practical coding round (often Python, APIs, data), a customer role-play, and behavioural rounds focused on ownership and ambiguity.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Building what the customer said instead of what they need.</strong> "We want a chatbot" is a solution, not a problem. Fix: ask what job the chatbot would do, for whom, how it is done today, and how you would measure that it is better. Then scope the smallest thing that moves that number.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Before I write code, I want a one-page scope the customer has agreed to: the problem, the users, today's baseline, the target number, and what is out of scope."</div>
  <div class="revision-say">"I have done the field side of this: rollouts and UAT for workplace apps used by over 70,000 people across 5 countries. Most of the hard problems were in the customer's environment, not in the code."</div>
  <div class="revision-say">"Every workaround I write at a customer gets logged as product feedback with the impact, so the next customer doesn't need the same hack."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What an FDE is</h3>
<p>A Forward Deployed Engineer (FDE) is a software engineer who works directly with a customer to make the company's product deliver value in that customer's world. "Forward deployed" means you are placed close to the problem: on the customer's calls, in their Slack, sometimes on site, often with access to their systems.</p>
<p>The job has three parts:</p>
<ul>
  <li><strong>Understand:</strong> find the real problem behind the request. Who has the pain, how big is it, how is it handled today?</li>
  <li><strong>Build and ship:</strong> write the integrations, pipelines, prompts, scripts and small apps that make the product work with the customer's data, identity system and workflows. Get it running in their environment.</li>
  <li><strong>Feed back:</strong> tell the core product team what was missing, what broke and what every customer will need. Good FDE teams are the product team's best source of truth.</li>
</ul>

<h3>FDE vs the roles it gets confused with</h3>
<table>
  <thead><tr><th></th><th>Forward Deployed Engineer</th><th>Solutions / Sales Engineer</th><th>Consultant</th><th>Core Software Engineer</th></tr></thead>
  <tbody>
    <tr><td>Main goal</td><td>Customer outcome in production</td><td>Win the deal (technical sale)</td><td>Advice, plans, sometimes delivery</td><td>Product quality for all customers</td></tr>
    <tr><td>Writes production code?</td><td>Yes, a lot</td><td>Some (demos, POCs)</td><td>Varies; often hands off</td><td>Yes</td></tr>
    <tr><td>When involved</td><td>Late pre-sales through production and handover</td><td>Pre-sales</td><td>Project-based</td><td>Continuous</td></tr>
    <tr><td>Customers at once</td><td>1–3 deep</td><td>Many, shallow</td><td>1–2</td><td>All, indirectly</td></tr>
    <tr><td>Success measured by</td><td>Adoption, measured value, renewals, expansion</td><td>Deals closed, technical win rate</td><td>Billable delivery, client satisfaction</td><td>Shipped features, reliability</td></tr>
    <tr><td>Biggest risk</td><td>Becoming a custom-code shop</td><td>Over-promising</td><td>Slideware</td><td>Building far from real users</td></tr>
  </tbody>
</table>
<p>Lines blur. At some companies "Solutions Architect" or "Applied AI Engineer" does FDE work. Read the job description for three signals: <em>do you ship production code</em>, <em>do you own a customer outcome</em>, and <em>how much travel</em>.</p>

<h3>How the well-known companies frame it</h3>
<p>These are directional descriptions from public job posts and talks. Titles and team shapes change often, so check the current JD before an interview.</p>
<ul>
  <li><strong>Palantir</strong> made the role well known. Its forward deployed engineers work embedded with customers (governments, large enterprises), building on the company's platforms to solve the customer's mission problem. It has historically paired engineers with a more business-facing "deployment strategist" style role. JDs often ask for 1–4 years of experience, so it is a common entry point.</li>
  <li><strong>OpenAI</strong> runs FDE teams that help large customers take models into production: building agents, RAG systems, evals and integrations with the customer's stack. Postings tend to ask for around 5+ years.</li>
  <li><strong>Anthropic</strong> has forward deployed / applied AI engineers who work with enterprise customers to design and ship Claude-based systems: prompts, tool use, agents, evals, and the surrounding integration work. Postings tend to ask for around 4+ years.</li>
  <li><strong>Databricks</strong> uses FDE-style and resident architect roles to get data and AI workloads live on its platform: pipelines, governance, model serving. Postings tend to ask for 7+ years, reflecting deeper data-platform expectations.</li>
</ul>
<p>The common thread: the product is a powerful platform, but value appears only when someone wires it into one customer's messy reality.</p>

<h3>Why companies hire FDEs</h3>
<ul>
  <li><strong>Platforms need integration.</strong> An AI model or a data platform does nothing until it is connected to the customer's documents, databases, SSO and workflows.</li>
  <li><strong>Enterprise deals are large and slow.</strong> One successful deployment can be worth a lot and lead to expansion. Putting an engineer on it is cheap compared to losing it.</li>
  <li><strong>Product discovery.</strong> FDEs see real usage before anyone else. The patterns they find become product features.</li>
  <li><strong>Trust.</strong> Customers trust an engineer who fixes their problem in front of them more than a slide deck.</li>
</ul>

<h3>The day-to-day</h3>
<table>
  <thead><tr><th>Activity</th><th>Typical share</th><th>Examples</th></tr></thead>
  <tbody>
    <tr><td>Building</td><td>40–60%</td><td>Python services, API integrations, data pipelines, prompts and evals, small internal UIs, deployment scripts</td></tr>
    <tr><td>Customer time</td><td>20–35%</td><td>Discovery calls, working sessions, demos, weekly status, UAT with users, on-site visits</td></tr>
    <tr><td>Unblocking</td><td>10–20%</td><td>Chasing access, security questionnaires, VPN issues, environment setup, data samples</td></tr>
    <tr><td>Internal</td><td>10–15%</td><td>Product feedback, writing reusable tools, helping sales scope the next deal, docs</td></tr>
  </tbody>
</table>
<p>The shares are rough and swing week to week. A week before go-live is mostly building and debugging; the first two weeks of an engagement are mostly discovery and access.</p>

<h3>Market context (researched Nov 2026, directional)</h3>
<ul>
  <li>Customer-facing skills (communication, discovery, stakeholder management) appear in essentially every top FDE job description.</li>
  <li><strong>Python</strong> appears in about 61% of postings, <strong>APIs</strong> 35%, <strong>AWS</strong> 31%, <strong>Azure</strong> 25%. <strong>SQL</strong> is treated as a core, assumed skill.</li>
  <li>Travel of <strong>25–50%</strong> is listed in about half of the top JDs.</li>
  <li>For a React / React Native engineer, the gap is usually Python, SQL and cloud depth, not engineering judgement. See <a href="#/topic/fde-skills-map">FDE Skills Map</a>, <a href="#/topic/fde-python">Python for FDEs</a> and <a href="#/topic/fde-sql">SQL for FDEs</a>.</li>
</ul>

<h3>Why a mobile/front-end engineer can be a good fit</h3>
<ul>
  <li>You are used to the last mile: real devices, real users, field rollouts, odd environments.</li>
  <li>You already think about UX, which matters when an internal tool must be adopted by people who did not ask for it.</li>
  <li>Integration work (auth, APIs, SSO) is familiar from app development.</li>
  <li>What to add: Python fluency, SQL, data pipelines, cloud basics, and a practiced discovery and scoping habit.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The FDE loop</h3>
<div class="diagram">
<pre>
   vague ask ("we want AI for our support team")
        │
        ▼
  ┌─────────────┐   questions, real examples, current process, numbers
  │  DISCOVER   │──────────────────────────────────────────────┐
  └─────────────┘                                              │
        │                                                      │
        ▼                                                      │
  ┌─────────────┐   one-page scope: problem, users, baseline,  │
  │   SCOPE     │   success metric, in/out, risks, sign-off    │
  └─────────────┘                                              │
        │                                                      │
        ▼                                                      │
  ┌─────────────┐   thin slice in THEIR environment, weekly    │
  │ BUILD + SHIP│   demos on THEIR data                        │
  └─────────────┘                                              │
        │                                                      │
        ▼                                                      │
  ┌─────────────┐   measured result vs baseline,               │
  │  MEASURE    │   adoption, issues ─────────────► next scope ┘
  └─────────────┘
        │
        ▼
  ┌─────────────┐   gaps, hacks, repeated asks ─► core product team
  │  FEED BACK  │
  └─────────────┘
</pre>
</div>
<p>The loop runs many times in one engagement. Each pass should end with something working and a number that moved.</p>

<h3>Problem vs solution vs request</h3>
<div class="diagram">
<pre>
  REQUEST   "Build us a chatbot over our policy PDFs"         ← what they said
     │  ask: what would people use it for? who? how often?
     ▼
  PROBLEM   "Agents spend ~6 min per ticket finding the       ← what hurts
             right policy; new hires take 3 weeks to ramp"
     │  ask: how do you measure that today? what is good?
     ▼
  OUTCOME   "Cut policy lookup time to under 1 min for         ← what success is
             tier-1 agents, without more wrong answers"
     │
     ▼
  SOLUTION  "Policy search + cited answers inside the          ← what we build
             ticket tool, tier-1 only, English only, phase 1"
</pre>
</div>
<p>Customers usually arrive at the top line. The FDE's job is to walk down to the outcome, then choose the smallest solution that reaches it.</p>

<h3>The stakeholder map</h3>
<div class="diagram">
<pre>
                    high influence
                          ▲
   ECONOMIC BUYER         │          IT / SECURITY
   (signs, cares about    │          (can block; cares about
    cost and ROI)         │           SSO, data, risk, audits)
                          │
 low interest ◄───────────┼───────────► high interest
                          │
   OTHER TEAMS            │          CHAMPION
   (data owners, legal,   │          (wants it to work; your
    procurement)          │           inside guide)  + END USERS
                          ▼
                    low influence
</pre>
</div>
<p>Learn each person's goal and fear. The champion wants a win to show their boss. Security wants nothing to go wrong on their watch. The economic buyer wants a number. End users want less work, not a new tool to learn.</p>

<h3>Three questions to keep in your head on every call</h3>
<ol>
  <li><strong>What is the real problem, and how do they measure it today?</strong></li>
  <li><strong>Who decides, who can block, and who will use it?</strong></li>
  <li><strong>What is the smallest thing we can ship that proves value?</strong></li>
</ol>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"An FDE is a sales engineer who codes a bit more." The difference is ownership after the sale. A sales engineer's work usually ends when the contract is signed. An FDE's real work often starts there, and is judged by whether the system is live, used and measured months later.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Before the first discovery call</h3>
<ul>
  <li><strong>Read everything sales has:</strong> CRM notes, the original email, any RFP, the contract scope. Note what was promised.</li>
  <li><strong>Research the customer:</strong> their industry, size, public tech stack (job posts help), recent news, and regulation that applies (finance, health, public sector).</li>
  <li><strong>Write your hypotheses:</strong> three guesses about the problem and two about the risks. The call is there to test them.</li>
  <li><strong>Agree the agenda</strong> with your champion: who will attend, how long, what you want to leave with (examples, data sample, a follow-up with IT).</li>
</ul>

<h3>2. Running a discovery call</h3>
<ul>
  <li><strong>Open:</strong> purpose, time box, what you hope to leave with. "By the end I'd like to understand today's process and agree on what a good first result looks like."</li>
  <li><strong>Listen more than you talk:</strong> aim for the customer talking 70% of the time.</li>
  <li><strong>Ask for a walkthrough:</strong> "Can you show me the last time this happened, on screen?" A real example beats ten descriptions.</li>
  <li><strong>Quantify:</strong> how often, how long, how many people, what it costs, what goes wrong.</li>
  <li><strong>Find the constraints:</strong> data location, SSO, approved cloud, security review timelines, budget cycle, deadlines.</li>
  <li><strong>Close:</strong> play back what you heard in 3–4 sentences, confirm, and agree next steps with owners and dates.</li>
  <li><strong>Send notes the same day.</strong> Written notes are your first scope draft and protect everyone later.</li>
</ul>

<h3>3. Discovery question bank</h3>
<table>
  <thead><tr><th>Area</th><th>Questions</th></tr></thead>
  <tbody>
    <tr><td>Problem</td><td>What happens today, step by step? Where does it hurt most? What triggered this project now? What happens if you do nothing?</td></tr>
    <tr><td>Users</td><td>Who does this work? How many of them? How skilled? What tools do they live in all day?</td></tr>
    <tr><td>Measurement</td><td>How do you measure this today? What is the current number? What number would make this a clear win? Who reports on it?</td></tr>
    <tr><td>Data</td><td>Where does the data live? Who owns it? How clean is it? Can we see a sample this week? Any PII, health, financial data?</td></tr>
    <tr><td>Systems</td><td>Which systems must this connect to? Is there an API? Which identity provider? Cloud provider? On-prem parts?</td></tr>
    <tr><td>Security &amp; compliance</td><td>Who must approve this? What questionnaires or reviews apply? Data residency rules? Retention rules?</td></tr>
    <tr><td>Decision</td><td>Who decides if this goes to production? Who signs the budget? Who could say no late in the process?</td></tr>
    <tr><td>Past attempts</td><td>Have you tried to solve this before? What happened? Why did it stop?</td></tr>
    <tr><td>Timeline</td><td>Is there a hard date? What is driving it? What else is competing for the same people?</td></tr>
  </tbody>
</table>
<p><strong>Tip:</strong> "What happened last time?" is often the most useful question. Failed past projects show you the real blockers, which are usually access, data quality or ownership, not technology.</p>

<h3>4. Turning a vague ask into a scoped problem</h3>
<ol>
  <li><strong>Restate it as a problem</strong>, not a solution: "Tier-1 agents spend too long finding the right policy."</li>
  <li><strong>Pick one user group and one workflow.</strong> Not "everyone in support". "Tier-1 agents handling refund tickets in English."</li>
  <li><strong>Find a baseline.</strong> If no number exists, measure one: sample 50 tickets, time 10 agents, count errors.</li>
  <li><strong>Set a target</strong> and a guardrail. "Lookup time under 1 minute, with no increase in wrong-policy escalations."</li>
  <li><strong>List what is out of scope</strong> explicitly: other languages, tier-2, automatic replies, mobile.</li>
  <li><strong>Name the dependencies:</strong> data access, SSO, a named SME for labelling, security review.</li>
  <li><strong>Time-box it:</strong> "a 4-week pilot with 15 agents".</li>
  <li><strong>Get sign-off in writing</strong> from the champion and, ideally, the economic buyer.</li>
</ol>

<h3>5. The one-page scope and success criteria</h3>
<pre><code class="language-markdown"># Scope: Policy Assistant — Phase 1 (Pilot)
Owner (customer): Head of Support Ops     Owner (us): FDE lead
Date: 2026-11-30     Status: Draft v2 — awaiting sign-off

## Problem
Tier-1 refund agents spend ~6 min per ticket finding the right policy (sampled 50 tickets, Nov).
New agents need ~3 weeks before handling refunds alone.

## Users
15 tier-1 refund agents, English queue, India + Singapore shifts.

## Success criteria (measured at end of week 4)
- Median policy lookup time: 6 min -&gt; under 1 min (same sampling method)
- Wrong-policy escalations: no increase vs. Oct baseline (currently 4.1%)
- Weekly active use: at least 12 of 15 pilot agents
- Answer accuracy on 100-question golden set (labelled by SME): at least 90%

## In scope
- Search + cited answers inside the existing ticket tool sidebar
- Read-only access to the policy library (SharePoint folder X)
- SSO via the customer's identity provider

## Out of scope (phase 1)
- Auto-sending replies to end customers
- Other languages, tier-2 queues, mobile
- Writing back to any system

## Dependencies (owner, date)
- Read access to policy library — IT (Dec 5)
- SSO app registration — IT Security (Dec 5)
- SME for golden-set labelling, 4 hrs/week — Support Ops (from Dec 8)
- Security questionnaire — us (Dec 3)

## Risks
- Policy docs out of date -&gt; agree a single source of truth with Ops
- Security review longer than 2 weeks -&gt; start it now, in parallel

## Sign-off
Customer: ________   Us: ________</code></pre>
<p>Good success criteria are <strong>measurable</strong>, have a <strong>baseline</strong>, have a <strong>date</strong>, include a <strong>guardrail</strong> (what must not get worse), and are <strong>owned by the customer</strong>. If the customer cannot tell you how they measure the problem today, measuring the baseline becomes the first deliverable.</p>

<h3>6. Handling ambiguity</h3>
<ul>
  <li><strong>Separate unknowns:</strong> what you can find out this week (ask, look at data) vs what only building will reveal (accuracy on their data).</li>
  <li><strong>Make assumptions explicit:</strong> write them in the scope doc. "Assumes policy PDFs are text, not scanned images."</li>
  <li><strong>Prefer cheap experiments:</strong> a one-day spike on a data sample answers more than a week of meetings.</li>
  <li><strong>Decide with partial information</strong>, and say what would change your mind.</li>
  <li><strong>Escalate early</strong> when a blocker is outside your control (access, legal). Silence makes it your fault.</li>
</ul>

<h3>7. Stakeholder mapping in practice</h3>
<table>
  <thead><tr><th>Role</th><th>What they care about</th><th>What you give them</th><th>Warning sign</th></tr></thead>
  <tbody>
    <tr><td>Champion</td><td>A visible win; their reputation</td><td>Early demos, material for their internal updates, quick responses</td><td>They can't get you meetings with anyone else</td></tr>
    <tr><td>Economic buyer</td><td>Cost, ROI, risk, timeline</td><td>Short updates in numbers, clear decision points</td><td>You have never met them</td></tr>
    <tr><td>End users</td><td>Less work, not more; no extra logins</td><td>Tools inside their existing workflow, training, fast fixes</td><td>Only managers attend your demos</td></tr>
    <tr><td>IT / Security</td><td>No incidents, compliance, control</td><td>Architecture diagram, data flow, SSO, audit logs, early questionnaires</td><td>Brought in a week before go-live</td></tr>
    <tr><td>Data owners</td><td>Their data is not misused or broken</td><td>Read-only access, clear scope, agreed refresh process</td><td>Nobody can say who owns the data</td></tr>
    <tr><td>Hidden blocker</td><td>Varies (another vendor, a rival project, legal)</td><td>Find them early; ask "who else needs to agree?"</td><td>Late surprise "we need to check with..."</td></tr>
  </tbody>
</table>
<p>More on managing many stakeholders: <a href="#/topic/wp-stakeholders">Stakeholder Management</a>.</p>

<h3>8. Demos that move a deal or project forward</h3>
<ul>
  <li><strong>Use their data</strong> (or a realistic copy) and their language. A demo on generic data proves nothing to them.</li>
  <li><strong>Show one workflow end to end</strong>, from the moment the user starts to the moment their job is done.</li>
  <li><strong>Lead with the outcome:</strong> "This used to take 6 minutes. Watch."</li>
  <li><strong>Show a failure case honestly</strong> and how it is handled (abstains, escalates). It builds trust.</li>
  <li><strong>Have a backup:</strong> a recorded video or a local fallback if the network or VPN fails.</li>
  <li><strong>End with a decision or next step:</strong> "If this looks right, can we get the 15 pilot agents set up by Monday?"</li>
</ul>

<h3>9. Saying no (and offering the smaller yes)</h3>
<ul>
  <li><strong>No to scope, yes to the goal:</strong> "We can't add Spanish in this pilot, but we can design the indexing so it's a one-week add in phase 2."</li>
  <li><strong>Show the trade-off:</strong> "We can add it, but the go-live moves two weeks. Which matters more?" Let the customer choose.</li>
  <li><strong>Protect the product:</strong> say no to custom work that only this customer will ever need, if it creates long-term maintenance. Suggest a config option or a product feature request instead.</li>
  <li><strong>Protect security:</strong> never agree to shortcuts like shared admin accounts or copying production data to a laptop.</li>
  <li><strong>Write it down</strong> in the scope doc change log.</li>
</ul>
<p>More: <a href="#/topic/wp-saying-no">Saying No</a>.</p>

<h3>10. Feeding product feedback back to core engineering</h3>
<ul>
  <li><strong>Log it as you go</strong>, not at the end. Each entry: customer, what was missing, the workaround you built, the impact (deal size, users blocked, hours spent), and how many other customers you think will need it.</li>
  <li><strong>Group patterns:</strong> one customer asking is an anecdote; three customers building the same workaround is a roadmap item.</li>
  <li><strong>Bring evidence:</strong> logs, a short screen recording, the code of your workaround.</li>
  <li><strong>Upstream your hacks:</strong> if your workaround is general, turn it into a reusable library, template or product PR.</li>
  <li><strong>Close the loop with the customer:</strong> tell them when their request ships. It builds trust and renewals.</li>
</ul>

<h3>11. Travel and on-site norms</h3>
<ul>
  <li>Travel of 25–50% is common in about half of top JDs. Ask in the interview how it works on that team: weeks on site vs short visits.</li>
  <li><strong>On site, be useful and low-maintenance:</strong> arrive with laptop set up, offline copies of docs, a plan for each day, and a list of people you need to meet.</li>
  <li><strong>Use the time in person</strong> for what remote can't do: sitting with end users, whiteboard sessions with IT, building trust with the champion.</li>
  <li><strong>Follow their rules:</strong> badge, device, network and data handling policies. Never plug unknown devices into their network or take data off site without approval.</li>
  <li><strong>End every visit</strong> with a written summary: what was done, what was decided, what is next.</li>
</ul>

<h3>12. The FDE interview loop</h3>
<table>
  <thead><tr><th>Round</th><th>What it tests</th><th>How to prepare</th></tr></thead>
  <tbody>
    <tr><td>Recruiter / hiring manager</td><td>Motivation, customer appetite, travel fit</td><td>A clear story on why FDE, with field examples</td></tr>
    <tr><td>Decomposition / case</td><td>Turning a vague business problem into a technical plan</td><td>Practise: clarify, scope, design, risks, metrics, rollout (Example 4)</td></tr>
    <tr><td>Coding</td><td>Practical coding: often Python, APIs, data wrangling, sometimes a small LLM integration</td><td><a href="#/topic/fde-python">Python</a>, <a href="#/topic/fde-fastapi">FastAPI</a>, <a href="#/topic/fde-sql">SQL</a>, <a href="#/topic/fde-integrations">integrations</a></td></tr>
    <tr><td>System design (sometimes)</td><td>Designing an integration or AI system inside a customer's constraints</td><td><a href="#/topic/ai-rag">RAG</a>, <a href="#/topic/ai-agents-tools">agents</a>, <a href="#/topic/fde-deployment-playbook">deployment playbook</a></td></tr>
    <tr><td>Customer role-play</td><td>Discovery, handling pushback, explaining technical things simply</td><td>Practise with a friend playing a difficult customer (Example 5)</td></tr>
    <tr><td>Behavioural</td><td>Ownership, ambiguity, conflict, failure, learning fast</td><td><a href="#/topic/beh-star">STAR</a> and <a href="#/topic/beh-stories">story bank</a></td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — Discovery call notes template</h3>
<pre><code class="language-markdown"># Discovery — Acme Insurance — 2026-11-28
Attendees: Priya (Support Ops, champion), Rahul (IT), 2 tier-1 agents. Us: FDE, AE.

## What we heard (played back and confirmed on the call)
- Agents search a 400-page policy SharePoint for every refund ticket.
- ~6 min per lookup (agents' estimate). ~1,200 refund tickets / week.
- New hires shadow for 3 weeks before handling refunds alone.

## Numbers to verify
- Lookup time: estimate only. ACTION: time 50 tickets this week (Priya).

## Constraints
- Microsoft Entra ID SSO, Azure tenant, data must stay in India region.
- Security review: ~3 weeks, questionnaire owned by Rahul.

## Open questions
- Are older policy versions still valid for old claims?
- Who owns the policy library? (Priya thinks Legal)

## Next steps
- Us: send scope draft v1 by Dec 2.
- Priya: timing sample + 30 real tickets by Dec 4.
- Rahul: send security questionnaire by Dec 1.</code></pre>

<h3>Example 2 — A discovery tracker in Python</h3>
<p>A small script FDEs often keep: a structured record of requirements and open questions, so nothing said on a call gets lost.</p>
<pre><code class="language-python">from dataclasses import dataclass, field
from datetime import date
from enum import Enum


class Status(str, Enum):
    OPEN = "open"
    ANSWERED = "answered"
    BLOCKED = "blocked"


@dataclass
class Question:
    text: str
    owner: str          # who must answer: customer name or "us"
    due: date
    status: Status = Status.OPEN
    answer: str = ""


@dataclass
class Discovery:
    customer: str
    questions: list[Question] = field(default_factory=list)

    def overdue(self, today: date) -&gt; list[Question]:
        return [q for q in self.questions
                if q.status != Status.ANSWERED and q.due &lt; today]

    def blockers(self) -&gt; list[Question]:
        return [q for q in self.questions if q.status == Status.BLOCKED]


d = Discovery("Acme Insurance", [
    Question("Who owns the policy library?", "Priya", date(2026, 12, 2)),
    Question("SSO app registration", "Rahul (IT)", date(2026, 12, 5), Status.BLOCKED),
    Question("50-ticket timing sample", "Priya", date(2026, 12, 4)),
])

for q in d.overdue(date(2026, 12, 6)) + d.blockers():
    print(f"[{q.status.value}] {q.text} — owner: {q.owner}, due {q.due}")</code></pre>
<p>The tool is not the point; the habit is. Every open question has an owner and a date, and the overdue list goes into the weekly status email.</p>

<h3>Example 3 — Turning "we want AI" into a scope (worked)</h3>
<table>
  <thead><tr><th>Step</th><th>Customer said / we found</th><th>FDE output</th></tr></thead>
  <tbody>
    <tr><td>Request</td><td>"We want an AI assistant for our facilities team."</td><td>Ask: what would it do, for whom?</td></tr>
    <tr><td>Problem</td><td>Facilities desk gets ~300 emails a day; 60% are room or desk booking questions</td><td>Restate: "Booking questions crowd out real issues."</td></tr>
    <tr><td>Baseline</td><td>Median first response: 4 hours</td><td>Confirm from their ticket export</td></tr>
    <tr><td>Outcome</td><td>"Booking questions answered in minutes; staff focus on real issues"</td><td>Target: 70% of booking questions resolved without staff, median under 5 minutes</td></tr>
    <tr><td>Smallest solution</td><td>Assistant that reads booking data (read-only) and answers availability questions; anything else goes to a human</td><td>Phase 1: read-only, one building, English, inside their existing chat tool</td></tr>
    <tr><td>Out of scope</td><td>Making or cancelling bookings, other buildings</td><td>Phase 2 once accuracy and trust are proven</td></tr>
    <tr><td>Guardrail</td><td>No wrong availability answers</td><td>Answers come from the booking API, not the model's memory; golden set of 100 questions</td></tr>
  </tbody>
</table>
<p>Read-only first is a deliberate choice: it is easier to pass security review and easier to trust. I used the same pattern in a solo prototype for a real-estate client: React Native + Fastify + Claude API tool calling, with read-only, scoped tools and a rule-based offline fallback when the model could not be reached.</p>

<h3>Example 4 — Case round: structured answer</h3>
<p><strong>Prompt:</strong> "A hospital network wants to use LLMs to reduce the time nurses spend on shift handover notes. Walk me through how you'd approach it."</p>
<ol>
  <li><strong>Clarify (2–3 min):</strong> Who writes handover notes today and how long does it take? What systems hold patient data (EHR)? What does a good note look like, and who judges it? What regulations apply (health data, data residency)? Any past attempts?</li>
  <li><strong>Scope:</strong> one ward, one shift type, draft notes that a nurse reviews and edits. Never auto-submitted. Out of scope: diagnosis, medication changes.</li>
  <li><strong>Success metrics:</strong> minutes per handover note (baseline vs pilot), edit distance between draft and final note, nurse satisfaction, and a hard guardrail: zero safety-critical omissions on a reviewed sample.</li>
  <li><strong>Design:</strong> read EHR data via approved API (read-only), assemble the structured facts, generate a draft with citations to source fields, show it inside the existing EHR workflow. PII stays in the approved region; model provider under the right agreement, or a privately hosted model if required.</li>
  <li><strong>Evaluation:</strong> golden set of past handovers labelled by senior nurses; check each claim against source fields; clinician review of a sample each week. See <a href="#/topic/ai-evals">Evals</a>.</li>
  <li><strong>Risks:</strong> hallucinated facts (mitigate with grounding and citations), over-trust (UI makes review mandatory), security review time (start on day one), adoption (nurse champions on each shift).</li>
  <li><strong>Rollout:</strong> shadow mode, then one ward, then expand. Weekly metrics review with the ward manager.</li>
</ol>
<p>Interviewers are not looking for the perfect architecture. They are checking that you clarify before designing, define a measurable outcome, respect safety and compliance, and plan for adoption.</p>

<h3>Example 5 — Customer role-play: handling pushback</h3>
<pre><code class="language-markdown">CUSTOMER: Your POC answered 3 questions wrong in front of my VP. This isn't working.

FDE (acknowledge): That's a fair concern, and I'm sorry it happened in that meeting.
FDE (get facts):   Can you share the three questions? I want to see exactly what it said
                   and which source it used.
FDE (diagnose):    [after checking] Two of them came from the 2023 policy, which is still
                   in the folder we indexed. The third question isn't covered by any
                   document we have.
FDE (plan):        Two fixes: we'll index only the current policy versions, which needs
                   your team to confirm the source of truth, and when no document covers
                   a question, the assistant will say so and route it to a person instead
                   of guessing.
FDE (evidence):    I'll add these three plus 50 similar questions to our test set and
                   show you the before and after numbers on Thursday.
FDE (next step):   Could we do 20 minutes with your VP after that, so they see the fix
                   with real numbers?</code></pre>
<p>The pattern: <strong>acknowledge, get specifics, diagnose, propose a fix, show evidence, agree a next step</strong>. Do not argue, do not blame their data in front of them, and do not promise "it will never be wrong".</p>

<h3>Example 6 — Product feedback entry</h3>
<pre><code class="language-markdown">## FB-2026-031 — No per-folder permissions in the document connector
Customer: Acme Insurance (pilot, 15 users; expansion opportunity ~400 users)
Problem: Connector indexes a whole SharePoint site. Acme must hide HR folders.
Workaround built: a Python pre-filter that drops paths matching a deny-list before
  indexing. Breaks if folders are renamed. ~3 days of FDE time.
Seen at: Acme, Globex (same request last month), 1 prospect in security review.
Ask: folder-level include/exclude rules in the connector config, respecting source ACLs.
Evidence: workaround PR link, customer email, security reviewer's comment.
Impact if solved: unblocks expansion at Acme; removes custom code from 2 deployments.</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. The champion has no power</h3>
<p>Your champion loves the project but cannot get budget or IT time. Ask early: "Who else needs to agree for this to go to production?" and ask the champion to introduce you to the economic buyer.</p>

<h3>2. Security joins late</h3>
<p>Everything works, then security review takes eight weeks. Start the security conversation in week one, even before the POC is finished. Send the architecture and data-flow diagram early.</p>

<h3>3. No baseline exists</h3>
<p>The customer can't say how long the task takes today. Without a baseline you can never prove value. Make measuring it the first deliverable, even if it is just timing 50 examples.</p>

<h3>4. Data is worse than described</h3>
<p>"Our data is clean" rarely survives first contact. Ask for a real sample in the first week and look at it yourself before committing to dates.</p>

<h3>5. Two departments want different things</h3>
<p>Support wants speed; compliance wants control. Put both goals in the scope as a target and a guardrail, and get both to sign.</p>

<h3>6. The customer's "deadline" is not real</h3>
<p>Ask what drives the date. A board meeting is a real deadline; "end of quarter" might not be. Plan around the real constraint.</p>

<h3>7. Users never asked for this</h3>
<p>Management bought it; the people who must use it did not ask. Involve end users in discovery and demos, and build inside the tools they already use.</p>

<h3>8. Travel fatigue and context switching</h3>
<p>Three customers, two time zones, one on-site week. Keep written status per customer, protect build time on the calendar, and say when your capacity is full.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Solutioning on the first call</h3>
<p>Explaining your architecture before you understand the problem. You anchor on the wrong solution and the customer stops telling you useful things. Ask questions first; design later.</p>

<h3>Anti-pattern 2 — Scope by conversation</h3>
<p>Agreements made on calls and never written down. Three weeks later everyone remembers a different scope. Send notes the same day and keep a versioned scope doc.</p>

<h3>Anti-pattern 3 — Vanity success criteria</h3>
<p>"Users like it" or "the AI is accurate". Not measurable. Use a number, a baseline, a date and a guardrail.</p>

<h3>Anti-pattern 4 — The custom-code trap</h3>
<p>Saying yes to every special request until the deployment is a fork nobody can maintain. Push repeated needs into the product; keep customer-specific code thin and configurable.</p>

<h3>Anti-pattern 5 — Demoing on fake data</h3>
<p>A polished demo on sample data, then failure on the customer's real documents. Get real data early, even a small sample.</p>

<h3>Anti-pattern 6 — Hiding bad news</h3>
<p>Not telling the customer that access is blocked or accuracy is low, hoping to fix it first. Surprises destroy trust. Report problems early with a plan.</p>

<h3>Anti-pattern 7 — Feedback that goes nowhere</h3>
<p>Complaining about product gaps in chat but never filing structured feedback. Write it up with impact and evidence so it can be prioritised.</p>

<h3>Anti-pattern 8 — Over-promising in role-play rounds</h3>
<p>Saying "yes, we can do that" to every interviewer-customer demand. Interviewers want to see you protect scope, quality and security politely.</p>

<h3>Anti-pattern 9 — Ignoring the people who run it later</h3>
<p>Building only for the champion's demo, not for the customer team that will operate it. Plan handover from day one. See <a href="#/topic/fde-deployment-playbook">Deployment Playbook</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. What is a Forward Deployed Engineer, in your own words?</div>
  <div class="qa-answer">
    <p>An engineer who owns a customer's outcome end to end. I find out what the customer actually needs, scope it so success is measurable, build and ship working software in their environment, and take what I learn back to the product team. The difference from a solutions engineer is that I write production code and stay accountable after the contract is signed. The difference from a core engineer is that I work deep with one customer at a time, in their constraints.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Why do you want to be an FDE, coming from React and React Native?</div>
  <div class="qa-answer">
    <p>The part of my work I enjoy most is the last mile: field rollouts and UAT for workplace apps used by 70,000+ people across 5 countries, integrating Keycloak SSO with OIDC and PKCE, and triaging a 22-ticket VAPT security audit into frontend and backend fixes. That is customer-environment work. FDE makes that the main job. I am adding Python, SQL and cloud depth to match what the roles ask for, and I have already built a solo prototype for a real-estate client with React Native, Fastify and Claude API tool calling.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. How do you run a discovery call?</div>
  <div class="qa-answer">
    <p>Prepare first: read the sales notes, research the customer, write my hypotheses, agree an agenda with the champion. On the call I state the purpose, then mostly listen. I ask them to walk me through a real recent example on screen, quantify the pain (how often, how long, how many people), and find the constraints: data, identity, cloud, security review, deadlines. I close by playing back what I heard and agreeing next steps with owners and dates. Notes go out the same day, and they become the first scope draft.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. A customer says "we want to use AI". How do you turn that into a project?</div>
  <div class="qa-answer">
    <p>I treat it as a solution looking for a problem. I ask which work is slow, error-prone or expensive today, and pick one workflow and one user group. I get a baseline number, or measure one if none exists. Then I set a target and a guardrail, list what is out of scope, name dependencies, time-box a pilot, and get it signed in a one-page scope. Usually the first version is read-only and keeps a human in the loop, because that is faster through security review and easier to trust.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. What goes into a good success criterion?</div>
  <div class="qa-answer">
    <p>Five things: a metric the customer already cares about, a baseline, a target, a date, and a guardrail for what must not get worse. For example: "Median policy lookup time from 6 minutes to under 1 minute by end of week 4, with no increase in wrong-policy escalations." It should be owned by the customer, measured the same way before and after, and agreed in writing before we build.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Who are the key stakeholders in an enterprise deployment, and how do you manage them?</div>
  <div class="qa-answer">
    <p>The champion, who wants it to work and guides me inside; the economic buyer, who cares about cost and ROI; end users, who care about less work; IT and security, who can block it; data owners; and often a hidden blocker such as legal or a rival project. I learn each one's goal and fear. The champion gets early demos and material for their updates. The buyer gets short updates in numbers. Security gets architecture and data-flow docs in week one, not week ten. Users get tools inside their existing workflow and real training.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. The customer keeps adding requirements mid-pilot. What do you do?</div>
  <div class="qa-answer">
    <p>I separate the goal from the scope. For each request I show the trade-off: "We can add this, but go-live moves two weeks, or we drop X. Which matters more?" Often I offer the smallest yes: design so it is easy in phase 2. Anything specific to only this customer and costly to maintain, I push back on or turn into a product request. Every change goes into the scope doc change log so we all remember the same agreement.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How do you handle a requirement that conflicts with security?</div>
  <div class="qa-answer">
    <p>Security wins, and I look for a safe path to the same goal. If someone asks for a shared admin account or production data on a laptop, I say no and explain the risk simply. Then I offer an alternative: scoped service accounts, SSO, read-only access, masked test data, or data staying in their cloud. I bring their security team in early so we design within their rules rather than fight them later. On a past audit I triaged 22 VAPT tickets into frontend and backend fixes so each team knew exactly what was theirs.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you run a demo for an enterprise customer?</div>
  <div class="qa-answer">
    <p>On their data, in their workflow, focused on one end-to-end task that matters to the people in the room. I lead with the outcome ("this took 6 minutes, watch"), show one honest failure case and how it is handled, and keep a recorded backup in case of network or VPN problems. I end with a concrete ask: a decision, access, or pilot users by a date.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you feed what you learn back to the product team?</div>
  <div class="qa-answer">
    <p>As structured entries while I work, not a retrospective. Each one has the customer, the gap, my workaround, the cost of that workaround, the business impact, and how many other customers need it. I group repeated patterns, attach evidence (logs, a short recording, the workaround code), and where my workaround is general I offer it as a library or PR. When the product team ships it, I tell the customer.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How would you approach a decomposition / case question?</div>
  <div class="qa-answer">
    <p>Clarify for a few minutes: users, current process, data, systems, constraints, what success looks like. Then scope a first phase out loud, including what I am leaving out. Define metrics with a baseline and a guardrail. Sketch the design at the level of components and data flow. Cover evaluation, security and compliance, risks with mitigations, and the rollout plan from shadow mode to wider use. I check in with the interviewer at each step instead of talking for ten minutes straight.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. Tell me about a time you worked with ambiguous requirements.</div>
  <div class="qa-answer">
    <p>I use STAR and pick a real story. For example, the real-estate prototype: the ask was loosely "an AI assistant for our listings". I narrowed it to one job, answering questions about listings, and chose read-only, scoped tools so the model could never change data. I also added a rule-based offline fallback so the app still answered common questions without the model. I made the assumptions explicit, built a thin slice quickly, and used it to get sharper feedback than more meetings would have given.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. How do you feel about travel and on-site work?</div>
  <div class="qa-answer">
    <p>I am comfortable with it and I see the value. Some things only work in person: sitting with end users, whiteboarding with IT, building trust with the champion. I would ask how the team structures it (long on-site blocks or short visits). On site I come prepared, follow the customer's device and data rules, and send a written summary at the end of each visit.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. How do you avoid becoming a custom-software shop for one customer?</div>
  <div class="qa-answer">
    <p>Keep customer-specific code thin: configuration over forks, standard connectors over one-off scripts, shared templates for deployments. Anything two customers need goes into the product backlog with evidence. Anything only one customer needs and is costly to maintain, I either decline, put behind clear ownership on their side, or document as their responsibility at handover.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Asks clarifying questions before proposing solutions.</li>
    <li>Defines success with a baseline, a target, a date and a guardrail.</li>
    <li>Names stakeholders beyond the champion, especially security and end users.</li>
    <li>Protects scope and security politely, and offers the smaller yes.</li>
    <li>Treats product feedback as part of the job.</li>
    <li>Uses real, specific stories, not generic claims.</li>
  </ul>
</div>
` },

  ]
});
