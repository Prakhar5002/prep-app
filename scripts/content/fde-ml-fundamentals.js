window.PREP_SITE.registerTopic({
  id: "fde-ml-fundamentals",
  module: "ai",
  title: "ML & Fine-Tuning Fundamentals",
  estimatedReadTime: "50 min",
  tags: ["ai","ml","metrics","embeddings","transformers","tokens","fine-tuning","lora","dpo","distillation","model-selection","fde"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Machine learning means <strong>learning a pattern from examples instead of writing rules</strong>, and checking it on data the model has never seen. Fine-tuning takes a model that already knows a lot and trains it a little more on your examples, so it learns a format, a style or a narrow task.</p>
  <p class="interview-say-why"><span>Why it matters</span> Customers often ask to "fine-tune a model" when better prompts or retrieval would fix the problem faster and cheaper. An FDE must pick the right tool, measure it with the right metric, and explain the trade-offs in plain words.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core. I can walk through how I decide between prompting, RAG and fine-tuning, or how I'd evaluate a classifier."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">Split your data, <strong>pick a metric that matches the business cost of mistakes</strong>, and climb the ladder in order: prompt → few-shot → RAG → fine-tune → train your own. Fine-tuning teaches <em>behaviour and format</em>; RAG supplies <em>facts</em>.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Supervised</strong> = labelled examples (classification, regression). <strong>Unsupervised</strong> = no labels (clustering, anomaly detection, embeddings).</li>
    <li><strong>Train / validation / test:</strong> train to learn, validation to tune, test once at the end. Split by time or by customer when leakage is possible.</li>
    <li><strong>Overfitting</strong> = great on train, poor on new data. Fix with more data, simpler models, regularisation, early stopping.</li>
    <li><strong>Precision</strong> = of what I flagged, how much was right. <strong>Recall</strong> = of what was really there, how much I caught. <strong>F1</strong> balances them. <strong>ROC-AUC</strong> = ranking quality across all thresholds. Accuracy lies on imbalanced data.</li>
    <li><strong>Regression metrics:</strong> MAE (average miss, easy to explain), RMSE (punishes big misses), R² (share of variance explained), MAPE (percentage, breaks near zero).</li>
    <li><strong>Embeddings</strong> = text turned into vectors where similar meaning sits close together. They power search, clustering and cheap classifiers.</li>
    <li><strong>Transformers</strong> predict the next token using attention over all earlier tokens. Tokens are word pieces (roughly 3–4 English characters each). The context window is the token limit for input plus output.</li>
    <li><strong>Model selection:</strong> smallest model that passes your eval at the needed latency and cost. Route easy work to small models.</li>
    <li><strong>Fine-tuning methods:</strong> SFT (learn from input → ideal output pairs), LoRA / PEFT (train small adapter weights, cheap), preference tuning such as DPO (learn from "this answer is better than that one").</li>
    <li><strong>Data quality beats data volume:</strong> a few hundred to a few thousand clean, consistent examples usually beat a large noisy dump.</li>
    <li><strong>Distillation:</strong> use a big model's outputs to train a small, fast, cheap model for one narrow task.</li>
    <li><strong>Evaluate a fine-tune</strong> against the base model plus a good prompt, on a held-out set, and check for regressions on general skills.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Fine-tuning to add knowledge.</strong> A customer wants the model to "know our product catalogue", so they fine-tune on it. The model learns the style but still invents prices, and every catalogue change needs a new training run. Fix: put changing facts in retrieval (RAG), and use fine-tuning only for stable behaviour such as format, tone, or a narrow classification task.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I pick the metric from the cost of each mistake. If missing a fraud case is expensive, I care about recall and set the threshold for it. If false alarms waste an agent's time, precision."</div>
  <div class="revision-say">"I climb the ladder: prompt, few-shot, RAG, then fine-tune. Fine-tuning is for behaviour and cost, RAG is for facts, and I only move up when an eval shows the lower rung isn't enough."</div>
  <div class="revision-say">"I haven't fine-tuned an LLM myself. My hands-on ML is on-device face recognition with Kotlin and OpenCV for a kiosk fleet, so I've dealt with thresholds, false accepts versus false rejects, and testing on real-world data."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why an FDE needs ML basics</h3>
<ul>
  <li><strong>Customers mix up terms.</strong> "Train the AI on our data" can mean RAG, fine-tuning, or a classical classifier. You must find out which one they actually need.</li>
  <li><strong>Every LLM feature is an ML system.</strong> It has inputs, outputs, error rates, and needs evaluation with the right metric. See <a href="#/topic/ai-evals">Evals &amp; Guardrails</a>.</li>
  <li><strong>Cost and latency decisions are ML decisions.</strong> Which model size, when to distil, when a small classifier replaces an LLM call.</li>
  <li><strong>You will talk to data scientists.</strong> You need the shared vocabulary to integrate their models and challenge weak claims ("95% accuracy" on a 95/5 class split means nothing).</li>
</ul>
<p>This page is the FDE-level overview. For deeper classical ML (feature engineering, gradient boosting, calibration, drift), see <a href="#/topic/ai-predictive">Predictive ML</a>.</p>

<h3>Core vocabulary</h3>
<table>
  <thead><tr><th>Term</th><th>Plain meaning</th><th>Example</th></tr></thead>
  <tbody>
    <tr><td>Feature</td><td>An input the model uses</td><td>Ticket text, building id, time of day</td></tr>
    <tr><td>Label / target</td><td>The answer you want predicted</td><td>"plumbing", "electrical", "billing"</td></tr>
    <tr><td>Supervised learning</td><td>Learn from examples that have labels</td><td>Route tickets using 5,000 already-routed tickets</td></tr>
    <tr><td>Unsupervised learning</td><td>Find structure without labels</td><td>Cluster complaints into themes; flag unusual meter readings</td></tr>
    <tr><td>Classification</td><td>Predict a category</td><td>Spam or not; which team</td></tr>
    <tr><td>Regression</td><td>Predict a number</td><td>Hours to resolve a ticket</td></tr>
    <tr><td>Training</td><td>Adjusting model weights to reduce error on examples</td><td><code>model.fit(X, y)</code></td></tr>
    <tr><td>Inference</td><td>Using the trained model on new input</td><td><code>model.predict(X_new)</code></td></tr>
    <tr><td>Generalisation</td><td>Doing well on data not seen in training</td><td>The whole point</td></tr>
  </tbody>
</table>

<h3>Prompting, RAG and fine-tuning in one table</h3>
<table>
  <thead><tr><th></th><th>Prompting (incl. few-shot)</th><th>RAG</th><th>Fine-tuning</th></tr></thead>
  <tbody>
    <tr><td>What changes</td><td>The instructions</td><td>The context: relevant documents added per request</td><td>The model weights</td></tr>
    <tr><td>Good for</td><td>Most tasks; fast iteration</td><td>Facts that change, private documents, citations</td><td>Consistent format or tone, narrow tasks, smaller/cheaper model, shorter prompts</td></tr>
    <tr><td>Bad for</td><td>Very long instructions on every call; strict style at scale</td><td>Teaching a new skill or style</td><td>Adding or updating facts; small data; fast-changing needs</td></tr>
    <tr><td>Time to first result</td><td>Minutes</td><td>Days</td><td>Weeks (data prep is the slow part)</td></tr>
    <tr><td>Update cost</td><td>Edit text</td><td>Re-index documents</td><td>Re-train and re-evaluate</td></tr>
    <tr><td>Data needed</td><td>A few examples</td><td>The documents</td><td>Hundreds to thousands of clean labelled examples</td></tr>
  </tbody>
</table>
<p>More detail on RAG is in <a href="#/topic/ai-rag">RAG</a>, and on prompts in <a href="#/topic/ai-prompts">Prompt Engineering</a>.</p>

<h3>My own grounding</h3>
<p>My hands-on ML work is on-device face recognition in Kotlin with OpenCV for a fleet of kiosks. That taught me practical lessons that carry over: choose a match threshold based on the cost of false accepts versus false rejects, test on real lighting and real devices rather than clean samples, and watch for accuracy that drops in the field. I have not fine-tuned an LLM. For fine-tuning, I describe the approach I would follow and the checks I would insist on.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The ML loop</h3>
<div class="diagram">
<pre>
  raw data ──► clean + label ──► split ──┬──► TRAIN set ──► fit model ──┐
                                          │                              │ tune settings,
                                          ├──► VALIDATION set ◄──────────┘ pick threshold
                                          │         (used many times)
                                          └──► TEST set ──► final score, ONCE
                                                                │
                                                 deploy ──► monitor live data ──► drift? ──► retrain
</pre>
</div>
<p>The test set is your honest exam. If you look at it while tuning, it stops being honest, and your score is too optimistic.</p>

<h3>Overfitting vs underfitting</h3>
<div class="diagram">
<pre>
  error
    │ \\                                    validation error
    │  \\                              ____/
    │   \\                        ____/
    │    \\______           _____/
    │           \\_________/   ◄── sweet spot: stop here
    │            \\
    │             \\______________________  training error
    │
    └──────────────────────────────────────────────► model complexity / training time
       underfit (too simple)                overfit (memorises noise)
</pre>
</div>
<ul>
  <li><strong>Underfit:</strong> bad on train and validation. Model too simple or features too weak.</li>
  <li><strong>Overfit:</strong> great on train, worse on validation. Model memorised noise. More data, regularisation, early stopping, fewer features.</li>
  <li>For fine-tuning, the same picture holds: too many epochs on a small dataset makes the model repeat training answers and lose general skill.</li>
</ul>

<h3>The confusion matrix: the source of every classification metric</h3>
<div class="diagram">
<pre>
                         PREDICTED
                     positive    negative
            ┌──────────────┬──────────────┐
  ACTUAL    │      TP      │      FN      │  ◄── recall    = TP / (TP + FN)
  positive  │  caught it   │  missed it   │
            ├──────────────┼──────────────┤
  ACTUAL    │      FP      │      TN      │
  negative  │ false alarm  │ correctly    │
            │              │ ignored      │
            └──────────────┴──────────────┘
                  ▲
                  └── precision = TP / (TP + FP)

  F1 = 2 · P · R / (P + R)        accuracy = (TP + TN) / all
</pre>
</div>
<p>Kiosk example: a false accept (FP: letting the wrong person check in) is worse than a false reject (FN: asking someone to try again). So the threshold is set for high precision, and you accept slightly lower recall.</p>

<h3>The decision ladder: prompting → RAG → fine-tuning</h3>
<div class="diagram">
<pre>
  Start: write a clear prompt + 20–50 eval cases
     │
     ▼
  Passes eval? ── yes ──► ship it (cheapest, easiest to change)
     │ no
     ▼
  Is the failure MISSING or CHANGING KNOWLEDGE?
     │ yes ──► RAG: retrieve the right documents per request ──► re-eval
     │ no
     ▼
  Is the failure FORMAT / STYLE / CONSISTENCY?
     │ yes ──► few-shot examples, structured output, better instructions ──► re-eval
     │            still failing, or prompt now too long and costly?
     │                 └──► fine-tune (SFT, often LoRA) on clean examples
     │ no
     ▼
  Is the failure COST / LATENCY at high volume?
     │ yes ──► smaller model + routing; then distil a big model into a small one
     ▼
  Is it a narrow, high-volume classification task?
           yes ──► embeddings + classical classifier, or a fine-tuned small model
</pre>
</div>
<p>RAG and fine-tuning are not rivals. A common mature setup is a lightly fine-tuned model for format and tone, plus RAG for facts.</p>

<h3>Transformers and tokens, at an intuitive level</h3>
<div class="diagram">
<pre>
  "The boiler in 4B is leaking"
        │ tokenizer
        ▼
  [The][ boil][er][ in][ 4][B][ is][ leak][ing]   ◄── tokens (word pieces) → ids
        │ embedding layer: each id → vector
        ▼
  ┌────────────────────────────────────────────┐
  │  N transformer layers                      │
  │  attention: every token looks at earlier   │
  │  tokens and decides which ones matter      │
  │  ("leaking" pays attention to "boiler")    │
  └────────────────────────────────────────────┘
        │
        ▼
  probability of each possible next token ──► pick one ──► append ──► repeat
</pre>
</div>
<ul>
  <li><strong>Tokens</strong> are the unit of cost, speed and limits. You pay per input and output token. Output tokens are slower and pricier than input tokens.</li>
  <li><strong>Context window</strong> = maximum tokens the model can consider at once (prompt + history + documents + its own reply). Bigger windows help, but quality can drop for facts buried in the middle, and cost grows with every token you send.</li>
  <li><strong>Generation is one token at a time.</strong> That is why streaming exists and why long answers are slow.</li>
  <li><strong>Temperature</strong> controls randomness when picking the next token. Low for extraction and classification, higher for creative text.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Splitting data correctly</h3>
<ul>
  <li><strong>Typical split:</strong> 70/15/15 or 80/10/10. With small data, use cross-validation (k-fold) on the train part and keep a test set aside.</li>
  <li><strong>Stratify</strong> for classification so each split has the same class mix.</li>
  <li><strong>Split by time</strong> when the model predicts the future: train on Jan–Sep, validate on Oct, test on Nov. Random splits leak future information.</li>
  <li><strong>Split by group</strong> (customer, building, user) when the same entity appears many times. Otherwise the model memorises the entity and scores look better than reality.</li>
  <li><strong>Leakage</strong>: any feature that would not be known at prediction time (for example "resolved_by_team" when predicting the team). A suspiciously high score is usually leakage.</li>
</ul>

<h3>2. Classification metrics: which one to report</h3>
<table>
  <thead><tr><th>Metric</th><th>Question it answers</th><th>Use when</th></tr></thead>
  <tbody>
    <tr><td>Accuracy</td><td>How often am I right overall?</td><td>Balanced classes, equal error costs. Misleading otherwise.</td></tr>
    <tr><td>Precision</td><td>When I say "yes", how often is it true?</td><td>False alarms are costly (auto-closing tickets, blocking payments, face match accept).</td></tr>
    <tr><td>Recall</td><td>Of all real "yes" cases, how many did I catch?</td><td>Misses are costly (safety issues, fraud, urgent tickets).</td></tr>
    <tr><td>F1</td><td>Balance of precision and recall</td><td>One number for imbalanced data when both errors matter.</td></tr>
    <tr><td>Macro vs weighted F1</td><td>Average across classes equally, or by class size</td><td>Macro shows if small classes are being ignored.</td></tr>
    <tr><td>ROC-AUC</td><td>How well does the model rank positives above negatives, across all thresholds?</td><td>Comparing models before picking a threshold. 0.5 = random, 1.0 = perfect.</td></tr>
    <tr><td>PR-AUC</td><td>Precision-recall trade-off across thresholds</td><td>Rare positives (1% fraud). More honest than ROC-AUC there.</td></tr>
    <tr><td>Confusion matrix</td><td>Which classes get mixed up with which?</td><td>Always look at it. It tells you what to fix.</td></tr>
  </tbody>
</table>
<p><strong>Thresholds:</strong> most classifiers output a score. The threshold turns it into a decision. Move it up for precision, down for recall. Pick it on the validation set from business costs, not by default at 0.5.</p>

<h3>3. Regression metrics</h3>
<table>
  <thead><tr><th>Metric</th><th>Meaning</th><th>Note</th></tr></thead>
  <tbody>
    <tr><td>MAE</td><td>Average absolute miss, in the same units ("off by 3.2 hours")</td><td>Easiest to explain to a customer.</td></tr>
    <tr><td>RMSE</td><td>Square root of average squared miss</td><td>Punishes big misses more. Use when large errors hurt most.</td></tr>
    <tr><td>R²</td><td>Share of variation the model explains (1.0 perfect, 0 = predicts the mean)</td><td>Good for comparison, poor for business talk.</td></tr>
    <tr><td>MAPE</td><td>Average percentage miss</td><td>Breaks when true values are near zero.</td></tr>
  </tbody>
</table>
<p>Always compare against a <strong>baseline</strong>: predict the average, or "same as last week". A model that barely beats the baseline is not worth the complexity.</p>

<h3>4. Classical models at a glance</h3>
<table>
  <thead><tr><th>Model</th><th>Idea</th><th>Strengths</th><th>Weaknesses</th></tr></thead>
  <tbody>
    <tr><td>Linear / logistic regression</td><td>Weighted sum of features</td><td>Fast, explainable, great baseline, works well on TF-IDF text</td><td>Misses non-linear patterns unless you engineer features</td></tr>
    <tr><td>Decision tree</td><td>Series of if/else splits</td><td>Easy to explain</td><td>Overfits alone</td></tr>
    <tr><td>Random forest</td><td>Many trees on random subsets, vote</td><td>Robust, little tuning</td><td>Larger, slower, less explainable</td></tr>
    <tr><td>Gradient boosting (XGBoost, LightGBM)</td><td>Trees added one by one to fix previous errors</td><td>Usually best on tabular data</td><td>More tuning; can overfit</td></tr>
    <tr><td>k-NN</td><td>Look at the nearest labelled examples</td><td>Simple; pairs well with embeddings</td><td>Slow on large data without an index</td></tr>
    <tr><td>Naive Bayes</td><td>Word probabilities per class</td><td>Very fast text baseline</td><td>Strong independence assumption</td></tr>
    <tr><td>k-means (unsupervised)</td><td>Group points around k centres</td><td>Quick theme discovery</td><td>You pick k; assumes round clusters</td></tr>
    <tr><td>Neural networks</td><td>Layers of learned weights</td><td>Images, audio, text at scale</td><td>Data-hungry, needs GPUs, harder to explain</td></tr>
  </tbody>
</table>
<p>Rule of thumb: tabular data → gradient boosting. Text with labels → embeddings or TF-IDF plus logistic regression as a baseline, then an LLM if needed. Images → pretrained neural networks (as in my face recognition work, where OpenCV supplied the detection and recognition building blocks).</p>

<h3>5. Embeddings</h3>
<ul>
  <li>An embedding model turns text (or images) into a vector of a few hundred to a few thousand numbers.</li>
  <li>Texts with similar meaning have vectors that point in similar directions. Compare with <strong>cosine similarity</strong>.</li>
  <li>Uses: semantic search and RAG, deduplication, clustering, and features for a cheap classifier (embed the ticket, then logistic regression on top).</li>
  <li>Always use the <strong>same embedding model</strong> for indexing and querying. Changing models means re-embedding everything.</li>
  <li>Deeper coverage: <a href="#/topic/ai-vector-search">Vector Search</a>.</li>
</ul>

<h3>6. Model selection for LLM features</h3>
<table>
  <thead><tr><th>Factor</th><th>Small / fast model</th><th>Large / frontier model</th></tr></thead>
  <tbody>
    <tr><td>Quality on hard reasoning</td><td>Lower</td><td>Highest</td></tr>
    <tr><td>Latency</td><td>Low; good for real-time UI, voice</td><td>Higher</td></tr>
    <tr><td>Cost per token</td><td>Much lower</td><td>Much higher</td></tr>
    <tr><td>Good for</td><td>Classification, routing, extraction, summaries</td><td>Agents, complex reasoning, code, long documents</td></tr>
  </tbody>
</table>
<p><strong>Process:</strong> build the eval set first. Run it on two or three models. Pick the cheapest one that meets the quality bar at the needed latency. Consider routing: a small model handles most requests and escalates hard ones. Other factors: context window size, data residency and hosting (API vs the customer's cloud vs open-weights on their GPUs), rate limits, and whether the provider supports fine-tuning for that model. Check current docs for exact model ids, prices and limits; they change often.</p>
<p><strong>Back-of-envelope cost:</strong> requests per day × (input tokens × input price + output tokens × output price). Prompt caching cuts the cost of a repeated long prefix. Batch APIs are cheaper for jobs that do not need an instant answer.</p>

<h3>7. Fine-tuning methods</h3>
<table>
  <thead><tr><th>Method</th><th>Training data</th><th>What it teaches</th><th>Cost</th></tr></thead>
  <tbody>
    <tr><td>Full fine-tuning</td><td>Input → ideal output pairs</td><td>Updates all weights</td><td>Highest; large GPUs; rarely needed for FDE work</td></tr>
    <tr><td>SFT (supervised fine-tuning)</td><td>Input → ideal output pairs (or chat transcripts)</td><td>Format, tone, task behaviour</td><td>Medium; the usual first step</td></tr>
    <tr><td>LoRA / PEFT</td><td>Same as SFT</td><td>Trains small "adapter" matrices added to frozen weights</td><td>Low; small files; can swap adapters per customer or task</td></tr>
    <tr><td>QLoRA</td><td>Same as SFT</td><td>LoRA on a 4-bit quantised base model</td><td>Lowest memory; fits on one GPU</td></tr>
    <tr><td>Preference tuning (RLHF, DPO)</td><td>Prompt + preferred answer + rejected answer</td><td>Which of two answers is better: helpfulness, tone, safety</td><td>Medium; needs good preference pairs</td></tr>
  </tbody>
</table>
<ul>
  <li><strong>LoRA intuition:</strong> instead of changing a huge weight matrix, you learn two thin matrices whose product is a small correction. Only those are trained and stored, often well under 1% of the model's size.</li>
  <li><strong>DPO intuition:</strong> show the model pairs of answers and push it to make the preferred one more likely than the rejected one, without a separate reward model. Usually done after SFT.</li>
  <li><strong>Hosted vs self-hosted:</strong> some providers offer managed fine-tuning for certain models; open-weight models can be tuned with libraries such as Hugging Face TRL and PEFT. Check current docs for which models and methods each provider supports.</li>
</ul>

<h3>8. Preparing training data</h3>
<ol>
  <li><strong>Define the task exactly.</strong> One input format, one output format. Write a short labelling guide.</li>
  <li><strong>Collect real examples</strong> from logs, past tickets or human-written answers. Remove PII or get approval for its use.</li>
  <li><strong>Clean and make consistent.</strong> Same tone, same structure, no contradictions. Inconsistent labels teach inconsistency.</li>
  <li><strong>Cover the distribution:</strong> common cases, edge cases, and "I can't answer this" cases, so the model learns to refuse properly.</li>
  <li><strong>Deduplicate</strong> and make sure no eval examples are in the training set.</li>
  <li><strong>Start small:</strong> 100–500 high-quality examples often show whether fine-tuning helps. Add more where the eval shows weakness.</li>
  <li><strong>Format</strong> as the provider or library expects, usually JSONL with chat messages.</li>
</ol>
<pre><code class="language-json">{"messages": [
  {"role": "system", "content": "Classify the maintenance ticket. Reply with JSON only."},
  {"role": "user", "content": "Water dripping from ceiling light in bathroom, flat 12C"},
  {"role": "assistant", "content": "{\\"team\\": \\"electrical\\", \\"urgency\\": \\"high\\", \\"reason\\": \\"water near light fitting\\"}"}
]}</code></pre>

<h3>9. Distillation</h3>
<p>A large "teacher" model is accurate but slow and expensive. Run it on many real inputs, check and clean its outputs, then fine-tune a small "student" model on those pairs. The student learns this one narrow task and runs far cheaper and faster. Check the provider's terms of use before using one model's outputs to train another.</p>

<h3>10. Evaluating a fine-tuned model</h3>
<ul>
  <li><strong>Compare three things</strong> on the same held-out set: base model with a simple prompt, base model with your best prompt (plus RAG if relevant), and the fine-tuned model. Fine-tuning must beat the best prompt, not the lazy one.</li>
  <li><strong>Task metrics:</strong> accuracy / F1 for classification, exact-match or schema-valid rate for extraction, rubric or LLM-as-judge scores for free text, all checked against human labels.</li>
  <li><strong>Regression checks:</strong> make sure general abilities, safety behaviour and refusals did not get worse.</li>
  <li><strong>Watch the curves:</strong> training loss falling while validation loss rises means overfitting. Stop earlier or use fewer epochs.</li>
  <li><strong>Shadow test</strong> on live traffic before switching, and keep the base model as a fallback.</li>
</ul>

<h3>11. Serving and cost</h3>
<ul>
  <li><strong>Hosted fine-tune:</strong> the provider serves it; you pay per token (often higher than the base model) and sometimes a hosting fee.</li>
  <li><strong>Self-hosted open-weights:</strong> you pay for GPUs whether busy or idle. Servers such as vLLM batch requests for throughput. LoRA adapters can be loaded on one base model and switched per request.</li>
  <li><strong>Quantisation</strong> (8-bit, 4-bit) cuts memory and cost with a small quality loss. Measure it on your eval.</li>
  <li><strong>Break-even thinking:</strong> fine-tuning pays off when volume is high and a shorter prompt or smaller model saves more than the training, hosting and maintenance cost. At low volume, a longer prompt on a hosted model is usually cheaper overall.</li>
  <li><strong>Ownership:</strong> every fine-tune is a model you must retrain when the base model is retired or the task changes. Budget for that.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — Ticket routing classifier with scikit-learn</h3>
<p>A property management company has 8,000 historical maintenance tickets, each already routed to one of four teams: plumbing, electrical, hvac, general. They want new tickets routed automatically, with humans reviewing low-confidence ones.</p>
<pre><code class="language-python"># route_tickets.py
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score
from sklearn.dummy import DummyClassifier

df = pd.read_csv("tickets.csv")           # columns: created_at, text, team
df = df.dropna(subset=["text", "team"]).drop_duplicates(subset=["text"])

# Time-based split: train on older tickets, test on the newest ones.
df = df.sort_values("created_at")
n = len(df)
train = df.iloc[: int(n * 0.7)]
val   = df.iloc[int(n * 0.7): int(n * 0.85)]
test  = df.iloc[int(n * 0.85):]

# Baseline: always predict the most common team.
baseline = DummyClassifier(strategy="most_frequent").fit(train["text"], train["team"])
print("baseline accuracy:", (baseline.predict(test["text"]) == test["team"]).mean())

model = Pipeline([
    ("tfidf", TfidfVectorizer(ngram_range=(1, 2), min_df=2, sublinear_tf=True)),
    ("clf", LogisticRegression(max_iter=2000, class_weight="balanced")),
])
model.fit(train["text"], train["team"])

# Pick a confidence threshold on VALIDATION, not test.
val_proba = model.predict_proba(val["text"])
for t in (0.5, 0.6, 0.7, 0.8):
    confident = val_proba.max(axis=1) &gt;= t
    acc = (model.classes_[val_proba.argmax(axis=1)][confident] == val["team"][confident]).mean()
    print(f"threshold {t}: auto-route {confident.mean():.0%} of tickets at {acc:.1%} accuracy")

# Final, one-time report on TEST.
pred = model.predict(test["text"])
print(classification_report(test["team"], pred, digits=3))
print(confusion_matrix(test["team"], pred, labels=model.classes_))
print("macro ROC-AUC (one-vs-rest):",
      roc_auc_score(test["team"], model.predict_proba(test["text"]),
                    multi_class="ovr", average="macro"))</code></pre>
<p><strong>Illustrative output</strong> (made-up numbers to show how to read it):</p>
<pre><code>baseline accuracy: 0.412
threshold 0.5: auto-route 91% of tickets at 88.0% accuracy
threshold 0.6: auto-route 80% of tickets at 92.5% accuracy
threshold 0.7: auto-route 66% of tickets at 95.8% accuracy
threshold 0.8: auto-route 48% of tickets at 97.9% accuracy

              precision    recall  f1-score   support
  electrical      0.912     0.874     0.893       230
     general      0.801     0.842     0.821       495
        hvac      0.903     0.861     0.881       187
    plumbing      0.934     0.921     0.927       288
    accuracy                          0.870      1200
   macro avg      0.888     0.875     0.881      1200</code></pre>
<p><strong>How to read it and what to tell the customer:</strong></p>
<ul>
  <li>The model beats the baseline by a wide margin (87% vs 41%), so it is learning something real.</li>
  <li><strong>"general" has the lowest precision.</strong> The confusion matrix will show which teams' tickets get dumped there. Often the labels themselves are inconsistent; a labelling guide fixes more than a fancier model.</li>
  <li><strong>Threshold choice is a business decision.</strong> At 0.7, two thirds of tickets route automatically at about 96% accuracy; the rest go to a human queue. Present the table and let operations pick.</li>
  <li><strong>Electrical recall matters most</strong> if electrical tickets include safety issues. Consider a rule: any ticket mentioning "sparks", "burning smell" or "water near socket" goes to electrical and urgent regardless of the model.</li>
  <li><strong>Next steps if not good enough:</strong> try embeddings + logistic regression; then an LLM classifier with few-shot examples for the low-confidence slice only. Compare all on the same test set and cost per 1,000 tickets.</li>
  <li><strong>In production:</strong> log predictions and the human's final team, then retrain monthly and watch for drift (new building types, new complaint wording).</li>
</ul>

<h3>Example 2 — Three customer scenarios: RAG or fine-tune?</h3>

<h4>Scenario A: "Our support bot should answer from our policy documents."</h4>
<p>An insurance-style customer has 400 policy PDFs, updated monthly. Answers must quote the policy.</p>
<ul>
  <li><strong>Failure type:</strong> missing and changing knowledge. Needs citations.</li>
  <li><strong>Decision: RAG.</strong> Index the PDFs with metadata (policy id, version, effective date). Retrieve, rerank, answer with citations, say "I don't know" when not found.</li>
  <li><strong>Why not fine-tune:</strong> monthly changes would mean monthly retraining, the model could not cite sources reliably, and it would still invent details.</li>
  <li><strong>Eval:</strong> 100 real questions with the correct policy passage; measure retrieval hit rate and answer faithfulness.</li>
</ul>

<h4>Scenario B: "Our reports must be in our exact house format, every time."</h4>
<p>A customer generates 50,000 inspection summaries a month from technician notes. Output must follow a strict 9-section template in a particular tone. A long prompt with three examples works 92% of the time and costs a lot because the prompt is 3,000 tokens long.</p>
<ul>
  <li><strong>Failure type:</strong> format consistency plus cost at high volume. The facts come from the input notes, not from outside knowledge.</li>
  <li><strong>First try:</strong> structured output (JSON schema per section, rendered into the template by code). This alone often fixes format.</li>
  <li><strong>If still short: fine-tune (SFT with LoRA) a smaller model</strong> on 1,000–2,000 reviewed note → report pairs. The short prompt plus smaller model cuts cost per call, and consistency rises.</li>
  <li><strong>Eval:</strong> schema-valid rate, section completeness, human rubric for tone, factual consistency with the notes; compare against the best-prompt baseline.</li>
</ul>

<h4>Scenario C: "Classify 2 million product reviews a day into 12 topics, cheaply."</h4>
<ul>
  <li><strong>Failure type:</strong> cost and latency at very high volume on a narrow task.</li>
  <li><strong>Step 1:</strong> use a large model with a good prompt to label 5,000–10,000 reviews. Have humans check a sample and fix errors.</li>
  <li><strong>Step 2 (cheapest):</strong> embeddings + logistic regression trained on those labels. Often good enough and nearly free to run.</li>
  <li><strong>Step 3 if needed: distil</strong> into a small fine-tuned model. Route low-confidence cases back to the large model.</li>
  <li><strong>Neither pure RAG nor a big-model call per review</strong> makes sense here. This is classical ML with an LLM as the labeller.</li>
</ul>

<table>
  <thead><tr><th>Scenario</th><th>Root need</th><th>Choice</th><th>Key metric</th></tr></thead>
  <tbody>
    <tr><td>A: policy Q&amp;A</td><td>Fresh facts + citations</td><td>RAG</td><td>Retrieval hit rate, faithfulness</td></tr>
    <tr><td>B: house-format reports</td><td>Consistent format at volume</td><td>Structured output → SFT/LoRA on a smaller model</td><td>Schema-valid rate, rubric score, cost per report</td></tr>
    <tr><td>C: review topics at scale</td><td>Cheap narrow classification</td><td>LLM labels → embeddings classifier → distil if needed</td><td>Macro F1, cost per million</td></tr>
  </tbody>
</table>

<h3>Example 3 — Sketch of a LoRA SFT run (approach, not production code)</h3>
<p>This is how I would approach it with open-weight tooling. I have not run this in production; library APIs change, so check current Hugging Face TRL and PEFT docs.</p>
<pre><code class="language-python"># sft_lora.py: illustrative outline
from datasets import load_dataset
from peft import LoraConfig
from trl import SFTTrainer, SFTConfig

train_ds = load_dataset("json", data_files="train.jsonl")["train"]
eval_ds  = load_dataset("json", data_files="val.jsonl")["train"]

peft_cfg = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05,
                      target_modules="all-linear", task_type="CAUSAL_LM")
args = SFTConfig(output_dir="out/report-lora", num_train_epochs=2,
                 learning_rate=2e-4, per_device_train_batch_size=4,
                 eval_strategy="steps", eval_steps=50, logging_steps=10)

trainer = SFTTrainer(model=BASE_MODEL_ID, train_dataset=train_ds,
                     eval_dataset=eval_ds, peft_config=peft_cfg, args=args)
trainer.train()
trainer.save_model("out/report-lora")      # small adapter, not a full model copy</code></pre>
<p>What I would watch: eval loss vs train loss each step, then the real task eval (schema-valid rate, rubric) against the best-prompt baseline. Two epochs is a cautious start on small data.</p>

<h3>Example 4 — Quick model-selection calculation</h3>
<p>Scenario B: 50,000 reports a month, 3,000 input tokens and 700 output tokens each with the long prompt.</p>
<ul>
  <li>Input: 50,000 × 3,000 = 150M tokens. Output: 50,000 × 700 = 35M tokens.</li>
  <li>With a fine-tuned smaller model and a 400-token prompt: input drops to 20M tokens, and the per-token price is lower.</li>
  <li>Plug in current prices (check current docs) to see the monthly saving, then subtract training, eval and maintenance effort. If the saving is small, prompt caching on the long prompt may be the simpler win.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Accuracy on imbalanced data</h3>
<p>Only 2% of tickets are urgent. A model that never says "urgent" scores 98% accuracy and is useless. Report precision, recall and PR-AUC for the rare class.</p>

<h3>2. Leakage through time or groups</h3>
<p>Random split on tickets lets the model see the same tenant's near-identical tickets in train and test. Scores look great, then drop in production. Split by time or by entity.</p>

<h3>3. Tuning on the test set</h3>
<p>Trying ten thresholds and reporting the best one on test. The number is optimistic. Tune on validation, report test once.</p>

<h3>4. Label noise</h3>
<p>Two dispatchers route the same kind of ticket differently. The model cannot beat the disagreement between humans. Measure human agreement on a sample first; it is your realistic ceiling.</p>

<h3>5. Distribution shift</h3>
<p>The model was trained on residential buildings and the customer adds offices. New words, new categories, accuracy drops. Monitor input mix and confidence over time, and retrain.</p>

<h3>6. Context window is not memory</h3>
<p>Stuffing 150 pages into a long context does not mean the model uses all of it well. Facts in the middle are often missed, and cost grows with every token. Retrieve the relevant parts instead.</p>

<h3>7. Token counts differ from word counts</h3>
<p>Code, numbers, non-English text and IDs use more tokens per character. Estimate cost with the provider's token counter on real samples, not by counting words.</p>

<h3>8. Fine-tune catastrophic forgetting</h3>
<p>Too many epochs on narrow data and the model gets worse at everything else, including following safety rules or saying "I don't know". Use LoRA, few epochs, and a regression eval on general tasks.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Fine-tuning for knowledge</h3>
<p>Training on the product catalogue so the model "knows" prices. It learns the style, still hallucinates numbers, and every update needs a retrain. Use RAG for facts.</p>

<h3>Anti-pattern 2 — No baseline</h3>
<p>"Our fine-tuned model scores 85%." Compared to what? Always compare against the most-common-class baseline and against the best prompt on the base model.</p>

<h3>Anti-pattern 3 — Big messy training set</h3>
<p>Dumping 100,000 raw chat logs with mixed quality into fine-tuning. The model learns the average, including the bad answers. Curate a smaller, consistent set.</p>

<h3>Anti-pattern 4 — Eval examples in the training data</h3>
<p>Duplicates or near-duplicates leak from the eval set into training. Scores jump for no real reason. Deduplicate across splits before training.</p>

<h3>Anti-pattern 5 — Biggest model for everything</h3>
<p>A frontier model classifies tickets into four buckets at high cost and latency. A small model, or even logistic regression, would pass the same eval. Pick the smallest model that passes.</p>

<h3>Anti-pattern 6 — Default 0.5 threshold</h3>
<p>Leaving the decision threshold at 0.5 without looking at the costs of each error. Choose it from the precision/recall table and the business cost, as with a face-match threshold.</p>

<h3>Anti-pattern 7 — Forgetting the maintenance cost</h3>
<p>A fine-tuned model ships and nobody owns it. The base model is retired a year later and there is no pipeline to retrain. Keep data, scripts, eval set and a retrain plan in the repo.</p>

<h3>Anti-pattern 8 — Sending customer data to training without consent</h3>
<p>Raw tickets with names and phone numbers used as training data without approval. Redact PII, get written sign-off, and check data residency. See <a href="#/topic/fde-security-compliance">Security &amp; Compliance</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. Explain precision and recall to a non-technical customer.</div>
  <div class="qa-answer">
    <p>Precision: when the system raises a flag, how often is it right. Recall: of all the real cases out there, how many did it catch. You usually trade one for the other by moving a threshold. If missing a case is expensive, such as an urgent safety ticket, we favour recall and accept more false alarms. If false alarms are expensive, such as auto-closing tickets or letting the wrong person through a face check, we favour precision.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Why do we need train, validation and test sets?</div>
  <div class="qa-answer">
    <p>Train is where the model learns. Validation is where I tune settings and thresholds, and I may look at it many times. Test is touched once at the end to get an honest estimate of real-world performance. If I tune on the test set, the score becomes optimistic. When data has time order or repeated entities, I split by time or by entity to avoid leakage.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What is overfitting and how do you detect and fix it?</div>
  <div class="qa-answer">
    <p>The model memorises training data, including noise, and does worse on new data. You see it when training score keeps improving while validation score stalls or drops. Fixes: more or cleaner data, a simpler model, regularisation, early stopping, fewer features. For LLM fine-tuning: fewer epochs, LoRA instead of full tuning, and a regression eval on general tasks.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. When is ROC-AUC the wrong metric?</div>
  <div class="qa-answer">
    <p>When positives are very rare, ROC-AUC can look high because there are so many easy negatives. PR-AUC shows the trade-off for the rare class more honestly. Also, AUC measures ranking across all thresholds, but in production you run at one threshold, so I also report precision and recall at the chosen operating point.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Explain tokens, embeddings and context windows simply.</div>
  <div class="qa-answer">
    <p>Tokens are the pieces text is cut into, roughly a short word or part of a word. Models read and write tokens, and you pay per token. An embedding is a list of numbers representing meaning, so similar texts have similar vectors; we use them for search and clustering. The context window is how many tokens the model can consider at once, including its own answer. Bigger windows help, but cost grows with every token and details in the middle can be missed, so retrieval is still useful.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. A customer says "we want to fine-tune a model on our data". How do you respond?</div>
  <div class="qa-answer">
    <p>I ask what problem they see today and what "our data" is. If they want the model to know facts from their documents, that is RAG: it stays current and gives citations. If they want consistent format, tone or a narrow task at lower cost, fine-tuning may fit, but only after a strong prompt and structured output have been tried. I propose building a small eval set first, testing the cheaper options, and fine-tuning only if the eval shows a clear gap. I also raise data privacy, ownership and retraining cost.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. What are SFT, LoRA and DPO?</div>
  <div class="qa-answer">
    <p>SFT is supervised fine-tuning: train on input and ideal-output pairs so the model copies that behaviour. LoRA is a parameter-efficient way to do it: freeze the base model and train small adapter matrices, which is cheaper, faster and lets you keep several adapters for different tasks. DPO is a preference method: give pairs of a better and a worse answer to the same prompt and push the model toward the better one, usually after SFT. I understand these at a conceptual level and would follow the provider's or library's current docs to run them.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How would you prepare data for fine-tuning?</div>
  <div class="qa-answer">
    <p>Define the exact input and output format and a labelling guide. Pull real examples, remove PII, and have experts fix or write the ideal outputs. Make them consistent in tone and structure. Cover edge cases and "can't answer" cases. Deduplicate, and keep a held-out eval set that never enters training. Start with a few hundred high-quality examples, measure, and add data where the eval is weak.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you evaluate whether a fine-tune was worth it?</div>
  <div class="qa-answer">
    <p>On the same held-out set, compare the fine-tuned model against the base model with my best prompt, and RAG if relevant. Measure the task metric, cost per request and latency. Run regression checks for general skills, safety and refusals. Then shadow it on live traffic. It is worth it only if it clearly beats the best prompt on quality, or matches it at meaningfully lower cost, after counting training and maintenance effort.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. What is distillation and when would you use it?</div>
  <div class="qa-answer">
    <p>Using a large model as a teacher to produce outputs for many real inputs, reviewing them, and training a small student model on those pairs. The student does one narrow task almost as well, much faster and cheaper. I would use it for high-volume tasks like classification or extraction where the big model already works but costs too much. I would check the provider's terms first and keep low-confidence cases routed to the big model.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. How do you choose a model for a new LLM feature?</div>
  <div class="qa-answer">
    <p>Build the eval set first. Run two or three candidate models of different sizes. Pick the cheapest one that meets the quality bar at the needed latency, and check context window, data residency and hosting needs. For mixed traffic I route: a small model handles most requests and escalates hard ones. I estimate monthly cost from request volume and token counts and use caching or batch APIs where they fit.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. Would you use an LLM or a classical model to route support tickets?</div>
  <div class="qa-answer">
    <p>If there are thousands of labelled historical tickets and a fixed set of teams, I would start with a classical baseline: TF-IDF or embeddings with logistic regression. It is cheap, fast and explainable. I would use an LLM for the low-confidence slice, or if there are few labels, or if routing needs reasoning over long text. The decision comes from comparing both on the same test set, with cost per thousand tickets next to F1.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. Tell me about ML you have done hands-on.</div>
  <div class="qa-answer">
    <p>I built on-device face recognition in Kotlin with OpenCV for a fleet of kiosks. The real lessons were practical: choosing a match threshold by weighing false accepts against false rejects, testing in real lighting on real devices instead of clean samples, and handling field conditions that the lab did not show. I have not trained or fine-tuned LLMs myself; on the LLM side my hands-on work is a Claude API prototype with tool calling, plus daily use of Claude Code.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Picks metrics and thresholds from the business cost of each type of error.</li>
    <li>Splits data by time or entity when needed and never tunes on the test set.</li>
    <li>Always compares against a baseline.</li>
    <li>Climbs prompt → RAG → fine-tune in order, and says RAG is for facts, fine-tuning for behaviour and cost.</li>
    <li>Explains SFT, LoRA, DPO and distillation simply, and treats data quality as the main lever.</li>
    <li>Includes serving, cost and long-term ownership in the fine-tuning decision.</li>
  </ul>
</div>
` },

  ]
});
