window.PREP_SITE.registerTopic({
  id: "fde-skills-map",
  module: "fde",
  title: "FDE Skills Map (Market 2026)",
  estimatedReadTime: "15 min",
  tags: ["fde","forward-deployed-engineer","skills","market","roadmap","python","sql","llm","rag","evals","career"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A Forward Deployed Engineer is a <strong>software engineer who works directly with customers</strong>. I sit with their team, find the real problem, build the solution on our platform, and get it running in their environment. Then I take what I learned back to our product team.</p>
  <p class="interview-say-why"><span>Why it matters</span> Most AI and data products only create value once they are wired into a customer's own systems, data and workflows. FDEs do that last mile.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the role in short. I can walk you through how I'd run the first two weeks with a new customer, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>FDE = customer-facing engineer + full-stack builder + AI integrator.</strong> The market asks for Python first (≈61% of postings), customer discovery in every top JD, then LLM apps, APIs, cloud, SQL, data pipelines, RAG and evals.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Top 5 by demand:</strong> Python (61%), customer-facing / discovery (every top JD), LLM application development (40%), APIs and integrations (35%), AWS (31%).</li>
    <li><strong>Next tier:</strong> automation (30%), data pipelines (25%), Azure (25%), TypeScript (24%), Java (20%), RAG (15%), SQL (core in most guides), enterprise SSO/IAM (9.5%).</li>
    <li><strong>AI layer is mostly tool-agnostic:</strong> few JDs demand LangChain or a vector DB by name. They want you to ship LLM features that work: agents with tools, RAG, and evals that prove quality.</li>
    <li><strong>Experience bands:</strong> OpenAI 5+ yrs, Anthropic 4+, Databricks 7+, Palantir 1–4. Most roles are mid/senior.</li>
    <li><strong>Travel:</strong> 25–50% in about half of top JDs. On-site work with the customer is normal.</li>
    <li><strong>India:</strong> about 11% of postings. Bangalore leads; Pune has Persistent, Emergys and Google Cloud GenAI FDE openings.</li>
    <li><strong>Your strengths:</strong> customer work, full-stack delivery, TypeScript, APIs, enterprise SSO. <strong>Your gaps:</strong> Python, SQL, RAG, evals, data pipelines, Azure, Kubernetes.</li>
  </ul>
  <h4>Trap to avoid</h4>
  <div class="revision-trap">Don't pitch yourself as "a frontend dev who used an LLM API". FDE interviewers look for <strong>problem ownership with a customer</strong>: discovery, trade-offs, getting it live, and measuring the result. Lead with that, then show the tech.</div>
  <h4>Say it like this</h4>
  <div class="revision-say">"I've spent five years shipping production apps end to end, often working directly with operations teams and clients. FDE is the same loop with more customer depth and an AI layer on top."</div>
  <div class="revision-say">"Before I build anything, I want to know the customer's success metric, who owns the data, and what their security team will need to sign off."</div>
  <div class="revision-say">"For any LLM feature, I set up a small eval set first, so I can prove a change made things better and didn't quietly break something."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "skills-ranked", title: "📊 Skills Ranked by Market Demand", collapsible: true, html: `
<p>Based on analyses of about 1,000–1,270 FDE postings (H1 2026) plus a close read of ~12 job descriptions from OpenAI, Anthropic, Databricks, Palantir, Scale AI and others. Treat the percentages as direction, not exact numbers.</p>
<table>
  <thead><tr><th>#</th><th>Skill</th><th>Market signal</th><th>You today</th><th>Study here</th></tr></thead>
  <tbody>
    <tr><td>1</td><td><strong>Python</strong></td><td>61% of postings; ~10 of 12 top JDs</td><td>❌ Weak — biggest gap</td><td><a href="#/topic/fde-python">Python for FDEs</a> · <a href="#/topic/fde-fastapi">FastAPI</a></td></tr>
    <tr><td>2</td><td><strong>Customer-facing work</strong> (discovery, stakeholders, ambiguity)</td><td>Every top JD; 44–70%+</td><td>✅ Strong</td><td><a href="#/topic/fde-role">The FDE Role &amp; Discovery</a></td></tr>
    <tr><td>3</td><td><strong>LLM application development</strong></td><td>40%; ~7 of 12</td><td>⚠️ Medium</td><td><a href="#/topic/ai-llm-integration">LLM Integrations</a> · <a href="#/topic/ai-prompts">Prompt Engineering</a></td></tr>
    <tr><td>4</td><td><strong>TypeScript / JavaScript</strong></td><td>24% TS; ~8 of 12</td><td>✅ Strong</td><td><a href="#/topic/ts-type-system">TypeScript</a></td></tr>
    <tr><td>5</td><td><strong>APIs &amp; integrations</strong></td><td>35%</td><td>✅ Strong</td><td><a href="#/topic/fde-integrations">Enterprise Integrations</a> · <a href="#/topic/api-rest">REST</a></td></tr>
    <tr><td>6</td><td><strong>AWS</strong></td><td>31%</td><td>⚠️ Medium</td><td><a href="#/topic/cloud-aws-foundations">AWS Foundations</a></td></tr>
    <tr><td>7</td><td><strong>Automation</strong></td><td>30%</td><td>⚠️ Medium</td><td><a href="#/topic/fde-automation">Workflow Automation</a></td></tr>
    <tr><td>8</td><td><strong>Data pipelines</strong></td><td>25%</td><td>❌ Weak</td><td><a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a></td></tr>
    <tr><td>9</td><td><strong>Azure</strong></td><td>25%</td><td>❌ None</td><td><a href="#/topic/fde-azure">Azure for FDEs</a></td></tr>
    <tr><td>10</td><td><strong>SQL</strong></td><td>5–20% tier; core in most guides</td><td>⚠️ Weak–medium</td><td><a href="#/topic/fde-sql">SQL for FDEs</a></td></tr>
    <tr><td>11</td><td><strong>Agents &amp; tool use (incl. MCP)</strong></td><td>~5 of 12; 50% of AI-engineer JDs</td><td>⚠️ Medium</td><td><a href="#/topic/ai-agents-tools">Agents, Tool Use &amp; MCP</a></td></tr>
    <tr><td>12</td><td><strong>Evals &amp; guardrails</strong></td><td>56% of AI-engineer JDs; OpenAI has an evals round</td><td>❌ Weak</td><td><a href="#/topic/ai-evals">LLM Evals &amp; Guardrails</a></td></tr>
    <tr><td>13</td><td><strong>RAG</strong></td><td>15%</td><td>❌ None</td><td><a href="#/topic/ai-rag">RAG</a> · <a href="#/topic/ai-vector-search">Vector Search</a></td></tr>
    <tr><td>14</td><td><strong>Java</strong></td><td>20%</td><td>❌ Weak</td><td><a href="#/topic/fde-java">Java Essentials</a></td></tr>
    <tr><td>15</td><td><strong>Docker / Kubernetes, CI/CD</strong></td><td>Core in one source</td><td>⚠️ Docker + CI yes, K8s no</td><td><a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a> · <a href="#/topic/cloud-cicd">CI/CD</a></td></tr>
    <tr><td>—</td><td><strong>Enterprise identity (SSO, IAM, SAML)</strong></td><td>9.5%</td><td>✅ Strong (Keycloak OIDC/PKCE)</td><td><a href="#/topic/fde-integrations">Integrations &amp; SSO</a> · <a href="#/topic/api-auth-rbac">AuthN/AuthZ</a></td></tr>
    <tr><td>—</td><td><strong>Full-stack delivery</strong></td><td>~6 of 12</td><td>✅ Strong</td><td><a href="#/topic/fde-deployment-playbook">Deployment Playbook</a></td></tr>
    <tr><td>—</td><td><strong>Travel 25–50%</strong></td><td>6 of 12 explicit</td><td>Open to travel</td><td>—</td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "optional-skills", title: "➕ Optional & Bonus Skills", collapsible: true, html: `
<p>These show up less often, but they decide offers at specific companies. Learn them after the core list, or earlier if a job description you are targeting asks for them.</p>
<table>
  <thead><tr><th>Skill</th><th>Where it shows up</th><th>Study here</th></tr></thead>
  <tbody>
    <tr><td><strong>Case &amp; decomposition interviews</strong></td><td>Palantir, OpenAI, Anthropic, Databricks interview loops</td><td><a href="#/topic/fde-case-interviews">Case Interviews</a></td></tr>
    <tr><td><strong>Communication, demos, technical writing</strong></td><td>Every FDE role; scored in role-play rounds</td><td><a href="#/topic/fde-communication">Communication &amp; Demos</a></td></tr>
    <tr><td><strong>Security, privacy &amp; compliance</strong></td><td>Enterprise and regulated customers (banks, health, government)</td><td><a href="#/topic/fde-security-compliance">Security &amp; Compliance</a></td></tr>
    <tr><td><strong>Google Cloud (Vertex AI, BigQuery)</strong></td><td>Google Cloud GenAI FDE (Pune/Mumbai/Bangalore), GCP-first customers</td><td><a href="#/topic/fde-gcp">GCP for FDEs</a></td></tr>
    <tr><td><strong>Terraform / Infrastructure as Code</strong></td><td>Deploying into customer cloud accounts</td><td><a href="#/topic/fde-terraform">Terraform</a></td></tr>
    <tr><td><strong>Warehouses, lakehouses &amp; Spark</strong></td><td>Databricks, Snowflake-heavy customers, data-platform FDEs</td><td><a href="#/topic/fde-warehouses">Warehouses &amp; Spark</a></td></tr>
    <tr><td><strong>LLM frameworks</strong> (LangChain, LlamaIndex, LangGraph)</td><td>Some startups and consultancies name them</td><td><a href="#/topic/fde-llm-frameworks">LLM Frameworks</a></td></tr>
    <tr><td><strong>ML &amp; fine-tuning fundamentals</strong></td><td>Scale AI, Databricks, model-customisation work</td><td><a href="#/topic/fde-ml-fundamentals">ML &amp; Fine-Tuning</a></td></tr>
    <tr><td><strong>Voice / realtime AI</strong></td><td>Contact-centre and voice-agent companies</td><td><a href="#/topic/ai-realtime-voice">Realtime API</a> · <a href="#/topic/ai-livekit">LiveKit</a></td></tr>
    <tr><td><strong>Computer vision</strong></td><td>Industrial, retail and robotics customers</td><td><a href="#/topic/ai-computer-vision">Computer Vision</a></td></tr>
  </tbody>
</table>
` },

// ─────────────────────────────────────────────────────────────
{ id: "section-guide", title: "🧭 How the FDE Section Is Organised", collapsible: true, html: `
<p>Everything you need for FDE roles lives in this section of the sidebar. Work top to bottom.</p>
<h3>1. Start Here</h3>
<ul>
  <li><a href="#/topic/fde-role">The FDE Role &amp; Customer Discovery</a></li>
  <li><a href="#/topic/fde-case-interviews">FDE Case &amp; Decomposition Interviews</a></li>
  <li><a href="#/topic/fde-communication">Communication, Demos &amp; Technical Writing</a></li>
  <li><a href="#/topic/fde-security-compliance">Security, Privacy &amp; Compliance</a></li>
  <li><a href="#/topic/fde-deployment-playbook">Customer Deployment Playbook</a></li>
</ul>
<h3>2. Languages &amp; APIs</h3>
<ul>
  <li><a href="#/topic/fde-python">Python for FDEs</a> → <a href="#/topic/fde-fastapi">FastAPI &amp; Pydantic</a></li>
  <li><a href="#/topic/fde-java">Java Essentials</a></li>
  <li><a href="#/topic/fde-integrations">Enterprise Integrations &amp; SSO</a> · <a href="#/topic/fde-automation">Workflow Automation</a></li>
</ul>
<h3>3. Data</h3>
<ul>
  <li><a href="#/topic/fde-sql">SQL for FDEs</a> → <a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a> → <a href="#/topic/fde-warehouses">Warehouses &amp; Spark</a></li>
</ul>
<h3>4. AI / LLM Engineering</h3>
<ul>
  <li><a href="#/topic/ai-prompts">Prompt Engineering</a> → <a href="#/topic/ai-llm-integration">LLM Integrations</a> → <a href="#/topic/ai-agents-tools">Agents, Tool Use &amp; MCP</a></li>
  <li><a href="#/topic/ai-vector-search">Embeddings &amp; Vector Search</a> → <a href="#/topic/ai-rag">RAG</a> → <a href="#/topic/ai-evals">Evals &amp; Guardrails</a></li>
  <li><a href="#/topic/fde-llm-frameworks">LLM Frameworks</a> · <a href="#/topic/fde-ml-fundamentals">ML &amp; Fine-Tuning</a> · <a href="#/topic/ai-conversational">Conversational AI</a></li>
</ul>
<h3>5. Cloud &amp; Infra</h3>
<ul>
  <li><a href="#/topic/cloud-aws-foundations">AWS Foundations</a> (full AWS &amp; DevOps section below it) · <a href="#/topic/fde-azure">Azure</a> · <a href="#/topic/fde-gcp">GCP</a></li>
  <li><a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a> · <a href="#/topic/fde-terraform">Terraform</a> · <a href="#/topic/cloud-cicd">CI/CD</a></li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "where-you-stand", title: "🎯 Where You Stand", collapsible: true, html: `
<h3>Strong — lead with these</h3>
<ul>
  <li><strong>Customer and ops-team work:</strong> field rollouts, UAT and go-live support for apps used by 70,000+ people in 5 countries; a handover pack for 14 projects.</li>
  <li><strong>Full-stack delivery:</strong> React, React Native, NestJS + PostgreSQL, Docker Compose, GitHub Actions — taken from empty repo to production more than once.</li>
  <li><strong>Enterprise identity:</strong> Keycloak SSO with OIDC + PKCE, secure token storage, single-flight token refresh.</li>
  <li><strong>APIs and third-party SDKs:</strong> Razorpay/UPI, Firebase, OneSignal/FCM, AWS SQS/S3/Secrets Manager.</li>
  <li><strong>A real LLM prototype:</strong> homeowner assistant with Claude tool calling, read-only scoped tools and a rule-based offline fallback.</li>
</ul>
<h3>Gaps — close in this order</h3>
<ol>
  <li><strong>Python</strong> — appears in most postings, and many coding rounds are Python-only. → <a href="#/topic/fde-python">Python for FDEs</a>, then <a href="#/topic/fde-fastapi">FastAPI</a>.</li>
  <li><strong>SQL</strong> — joins, CTEs, window functions; reading an unknown customer schema fast. → <a href="#/topic/fde-sql">SQL for FDEs</a>.</li>
  <li><strong>RAG + evals</strong> — the two AI skills that separate "used an API" from "ships AI that works". → <a href="#/topic/ai-rag">RAG</a>, <a href="#/topic/ai-evals">Evals</a>.</li>
  <li><strong>Data pipelines</strong> — getting customer data in, cleaned and kept fresh. → <a href="#/topic/fde-data-pipelines">Data Pipelines &amp; ETL</a>.</li>
  <li><strong>Azure + Kubernetes</strong> — common in enterprise customers. → <a href="#/topic/fde-azure">Azure</a>, <a href="#/topic/fde-docker-k8s">Docker &amp; Kubernetes</a>.</li>
  <li><strong>Java</strong> — enough to read a Spring Boot backend. → <a href="#/topic/fde-java">Java Essentials</a>.</li>
</ol>
<div class="diagram">
<pre>
   Strong now                      Build next                    Nice to have
 ┌───────────────────┐        ┌────────────────────┐        ┌──────────────────┐
 │ Customer work     │        │ Python + FastAPI   │        │ Azure            │
 │ Full-stack (TS)   │  ───►  │ SQL                │  ───►  │ Kubernetes       │
 │ APIs, SSO         │        │ RAG + Evals        │        │ Java / Spring    │
 │ LLM tool calling  │        │ Data pipelines     │        │                  │
 └───────────────────┘        └────────────────────┘        └──────────────────┘
</pre>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "learning-path", title: "🗓️ 4-Week Learning Path", collapsible: true, html: `
<p>One project covers most of the top 15 skills with real proof: rebuild the homeowner assistant as a Python service and take it all the way to a deployed, evaluated product.</p>
<table>
  <thead><tr><th>Week</th><th>Learn</th><th>Build</th></tr></thead>
  <tbody>
    <tr><td>1–2</td><td><a href="#/topic/fde-python">Python</a> · <a href="#/topic/fde-fastapi">FastAPI</a> · <a href="#/topic/fde-sql">SQL</a></td><td>Rebuild the homeowner API in FastAPI on PostgreSQL. Write real SQL: joins, CTEs, window functions.</td></tr>
    <tr><td>2–3</td><td><a href="#/topic/ai-rag">RAG</a> · <a href="#/topic/ai-vector-search">Vector Search</a> · <a href="#/topic/ai-evals">Evals</a> · <a href="#/topic/fde-data-pipelines">Pipelines</a></td><td>Ingest the client's documents (chunk + embed), add retrieval to the assistant, and build a 30–50 question golden set graded by an LLM judge.</td></tr>
    <tr><td>3</td><td><a href="#/topic/ai-agents-tools">Agents &amp; MCP</a> · <a href="#/topic/fde-automation">Automation</a> · <a href="#/topic/fde-integrations">Integrations</a></td><td>Expose the assistant's tools as an MCP server; add a multi-step agent flow with a human approval step.</td></tr>
    <tr><td>4</td><td><a href="#/topic/fde-docker-k8s">Docker &amp; K8s</a> · <a href="#/topic/fde-azure">Azure</a> · <a href="#/topic/cloud-cicd">CI/CD</a> · <a href="#/topic/fde-deployment-playbook">Playbook</a></td><td>Containerise, deploy to one cloud with CI/CD, and write a one-page case study: problem → discovery → build → result.</td></tr>
  </tbody>
</table>
<p>Every day, spend 20 minutes on <a href="#/topic/fde-role">discovery and customer scenarios</a>. Practise them out loud — the customer role-play round is where most candidates lose marks.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "market", title: "🌍 Market Facts & Who Is Hiring", collapsible: true, html: `
<h3>Who hires FDEs</h3>
<ul>
  <li><strong>Biggest volume:</strong> Accenture (≈94 openings, mostly ServiceNow-heavy), OpenAI, Palantir, Salesforce, Databricks, BCG, Mistral, Scale AI, Adobe, Cohere.</li>
  <li><strong>India:</strong> Atlassian, Google (Cloud GenAI FDE — Mumbai/Pune/Bangalore), CrewAI, Level AI (remote India, 3+ yrs), NTT DATA, Persistent and Emergys (Pune).</li>
</ul>
<h3>What the interview loop usually looks like</h3>
<ul>
  <li><strong>Coding</strong> — practical, often Python: parse data, call an API, transform records.</li>
  <li><strong>Decomposition / case round</strong> — "A customer wants X. How do you scope and build it?"</li>
  <li><strong>Customer role-play</strong> — a vague or difficult stakeholder; they score your questions and how you handle pushback.</li>
  <li><strong>AI depth</strong> (AI companies) — RAG design, agents, evals; OpenAI includes an evals-focused round.</li>
  <li><strong>Behavioral</strong> — ownership, ambiguity, conflict. Prepare with <a href="#/topic/beh-star">STAR</a> and your <a href="#/topic/beh-stories">story bank</a>.</li>
</ul>
<h3>Watch out for</h3>
<ul>
  <li>Many "FDE" titles at consultancies are really platform specialist roles (e.g. ServiceNow ITOM, 7+ yrs). Read the core skills before applying.</li>
  <li>Experience asks are high (4–7+ yrs at frontier labs), but Palantir and startups hire from 1–4 yrs.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. Why do you want to move from frontend/mobile into an FDE role?</div>
  <div class="qa-answer"><p>Keep it about the work you already enjoy: "The parts of my job I liked most were the customer-facing ones — rolling apps out to operations teams, fixing what they actually hit, and seeing usage go up. FDE puts that at the centre, and adds AI, which is where most of the new product value is being created."</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. How is an FDE different from a solutions engineer or a consultant?</div>
  <div class="qa-answer"><p>A solutions engineer mostly helps sell: demos, proofs of concept, technical answers. A consultant advises and configures. An FDE writes production code that runs in the customer's environment, owns the outcome after the deal, and feeds product gaps back to core engineering.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. Python is your weaker language. How do you handle that?</div>
  <div class="qa-answer"><p>Be honest and show a plan with proof: "My production work is in TypeScript, so I've been rebuilding a real API of mine in Python with FastAPI and PostgreSQL. The concepts carry over — HTTP, async, typing, testing — so I'm mostly learning idioms and libraries, not engineering."</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. Which skills matter most for an FDE, in your view?</div>
  <div class="qa-answer"><p>First, discovery: finding the real problem and the success metric. Second, shipping fast in someone else's environment: Python, APIs, SQL, cloud. Third, for AI products, proving quality with evals. Finally, communication — writing a clear scope, saying no, and keeping stakeholders in the loop.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q5. Tell me about a time you worked directly with end users or a client.</div>
  <div class="qa-answer"><p>Pick a real story and use <a href="#/topic/beh-star">STAR</a>: for example, field rollouts and UAT for the workplace apps, or the solo prototype for a real-estate client where you scoped the problem with them and chose read-only tools for safety. End with the measurable result.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q6. A customer wants "an AI assistant over all our documents". What do you do first?</div>
  <div class="qa-answer"><p>Ask before building: who will use it and for which top 5 tasks; what "good" looks like and how we'll measure it; where the documents live, who owns them and how sensitive they are; and what access rules must hold. Then propose a small pilot on one document set with a golden question set — see <a href="#/topic/ai-rag">RAG</a> and <a href="#/topic/ai-evals">Evals</a>.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q7. How do you prove an LLM feature is good enough to go live?</div>
  <div class="qa-answer"><p>A versioned golden set of real questions with expected outcomes, graded by code checks first and a calibrated LLM judge second, with a pass bar agreed with the customer up front. Run it on every prompt or model change, and add production failures back into the set.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q8. What does a customer's security team usually need before go-live?</div>
  <div class="qa-answer"><p>SSO and role mapping, where data is stored and processed (residency), how PII is handled and logged, encryption in transit and at rest, access for our engineers, audit logs, and often a security questionnaire or SOC 2 report. See the <a href="#/topic/fde-deployment-playbook">Deployment Playbook</a>.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q9. How would you spend your first two weeks with a new customer?</div>
  <div class="qa-answer"><p>Week 1: discovery calls, map stakeholders and systems, get access, agree the success metric and a one-page scope. Week 2: a thin end-to-end slice on their real data, shown to users early, plus a list of risks and decisions needed. See <a href="#/topic/fde-role">The FDE Role</a>.</p></div>
</div>
<div class="qa-block">
  <div class="qa-question">Q10. How do you feed what you learn back to the product team?</div>
  <div class="qa-answer"><p>Write it down as patterns, not one-off requests: "three customers built the same connector" or "every pilot needed this permission model". Bring evidence (time spent, deals blocked) and a suggested product change, so the core team can build it once for everyone.</p></div>
</div>
` },

  ]
});
