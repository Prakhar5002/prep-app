window.PREP_SITE.registerTopic({
  id: "fde-case-interviews",
  module: "fde",
  title: "FDE Case & Decomposition Interviews",
  estimatedReadTime: "55 min",
  tags: ["fde","case-interview","decomposition","role-play","palantir","openai","anthropic","databricks","scoping","estimation","whiteboard","thin-slice","rubric"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A case or decomposition round gives you a <strong>vague business problem</strong> and watches how you turn it into a <strong>scoped, measurable, buildable plan</strong>. I follow one path every time: clarify the goal and users, agree a success metric, list the constraints, compare options, pick a thin slice, name the risks, and plan rollout and measurement.</p>
  <p class="interview-say-why"><span>Why it matters</span> This is the real FDE job compressed into 45 minutes. Customers never arrive with a clean spec. The interviewer wants to see that you ask before you build, protect security and scope, and still commit to a concrete first step.</p>
  <p class="interview-say-stop"><span>Stop here</span> "Before I design anything, can I ask a few questions about who uses this today and how you would know it worked?"</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Clarify → metric → constraints → options → thin slice → risks → rollout.</strong> Say each step out loud, write it on the board, check in with the interviewer, and end with a first deliverable you could start on Monday.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>What the round is:</strong> Palantir calls it decomposition (break a huge mission problem into parts you can build). OpenAI and Anthropic use customer scenarios ("a bank wants an AI support copilot"). Databricks leans on data and platform scenarios. Many loops add a <em>customer role-play</em> where the interviewer plays a stakeholder.</li>
    <li><strong>Clarify first (3–5 min):</strong> who are the users, what is the job, how is it done today, how big is it, who decides.</li>
    <li><strong>Success metric:</strong> one primary number with a baseline and a target, plus a guardrail that must not get worse.</li>
    <li><strong>Constraints:</strong> data (where, how clean, who owns it), security (PII, access rules, residency), systems (SSO, APIs), timeline and people.</li>
    <li><strong>Options and trade-offs:</strong> at least two approaches, compared on value, risk, time and cost. Pick one and say why.</li>
    <li><strong>Thin slice:</strong> one user group, one workflow, read-only if possible, human in the loop. Something live in 2–6 weeks.</li>
    <li><strong>Risks:</strong> technical (accuracy, data quality), people (adoption, champion leaves), process (security review, access). Each with a mitigation.</li>
    <li><strong>Rollout and measurement:</strong> shadow mode → small pilot → expand. Weekly metric review, a clear stop or go decision.</li>
    <li><strong>Think aloud:</strong> narrate decisions, state assumptions, give numbers with rough maths, and invite the interviewer in every few minutes.</li>
    <li><strong>Role-play:</strong> acknowledge, ask for specifics, restate, offer options with trade-offs, agree a next step in writing. Never argue, never over-promise.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Jumping to architecture in minute one.</strong> Drawing a vector database before you know who the users are or what "better" means. Fix: spend the first few minutes on questions, write the answers on the board, and only then design. If the interviewer says "assume anything", state your assumptions out loud and move on.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Let me restate the problem in one sentence and check I have it right, then I will propose a metric before I touch the design."</div>
  <div class="revision-say">"My first slice would be read-only, one team, with a person approving every output. It is faster through security review and it earns trust before we automate anything."</div>
  <div class="revision-say">"I have done this in real life: field rollouts and UAT for workplace apps used by over 70,000 people in 5 countries. The hard parts were adoption, access and environment, so I plan for those up front."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What a case or decomposition round is</h3>
<p>In a case round the interviewer describes a customer and a problem in two or three sentences. There is no correct answer. They want to watch you think. Over 35–50 minutes you are expected to ask questions, shape the problem, propose a solution, and explain how you would deliver and measure it.</p>
<p>It feels like a system design round, but the weight is different. A classic system design round cares about scale, storage and latency. A case round cares about <strong>the customer</strong>: who they are, what hurts, what they are allowed to do with their data, and how you would prove value quickly.</p>

<h3>How FDE companies run it (directional)</h3>
<p>These descriptions come from public job posts, candidate write-ups and talks. Formats change, so ask your recruiter what the round looks like.</p>
<table>
  <thead><tr><th>Company style</th><th>Typical prompt</th><th>What they weigh</th></tr></thead>
  <tbody>
    <tr><td><strong>Palantir</strong> — decomposition</td><td>"A city wants to reduce ambulance response times." "A manufacturer wants fewer supply chain delays."</td><td>Breaking a huge, fuzzy mission into parts; what data you need; who the users are; what you would build first. Often very open and non-technical at the start.</td></tr>
    <tr><td><strong>OpenAI / Anthropic</strong> — customer scenario</td><td>"A bank wants an AI copilot for support agents." "A law firm wants document Q&amp;A."</td><td>LLM-specific judgement: grounding, evals, tool use, safety, data handling, how you measure quality, and how you get to production.</td></tr>
    <tr><td><strong>Databricks</strong> — data/platform scenario</td><td>"A retailer's nightly pipelines are slow and the ML team cannot trust the data."</td><td>Data modelling, pipelines, governance, cost, migration plan, and how the customer team will run it after you leave.</td></tr>
    <tr><td><strong>Customer role-play</strong> (many companies)</td><td>Interviewer plays a CTO, an angry champion or a security lead.</td><td>Listening, calm under pushback, explaining technical ideas simply, protecting scope and security, agreeing next steps.</td></tr>
  </tbody>
</table>

<h3>Why companies use this format</h3>
<ul>
  <li><strong>It mirrors the job.</strong> An FDE's first week with a customer is exactly this: a vague ask, partial information, and pressure to show a plan.</li>
  <li><strong>It shows judgement, not memory.</strong> Anyone can recite RAG. Fewer people ask "who is allowed to see which document?" before drawing boxes.</li>
  <li><strong>It shows communication.</strong> Can you lead a conversation, use a whiteboard, and keep a stakeholder with you?</li>
  <li><strong>It shows commercial sense.</strong> Do you know that a thin slice live in four weeks beats a perfect system in six months?</li>
</ul>

<h3>What interviewers are really scoring</h3>
<table>
  <thead><tr><th>Signal</th><th>Strong candidate</th><th>Weak candidate</th></tr></thead>
  <tbody>
    <tr><td>Problem framing</td><td>Restates the problem, asks about users and today's process</td><td>Starts designing immediately</td></tr>
    <tr><td>Metrics</td><td>One number with a baseline, target and guardrail</td><td>"Users will be happier"</td></tr>
    <tr><td>Constraints</td><td>Raises PII, access, residency, systems, timeline without prompting</td><td>Assumes all data is clean and open</td></tr>
    <tr><td>Trade-offs</td><td>Compares two or three options and picks one with reasons</td><td>Presents one option as the only answer</td></tr>
    <tr><td>Scoping</td><td>Thin slice, explicit out-of-scope list</td><td>Boils the ocean</td></tr>
    <tr><td>Risk</td><td>Names risks with owners and mitigations</td><td>No risks, or only technical ones</td></tr>
    <tr><td>Delivery</td><td>Rollout plan, measurement cadence, handover</td><td>Ends at "and then we deploy"</td></tr>
    <tr><td>Communication</td><td>Structured, checks in, adapts to hints</td><td>Monologue, ignores hints</td></tr>
  </tbody>
</table>

<h3>Why this suits a React / React Native engineer</h3>
<ul>
  <li>Mobile engineers live in the last mile: real devices, poor networks, real users who did not ask for the app. That is half of every case.</li>
  <li>You already think in user flows and screens, which makes "who uses this and when" a natural first question.</li>
  <li>What to practise: saying numbers out loud, data and security questions, and AI-specific parts like evals and grounding. See <a href="#/topic/ai-rag">RAG</a>, <a href="#/topic/ai-evals">Evals</a> and <a href="#/topic/ai-agents-tools">Agents &amp; Tools</a>.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The seven-step case framework</h3>
<div class="diagram">
<pre>
  VAGUE PROMPT  "A bank wants AI for its support team"
       │
       ▼
  1. CLARIFY        goal · users · today's process · volume · who decides
       │            (3–5 min, write answers on the board)
       ▼
  2. METRIC         primary number + baseline + target + guardrail
       │
       ▼
  3. CONSTRAINTS    data · security/PII · systems/SSO · timeline · people
       │
       ▼
  4. OPTIONS        A vs B vs C  → compare value, risk, time, cost → pick one
       │
       ▼
  5. THIN SLICE     one user group · one workflow · read-only · human approves
       │            live in 2–6 weeks
       ▼
  6. RISKS          technical · people · process  → each with a mitigation
       │
       ▼
  7. ROLLOUT        shadow → pilot → expand · weekly metric review · go/stop
       │
       └──► "Here is what I would do on Monday."
</pre>
</div>
<p>You do not need to spend equal time on each step. A rough budget for a 45-minute round: clarify 5, metric 3, constraints 5, options 7, thin slice and design 12, risks 5, rollout 5, buffer 3.</p>

<h3>The whiteboard layout</h3>
<p>Split the board (or the shared doc) into fixed areas before you start. The interviewer can then follow your thinking at a glance, and you never lose track of what you agreed.</p>
<div class="diagram">
<pre>
 ┌──────────────────────┬──────────────────────┬──────────────────────┐
 │ FACTS / ASSUMPTIONS  │ GOAL + METRIC        │ CONSTRAINTS          │
 │ - 400 agents, EN+HI  │ AHT 9 min → 7 min    │ PII, RBI rules       │
 │ - 30k chats/day (A)  │ guardrail: CSAT ≥ now│ on-prem CRM, SSO     │
 │ (A) = assumption     │                      │ 12-week deadline     │
 ├──────────────────────┴──────────────────────┴──────────────────────┤
 │ OPTIONS                       │ THIN SLICE (phase 1)                │
 │ A. suggested replies          │ 50 agents · card disputes only      │
 │ B. knowledge search + cite    │ read-only search + draft            │
 │ C. full bot to customers      │ agent edits + sends                 │
 ├───────────────────────────────┴─────────────────────────────────────┤
 │ DIAGRAM:  agent UI → API → retriever → policy index                 │
 │                         └→ LLM (approved region) → draft + citations │
 ├──────────────────────────────────┬──────────────────────────────────┤
 │ RISKS → MITIGATIONS              │ ROLLOUT                          │
 │ wrong policy → cite + abstain    │ wk1-2 shadow · wk3-6 pilot 50    │
 │ low adoption → in-tool, champions│ wk7+ expand if metric hit        │
 └──────────────────────────────────┴──────────────────────────────────┘
</pre>
</div>

<h3>Request → problem → outcome → solution</h3>
<div class="diagram">
<pre>
  REQUEST   "Make us AI-first"                 ← what the exec said
     │  ask: which work is slow, costly or error-prone?
     ▼
  PROBLEM   "Claims take 11 days; 40% of that   ← what hurts
             is waiting for document checks"
     │  ask: how is it measured? what is good?
     ▼
  OUTCOME   "Claims under 7 days, same          ← what success looks like
             error rate"
     │
     ▼
  SOLUTION  "Auto-extract and pre-check claim   ← the smallest thing that moves it
             documents; adjuster approves"
</pre>
</div>
<p>Almost every prompt starts at the top line. Your job in the first ten minutes is to walk down to the outcome. Interviewers notice when you do this deliberately.</p>

<h3>The thin slice test</h3>
<p>Before you commit to a phase 1, check it against five questions. If any answer is "no", shrink it further.</p>
<ol>
  <li>Can it be live with real users in six weeks or less?</li>
  <li>Does it touch one user group and one workflow?</li>
  <li>Can it pass security review quickly (read-only, least data, approved region)?</li>
  <li>Can we measure the primary metric before and after?</li>
  <li>If it fails, is the damage small and reversible?</li>
</ol>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"The interviewer wants the most advanced architecture." They do not. A plain design that you can justify, measure and ship beats a clever multi-agent system with no metric. Advanced parts are fine when you explain the trade-off and why the simpler option is not enough.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. The first 60 seconds</h3>
<ul>
  <li><strong>Repeat the prompt in your own words.</strong> "So a mid-size bank wants to help its support agents answer faster using AI. Is that right?"</li>
  <li><strong>Say your plan.</strong> "I will ask a few questions, agree a success metric, look at constraints, compare a few options, then propose a first phase and a rollout plan. Stop me if you want to go deeper somewhere."</li>
  <li><strong>Set up the board</strong> with the areas from the mental model.</li>
</ul>
<p>This minute tells the interviewer you have a method. It also gives you thinking time.</p>

<h3>2. Clarifying questions that earn points</h3>
<table>
  <thead><tr><th>Area</th><th>Good questions</th></tr></thead>
  <tbody>
    <tr><td>Goal</td><td>What triggered this now? What happens if we do nothing? Is the goal cost, speed, quality, revenue or risk?</td></tr>
    <tr><td>Users</td><td>Who does this work today? How many? How skilled? What tools do they use all day?</td></tr>
    <tr><td>Process</td><td>Walk me through one real example from start to end. Where is the slowest step? Where do mistakes happen?</td></tr>
    <tr><td>Volume</td><td>How many per day? How long does each take? Peaks?</td></tr>
    <tr><td>Data</td><td>Where does the data live? Who owns it? Is there PII, health or financial data? How clean is it?</td></tr>
    <tr><td>Security</td><td>Who is allowed to see what? Data residency rules? Approved clouds or model providers? Audit needs?</td></tr>
    <tr><td>Decision</td><td>Who signs off? Who can block it? Who uses it daily?</td></tr>
    <tr><td>History</td><td>Has anyone tried this before? Why did it stop?</td></tr>
  </tbody>
</table>
<p><strong>How many questions?</strong> Five to eight, grouped. Then stop and summarise. If the interviewer says "you decide", make a clear assumption, write it on the board marked (A), and move on.</p>

<h3>3. Picking the success metric</h3>
<ul>
  <li><strong>Primary metric:</strong> the number the customer already cares about. Average handle time, days to close an invoice, churn rate, missed appointments.</li>
  <li><strong>Baseline:</strong> what it is today. If unknown, measuring it is your first task.</li>
  <li><strong>Target:</strong> a realistic improvement in a fixed time. "9 minutes to 7 minutes in 8 weeks."</li>
  <li><strong>Guardrail:</strong> what must not get worse. Accuracy, CSAT, compliance breaches, error rate.</li>
  <li><strong>Leading indicators:</strong> things you can see in week one. Weekly active users, draft acceptance rate, edit distance.</li>
</ul>
<p>For AI systems, add a quality metric measured on a labelled set. See <a href="#/topic/ai-evals">Evals</a>.</p>

<h3>4. Constraints checklist (say it out loud)</h3>
<ul>
  <li><strong>Data:</strong> location, format, quality, owner, refresh rate, sample available?</li>
  <li><strong>Security and compliance:</strong> PII, access control per user, residency, retention, audit logs, regulator rules.</li>
  <li><strong>Systems:</strong> identity provider and SSO, APIs available, on-prem parts, network limits.</li>
  <li><strong>Timeline:</strong> hard dates and what drives them.</li>
  <li><strong>People:</strong> who builds, who labels data, who supports it later.</li>
  <li><strong>Budget:</strong> model cost per request, infra cost, licence limits.</li>
</ul>
<p>More on this: <a href="#/topic/fde-security-compliance">Security &amp; Compliance for FDEs</a>.</p>

<h3>5. Options and trade-offs</h3>
<p>Always give at least two options. A simple table works well on a whiteboard.</p>
<table>
  <thead><tr><th>Option</th><th>Value</th><th>Risk</th><th>Time to live</th><th>Cost</th></tr></thead>
  <tbody>
    <tr><td>A. Search + cited answers for agents</td><td>Medium</td><td>Low (human sends)</td><td>4 weeks</td><td>Low</td></tr>
    <tr><td>B. Drafted replies agents edit</td><td>High</td><td>Medium</td><td>6 weeks</td><td>Medium</td></tr>
    <tr><td>C. Bot talks to customers directly</td><td>Highest</td><td>High (brand, compliance)</td><td>4+ months</td><td>High</td></tr>
  </tbody>
</table>
<p>Then decide: "I would start with A, design it so B is a small step, and treat C as a later phase once we have accuracy numbers." Showing the path between options is as important as the choice.</p>

<h3>6. Designing the thin slice</h3>
<ul>
  <li><strong>Components, not products.</strong> "A retriever over the policy library", not a vendor name, unless asked.</li>
  <li><strong>Data flow first.</strong> Where does data come from, where does it go, who can see it at each step?</li>
  <li><strong>Inside the user's tool.</strong> A sidebar in the ticket tool beats a new app.</li>
  <li><strong>Read-only by default.</strong> Write actions need extra approval, logs and undo. Add them later.</li>
  <li><strong>Human in the loop.</strong> The person approves or edits the output before it reaches anyone.</li>
  <li><strong>Fallback.</strong> What happens when the model, network or API is down?</li>
  <li><strong>Logging and evals</strong> from day one so you can measure the metric.</li>
</ul>

<h3>7. Risks and mitigations</h3>
<table>
  <thead><tr><th>Type</th><th>Example risk</th><th>Mitigation</th></tr></thead>
  <tbody>
    <tr><td>Quality</td><td>Model gives wrong answers</td><td>Grounding with citations, abstain when unsure, golden-set evals, human approval</td></tr>
    <tr><td>Data</td><td>Data is messier than described</td><td>Get a sample in week one, budget time for cleaning</td></tr>
    <tr><td>Security</td><td>Review takes 8 weeks</td><td>Start it on day one, read-only scope, data stays in approved region</td></tr>
    <tr><td>Adoption</td><td>Users ignore the tool</td><td>Build inside their tool, involve them in design, champions per team</td></tr>
    <tr><td>Ownership</td><td>Nobody runs it after we leave</td><td>Named owner, runbook, handover plan from week one</td></tr>
    <tr><td>Cost</td><td>Model cost grows with volume</td><td>Cache, smaller model for easy cases, cost per request on the dashboard</td></tr>
  </tbody>
</table>

<h3>8. Rollout and measurement</h3>
<ol>
  <li><strong>Shadow mode:</strong> the system runs on real inputs, but outputs are only logged and compared. No user sees them.</li>
  <li><strong>Pilot:</strong> a small group (10–50 users) uses it. Weekly review of the metric and the guardrail.</li>
  <li><strong>Go / stop decision:</strong> agreed in advance. "If draft acceptance is above 60% and CSAT holds, we expand."</li>
  <li><strong>Expand:</strong> more teams, more workflows, maybe write actions.</li>
  <li><strong>Handover:</strong> runbook, monitoring, owner on the customer side. See <a href="#/topic/fde-deployment-playbook">Deployment Playbook</a>.</li>
</ol>

<h3>9. Estimation out loud</h3>
<p>Interviewers like rough numbers. Keep the maths simple and say it slowly.</p>
<pre><code class="language-text">Support copilot for a bank:
  400 agents × 75 chats/day          ≈ 30,000 chats/day
  If AI saves 2 min per chat          ≈ 60,000 min/day ≈ 1,000 agent-hours/day
  1,000 hours / 8 hours per shift     ≈ 125 agent-shifts per day freed

Model cost:
  30,000 chats × 3 calls × ~4,000 tokens  ≈ 360M tokens/day
  At an illustrative blended price, that is a real monthly bill —
  so: cache common answers, use a small model for routing,
  and track cost per chat as a metric.</code></pre>
<p>Say "roughly" and "order of magnitude". Round aggressively. The point is to show that the business value is large enough and that cost matters, not to get exact figures. Practise more in <a href="#/topic/bsd-estimation">Estimation</a>.</p>

<h3>10. Thinking aloud well</h3>
<ul>
  <li><strong>Narrate decisions, not keystrokes.</strong> "I am choosing read-only first because security review is the longest path."</li>
  <li><strong>Mark assumptions.</strong> "I will assume English only. Tell me if that is wrong."</li>
  <li><strong>Check in every 5–7 minutes.</strong> "Does this direction make sense, or would you like me to go deeper on evals?"</li>
  <li><strong>Take hints.</strong> If the interviewer asks "what about the legal team?", that is a hint. Address it fully.</li>
  <li><strong>Summarise at the end.</strong> One minute: problem, metric, slice, top risk, next step.</li>
  <li><strong>Silence is fine.</strong> "Give me 20 seconds to think about the options." Then think.</li>
</ul>

<h3>11. Customer role-play mechanics</h3>
<p>In a role-play the interviewer becomes a stakeholder. The scenario often includes a conflict: a failing pilot, a demand that breaks security, an unrealistic deadline.</p>
<ol>
  <li><strong>Acknowledge:</strong> name their concern without getting defensive.</li>
  <li><strong>Get specifics:</strong> "Can you show me an example?" Facts calm the room.</li>
  <li><strong>Restate:</strong> "So the main worry is X, and the deadline is Y. Is that right?"</li>
  <li><strong>Offer options with trade-offs:</strong> let them choose between real choices.</li>
  <li><strong>Hold the line on safety and security,</strong> politely, with an alternative.</li>
  <li><strong>Agree a next step</strong> with an owner and a date, and offer to write it up.</li>
</ol>
<p>Related reading: <a href="#/topic/wp-stakeholders">Stakeholder Management</a> and <a href="#/topic/wp-saying-no">Saying No</a>.</p>

<h3>12. Scoring rubric (use it to grade your practice)</h3>
<table>
  <thead><tr><th>Area</th><th>1 — weak</th><th>3 — okay</th><th>5 — strong</th></tr></thead>
  <tbody>
    <tr><td>Clarifying</td><td>No questions</td><td>Some questions, unfocused</td><td>Grouped questions on goal, users, data, security; summarised</td></tr>
    <tr><td>Metric</td><td>None</td><td>Metric with no baseline</td><td>Primary metric, baseline, target, guardrail, leading indicator</td></tr>
    <tr><td>Constraints</td><td>Ignored</td><td>Mentioned when prompted</td><td>Raised unprompted, shaped the design</td></tr>
    <tr><td>Options</td><td>One idea</td><td>Two ideas, no comparison</td><td>2–3 options, clear trade-offs, reasoned choice, path between them</td></tr>
    <tr><td>Thin slice</td><td>Everything at once</td><td>Phase 1 is still large</td><td>One group, one workflow, live in weeks, explicit out-of-scope</td></tr>
    <tr><td>Design</td><td>Buzzwords</td><td>Reasonable boxes</td><td>Clear data flow, access control, fallback, logging</td></tr>
    <tr><td>Risks</td><td>None</td><td>Technical only</td><td>Technical, people and process, each with mitigation</td></tr>
    <tr><td>Rollout</td><td>"Deploy it"</td><td>Pilot mentioned</td><td>Shadow → pilot → expand, go/stop criteria, handover</td></tr>
    <tr><td>Communication</td><td>Monologue or silence</td><td>Clear but rigid</td><td>Structured, checks in, uses board, adapts to hints, summarises</td></tr>
  </tbody>
</table>
<p>A total of 32+ out of 45 is a solid pass in most loops. Below 25, practise the framework until it is automatic.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Each case below is written as a model answer you could say in about 30–40 minutes. Read one, then close the page and try it out loud with a timer. Compare your answer against the rubric in Mechanics.</p>

<h3>Case 1 — AI support copilot for a bank</h3>
<p><strong>Prompt:</strong> "A mid-size bank wants to use AI to help its customer support team. How would you approach it?"</p>
<p><strong>Clarify.</strong> Who are the users? (Assume 400 chat and phone agents, English and Hindi.) What do customers ask about? (Card disputes, loan status, account changes.) What tools do agents use? (A CRM and a policy portal.) What is the pain? (Average handle time 9 minutes; new agents take 6 weeks to ramp; 8% of answers are later found to be wrong.) What rules apply? (Banking regulator rules, customer PII, data must stay in the country.)</p>
<p><strong>Metric.</strong> Primary: average handle time on card-dispute chats, 9 → 7 minutes in 8 weeks. Guardrail: wrong-answer rate must not rise above 8%; CSAT must not drop. Leading indicators: draft acceptance rate, time to first response.</p>
<p><strong>Constraints.</strong> PII in every chat; access is per agent role; on-prem CRM with a REST API; model must run in an approved in-country region; security review takes about 4 weeks.</p>
<p><strong>Options.</strong> A: knowledge search with cited answers in a sidebar. B: drafted replies that agents edit and send. C: a customer-facing bot. I would start with A plus B for one topic, because the agent stays in control and it is easier to approve. C waits until we have accuracy numbers.</p>
<p><strong>Thin slice.</strong> 50 agents, card disputes only, English. Sidebar in the CRM. Retrieval over the current dispute policies only. Draft reply with citations; agent edits and sends. Customer PII is masked before it goes to the model where the policy question does not need it.</p>
<div class="diagram">
<pre>
 Agent CRM ──► Copilot API ──► mask PII ──► retriever (dispute policies, current only)
                    │                               │
                    │                               ▼
                    └────────────── LLM (in-country region) ──► draft + citations
                                                     │
                     agent edits / rejects ◄─────────┘   every step logged for evals
</pre>
</div>
<p><strong>Risks.</strong> Outdated policy in the index (single source of truth with Ops, nightly refresh). Over-trust (citations always shown, abstain when no policy matches). Slow security review (start in week one). Agents ignore it (two agent champions on each shift help design it).</p>
<p><strong>Rollout.</strong> Two weeks shadow on past chats with a golden set of 200 questions labelled by senior agents. Four weeks pilot with 50 agents. Go if handle time drops by at least 1.5 minutes and wrong-answer rate holds. Then add Hindi and loan status.</p>

<h3>Case 2 — Document Q&amp;A for a law firm with strict access rules</h3>
<p><strong>Prompt:</strong> "A law firm wants lawyers to ask questions across their case documents. Some clients' files are restricted to certain partners."</p>
<p><strong>Clarify.</strong> How many documents and what types? (Assume 2 million: PDFs, emails, scanned files.) Where do they live? (A document management system with matter-level permissions.) Who uses it? (300 lawyers and paralegals.) What questions? ("What did we argue in the 2023 appeal?", "Find clauses like this one.") What is the cost of a leak? (Very high: ethical walls between client teams are a legal duty.)</p>
<p><strong>Metric.</strong> Primary: time to find relevant precedent, from about 2 hours to 20 minutes. Guardrail: <strong>zero</strong> answers using documents the user is not allowed to see. Quality: answer correctness on a lawyer-labelled set.</p>
<p><strong>Key design decision: access control at retrieval time.</strong> Every chunk in the index carries the permission list from its source matter. At query time we look up the user's groups from the identity provider and filter chunks <em>before</em> they reach the model. The model never sees a document the user cannot open. Filtering after generation is not acceptable, because the answer may already contain restricted facts.</p>
<div class="diagram">
<pre>
 DMS (matters + ACLs) ──► ingest ──► chunks + {matter_id, allowed_groups}
                                              │
 Lawyer ──► SSO ──► groups ──► search FILTERED by allowed_groups
                                              │
                                              ▼
                                LLM ──► answer with citations (links back to DMS)
 Permission changes in DMS ──► re-sync within minutes (and a nightly full check)
</pre>
</div>
<p><strong>Options.</strong> A: hosted model with no data retention, filtered retrieval. B: privately hosted model inside the firm's cloud. Ask the firm's risk team which they accept. Start with read-only search and summaries; no drafting of client advice yet.</p>
<p><strong>Thin slice.</strong> One practice group (say litigation), 30 users, non-scanned documents only. Every answer cites the source and links to the DMS, where normal permissions apply again.</p>
<p><strong>Risks.</strong> Permission sync lag (re-sync on change events, plus deny by default if sync fails). Scanned files with bad OCR (exclude in phase 1). Hallucinated citations (verify each cited chunk exists and was in the retrieved set). Lawyers' trust (lawyers label the eval set themselves). See <a href="#/topic/ai-rag">RAG</a> for retrieval details.</p>
<p><strong>Rollout.</strong> Red-team test of access rules first: try to retrieve restricted content as users without access. Only then pilot. Weekly review with the practice group lead.</p>

<h3>Case 3 — Automate invoice processing for a logistics company</h3>
<p><strong>Prompt:</strong> "A logistics company processes thousands of supplier invoices by hand. They want to automate it."</p>
<p><strong>Clarify.</strong> Volume? (Assume 8,000 invoices a month from 600 suppliers.) Formats? (PDF email attachments, some scans, some in local languages.) Today's process? (Clerks type invoice fields into the ERP, match them to purchase orders and delivery notes, and send exceptions to managers.) Pain? (Average 6 days from receipt to approval; late-payment penalties; 3% data-entry errors.)</p>
<p><strong>Metric.</strong> Primary: days from receipt to approval, 6 → 2. Guardrail: payment errors not above today's 3%, and no invoice paid without a matching PO. Also: % of invoices processed with no human touch.</p>
<p><strong>Constraints.</strong> ERP has an API but writes need approval; finance controls; audit trail required; suppliers' bank details are sensitive (fraud risk if changed).</p>
<p><strong>Options.</strong> A: classic OCR + templates per supplier (good for the top suppliers, brittle for the long tail). B: an LLM-based extractor returning structured JSON, validated against rules. C: buy an off-the-shelf invoice tool. I would propose B with strict schema validation, and compare cost with C openly; the customer should know if buying is cheaper.</p>
<p><strong>Thin slice.</strong> Top 50 suppliers (often around 60% of volume). Extract fields, validate them (totals add up, PO exists, amounts match within tolerance), and create a <em>draft</em> entry in the ERP for a clerk to approve. Any change to supplier bank details is always routed to a human, never automated.</p>
<pre><code class="language-text">Pipeline:
  email inbox → store PDF → extract (LLM, JSON schema) → validate rules
     → match PO + delivery note → confidence high? → draft in ERP → clerk approves
                                → confidence low?  → exception queue with reasons</code></pre>
<p><strong>Risks.</strong> Wrong amounts (validation rules plus human approval). Fraud via changed bank details (always manual). Model cost at volume (cheap model first, bigger model only on failures). Clerk resistance (they become reviewers of exceptions, not typists; involve them early).</p>
<p><strong>Rollout.</strong> Shadow for two weeks: compare extracted fields with what clerks typed. Pilot with one finance team. Measure field accuracy per supplier and expand supplier by supplier. See <a href="#/topic/fde-automation">Automation</a> and <a href="#/topic/fde-data-pipelines">Data Pipelines</a>.</p>

<h3>Case 4 — Reduce churn with analytics for a SaaS company</h3>
<p><strong>Prompt:</strong> "A B2B SaaS company has rising churn. They want to use data and AI to reduce it."</p>
<p><strong>Clarify.</strong> What is churn here: logo churn or revenue churn? Monthly or annual contracts? (Assume annual, 1,500 customers, 14% logo churn, up from 10%.) Who acts on churn risk? (12 customer success managers.) What data exists? (Product usage events, support tickets, billing, CRM notes.) Do we know why customers leave? (Exit surveys exist but are patchy.)</p>
<p><strong>Reframe.</strong> A churn model alone does nothing. The value comes when a CSM acts early on the right accounts. So the problem is: "CSMs learn about risk too late to act."</p>
<p><strong>Metric.</strong> Primary: churn rate on accounts reaching renewal in the next two quarters, 14% → 11%. Because renewals are slow, add leading indicators: % of at-risk accounts contacted within 7 days, usage recovery after contact. Guardrail: CSM time spent on false alarms.</p>
<p><strong>Options.</strong> A: simple health score from rules (logins down 50%, admin left, tickets up). B: an ML model trained on past churn. C: an LLM that summarises each at-risk account (tickets, notes, usage) for the CSM. I would start with A plus C: rules are explainable and quick, and the summary saves CSM prep time. B comes later, once we have clean labels and can compare it with the rules.</p>
<p><strong>Thin slice.</strong> A weekly list of the top 30 at-risk accounts per CSM inside the CRM, with the reason ("active users down 60% in 30 days; champion left") and a one-paragraph account summary. Data from the warehouse; read-only.</p>
<p><strong>Measurement.</strong> This is where many candidates fail. You cannot just compare before and after, because churn moves for many reasons. Suggest a holdout: some at-risk accounts get the normal process, some get the new alerts, and you compare. Be honest that results take a quarter. See <a href="#/topic/ai-predictive">Predictive AI</a>.</p>
<p><strong>Risks.</strong> Data joins across systems are messy (account IDs differ; build a mapping table first). CSMs ignore the list (keep it short, explain each reason). Bias toward big accounts (report by segment).</p>

<h3>Case 5 — Hospital scheduling assistant with PII</h3>
<p><strong>Prompt:</strong> "A hospital group wants an AI assistant to help patients book, move and cancel appointments."</p>
<p><strong>Clarify.</strong> Channels? (Phone and WhatsApp-style chat.) Volume? (Assume 5,000 scheduling contacts a day across 8 hospitals.) Pain? (Call wait time of 12 minutes; 18% no-show rate; staff overloaded.) Systems? (A hospital information system with a scheduling API.) Rules? (Health data laws, consent, data residency, clinical safety.)</p>
<p><strong>Metric.</strong> Primary: % of scheduling requests completed without a human, target 50% in the pilot. Secondary: no-show rate (reminders and easy rescheduling help). Guardrails: zero wrong-patient bookings, zero clinical advice given, complaint rate.</p>
<p><strong>Key constraints.</strong> Identity: the assistant must verify the patient before showing or changing anything (date of birth plus a one-time code to the registered phone). Data minimisation: the model sees only what scheduling needs: name, slot options, department. Never diagnosis or notes. Safety: any message that sounds urgent ("chest pain") stops the flow and gives the emergency number and a human handoff.</p>
<p><strong>Options.</strong> A: a structured flow (buttons and forms) with an LLM only for understanding free text. B: a fully conversational agent with tools. I would pick A with tools behind it: the LLM turns "can I move my Tuesday knee appointment to next week" into a structured request, but the booking actions are deterministic API calls with confirmation.</p>
<pre><code class="language-text">Tools (scoped, logged):
  find_patient_appointments(patient_id)        read-only
  list_free_slots(department, date_range)      read-only
  reschedule(appointment_id, slot_id)          write — needs explicit "yes" from patient
  cancel(appointment_id)                       write — needs explicit "yes"
Never exposed: clinical notes, results, other patients' data</code></pre>
<p><strong>Thin slice.</strong> One hospital, outpatient rescheduling and cancellation only (no new bookings that need triage), chat channel only.</p>
<p><strong>Risks.</strong> Wrong patient (strong identity check, confirm name and date before action). Medical questions (detect and route to nurse line). Elderly users (always offer a human). Data leaks in logs (mask PII in logs, retention limits). See <a href="#/topic/ai-agents-tools">Agents &amp; Tools</a> and <a href="#/topic/fde-security-compliance">Security &amp; Compliance</a>.</p>
<p><strong>Rollout.</strong> Internal staff test with fake patients, then 10% of chat traffic at one hospital, then expand. Weekly review with the patient services lead and a clinical safety officer.</p>

<h3>Case 6 — Field-ops mobile app with poor connectivity</h3>
<p><strong>Prompt:</strong> "A utilities company has 2,000 field technicians. They want an app (maybe with AI) to help with repair jobs. Many sites have no signal."</p>
<p><strong>Clarify.</strong> What does a technician do today? (Paper job sheets, phone calls to the office, photos sent on personal chat apps.) Pain? (First-time fix rate 70%; 25 minutes of admin per job; lost photos.) Devices? (Company Android phones, some rugged.) Connectivity? (No signal in basements and rural sites for hours.) Back-office systems? (A work-order system with an API.)</p>
<p><strong>Metric.</strong> Primary: admin time per job, 25 → 10 minutes. Secondary: first-time fix rate 70% → 78%. Guardrail: zero lost job records; app crash rate under 1%.</p>
<p><strong>Design: offline first.</strong> The app downloads the day's jobs, manuals and asset history in the morning on Wi-Fi. All work happens against a local database. Changes go into an outbox queue and sync when signal returns, with conflict rules (server wins for job assignment, technician wins for notes and photos).</p>
<div class="diagram">
<pre>
 Morning (Wi-Fi):  server ──► jobs + manuals + asset history ──► local DB
 On site (no signal): technician ──► local DB ──► outbox queue (notes, photos, status)
 Signal back:      outbox ──► sync API (idempotent, retries) ──► work-order system
 AI help:          on-device search over cached manuals (works offline)
                   + cloud assistant when online ("why does fault E42 happen?")
</pre>
</div>
<p><strong>Options for AI.</strong> A: cloud assistant only (useless where it matters most). B: offline search over cached manuals plus a cloud assistant when online. C: an on-device model (heavy, battery cost, hard to update). I would pick B. This mirrors my own prototype for a real-estate client: React Native, a Fastify backend and Claude tool calling, with read-only scoped tools and a rule-based offline fallback when the model could not be reached.</p>
<p><strong>Thin slice.</strong> One region, 100 technicians, digital job sheet plus photos plus offline manual search. AI assistant only online.</p>
<p><strong>Risks.</strong> Sync conflicts and duplicates (idempotency keys per change). Storage on old phones (limit cached manuals to the day's asset types). Adoption by experienced technicians (they help design the job sheet; fewer fields than paper). Battery (no background polling; sync on connectivity change).</p>
<p><strong>Rollout.</strong> Ride-alongs with technicians before building. Pilot one region for 4 weeks. Track sync failures and admin time weekly. This is where field experience counts: in my rollouts and UAT for workplace apps used by over 70,000 people in 5 countries, the issues were device and network conditions, not features. See <a href="#/topic/off-sw">Offline</a> for patterns.</p>

<h3>Case 7 — A vague exec says "make us AI-first"</h3>
<p><strong>Prompt (often role-play):</strong> "I am the COO of an insurance company. The board wants us to be AI-first. What should we do?"</p>
<p><strong>Do not</strong> answer with a list of AI features. The exec has a pressure (the board), not a problem. Your job is to find two or three problems worth solving and pick one to prove value fast.</p>
<p><strong>Discovery questions.</strong> "What would the board need to see in six months to feel this is working?" "Which parts of the business are slowest or most expensive?" "Where do customers complain most?" "Where do you have lots of documents or repetitive decisions?" "What has been tried already?"</p>
<p><strong>Structure the answer as a portfolio.</strong></p>
<table>
  <thead><tr><th>Candidate</th><th>Value</th><th>Feasibility</th><th>Risk</th><th>Pick?</th></tr></thead>
  <tbody>
    <tr><td>Claims document checks (extract and pre-check)</td><td>High: claims take 11 days</td><td>High: documents exist, clear rules</td><td>Medium</td><td>Yes — first</td></tr>
    <tr><td>Agent copilot for policy questions</td><td>Medium</td><td>High</td><td>Low</td><td>Yes — second</td></tr>
    <tr><td>Automated underwriting decisions</td><td>High</td><td>Low: data and regulation</td><td>High</td><td>Not yet</td></tr>
    <tr><td>Marketing content generation</td><td>Low</td><td>High</td><td>Low (brand)</td><td>Quick win only</td></tr>
  </tbody>
</table>
<p><strong>Proposal.</strong> "Let us pick claims document checks. One claims type, one team, 8 weeks. Target: cut average claim time from 11 to 8 days, with no increase in errors. In parallel, set up the basics every AI project will need: approved model providers, a data access process, an eval practice. In six months you show the board one measured result and a pipeline of the next two."</p>
<p><strong>What earns points.</strong> Turning a slogan into a ranked list with criteria, choosing one, giving a date and a number, and also building the shared foundations. What loses points: promising a company-wide transformation or saying yes to everything.</p>

<h3>Case 8 — A customer whose pilot is failing</h3>
<p><strong>Prompt (role-play):</strong> "You took over a pilot six weeks ago. Usage is low, the champion is frustrated, and renewal is in two months. What do you do?"</p>
<p><strong>Step 1: Get facts before fixing.</strong> Look at the usage data: who logs in, how often, where they drop off. Read the original scope and success criteria. Talk to five real users, not only the champion. Ask: "What did you expect it to do? When did you stop using it?"</p>
<p><strong>Step 2: Find the type of failure.</strong></p>
<table>
  <thead><tr><th>Symptom</th><th>Likely cause</th><th>Fix</th></tr></thead>
  <tbody>
    <tr><td>Users tried it once and stopped</td><td>Bad first answers or slow</td><td>Fix quality on the top 20 questions; measure with evals</td></tr>
    <tr><td>Users never started</td><td>Not in their workflow; no training</td><td>Move into their tool; short training; champions</td></tr>
    <tr><td>Managers like it, users do not</td><td>Solves the manager's problem, not the user's</td><td>Re-run discovery with users; adjust scope</td></tr>
    <tr><td>No agreed success metric</td><td>Scope was never written down</td><td>Agree a metric now, even late</td></tr>
    <tr><td>Blocked on access or data</td><td>Dependencies not owned</td><td>Escalate with dates; make the blocker visible</td></tr>
  </tbody>
</table>
<p><strong>Step 3: Reset with the champion.</strong> Be honest. "Here is what the data shows. Here is what I think went wrong. Here is a four-week recovery plan with a number we can both track." Narrow the scope if needed. A smaller pilot that works is better than a big one that does not.</p>
<p><strong>Step 4: Weekly visible progress.</strong> Short written updates with the metric, what changed, and what is blocked. Invite the economic buyer to a demo in week three with real numbers.</p>
<p><strong>Step 5: Decide honestly.</strong> If it still does not work, say so and recommend stopping or changing direction. Trust lost by hiding failure costs more than one pilot.</p>

<h3>Case 9 (bonus) — Databricks-style data platform scenario</h3>
<p><strong>Prompt:</strong> "A retailer's nightly sales pipeline finishes at 11 am, so morning reports are wrong. The data science team does not trust the numbers."</p>
<p><strong>Clarify.</strong> What runs overnight? How long does each step take? What changed recently? Who uses the morning report and at what time? What does "do not trust" mean: late, missing rows, duplicates?</p>
<p><strong>Metric.</strong> Pipeline completes by 6 am on 95% of days; data quality checks pass on key tables; report users confirm numbers match the till system within 0.5%.</p>
<p><strong>Approach.</strong> Profile the pipeline to find the slowest steps. Move from full reloads to incremental loads. Add data quality checks with alerts (row counts, nulls, duplicates, totals vs source). Publish a "data freshness" badge on the report so users know when it is safe to read. Thin slice: the one sales table the morning report depends on. See <a href="#/topic/fde-data-pipelines">Data Pipelines</a> and <a href="#/topic/fde-sql">SQL</a>.</p>

<h3>Role-play script — difficult stakeholder (security lead)</h3>
<pre><code class="language-markdown">SECURITY LEAD: I'm not approving any tool that sends our customer data to an
               outside AI company. Full stop.

FDE (acknowledge): That makes sense. You're responsible if that data leaks, and
                   I'd rather design this with you than around you.
FDE (specifics):   Can I ask which part worries you most — the data leaving your
                   network, the provider keeping it, or who can see it inside?
SECURITY LEAD:     All of it. But mostly retention and training on our data.
FDE (restate):     So the key concerns are retention and training. Data location
                   matters too.
FDE (options):     Three options we could look at together:
                   1. Provider's enterprise terms: no training, zero retention,
                      in-region processing — I can send the documents today.
                   2. Mask customer identifiers before anything leaves, so the
                      model sees only the policy question.
                   3. A model hosted inside your own cloud account — slower to set
                      up, but data never leaves.
FDE (trade-off):   Option 3 adds about four weeks. Options 1 and 2 together keep us
                   on the current date.
FDE (next step):   Could I send a one-page data-flow diagram for each option by
                   Thursday, and we pick one in a 30-minute call on Friday?</code></pre>

<h3>Role-play script — champion demanding an impossible deadline</h3>
<pre><code class="language-markdown">CHAMPION: My VP is presenting this to the board in two weeks. I need it live for
          all 2,000 users by then.

FDE (acknowledge): Two weeks with the board is a big moment — let's make sure you
                   walk in with something solid.
FDE (specifics):   What does the VP need to show? A live system for everyone, or
                   proof that it works?
CHAMPION:          Honestly, proof it works and that people use it.
FDE (options):     Then here are two paths:
                   A. Go live to all 2,000 in two weeks. Security review alone is
                      three weeks, so we'd skip it — I can't recommend that.
                   B. Live with 50 users in one team in two weeks, inside the
                      approved sandbox. The VP shows real usage numbers and quotes
                      from those 50, and a dated plan to reach 2,000.
FDE (recommend):   B gives the VP a true story with real numbers. A risks a public
                   failure.
FDE (next step):   If B works for you, I'll write a one-page plan today, and draft
                   two slides for the VP with the metrics we'll report.</code></pre>
<p>Notice the pattern in both scripts: <strong>acknowledge, ask for specifics, restate, give real options with trade-offs, recommend one, agree a written next step</strong>. You hold the line on security without saying "no" as your first word.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. The interviewer refuses to answer questions</h3>
<p>Some interviewers say "you decide" to every question. That is a test of comfort with ambiguity. State a reasonable assumption, write it on the board as (A), and explain how the design would change if it were wrong. "I will assume 30,000 chats a day. If it is ten times that, I would add caching and a smaller routing model."</p>

<h3>2. The interviewer changes the problem halfway</h3>
<p>"Now assume the data cannot leave their data centre." This is deliberate. Do not restart. Say which parts of your design change (model hosting, latency, cost) and which stay the same (scope, metric, rollout).</p>

<h3>3. The prompt has no AI angle</h3>
<p>Sometimes the best answer is not AI. A dashboard, a form, a rule or a data fix may solve the problem. Saying "I would not use an LLM for this part, a validation rule is cheaper and more reliable" is a strong signal.</p>

<h3>4. You run out of time</h3>
<p>If you are at minute 35 and still designing, jump to a summary: "In the interest of time, the risks are X and Y, and the rollout is shadow, pilot, expand." A complete thin answer beats a deep half answer.</p>

<h3>5. Remote round with no whiteboard</h3>
<p>Use a shared doc with headings (Facts, Metric, Constraints, Options, Slice, Risks, Rollout). Type short bullets. Draw simple text diagrams with arrows. Ask early whether they prefer you to type or talk.</p>

<h3>6. The role-play customer becomes hostile</h3>
<p>Stay calm and slow down. Lower your voice, acknowledge feelings, ask for specifics. Do not defend yourself or blame anyone. Hostility in role-play is there to see whether you can stay useful.</p>

<h3>7. The domain is unfamiliar</h3>
<p>You do not need to know insurance or shipping. Say so and ask: "I have not worked in insurance. Can you tell me what a claims adjuster does all day?" Curiosity scores well. Faking knowledge scores badly.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Architecture first</h3>
<p>Drawing embeddings and vector stores in minute two. You anchor on a solution before you know the problem. Clarify first.</p>

<h3>Anti-pattern 2 — Question flood</h3>
<p>Asking 25 questions in a row with no summary. It feels like stalling. Ask in groups, summarise, and move on.</p>

<h3>Anti-pattern 3 — No number</h3>
<p>"It will make support better." Without a baseline and a target, nobody can say whether you succeeded. Always name one metric and one guardrail.</p>

<h3>Anti-pattern 4 — Boiling the ocean</h3>
<p>Phase 1 covers all users, all languages and write actions. It will never ship. Cut to one group and one workflow.</p>

<h3>Anti-pattern 5 — Ignoring security and access</h3>
<p>Never mentioning PII, permissions or data residency in a bank, hospital or law firm case. For FDE roles this alone can fail the round.</p>

<h3>Anti-pattern 6 — Saying yes to everything in role-play</h3>
<p>Agreeing to the impossible deadline or the risky shortcut to keep the customer happy. Interviewers want to see you protect quality and security while staying helpful.</p>

<h3>Anti-pattern 7 — One option only</h3>
<p>Presenting your idea as the only possibility. Without alternatives the interviewer cannot see your judgement.</p>

<h3>Anti-pattern 8 — Ending at "deploy"</h3>
<p>No pilot, no measurement, no handover. FDE roles care about what happens after the code ships.</p>

<h3>Anti-pattern 9 — Monologue</h3>
<p>Talking for 15 minutes without checking in. You miss hints and the interviewer loses interest. Check in every few minutes.</p>

<h3>Anti-pattern 10 — Buzzword answers</h3>
<p>"We will use agentic RAG with fine-tuning and a knowledge graph." Each word needs a reason. If you cannot explain why the simpler option fails, use the simpler option.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. How do you approach a case or decomposition question?</div>
  <div class="qa-answer">
    <p>I restate the problem, say my plan, and then follow the same steps. Clarify the goal, users, today's process and volume. Agree a success metric with a baseline, target and guardrail. List constraints: data, security, systems, timeline. Compare two or three options and pick one. Define a thin slice I could ship in a few weeks. Name risks with mitigations. Finish with rollout and measurement. I write each step on the board and check in with the interviewer every few minutes.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. How many clarifying questions should you ask?</div>
  <div class="qa-answer">
    <p>Usually five to eight, grouped by area: goal, users, process, data, security, decision makers. Then I summarise what I heard. If the interviewer will not answer, I make a clear assumption, mark it on the board, and say how the design would change if it were wrong. Too few questions looks careless; too many looks like stalling.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. How do you choose a success metric for an AI project?</div>
  <div class="qa-answer">
    <p>I start from the number the customer already tracks, such as handle time, processing days or churn. I get the baseline, set a realistic target with a date, and add a guardrail like accuracy or CSAT that must not get worse. For AI I also add a quality metric on a labelled test set, and leading indicators like draft acceptance rate that move in the first week.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. What is a "thin slice" and why do you push for one?</div>
  <div class="qa-answer">
    <p>The smallest version that delivers real value to real users: one user group, one workflow, usually read-only, with a person approving the output. It can go live in weeks, passes security review faster, and gives us real data on quality and adoption. That data is worth more than months of planning, and it builds the trust needed to expand.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. A law firm wants document Q&amp;A but has strict access rules. What is the key design decision?</div>
  <div class="qa-answer">
    <p>Enforce permissions at retrieval time. Each chunk carries the access list from its source document. When a user asks a question, I get their groups from the identity provider and filter the search before anything reaches the model. Filtering the answer afterwards is too late, because restricted facts may already be in it. I would also re-sync permissions on change, deny by default if sync fails, and red-team the access rules before any pilot.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. How do you handle PII in a case like a hospital scheduling assistant?</div>
  <div class="qa-answer">
    <p>Data minimisation first: the model sees only what the task needs, such as appointment slots and department, never clinical notes. Strong identity checks before any action. Write actions need explicit confirmation from the patient. PII is masked in logs with retention limits. Data stays in the approved region under the right agreements. And any message that sounds urgent stops the flow and routes to a human.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. How do you estimate in a case round?</div>
  <div class="qa-answer">
    <p>Out loud, with round numbers. For example: 400 agents times 75 chats a day is about 30,000 chats. Saving two minutes each is about 1,000 agent-hours a day. That tells us the value is large. Then I do the same for cost: requests per day times tokens per request, to show that cost per request must be tracked. I say "roughly" and focus on the order of magnitude, not exact figures.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. An executive says "make us AI-first". How do you respond?</div>
  <div class="qa-answer">
    <p>I treat it as pressure, not a problem. I ask what the board needs to see in six months, which processes are slow or costly, and where customers complain. Then I list candidate projects and score them on value, feasibility and risk. I pick one to deliver a measured result in about eight weeks, plus shared foundations like approved providers, data access and evals. The exec gets one real result and a pipeline, not a vague transformation.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. You take over a failing pilot. What are your first steps?</div>
  <div class="qa-answer">
    <p>Facts before fixes. I read the original scope and metric, look at usage data, and talk to real users, not only the champion. I work out which kind of failure it is: poor quality, not in the workflow, wrong problem, no agreed metric, or blocked access. Then I reset with the champion honestly, with a short recovery plan and a number to track. Weekly written updates follow. If it still fails, I recommend stopping or changing course rather than hiding it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. In a role-play, the customer demands something insecure. What do you do?</div>
  <div class="qa-answer">
    <p>I acknowledge the goal behind the request, then say no to the method and offer safe options that reach the same goal. For example, instead of a shared admin account, scoped service accounts and SSO. I explain the risk in plain words and give the trade-off in time or cost. I end with a written next step. I have done this kind of triage for real: I split a 22-ticket security audit into frontend and backend fixes so each team knew exactly what to fix.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How do you design for a field app with poor connectivity?</div>
  <div class="qa-answer">
    <p>Offline first. Download the day's jobs and reference data on Wi-Fi, work against a local database, queue changes in an outbox, and sync with idempotent retries when signal returns. Define conflict rules up front. Any AI help that must work offline uses cached content; cloud AI is a bonus when online. I built a similar pattern in a real-estate prototype: React Native with Claude tool calling and a rule-based fallback when the model was not reachable.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you show trade-offs between options?</div>
  <div class="qa-answer">
    <p>A small table with value, risk, time to live and cost for each option. Then a clear choice with the reason, and the path from the chosen option to the more ambitious one. For example: start with cited search for agents, design it so drafted replies are a small next step, and keep a customer-facing bot for later once we have accuracy numbers.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. What are the most common ways candidates fail this round?</div>
  <div class="qa-answer">
    <p>Designing before asking questions; no measurable metric; ignoring security and access in regulated cases; a phase 1 that is far too large; only one option; ending at "deploy" with no pilot or measurement; and talking for fifteen minutes without checking in. In role-plays, the common failure is saying yes to everything to keep the customer happy.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q14. How do you measure whether a churn-reduction project worked?</div>
  <div class="qa-answer">
    <p>Churn moves slowly and for many reasons, so a simple before-and-after is weak. I would use a holdout: some at-risk accounts follow the usual process and some get the new alerts, and we compare. I would also track leading indicators that move in weeks, like how quickly CSMs contact at-risk accounts and whether usage recovers. I would be clear that the final answer takes about a quarter.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Restates the problem and asks grouped questions before designing.</li>
    <li>Names one metric with baseline, target and guardrail.</li>
    <li>Raises data, security and access constraints without being asked.</li>
    <li>Compares options and explains the choice.</li>
    <li>Proposes a thin slice and an explicit out-of-scope list.</li>
    <li>Plans shadow mode, pilot, go/stop criteria and handover.</li>
    <li>Stays calm and helpful in role-play while protecting scope and security.</li>
  </ul>
</div>
` },

  ]
});
