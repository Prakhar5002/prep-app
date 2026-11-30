window.PREP_SITE.registerTopic({
  id: "fde-communication",
  module: "fde",
  title: "Communication, Demos & Technical Writing",
  estimatedReadTime: "50 min",
  tags: ["fde","communication","technical-writing","design-doc","status-update","executive-summary","incident","runbook","demo","async","stakeholders","trade-offs"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">For an FDE, <strong>writing and demos are part of the deliverable</strong>. A scope doc gets agreement, a status update keeps trust, an executive summary gets a decision, an incident write-up keeps the customer, a runbook lets the customer run the system after I leave, and a demo proves value on their data.</p>
  <p class="interview-say-why"><span>Why it matters</span> Most FDE work happens with people who are busy, not technical, and often in another time zone. If they cannot understand what you did, what you need and what is at risk, the project stalls no matter how good the code is.</p>
  <p class="interview-say-stop"><span>Stop here</span> "My rule is: lead with the answer, then the evidence, then what I need from you. I can show you the templates I use, if that is useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Answer first, short, specific, with one clear ask.</strong> Every document and demo should tell the reader what happened, what it means for them, and what you need from them, in that order.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Bottom line up front (BLUF):</strong> put the conclusion or decision in the first two lines. Details come after.</li>
    <li><strong>One-page scope/design doc:</strong> problem, users, success metric, in/out of scope, design sketch, risks, dependencies, timeline, sign-off.</li>
    <li><strong>Status update:</strong> overall status (green/amber/red), progress against the metric, done, next, blocked (with owner and date), asks.</li>
    <li><strong>Executive summary:</strong> the decision needed, the recommendation, the impact in numbers, the risk, the deadline. Under 200 words.</li>
    <li><strong>Incident write-up:</strong> what happened, who was affected, timeline, root cause, fix, what we change so it does not repeat. Blameless and factual.</li>
    <li><strong>Runbook:</strong> step-by-step for someone else at 3 am: how to check health, common failures and fixes, how to roll back, who to call.</li>
    <li><strong>Demo:</strong> one story on the customer's data, the outcome first, one honest failure case, a recorded backup, and an ask at the end.</li>
    <li><strong>Trade-offs for non-technical people:</strong> options in their terms (time, money, risk, user impact), a recommendation, and let them decide.</li>
    <li><strong>Async across time zones:</strong> self-contained messages with context, a clear question, a deadline, and a default action if no one replies.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Writing in the order things happened instead of the order the reader needs.</strong> A status update that starts with "On Monday we started looking at the indexing..." hides the one line that matters: "We are two days late because IT access is blocked; we need Rahul to approve by Thursday." Fix: write the whole thing, then move the most important sentence to the top.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I write status updates so that someone who reads only the first two lines knows whether we are on track and what I need from them."</div>
  <div class="revision-say">"I have prepared a handover pack for 14 projects: docs, configuration and release steps, so another team could run them without me."</div>
  <div class="revision-say">"I have also written product KT and feature docs, including user guides and FAQs, for product managers. Writing for non-engineers is a skill I practise on purpose."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What this topic covers</h3>
<p>The non-code outputs of an FDE. They fall into three groups:</p>
<ul>
  <li><strong>Documents that create agreement:</strong> scope and design docs, executive summaries, decision records.</li>
  <li><strong>Documents that keep trust:</strong> status updates, incident write-ups, meeting notes.</li>
  <li><strong>Documents that outlive you:</strong> runbooks, handover packs, user guides, FAQs.</li>
</ul>
<p>And one live skill: <strong>demos and presentations</strong>, including explaining trade-offs to people who are not engineers.</p>

<h3>Why it matters more for FDEs than for core engineers</h3>
<table>
  <thead><tr><th>Situation</th><th>Core engineer</th><th>FDE</th></tr></thead>
  <tbody>
    <tr><td>Audience</td><td>Mostly other engineers on the same team</td><td>Customer execs, IT, security, end users, sales, product team</td></tr>
    <tr><td>Shared context</td><td>High: same codebase, same standups</td><td>Low: different company, different words, often different time zone</td></tr>
    <tr><td>Cost of a misunderstanding</td><td>A rework ticket</td><td>A failed pilot, a lost renewal, a security escalation</td></tr>
    <tr><td>Who runs it later</td><td>Your own team</td><td>The customer's team, after you leave</td></tr>
    <tr><td>How work is judged</td><td>Code review, shipped features</td><td>Customer outcome, often judged by someone who never sees the code</td></tr>
  </tbody>
</table>

<h3>How interviews test it</h3>
<ul>
  <li><strong>Directly:</strong> "Explain RAG to a non-technical COO." "Walk me through how you would demo this." "Write a status update for this situation" (sometimes a take-home).</li>
  <li><strong>Indirectly:</strong> in the case round, how clearly you structure your answer and summarise at the end. In role-play, how you explain trade-offs.</li>
  <li><strong>Behavioural:</strong> "Tell me about a time you had to deliver bad news to a customer." "Tell me about documentation you wrote that others relied on." See <a href="#/topic/beh-star">STAR</a> and <a href="#/topic/beh-stories">Story Bank</a>.</li>
</ul>

<h3>The four rules that cover almost everything</h3>
<ol>
  <li><strong>Lead with the answer.</strong> The reader should know the point after two lines.</li>
  <li><strong>Write for one reader.</strong> Pick the most important reader and write for them. Use a separate note for a very different audience.</li>
  <li><strong>Be specific.</strong> Numbers, names, dates. "Slow" means nothing; "p95 latency 4.2 s, target 2 s" means something.</li>
  <li><strong>End with an ask.</strong> Who must do what by when. If nothing is needed, say "No action needed".</li>
</ol>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The inverted pyramid</h3>
<p>Journalists write so that a reader can stop after any paragraph and still have the most important part. Use the same shape for everything you send to a customer.</p>
<div class="diagram">
<pre>
  ┌────────────────────────────────────────────────────┐
  │  1. THE ANSWER / DECISION / STATUS                 │  ← every reader gets this
  │     "On track for Dec 15. Need SSO approval by Thu."│
  └──┬──────────────────────────────────────────────┬──┘
     │  2. WHY / EVIDENCE                           │    ← managers read this far
     │     metric, what changed, key numbers        │
     └──┬────────────────────────────────────────┬──┘
        │  3. DETAILS                            │       ← the doers read this
        │     steps, links, logs, full timeline  │
        └──┬──────────────────────────────────┬──┘
           │  4. BACKGROUND / APPENDIX         │          ← rarely read, kept for record
           └──────────────────────────────────┘
</pre>
</div>

<h3>Match the document to the moment</h3>
<div class="diagram">
<pre>
  ENGAGEMENT TIMELINE
  ───────────────────────────────────────────────────────────────────────►
  discovery     scope        build           go-live        run / handover
     │            │            │                │                 │
  call notes   ONE-PAGE     WEEKLY STATUS    DEMO + EXEC       RUNBOOK
  (same day)   SCOPE DOC    + DEMOS          SUMMARY          HANDOVER PACK
               + sign-off   decision records                  user guide / FAQ
                                   │
                         something breaks ──► INCIDENT WRITE-UP (within 24–72 h)
</pre>
</div>

<h3>Who reads what</h3>
<table>
  <thead><tr><th>Reader</th><th>Wants to know</th><th>Format that works</th><th>Length</th></tr></thead>
  <tbody>
    <tr><td>Executive / economic buyer</td><td>Are we on track? What do you need me to decide? What is the impact?</td><td>Executive summary, 3-line status</td><td>Under 200 words</td></tr>
    <tr><td>Champion</td><td>What can I tell my boss? What is blocked?</td><td>Weekly status, demo, slides they can reuse</td><td>One page</td></tr>
    <tr><td>IT / security</td><td>What data moves where? Who has access? What can go wrong?</td><td>Architecture and data-flow diagram, security notes</td><td>As long as needed, well structured</td></tr>
    <tr><td>End users</td><td>How do I do my job with this?</td><td>Short user guide, FAQ, 2-minute video</td><td>Task-sized pieces</td></tr>
    <tr><td>Customer ops team</td><td>How do I keep it running and fix it?</td><td>Runbook, handover pack</td><td>Step by step</td></tr>
    <tr><td>Your product team</td><td>What is missing? How many customers need it?</td><td>Product feedback entry with evidence</td><td>Half a page</td></tr>
  </tbody>
</table>

<h3>The demo storyline</h3>
<div class="diagram">
<pre>
  1. HOOK        "Today a refund lookup takes 6 minutes. Watch it take 30 seconds."
  2. CONTEXT     who the user is, what they are trying to do (30 s)
  3. HAPPY PATH  one real task on THEIR data, start to finish (3–5 min)
  4. HARD CASE   something tricky that works (shows depth)
  5. HONEST EDGE something it can't do and how it fails safely
  6. NUMBERS     results vs baseline from the pilot / eval set
  7. ASK         "Can we get 15 pilot users set up by Monday?"
</pre>
</div>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Good engineers let the work speak for itself." With customers, work that is not explained is work that did not happen. A two-line weekly update with a number in it does more for a renewal than an extra feature nobody heard about.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. The one-page scope / design doc</h3>
<p>The scope doc is the agreement. The design section explains how you will build it, at a level IT and security can review. Keep it to one page plus an appendix. More on scoping: <a href="#/topic/fde-role">The FDE Role</a>.</p>
<pre><code class="language-markdown"># [Project] — Scope &amp; Design, Phase 1
Owners: [customer owner], [our owner]   Status: Draft v1 / Signed   Date:

## 1. Problem (2–3 lines, with a number)
## 2. Users (who, how many, where)
## 3. Success criteria (metric, baseline, target, date, guardrail)
## 4. In scope / Out of scope
## 5. Design (diagram + 5–8 bullets: data flow, access, where it runs, fallback)
## 6. Data &amp; security (what data, where stored, who can see it, retention)
## 7. Dependencies (item — owner — date)
## 8. Risks (risk — mitigation — owner)
## 9. Timeline (milestones, not tasks)
## 10. Open questions
## 11. Sign-off + change log</code></pre>
<p><strong>Writing tips:</strong></p>
<ul>
  <li>Write "Out of scope" as carefully as "In scope". It prevents most later arguments.</li>
  <li>One diagram is worth a page of text. Show the data flow and where the trust boundary is.</li>
  <li>Every dependency has a named owner and a date. "IT to provide access" is not enough.</li>
  <li>Keep a change log at the bottom. Scope changes are normal; silent scope changes are not.</li>
  <li>For bigger decisions, write a short decision record: context, options, decision, consequences.</li>
</ul>

<h3>2. Status updates</h3>
<p>Send them on a fixed day and time, even when nothing much happened. Predictability builds trust.</p>
<pre><code class="language-markdown">Subject: [Project] weekly status — Dec 5 — AMBER

Status: AMBER — on track for the Dec 15 pilot IF SSO is approved by Dec 8.
Ask: Rahul — please approve the SSO app registration by Mon Dec 8.

Metric (golden set, 100 questions): accuracy 84% → 89% this week (target 90%).

Done this week
- Indexed current policy library (412 docs); removed 2023 versions.
- Abstain-when-unsure added; wrong answers on test set down from 9 to 4.

Next week
- Pilot onboarding guide for 15 agents.
- Fix 4 remaining wrong answers (all on partial-refund rules).

Blocked / risks
- SSO approval (owner: Rahul, IT; needed Dec 8). If late, pilot moves day for day.

No other action needed.</code></pre>
<ul>
  <li><strong>Status colour rules:</strong> green = on track; amber = at risk, with a plan; red = will miss unless something changes, decision needed. Never keep a project green until the day it turns red.</li>
  <li><strong>One metric line</strong> every week, the same metric, so trends are visible.</li>
  <li><strong>Asks at the top,</strong> with a name and a date.</li>
</ul>

<h3>3. Executive summaries</h3>
<p>Executives read on phones between meetings. Give them what they need to decide in under a minute.</p>
<pre><code class="language-markdown">Subject: Decision needed by Dec 12 — expand support assistant to 400 agents

Recommendation: Expand from 15 to 400 agents in January.

Why: In the 4-week pilot, median policy lookup time fell from 6 min to 50 s.
Wrong-policy escalations stayed flat (4.1% → 4.0%). 13 of 15 agents use it daily.

Cost: about [amount] per month in model and hosting costs at 400 agents.
Estimated time saved: ~1,600 agent-hours per month.

Risk: Security review for the wider rollout takes ~3 weeks. We start it now
if you approve, so January is realistic.

Decision needed: Approve expansion by Dec 12 to keep the January date.</code></pre>
<ul>
  <li>The first line is the recommendation or the decision. Not the background.</li>
  <li>Use the metric the exec cares about (time, money, risk), not the one engineers like.</li>
  <li>Give one main risk, not ten.</li>
  <li>Put the deadline in the subject line.</li>
</ul>

<h3>4. Incident write-ups</h3>
<p>When something breaks at a customer, how you communicate decides whether they trust you more or less afterwards. Two stages:</p>
<ul>
  <li><strong>During the incident:</strong> short updates at a fixed interval (for example every 30–60 minutes): what is happening, who is affected, what we are doing, next update time. Even "no change, still investigating, next update 15:30" is useful.</li>
  <li><strong>After (within 24–72 hours):</strong> a written report.</li>
</ul>
<pre><code class="language-markdown"># Incident report — Assistant returned answers from restricted folder — Dec 3

Summary: For 40 minutes on Dec 3, 6 pilot users could see answers citing
2 HR documents they should not have access to. Fixed at 11:20 IST.
No data left the customer's tenant. All 6 users have been informed.

Impact: 6 users, 9 answers, 2 documents (HR policy drafts). No customer data.

Timeline (IST)
10:40  Permission change in SharePoint (folder moved).
10:41  Our nightly permission sync did not pick it up (runs at 02:00).
11:05  Pilot user reports seeing an HR doc citation.
11:12  Index for that folder disabled. Users notified.
11:20  Permissions re-synced; access verified with test accounts.

Root cause: Permissions synced only nightly; folder moves were not detected
between syncs.

What we changed
- Permission sync now runs on change events, plus nightly full check.
- If a document's permission state is unknown, it is hidden (deny by default).
- Added an automated test that tries to read restricted docs as a normal user.

Follow-ups (owner, date)
- Review all folder moves in the last 30 days — us, Dec 5. DONE
- Add folder-move alert to IT's change process — customer IT, Dec 10.</code></pre>
<ul>
  <li><strong>Blameless:</strong> describe what the system and process allowed, not who made a mistake.</li>
  <li><strong>Facts and times,</strong> not opinions. Say clearly what was and was not affected.</li>
  <li><strong>Changes, not promises.</strong> "We added X" is stronger than "we will be more careful".</li>
</ul>

<h3>5. Docs and runbooks</h3>
<p>A runbook is written for a tired person who did not build the system. Test it by asking someone else to follow it.</p>
<pre><code class="language-markdown"># Runbook — Policy Assistant (production)

## What it is
One paragraph + architecture diagram + links (repo, dashboards, logs).

## Health check (2 minutes)
1. Open dashboard [link]. Error rate should be under 1%, p95 under 3 s.
2. Run: curl -s https://assistant.internal/health  → expect {"status":"ok"}

## Common problems
| Symptom                    | Likely cause            | Fix                                |
|----------------------------|-------------------------|------------------------------------|
| All answers "I don't know" | Index empty after sync  | Re-run sync job: [command]; check  |
| 401 errors for all users   | SSO certificate expired | Renew in IdP; steps in appendix A  |
| Slow answers (&gt; 10 s)      | Model provider issue    | Check status page; switch to fallback model flag |

## Deploy and roll back
Deploy: [steps]. Roll back: [one command or button]. Takes ~5 minutes.

## Escalation
Customer on-call: [team/channel]. Vendor support: [contact]. Severity rules: [link].

## Change log
Date — change — author</code></pre>
<p><strong>Handover pack</strong> (when you leave the engagement): runbook, architecture and data-flow docs, configuration list (every setting, where it lives, who can change it), release steps, access list, open issues, and a recorded walkthrough. See <a href="#/topic/fde-deployment-playbook">Deployment Playbook</a>.</p>
<p><strong>User guides and FAQs:</strong> organise by task ("How do I check a refund policy?"), not by feature. Use screenshots. Keep each answer short. Collect real questions from the pilot and turn them into the FAQ.</p>

<h3>6. Running demos</h3>
<table>
  <thead><tr><th>Phase</th><th>What to do</th></tr></thead>
  <tbody>
    <tr><td>Before: storyline</td><td>Know the audience and the one thing they must believe after. Write the 7-step storyline (hook, context, happy path, hard case, honest edge, numbers, ask).</td></tr>
    <tr><td>Before: data</td><td>Use the customer's real data or a realistic copy. Prepare 3–5 inputs you have tested many times. Check nothing sensitive appears for this audience.</td></tr>
    <tr><td>Before: environment</td><td>Run the full demo end to end the same morning. Log in early. Close other apps, turn off notifications, increase font size.</td></tr>
    <tr><td>Before: backup plan</td><td>A recorded video of the full demo, screenshots in slides, and a local or offline version if possible. Know your switch-over line.</td></tr>
    <tr><td>During</td><td>Lead with the outcome. Narrate what the user is doing, not what the code is doing. Pause for questions after the happy path.</td></tr>
    <tr><td>Live failure</td><td>Stay calm. Say what happened in one sentence. Try once. If it fails again, switch to the backup and move on. Follow up in writing with the cause.</td></tr>
    <tr><td>After</td><td>Send a short summary the same day: what was shown, questions asked, decisions, next steps, and the recording.</td></tr>
  </tbody>
</table>
<p><strong>Handling live failure, word for word:</strong> "That call to the model timed out. This happens sometimes on the guest network. Let me try once more... It is still slow, so let me show you the recording from this morning on the same data, and I will send you the root cause after the call." Then continue the storyline. The audience remembers how you handled it more than the failure.</p>

<h3>7. Presenting trade-offs to non-technical stakeholders</h3>
<ol>
  <li><strong>Start from their goal:</strong> "You want the pilot live before the January review."</li>
  <li><strong>Translate options into their terms:</strong> time, money, risk, user impact. Not "vector index vs keyword search".</li>
  <li><strong>Make it a small table:</strong> two or three options, three or four rows.</li>
  <li><strong>Recommend one,</strong> and say why in one sentence.</li>
  <li><strong>Let them decide,</strong> and write down the decision.</li>
</ol>
<table>
  <thead><tr><th></th><th>Option A: launch Jan 10, English only</th><th>Option B: launch Feb 7, English + Hindi</th></tr></thead>
  <tbody>
    <tr><td>Users who can use it</td><td>250 of 400</td><td>400 of 400</td></tr>
    <tr><td>Extra cost</td><td>None</td><td>~4 more weeks of work</td></tr>
    <tr><td>Risk</td><td>Hindi teams feel left out</td><td>Misses the January review</td></tr>
    <tr><td>Recommendation</td><td colspan="2">A, with Hindi in a dated phase 2. You can show real results in January.</td></tr>
  </tbody>
</table>
<p><strong>Explaining technical ideas simply:</strong> use an analogy, then the real term. "The assistant first finds the right pages, like a librarian, and then writes an answer using only those pages. That is called retrieval-augmented generation." Check understanding: "Does that match what you expected?"</p>

<h3>8. Async communication across time zones</h3>
<p>FDEs often work with a customer in one time zone, a product team in another, and a manager in a third. Every round trip can cost a day.</p>
<ul>
  <li><strong>Self-contained messages:</strong> include the context, the links and the question. The reader should not need to scroll back.</li>
  <li><strong>One clear question,</strong> phrased so it can be answered in one line. "Option A or B?" beats "Thoughts?"</li>
  <li><strong>A deadline and a default:</strong> "If I don't hear back by your 10 am Thursday, I will go with A."</li>
  <li><strong>State the time zone:</strong> "Thu 10:00 SGT / 07:30 IST".</li>
  <li><strong>Hand-off notes at the end of your day:</strong> what is done, what is in progress, what the next person should do.</li>
  <li><strong>Use the right channel:</strong> chat for quick questions, email or a doc for decisions and anything that must be found later.</li>
  <li><strong>Record decisions</strong> in one place (the scope doc change log or a decision log), not only in chat.</li>
</ul>
<pre><code class="language-markdown">Hi Wei — one decision needed for the pilot, by Thu 10:00 SGT.

Context: the policy library has 2023 and 2026 versions of the refund rules.
The assistant currently uses both, which caused 2 wrong answers last week.

Question: Should we index only the 2026 versions? (Yes / No)
- Yes: fixes the wrong answers. Old claims still need agents to check manually.
- No: we keep both and label answers with the policy year.

If I don't hear back by Thu 10:00 SGT, I'll go with "Yes" and note it
in the scope change log. Details: [link to examples]</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — Status update: bad vs good</h3>
<p><strong>Bad</strong></p>
<pre><code class="language-text">Hi all, quick update. This week we spent time on the indexing pipeline and
looked into some issues with chunking. We also had a few meetings with the
IT team about access. There were some problems with SSO but we are working
on it. Next week we'll continue on accuracy improvements. Let me know if
any questions!</code></pre>
<p>Problems: no status, no number, no date, the blocker is hidden in the middle, no owner, and "let me know if any questions" asks nothing.</p>
<p><strong>Good</strong></p>
<pre><code class="language-text">Status: AMBER — pilot date Dec 15 at risk.
Ask: Rahul, please approve the SSO app registration by Mon Dec 8.
     Each day after that moves the pilot by a day.

Accuracy on test set: 84% → 89% (target 90%).
Done: current policies indexed; old versions removed.
Next: fix last 4 wrong answers; pilot user guide.</code></pre>

<h3>Example 2 — Executive summary: bad vs good</h3>
<p><strong>Bad:</strong> "Over the past month the team implemented a retrieval pipeline using embeddings and a hybrid search approach, tuned chunk sizes, and integrated with the ticketing system via REST. Results are promising and we think we should consider expanding."</p>
<p>Problems: engineering detail the exec does not need, "promising" with no numbers, no decision, no cost, no date.</p>
<p><strong>Good:</strong> "Recommend expanding the assistant to all 400 agents in January. Pilot result: lookup time down from 6 min to 50 s with no rise in errors; 13 of 15 agents use it daily. Cost about [amount] per month. Main risk: a 3-week security review, which we can start now. Please approve by Dec 12 to keep January."</p>

<h3>Example 3 — Explaining a trade-off: bad vs good</h3>
<p><strong>Bad (to a COO):</strong> "We could use a bigger model, but the latency goes up and token cost scales with context length, or we could fine-tune a smaller model, though we'd need labelled data."</p>
<p><strong>Good:</strong> "We have two ways to improve answers. The first is to switch to a stronger AI model: answers get better next week, but each answer costs about three times more and takes a few seconds longer. The second is to teach a smaller model using your team's past answers: cheaper to run, but it needs about four weeks and two of your experts for a few hours a week. I recommend the first for the pilot, because we learn faster, and the second only if costs become a concern at full scale. Which matters more to you right now: speed of results or running cost?"</p>

<h3>Example 4 — Bad news to a customer</h3>
<pre><code class="language-markdown">Subject: Pilot date moving from Dec 15 to Dec 22 — and what we're doing

Hi Priya,

The pilot will start on Dec 22, one week later than planned. I wanted you
to hear it from me first, with the reason and the plan.

Why: On our test set, the assistant is right 86% of the time. We agreed
90% before real agents use it, and I don't want to start below that.
The errors are all in partial-refund rules, where two policy documents
disagree.

What we're doing:
- Your policy team confirmed which document wins (thanks to Arjun).
- We've re-indexed with only that document; early results are 91%.
- We'll run the full test set again on Dec 17 and share the numbers.

What I need: 30 minutes with Arjun on Dec 16 to review the last edge cases.

If you need something for your Dec 15 leadership update, I can send two
slides with the progress and the new date by Dec 12.</code></pre>
<p>Pattern: <strong>the news in the first line, the reason, what you are doing, what you need, and help for their next step</strong>. No hiding, no long apology, no blaming.</p>

<h3>Example 5 — Demo storyline, written out</h3>
<pre><code class="language-text">Audience: Head of Support Ops (champion), her VP, 2 team leads. 30 minutes.
Goal: VP approves expansion to 400 agents.

0:00  Hook     "Last month a refund lookup took 6 minutes. Today, 30 seconds."
0:02  Context  Meet Anita, tier-1 agent. Customer asks about a partial refund.
0:04  Happy    In the ticket tool sidebar: question → answer with 2 citations
               → Anita opens the cited policy → sends reply. (Real ticket, masked.)
0:09  Hard     Question that needs two policies combined. Works, cites both.
0:12  Edge     Question no policy covers → assistant says "No policy found,
               escalate to tier 2" instead of guessing.
0:15  Numbers  Pilot: 6 min → 50 s; errors flat; 13/15 daily users.
0:18  Q&amp;A
0:25  Ask      "To keep January, we need approval by Dec 12. Can we agree today?"

Backup: recording of 0:04–0:15 on the same data, recorded that morning;
        screenshots in slides 4–8; local build on laptop if VPN fails.</code></pre>

<h3>Example 6 — Handover pack checklist</h3>
<p>This is the structure I used when preparing a handover pack for 14 projects: docs, configuration and release steps, so that another team could run each project without me.</p>
<pre><code class="language-markdown"># Handover — [Project]
- [ ] One-paragraph summary: what it does, who uses it, where it runs
- [ ] Architecture + data-flow diagram
- [ ] Repos, branches and branching rules
- [ ] Configuration: every setting, environment, where it lives, who can change it
- [ ] Secrets: where they are stored (never the values themselves)
- [ ] Build and release steps, per platform / environment
- [ ] Runbook: health checks, common failures, rollback
- [ ] Access list: who has what, how to request access
- [ ] Known issues and open tickets
- [ ] Contacts: customer owners, vendor support
- [ ] Recorded walkthrough (20–30 min)
- [ ] Sign-off from the receiving owner</code></pre>

<h3>Example 7 — A user guide entry: bad vs good</h3>
<p><strong>Bad:</strong> "The Policy Assistant leverages advanced AI to provide contextual answers grounded in the organisation's knowledge corpus. Users may interact with it through the sidebar interface."</p>
<p><strong>Good:</strong></p>
<pre><code class="language-markdown">## How do I check a refund policy?
1. Open the ticket.
2. In the right sidebar, click "Ask policy".
3. Type your question, e.g. "Can a customer get a partial refund after 30 days?"
4. Read the answer and click a citation to see the exact policy text.
5. If the assistant says "No policy found", escalate to tier 2 as usual.

Tip: The assistant only knows the current policy library. It cannot see
the customer's account.</code></pre>
<p>Writing product KT and feature docs (user guides and FAQs) for product managers taught me to organise by the reader's task, not by the feature list.</p>

<h3>Example 8 — Security triage summary for mixed audiences</h3>
<p>When a security audit returns many findings, the first useful document is a triage that tells each team what is theirs. I did this for a 22-ticket security audit, splitting it into frontend and backend fixes.</p>
<pre><code class="language-markdown"># Security audit triage — summary (illustrative template)
[N] findings → [M] distinct issues after merging duplicates.

| Owner     | Issues | High | Medium | Low | Target date |
|-----------|--------|------|--------|-----|-------------|
| Frontend  | [a]    | [x]  | [y]    | [z] | [date]      |
| Backend   | [b]    | [x]  | [y]    | [z] | needs plan  |

Decision needed ([owner], by [date]): dates for the high-severity items.
Detail per issue: [link to sheet] — finding, affected screen/API, fix, owner.</code></pre>
<p>This is a template, not real figures. The point is one table that answers "what is mine and when is it due" for every team that reads it.</p>

<h3>Example 9 — End-of-day hand-off note (async)</h3>
<pre><code class="language-text">EOD Mon Dec 1 (IST) — handing to US team

Done: re-index finished, accuracy 89% on test set.
In progress: abstain threshold tuning, branch "abstain-v2", results in
             eval/2026-12-01.csv.
Please: run the eval at threshold 0.6 and 0.7 and post both numbers in
        #acme-pilot before your EOD. I'll pick one in my morning.
Blocked: SSO (Rahul). Nothing for you to do there.</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Two audiences in one email</h3>
<p>The VP needs a decision; the IT team needs technical steps. One email for both satisfies neither. Send a short exec version and a separate technical note, and link them.</p>

<h3>2. The customer forwards your message</h3>
<p>Anything you write to a customer may be forwarded to their boss, their security team or another vendor. Write every message as if it will be. No jokes about their systems, no internal pricing, no blame.</p>

<h3>3. The demo environment differs from production</h3>
<p>The demo works on your sandbox and fails on their network (proxy, SSO, firewall). Rehearse on the same network and accounts the audience will use, or say clearly that it is a sandbox.</p>

<h3>4. Status is green until it is red</h3>
<p>Teams often report green because amber feels like failure. Then the project turns red one week before go-live. Report amber early with a plan; it is a sign of control, not weakness.</p>

<h3>5. Decisions made in a call nobody wrote down</h3>
<p>Different people remember different things. Send a written recap within a few hours: decisions, owners, dates. Ask people to reply if anything is wrong.</p>

<h3>6. Time zone with no overlap</h3>
<p>If there is no shared working hour, rely on decision deadlines with defaults, recorded walkthroughs instead of live meetings, and a written hand-off at the end of every day.</p>

<h3>7. Sensitive data in demos and docs</h3>
<p>Screenshots with real customer names, tickets with phone numbers, logs with tokens. Mask data before it goes into slides, docs or recordings.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Chronological writing</h3>
<p>"First we did X, then Y, then Z..." The point is buried at the end. Put the conclusion first.</p>

<h3>Anti-pattern 2 — Wall of text</h3>
<p>No headings, no bullets, long paragraphs. Busy readers skip it. Use headings, short bullets and bold for the key line.</p>

<h3>Anti-pattern 3 — Jargon for non-engineers</h3>
<p>"Embeddings", "p95", "idempotent" in an exec summary. Translate to time, money, risk and user impact.</p>

<h3>Anti-pattern 4 — Vague asks</h3>
<p>"Thoughts?" or "Let me know". Ask a specific question with a name and a date.</p>

<h3>Anti-pattern 5 — Feature-tour demo</h3>
<p>Clicking through every menu. The audience wants to see their problem solved. Tell one story.</p>

<h3>Anti-pattern 6 — No backup for the demo</h3>
<p>Wi-Fi fails and the meeting is lost. Always have a recording and screenshots ready.</p>

<h3>Anti-pattern 7 — Blame in incident reports</h3>
<p>"The customer's IT team moved a folder without telling us." Even if true, it damages trust. Describe what the process allowed and what you changed.</p>

<h3>Anti-pattern 8 — Docs nobody tested</h3>
<p>A runbook written from memory that misses a step. Ask someone who did not build the system to follow it once before handover.</p>

<h3>Anti-pattern 9 — Over-promising in writing</h3>
<p>"The assistant will always give correct answers." Written promises are remembered. Write what you measured and what you expect, with limits.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. How do you write a status update for a customer?</div>
  <div class="qa-answer">
    <p>Same day and time every week. The first line is the status colour and whether we are on track for the next milestone. The second line is any ask, with a name and a date. Then one line with the success metric, a few bullets of done and next, and blockers with owners. Someone who reads only the first two lines should know where we stand and what I need from them.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. What goes into a one-page scope or design doc?</div>
  <div class="qa-answer">
    <p>The problem with a number, the users, success criteria with baseline, target, date and guardrail, what is in and out of scope, a design sketch with the data flow, data and security notes, dependencies with owners and dates, risks with mitigations, a timeline of milestones, open questions, and a sign-off with a change log. The out-of-scope list and the named owners prevent most later arguments.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. How do you write an executive summary?</div>
  <div class="qa-answer">
    <p>Under 200 words, readable on a phone. First the recommendation or decision needed. Then the evidence in the exec's terms: time, money, risk. Then the cost, the main risk and the deadline for the decision. No engineering detail unless it changes the decision. I put the deadline in the subject line.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do you run a demo for a customer?</div>
  <div class="qa-answer">
    <p>I plan a storyline: a hook with the outcome, a short context, one real task on their data from start to finish, a harder case, one honest limitation and how it fails safely, the numbers against the baseline, and a clear ask. I rehearse on the same network and accounts, prepare tested inputs, and keep a recording and screenshots as backup. I send a written summary the same day.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Your demo fails live in front of a VP. What do you do?</div>
  <div class="qa-answer">
    <p>Stay calm and say what happened in one sentence. Try once more. If it still fails, switch to the recorded backup on the same data and continue the story. After the meeting I send the cause and what we changed. People remember how you handle a failure more than the failure itself, so I treat the backup as part of the demo, not an emergency.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. Explain a technical trade-off to a non-technical stakeholder.</div>
  <div class="qa-answer">
    <p>I start from their goal, then give two or three options in their terms: time, cost, risk and user impact. I put them in a small table, recommend one with a one-sentence reason, and let them decide. For example: "Launch in January in English only, so you can show results at the review, or in February with Hindi too. I recommend January with Hindi as a dated phase 2." Then I write the decision down.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. How do you write an incident report?</div>
  <div class="qa-answer">
    <p>A one-paragraph summary first: what happened, how long, who was affected, and that it is fixed. Then the impact, a timeline with times, the root cause, what we changed, and follow-ups with owners and dates. It is blameless and factual, and it says clearly what was not affected. During the incident itself I send short updates at a fixed interval, even when nothing has changed.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. What makes a good runbook?</div>
  <div class="qa-answer">
    <p>It is written for a tired person who did not build the system. It has a quick health check, a table of common symptoms with causes and fixes, deploy and rollback steps, and escalation contacts. Commands are copy-paste ready. I test it by asking someone else to follow it before handover. I prepared a handover pack for 14 projects with docs, configuration and release steps, and the test was always whether another team could run them without me.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you communicate across time zones?</div>
  <div class="qa-answer">
    <p>Self-contained messages with context and links, one clear question that can be answered in a line, a deadline in their time zone, and a default action if there is no reply. I write an end-of-day hand-off note. Decisions go into one written log, not only chat. That way a round trip does not cost a day, and nobody is blocked waiting for me to wake up.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. Tell me about a time you had to deliver bad news to a customer.</div>
  <div class="qa-answer">
    <p>I use STAR. The shape of the answer matters: I told them early, put the news in the first line, gave the reason in plain words, explained what we were already doing, said what I needed from them, and offered help for their next step, such as slides for their own update. I avoid long apologies and never blame their team. The goal is that they trust our reporting more after the bad news, not less.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How do you write docs for end users?</div>
  <div class="qa-answer">
    <p>By task, not by feature. Each entry answers one question like "How do I check a refund policy?" with numbered steps, a screenshot, and what to do if it fails. I collect real questions from the pilot and turn them into the FAQ. I have written product KT and feature docs, including user guides and FAQs, for product managers, and the main lesson was to write for what the reader is trying to do.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. What do you do when a decision is made in a meeting?</div>
  <div class="qa-answer">
    <p>Send a written recap within a few hours: the decision, who owns each action, the dates, and anything still open. I ask people to reply if anything is wrong. I also add the decision to the scope doc change log or decision log, so it can be found later. Unwritten decisions are the most common cause of scope arguments.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. How do you report a project that is at risk?</div>
  <div class="qa-answer">
    <p>Amber, early, with a plan. I say what the risk is, how likely and how big, what we are doing about it, and what decision or help I need, with a date. I never keep a project green until it is suddenly red. Early amber gives the customer time to help, and it shows we are in control.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Leads with the answer and a clear ask.</li>
    <li>Uses numbers, names and dates instead of vague words.</li>
    <li>Adapts the message to the reader (exec, IT, users).</li>
    <li>Plans demos as a story with a backup.</li>
    <li>Writes blameless incident reports with real changes.</li>
    <li>Writes docs others can follow without them.</li>
    <li>Has concrete examples of documents they have written.</li>
  </ul>
</div>
` },

  ]
});
