window.PREP_SITE.registerTopic({
  id: "fde-llm-frameworks",
  module: "ai",
  title: "LLM Frameworks (LangChain, LlamaIndex, LangGraph)",
  estimatedReadTime: "45 min",
  tags: ["ai","llm","langchain","langgraph","llamaindex","dspy","vercel-ai-sdk","agents-sdk","vector-db","observability","fde"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">An LLM framework is a library that wraps model calls, prompts, tools, retrieval and agent loops behind <strong>common building blocks</strong>. LangChain gives you composable pieces, LangGraph gives you a stateful graph for agents with checkpoints and human approval, and LlamaIndex is built around getting your data indexed and queried for RAG.</p>
  <p class="interview-say-why"><span>Why it matters</span> Frameworks speed up the first prototype, but they add abstraction and version churn. An FDE has to know when a framework helps and when a plain SDK call is clearer, and has to keep the framework thin enough to swap out.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the summary. I can walk through when I'd pick LangGraph over a hand-written loop, or show the same RAG pipeline in plain SDK versus a framework."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">Frameworks are <strong>optional scaffolding around the same three things</strong>: a model call, tool calls, and retrieval. Start with the plain SDK, add a framework when you need what it is genuinely good at (graph state and checkpoints, many data loaders, provider swapping, tracing), and keep it behind your own thin interface.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Plain SDK first:</strong> a single call, a small RAG endpoint, or a simple tool loop is 50–150 lines of readable code. Most FDE job descriptions are tool-agnostic. They want you to understand the primitives.</li>
    <li><strong>LangChain:</strong> runnables composed with <code>|</code> (LCEL), prompt templates, chat model wrappers, output parsers / structured output, tools, retrievers. Good for provider swapping and quick chains.</li>
    <li><strong>LangGraph:</strong> a state machine for agents. Typed state, nodes (functions), edges (fixed or conditional), a checkpointer that saves state after each step, <code>interrupt</code> for human approval, and resume by thread id. This is the most useful piece for production agents.</li>
    <li><strong>LlamaIndex:</strong> data-first. Readers/loaders → node parsers (chunking) → index (vector, summary, keyword) → retriever → query engine (retrieve + synthesize). Strong on ingestion and many file formats.</li>
    <li><strong>Other options:</strong> provider Agents SDKs (Anthropic, OpenAI), Vercel AI SDK for TypeScript, Haystack (pipelines), DSPy (optimise prompts as programs), CrewAI (role-based multi-agent).</li>
    <li><strong>Vector stores:</strong> pgvector if you already run Postgres; Pinecone for managed scale; Weaviate and Qdrant for open-source with filtering; Chroma for local prototypes.</li>
    <li><strong>Observability:</strong> trace every model and tool call as spans under one run id. LangSmith (LangChain-native), Langfuse (open-source), OpenTelemetry GenAI conventions (vendor-neutral).</li>
    <li><strong>Version churn is real:</strong> these libraries changed import paths and core APIs several times. Pin versions, wrap them behind your own interfaces, and keep business logic out of framework classes.</li>
    <li><strong>Debuggability test:</strong> if you cannot print the exact prompt that went to the model, the abstraction is too thick.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Choosing a framework because the demo was short.</strong> A ten-line LangChain demo hides prompts, retries and parsing. In production you need to see and change all of those. Fix: decide what you need (state, checkpoints, loaders, tracing), check the framework's default prompts, pin the version, and wrap it so the rest of the code calls <em>your</em> <code>answer_question()</code>, not the library.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I start with the provider SDK so I understand exactly what goes to the model. I reach for LangGraph when I need durable state, checkpoints and a human approval step, and for LlamaIndex when ingestion of messy sources is the hard part."</div>
  <div class="revision-say">"Whatever framework the customer uses, I keep it thin: my own interfaces for retrieve, generate and tools, pinned versions, and tracing on every call, so swapping it later is a small change."</div>
  <div class="revision-say">"I haven't shipped LangChain or LlamaIndex in production. I've built tool calling directly on the Claude API, so I know the primitives these frameworks wrap, and I'd evaluate them on that basis."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What an LLM framework actually is</h3>
<p>Every LLM application is built from the same few primitives:</p>
<ul>
  <li><strong>A model call</strong>: messages in, text or a tool call out. See <a href="#/topic/ai-llm-integration">LLM Integrations</a>.</li>
  <li><strong>A prompt</strong>: a template with variables. See <a href="#/topic/ai-prompts">Prompt Engineering</a>.</li>
  <li><strong>Tools</strong>: functions the model may ask you to run. See <a href="#/topic/ai-agents-tools">Agents, Tool Use &amp; MCP</a>.</li>
  <li><strong>Retrieval</strong>: find relevant text and put it in the prompt. See <a href="#/topic/ai-rag">RAG</a> and <a href="#/topic/ai-vector-search">Vector Search</a>.</li>
  <li><strong>Control flow</strong>: chains, branches, loops, retries, human approval.</li>
  <li><strong>Observability</strong>: traces and evals. See <a href="#/topic/ai-evals">Evals &amp; Guardrails</a>.</li>
</ul>
<p>A framework gives each primitive a standard interface, so you can plug pieces together and swap one provider or vector store for another. That is the whole value proposition. It does not make the model smarter.</p>

<h3>Why FDE interviews ask about this</h3>
<ul>
  <li><strong>Customers already use them.</strong> You will walk into a codebase built on LangChain 0.1, or a team that wants "a LangGraph agent". You need to read it, debug it and maybe migrate it.</li>
  <li><strong>JDs list them but rarely require them.</strong> Most FDE job descriptions say "experience with LLM frameworks such as LangChain or LlamaIndex, or equivalent". The interviewer wants to see judgment: when a framework helps, when it hurts.</li>
  <li><strong>Debugging through layers is a real skill.</strong> When an answer is wrong, you must find the exact prompt, retrieved chunks and tool results, even if three library classes built them.</li>
</ul>

<h3>Framework vs plain SDK: the honest trade-off</h3>
<table>
  <thead><tr><th></th><th>Plain provider SDK</th><th>Framework</th></tr></thead>
  <tbody>
    <tr><td>Time to first demo</td><td>Slower for complex flows</td><td>Fast, lots of ready pieces</td></tr>
    <tr><td>Seeing the exact prompt</td><td>Always: you wrote it</td><td>Needs tracing or digging into defaults</td></tr>
    <tr><td>Newest model features</td><td>Available on day one</td><td>Arrive when the wrapper is updated</td></tr>
    <tr><td>Swapping providers</td><td>You write an adapter</td><td>Usually one line</td></tr>
    <tr><td>Durable state, checkpoints, resume</td><td>You build it (DB + queue)</td><td>LangGraph gives it to you</td></tr>
    <tr><td>Many data loaders (PDF, Notion, Drive)</td><td>You pick libraries</td><td>LlamaIndex / LangChain have hundreds</td></tr>
    <tr><td>Dependency weight and churn</td><td>One small package</td><td>Many packages, frequent breaking changes</td></tr>
    <tr><td>Onboarding new engineers</td><td>Plain code anyone can read</td><td>Must learn the framework's concepts</td></tr>
  </tbody>
</table>

<h3>A simple decision rule</h3>
<ol>
  <li><strong>One call or a fixed short chain?</strong> Plain SDK.</li>
  <li><strong>RAG over a few clean sources?</strong> Plain SDK plus a vector store client. Maybe LlamaIndex if ingestion is messy.</li>
  <li><strong>Agent with long-running state, approvals, resume after crash?</strong> LangGraph (or a provider Agents SDK, or your own state machine on a durable workflow engine).</li>
  <li><strong>TypeScript web app with streaming chat UI?</strong> Vercel AI SDK.</li>
  <li><strong>Many prompts you want to tune automatically against a metric?</strong> DSPy.</li>
  <li><strong>The customer already standardised on one?</strong> Use theirs, keep your part thin, and do not start a rewrite war.</li>
</ol>

<h3>My own angle</h3>
<p>I built a prototype homeowner assistant directly on the Claude API with tool calling: read-only, tightly scoped tools and a rule-based offline fallback when the model is unavailable. I did not use a framework. That means I know exactly what a framework would be wrapping: the message list, tool schemas, the tool loop and the fallback path. I have not used LangChain or LlamaIndex in production, so for those I speak about how I would evaluate and adopt them.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>Every framework maps onto the same pipeline</h3>
<div class="diagram">
<pre>
                     ┌───────────────── YOUR APP (thin interfaces you own) ─────────────────┐
  user question ───► │  retrieve(q)  ──►  build_prompt(q, chunks)  ──►  generate(prompt)    │ ──► answer
                     │      │                     │                         │               │     + citations
                     │      ▼                     ▼                         ▼               │
                     │  vector store         prompt template           model client         │
                     │  (pgvector, Qdrant)   (string / ChatPrompt)     (SDK / ChatModel)    │
                     │      ▲                                              │               │
                     │  ingestion: load → chunk → embed → upsert          tools / loop     │
                     └──────────────────────────────────────────────────────────────────────┘
                              tracing spans around every box (LangSmith / Langfuse / OTel)

   LangChain    = a standard interface for each box, composed with  a | b | c
   LlamaIndex   = strongest on the left half: loaders, node parsers, indexes, query engines
   LangGraph    = replaces the straight arrows with a graph + saved state + interrupts
   Plain SDK    = you write each box as a normal function
</pre>
</div>

<h3>Chain vs graph</h3>
<p>A <strong>chain</strong> is a straight line: A then B then C. Most RAG and extraction jobs are chains. A <strong>graph</strong> has branches and loops: the model calls a tool, the result goes back to the model, a reviewer may reject it, and so on. Agents are graphs. LangGraph exists because chains cannot express "loop until done, pause for a human, and resume tomorrow".</p>
<div class="diagram">
<pre>
 CHAIN (LCEL)       prompt ──► model ──► parser ──► result

 GRAPH (LangGraph)
            ┌───────────────┐
   START ─► │  agent (LLM)  │ ── no tool call ──────────────────────────────► END
            └──────┬────────┘
                   │ tool call
                   ▼
          ┌──────────────────┐  read-only  ┌─────────┐
          │  route_by_risk   │ ──────────► │  tools  │ ──► back to agent
          └──────┬───────────┘             └─────────┘
                 │ write action (refund, cancel)
                 ▼
          ┌──────────────────┐   approved   ┌─────────┐
          │ human_approval   │ ───────────► │  tools  │ ──► back to agent
          │ (interrupt +     │   rejected ─► tool_result "denied by reviewer"
          │  checkpoint)     │
          └──────────────────┘
   state = { messages, customer_id, pending_action, approvals }  saved after every node
</pre>
</div>

<h3>Thin wrapper principle</h3>
<p>Think of the framework as a dependency like an ORM. Your business code should call your own functions, such as <code>retrieve()</code>, <code>generate()</code> and <code>run_support_agent()</code>. Only one module imports the framework. If the framework changes or you need to drop it, you rewrite one module, not the whole app.</p>
<div class="diagram">
<pre>
  routes / UI / jobs ──► app/ai/service.py  (your interface: answer_question, run_agent)
                                │
                                ├── app/ai/adapters/langchain_impl.py   (only file that imports langchain)
                                ├── app/ai/adapters/sdk_impl.py         (plain SDK fallback / comparison)
                                └── app/ai/prompts/*.txt                (prompts you own and version)
</pre>
</div>

<h3>Where the risk lives</h3>
<ul>
  <li><strong>Hidden prompts:</strong> built-in chains and query engines ship their own prompt templates. You must know what they say.</li>
  <li><strong>Hidden retries and timeouts:</strong> wrappers may retry silently, which doubles cost or hides errors.</li>
  <li><strong>Lag behind the provider:</strong> new features (prompt caching options, new content block types) reach the wrapper later.</li>
  <li><strong>Churn:</strong> import paths and class names change between minor versions.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p><em>API details below are illustrative. These libraries change often, so check current docs for exact import paths, class names and parameters before using any snippet.</em></p>

<h3>1. LangChain core ideas</h3>
<h4>Runnables and LCEL</h4>
<p>Almost everything in LangChain is a <strong>Runnable</strong>: an object with <code>invoke</code>, <code>batch</code>, <code>stream</code> and async versions (<code>ainvoke</code>, <code>astream</code>). LCEL (LangChain Expression Language) composes runnables with the pipe operator, so the output of one becomes the input of the next.</p>
<pre><code class="language-python">from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

prompt = ChatPromptTemplate.from_messages([
    ("system", "You summarise support tickets in one sentence."),
    ("human", "{ticket}"),
])
model = ChatAnthropic(model="claude-sonnet-5-5", max_tokens=300)   # check current docs
chain = prompt | model | StrOutputParser()

print(chain.invoke({"ticket": "The AC in flat 4B has been leaking since Monday."}))
# chain.batch([...]) runs many inputs concurrently; chain.stream(...) yields tokens</code></pre>
<ul>
  <li><strong>Prompt templates</strong>: <code>ChatPromptTemplate</code> with variables; <code>MessagesPlaceholder</code> to inject chat history.</li>
  <li><strong>Chat models</strong>: one class per provider (<code>ChatAnthropic</code>, <code>ChatOpenAI</code>…) with a shared interface.</li>
  <li><strong>Output parsers</strong>: <code>StrOutputParser</code>, JSON parsers, or (better) <code>model.with_structured_output(PydanticModel)</code>, which uses the provider's tool calling or JSON mode under the hood.</li>
  <li><strong>RunnableParallel</strong> runs branches side by side and returns a dict; <strong>RunnablePassthrough</strong> passes input through unchanged. Together they build the classic "retrieve context and keep the question" step.</li>
  <li><strong>Fallbacks and retries</strong>: <code>runnable.with_fallbacks([other])</code> and <code>.with_retry()</code>. Useful, but log them so you know when they fire.</li>
</ul>

<h4>Tools</h4>
<pre><code class="language-python">from langchain_core.tools import tool

@tool
def get_ticket_status(ticket_id: str) -&gt; str:
    """Return the current status of a maintenance ticket. Read-only."""
    return tickets_api.status(ticket_id)          # your own API client

model_with_tools = model.bind_tools([get_ticket_status])
msg = model_with_tools.invoke("What's happening with ticket T-1042?")
print(msg.tool_calls)   # [{'name': 'get_ticket_status', 'args': {'ticket_id': 'T-1042'}, 'id': '...'}]</code></pre>
<p>The docstring becomes the tool description and the type hints become the JSON schema. The model still only <em>proposes</em> the call. Something has to run it and send the result back: your loop, a prebuilt agent, or a LangGraph <code>ToolNode</code>.</p>

<h4>Retrievers</h4>
<p>A retriever is a runnable that takes a string and returns a list of <code>Document</code> objects (text plus metadata). Vector stores expose one with <code>vectorstore.as_retriever(search_kwargs={"k": 5})</code>. Because retrievers are runnables, they slot straight into an LCEL chain.</p>

<h3>2. LangGraph core ideas</h3>
<table>
  <thead><tr><th>Concept</th><th>What it is</th><th>Why you care</th></tr></thead>
  <tbody>
    <tr><td>State</td><td>A typed dict (or Pydantic model) shared by all nodes. Fields can have <em>reducers</em>, for example "append to messages" instead of "replace".</td><td>One clear place for everything the agent knows.</td></tr>
    <tr><td>Node</td><td>A plain function <code>state -&gt; partial state update</code>.</td><td>Each step is testable on its own.</td></tr>
    <tr><td>Edge</td><td>Fixed (<code>add_edge(a, b)</code>) or conditional (<code>add_conditional_edges(a, router_fn)</code>).</td><td>Control flow is explicit and drawable.</td></tr>
    <tr><td>Checkpointer</td><td>Saves state after each step (in memory, SQLite, Postgres). Keyed by <code>thread_id</code>.</td><td>Resume after crash, multi-turn memory, time-travel debugging.</td></tr>
    <tr><td>Interrupt</td><td>Pause the graph (e.g. <code>interrupt(payload)</code> inside a node) and wait for outside input; resume with a command carrying the answer.</td><td>Human-in-the-loop approvals that survive restarts.</td></tr>
    <tr><td>Subgraphs / multi-agent</td><td>A node can itself be a compiled graph. Supervisor and handoff patterns are built from this.</td><td>Split a big agent into focused ones, each with its own tools.</td></tr>
  </tbody>
</table>
<pre><code class="language-python">from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages

class State(TypedDict):
    messages: Annotated[list, add_messages]   # reducer: append, don't overwrite
    customer_id: str

def call_model(state: State) -&gt; dict:
    reply = model_with_tools.invoke(state["messages"])
    return {"messages": [reply]}

def should_continue(state: State) -&gt; str:
    last = state["messages"][-1]
    return "tools" if getattr(last, "tool_calls", None) else END

g = StateGraph(State)
g.add_node("agent", call_model)
g.add_node("tools", tool_node)                # e.g. langgraph.prebuilt.ToolNode([...])
g.add_edge(START, "agent")
g.add_conditional_edges("agent", should_continue, ["tools", END])
g.add_edge("tools", "agent")
app = g.compile(checkpointer=checkpointer)    # check current docs for checkpointer classes

app.invoke({"messages": [("user", "Where is my refund?")], "customer_id": "C-77"},
           config={"configurable": {"thread_id": "conv-123"}})</code></pre>
<p>The <code>thread_id</code> is the key. Calling again with the same thread id continues the same conversation from the saved state.</p>

<h4>Multi-agent patterns in LangGraph</h4>
<ul>
  <li><strong>Supervisor</strong>: one routing agent picks which specialist agent runs next.</li>
  <li><strong>Handoff / swarm</strong>: agents pass control to each other with a handoff tool.</li>
  <li><strong>Hierarchical</strong>: supervisors of supervisors. Rarely needed.</li>
</ul>
<p>Multi-agent costs many more tokens and adds failure points. Use it only when single-agent quality is measured and found lacking. See <a href="#/topic/ai-agents-tools">Agents, Tool Use &amp; MCP</a>.</p>

<h3>3. LlamaIndex core ideas</h3>
<table>
  <thead><tr><th>Stage</th><th>LlamaIndex piece</th><th>What it does</th></tr></thead>
  <tbody>
    <tr><td>Load</td><td>Readers (<code>SimpleDirectoryReader</code>, LlamaHub connectors)</td><td>Turn files, Notion, Drive, Slack, DBs into <code>Document</code> objects.</td></tr>
    <tr><td>Parse / chunk</td><td>Node parsers (<code>SentenceSplitter</code>, markdown, semantic, hierarchical)</td><td>Split documents into <code>Node</code>s with metadata and relationships.</td></tr>
    <tr><td>Transform</td><td>Ingestion pipeline (parsers, metadata extractors, embedding) with a cache</td><td>Repeatable ingestion; skips unchanged documents.</td></tr>
    <tr><td>Index</td><td><code>VectorStoreIndex</code>, <code>SummaryIndex</code>, keyword / property-graph indexes</td><td>Store nodes so they can be found again.</td></tr>
    <tr><td>Retrieve</td><td>Retrievers (top-k, hybrid, auto-merging, recursive)</td><td>Pick the nodes for a query.</td></tr>
    <tr><td>Post-process</td><td>Node postprocessors (rerankers, similarity cutoff, metadata filters)</td><td>Clean up and reorder results.</td></tr>
    <tr><td>Answer</td><td>Query engine / chat engine with a response synthesizer</td><td>Retrieve, then generate an answer with sources.</td></tr>
    <tr><td>Orchestrate</td><td>Workflows (event-driven steps) and agents</td><td>Multi-step and agentic flows.</td></tr>
  </tbody>
</table>
<p>The default <code>index.as_query_engine()</code> is a full RAG pipeline in one line. That is great for a first test and dangerous for production, because the chunk size, top-k, prompt and synthesis mode are all defaults you did not choose. Set them explicitly.</p>

<h3>4. Other options and how they compare</h3>
<table>
  <thead><tr><th>Option</th><th>Language</th><th>Main idea</th><th>Best fit</th><th>Watch out for</th></tr></thead>
  <tbody>
    <tr><td>Plain provider SDK</td><td>Py, TS, others</td><td>Direct API calls</td><td>Most production services; full control</td><td>You build state, retries, tracing yourself</td></tr>
    <tr><td>LangChain</td><td>Py, JS</td><td>Standard interfaces + LCEL composition</td><td>Quick chains, provider swapping, integrations</td><td>Abstraction depth, churn</td></tr>
    <tr><td>LangGraph</td><td>Py, JS</td><td>Stateful graphs, checkpoints, interrupts</td><td>Production agents with HITL and resume</td><td>Learning curve; graph design still your job</td></tr>
    <tr><td>LlamaIndex</td><td>Py, TS</td><td>Data ingestion, indexing, query engines</td><td>Document-heavy RAG, many sources</td><td>Hidden defaults in query engines</td></tr>
    <tr><td>Anthropic / OpenAI Agents SDKs</td><td>Py, TS</td><td>Provider-built agent loop, tools, handoffs, guardrails</td><td>Agents on one provider, close to the API</td><td>Provider lock-in; check feature set in current docs</td></tr>
    <tr><td>Vercel AI SDK</td><td>TS</td><td>Unified <code>generateText</code> / <code>streamText</code>, tools, React hooks for streaming UI</td><td>Next.js / React chat apps, a natural fit for a React engineer</td><td>Server-side agent state is still your job</td></tr>
    <tr><td>Haystack</td><td>Py</td><td>Typed component pipelines</td><td>Search / RAG pipelines, enterprise teams</td><td>Smaller ecosystem</td></tr>
    <tr><td>DSPy</td><td>Py</td><td>Write "signatures" and modules; an optimiser tunes prompts and few-shot examples against a metric</td><td>Many prompts you want tuned against an eval set</td><td>Needs a good metric and labelled data; different mental model</td></tr>
    <tr><td>CrewAI</td><td>Py</td><td>Role-based agents ("researcher", "writer") collaborating on tasks</td><td>Quick multi-agent prototypes</td><td>Hard to control and test; multi-agent cost</td></tr>
  </tbody>
</table>

<h3>5. Vector database options (brief)</h3>
<p>The deep dive is in <a href="#/topic/ai-vector-search">Vector Search</a>. For framework choice, what matters is that every framework has adapters for all of these.</p>
<table>
  <thead><tr><th>Store</th><th>Type</th><th>Pick it when</th></tr></thead>
  <tbody>
    <tr><td>pgvector</td><td>Postgres extension</td><td>You already run Postgres. Vectors live next to your rows, so joins, filters and permissions are simple. Fine up to millions of vectors with HNSW.</td></tr>
    <tr><td>Pinecone</td><td>Managed SaaS</td><td>You want no ops and large scale, and the customer accepts a SaaS vendor.</td></tr>
    <tr><td>Weaviate</td><td>Open source / managed</td><td>You want built-in hybrid (keyword + vector) search and modules.</td></tr>
    <tr><td>Qdrant</td><td>Open source / managed (Rust)</td><td>You need fast filtered search and easy self-hosting.</td></tr>
    <tr><td>Chroma</td><td>Embedded / local</td><td>Prototypes, notebooks, tests. Rarely the final production choice.</td></tr>
  </tbody>
</table>
<p>FDE default: if the customer has Postgres and data residency rules, start with pgvector. Fewer moving parts and one place to enforce access control.</p>

<h3>6. Observability and tracing</h3>
<ul>
  <li><strong>LangSmith</strong>: LangChain's hosted tracing and eval platform. Turn it on with environment variables and every chain and graph step shows up as a nested trace. Also works with non-LangChain code through decorators.</li>
  <li><strong>Langfuse</strong>: open-source, self-hostable tracing, prompt management and evals. Integrates with LangChain, LlamaIndex and plain SDKs. Often preferred when data must stay in the customer's cloud.</li>
  <li><strong>OpenTelemetry</strong>: vendor-neutral spans with emerging GenAI semantic conventions (model, token counts, etc.). Fits into whatever the customer already uses (Datadog, Grafana, Honeycomb). See <a href="#/topic/be-observability">Observability</a>.</li>
</ul>
<p>What to capture per span: run id, user or tenant id (hashed if needed), model id, prompt version, input and output tokens, latency, cost, tool name and arguments, retrieved document ids, and errors. Redact PII before export.</p>

<h3>7. Keeping frameworks thin</h3>
<ol>
  <li><strong>Pin exact versions</strong> in <code>requirements.txt</code> / lock file. Upgrade on purpose, with your eval set as the regression test.</li>
  <li><strong>Own your prompts.</strong> Keep them in your repo as files or constants, with versions. Do not rely on a framework's default prompt.</li>
  <li><strong>One adapter module</strong> imports the framework. Everything else calls your interface.</li>
  <li><strong>Own your data models.</strong> Convert framework <code>Document</code> / <code>Node</code> objects into your own types at the boundary.</li>
  <li><strong>Trace from day one</strong>, so you can compare behaviour before and after an upgrade.</li>
  <li><strong>Keep a plain-SDK path</strong> for the critical call, so you can bypass the framework when debugging.</li>
</ol>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p><em>All three versions below solve the same task: answer a question about a property management handbook, with citations. Library APIs are illustrative; check current docs before use.</em></p>

<h3>Example 1 — RAG Q&amp;A with the plain Anthropic SDK</h3>
<pre><code class="language-python"># rag_sdk.py: plain SDK + pgvector. Every prompt and parameter is visible.
import anthropic
import psycopg
from embeddings import embed            # your embedding client (any provider)

client = anthropic.Anthropic()
MODEL = "claude-sonnet-5-5"             # check current docs for model ids

SYSTEM = """You answer questions about the property handbook.
Use only the sources provided. Cite sources like [S1].
If the sources do not contain the answer, say you don't know."""

def retrieve(question: str, k: int = 5) -&gt; list[dict]:
    qvec = embed(question)
    with psycopg.connect(DB_URL) as conn:
        rows = conn.execute(
            """SELECT id, title, content
               FROM handbook_chunks
               ORDER BY embedding &lt;=&gt; %s::vector
               LIMIT %s""",
            (qvec, k),
        ).fetchall()
    return [{"id": r[0], "title": r[1], "content": r[2]} for r in rows]

def answer(question: str) -&gt; dict:
    chunks = retrieve(question)
    sources = "\\n\\n".join(
        f'&lt;source id="S{i+1}" title="{c["title"]}"&gt;\\n{c["content"]}\\n&lt;/source&gt;'
        for i, c in enumerate(chunks)
    )
    resp = client.messages.create(
        model=MODEL,
        max_tokens=800,
        system=SYSTEM,
        messages=[{"role": "user",
                   "content": f"&lt;sources&gt;\\n{sources}\\n&lt;/sources&gt;\\n\\nQuestion: {question}"}],
    )
    return {"answer": resp.content[0].text,
            "sources": [c["id"] for c in chunks],
            "usage": resp.usage}</code></pre>
<p><strong>About 40 lines.</strong> You can see the SQL, the prompt, the token usage. Adding reranking, hybrid search or caching means editing code you already understand.</p>

<h3>Example 2 — The same RAG Q&amp;A with LangChain (LCEL)</h3>
<pre><code class="language-python"># rag_langchain.py: same behaviour, composed from runnables. Check current docs.
from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableParallel, RunnablePassthrough
from langchain_postgres import PGVector          # package names change; verify

store = PGVector(connection=DB_URL, collection_name="handbook", embeddings=embedder)
retriever = store.as_retriever(search_kwargs={"k": 5})

def format_docs(docs):
    return "\\n\\n".join(
        f'&lt;source id="S{i+1}" title="{d.metadata.get("title", "")}"&gt;\\n{d.page_content}\\n&lt;/source&gt;'
        for i, d in enumerate(docs)
    )

prompt = ChatPromptTemplate.from_messages([
    ("system", SYSTEM),                                  # same prompt you own
    ("human", "&lt;sources&gt;\\n{context}\\n&lt;/sources&gt;\\n\\nQuestion: {question}"),
])
model = ChatAnthropic(model="claude-sonnet-5-5", max_tokens=800)

# keep the docs so we can return citations, not just the string
retrieve_step = RunnableParallel(docs=retriever, question=RunnablePassthrough())
answer_step = (
    {"context": lambda x: format_docs(x["docs"]), "question": lambda x: x["question"]}
    | prompt | model | StrOutputParser()
)
chain = retrieve_step.assign(answer=answer_step)

result = chain.invoke("How many days notice for a rent increase?")
print(result["answer"], [d.metadata["id"] for d in result["docs"]])</code></pre>
<p><strong>What you gained:</strong> swap <code>ChatAnthropic</code> or <code>PGVector</code> for another provider in one line, free <code>.stream()</code> and <code>.batch()</code>, and LangSmith traces with zero extra code. <strong>What you paid:</strong> one more layer to learn, and the vector store's table layout is now owned by the library.</p>

<h3>Example 3 — The same RAG Q&amp;A with LlamaIndex</h3>
<pre><code class="language-python"># rag_llamaindex.py: data-first. Check current docs for imports and settings.
from llama_index.core import SimpleDirectoryReader, VectorStoreIndex, StorageContext, Settings
from llama_index.core.node_parser import SentenceSplitter
from llama_index.core.prompts import PromptTemplate
from llama_index.llms.anthropic import Anthropic
from llama_index.vector_stores.postgres import PGVectorStore

Settings.llm = Anthropic(model="claude-sonnet-5-5", max_tokens=800)
Settings.embed_model = embed_model              # pick explicitly; don't rely on the default

# --- ingestion (run as a job, not per request) ---
docs = SimpleDirectoryReader("./handbook", recursive=True).load_data()   # PDF, DOCX, MD...
splitter = SentenceSplitter(chunk_size=512, chunk_overlap=64)            # explicit, not default
vector_store = PGVectorStore.from_params(...)                            # connection details
storage = StorageContext.from_defaults(vector_store=vector_store)
index = VectorStoreIndex.from_documents(docs, storage_context=storage,
                                        transformations=[splitter])

# --- query ---
qa_prompt = PromptTemplate(
    "You answer questions about the property handbook using only the context.\\n"
    "Context:\\n{context_str}\\n\\nQuestion: {query_str}\\n"
    "If the context does not contain the answer, say you don't know.\\n"
)
engine = index.as_query_engine(similarity_top_k=5, text_qa_template=qa_prompt)
resp = engine.query("How many days notice for a rent increase?")
print(resp.response)
for n in resp.source_nodes:
    print(n.node.metadata.get("file_name"), round(n.score or 0, 3))</code></pre>
<p><strong>What you gained:</strong> loaders for many file types, chunking with metadata, and a ready query engine with source nodes. <strong>What you paid:</strong> unless you override them, the chunk size, prompt, embedding model and response mode are all defaults.</p>

<h3>Side-by-side summary</h3>
<table>
  <thead><tr><th></th><th>Plain SDK</th><th>LangChain</th><th>LlamaIndex</th></tr></thead>
  <tbody>
    <tr><td>Lines (query path)</td><td>~40</td><td>~30</td><td>~15 + ingestion</td></tr>
    <tr><td>Exact prompt visible</td><td>Yes</td><td>Yes (you supplied it)</td><td>Only if overridden</td></tr>
    <tr><td>Ingestion help</td><td>None</td><td>Loaders + splitters</td><td>Strongest</td></tr>
    <tr><td>Provider swap</td><td>Write an adapter</td><td>One line</td><td>One line</td></tr>
    <tr><td>Tracing</td><td>Add OTel / Langfuse</td><td>LangSmith built in</td><td>Callbacks / integrations</td></tr>
    <tr><td>My pick</td><td colspan="3">Plain SDK for a small, stable corpus. LlamaIndex for ingestion if sources are many and messy, with the query path still in plain SDK or a thin wrapper.</td></tr>
  </tbody>
</table>

<h3>Example 4 — LangGraph support agent with an approval step</h3>
<p>A property support agent can look up tickets and tenants (read-only) and can issue a goodwill credit (a write). Credits must be approved by a human. The run must survive a server restart while waiting.</p>
<pre><code class="language-python"># support_graph.py: illustrative; check current LangGraph docs for interrupt/Command APIs.
from typing import Annotated, TypedDict, Optional
from langchain_anthropic import ChatAnthropic
from langchain_core.messages import ToolMessage
from langchain_core.tools import tool
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.types import interrupt, Command

@tool
def get_ticket(ticket_id: str) -&gt; str:
    """Look up a maintenance ticket. Read-only."""
    return tickets_api.get(ticket_id)

@tool
def issue_credit(tenant_id: str, amount: float, reason: str) -&gt; str:
    """Issue a goodwill credit to a tenant's account. WRITE ACTION: needs approval."""
    return billing_api.credit(tenant_id, amount, reason, idempotency_key=current_run_key())

READ_TOOLS = {"get_ticket": get_ticket}
WRITE_TOOLS = {"issue_credit": issue_credit}

class State(TypedDict):
    messages: Annotated[list, add_messages]
    tenant_id: str

model = ChatAnthropic(model="claude-sonnet-5-5", max_tokens=1000).bind_tools(
    [get_ticket, issue_credit])

def agent(state: State) -&gt; dict:
    return {"messages": [model.invoke(state["messages"])]}

def route(state: State) -&gt; str:
    calls = getattr(state["messages"][-1], "tool_calls", []) or []
    if not calls:
        return END
    return "approval" if any(c["name"] in WRITE_TOOLS for c in calls) else "run_tools"

def run_tools(state: State) -&gt; dict:
    out = []
    for c in state["messages"][-1].tool_calls:
        fn = READ_TOOLS.get(c["name"]) or WRITE_TOOLS.get(c["name"])
        try:
            result = fn.invoke(c["args"])
        except Exception as e:                       # errors go back as results
            result = f"ERROR: {e}"
        out.append(ToolMessage(content=str(result), tool_call_id=c["id"]))
    return {"messages": out}

def approval(state: State) -&gt; Command:
    calls = state["messages"][-1].tool_calls
    writes = [c for c in calls if c["name"] in WRITE_TOOLS]
    # Pauses here. State is checkpointed. Resumes when a human answers.
    decision = interrupt({"type": "approve_write", "actions": writes})
    if decision.get("approved"):
        return Command(goto="run_tools")
    denied = [ToolMessage(content="Denied by reviewer: " + decision.get("note", ""),
                          tool_call_id=c["id"]) for c in calls]
    return Command(goto="agent", update={"messages": denied})

g = StateGraph(State)
g.add_node("agent", agent)
g.add_node("run_tools", run_tools)
g.add_node("approval", approval)
g.add_edge(START, "agent")
g.add_conditional_edges("agent", route, ["run_tools", "approval", END])
g.add_edge("run_tools", "agent")
graph = g.compile(checkpointer=postgres_checkpointer)   # durable, not in-memory</code></pre>
<p>Driving it from an API:</p>
<pre><code class="language-python"># POST /support/messages: start or continue a conversation
cfg = {"configurable": {"thread_id": conversation_id}, "recursion_limit": 20}
result = graph.invoke({"messages": [("user", text)], "tenant_id": tenant_id}, config=cfg)
if "__interrupt__" in result:            # check current docs for how interrupts surface
    notify_reviewer(conversation_id, result["__interrupt__"])
    return {"status": "pending_approval"}

# POST /support/approvals/{conversation_id}: reviewer clicks Approve / Reject
graph.invoke(Command(resume={"approved": True, "note": ""}), config=cfg)</code></pre>
<p><strong>Things to point out in an interview:</strong></p>
<ul>
  <li>The approval rule lives in the <strong>graph</strong> (routing by tool name), not in the prompt.</li>
  <li>The checkpointer is <strong>Postgres</strong>, so a pod restart while waiting for approval loses nothing.</li>
  <li><code>recursion_limit</code> caps the loop. Add token and cost budgets too.</li>
  <li><code>issue_credit</code> uses an <strong>idempotency key</strong>, because a resume after a crash could replay the node.</li>
  <li>A rejection goes back to the model as a tool result, so it can explain to the tenant instead of crashing.</li>
  <li>Tools run with the tenant-scoped or agent-scoped credentials, never an admin token. My homeowner assistant prototype followed the same idea: only read-only, scoped tools, so there was nothing dangerous to approve.</li>
</ul>

<h3>Example 5 — The TypeScript option: Vercel AI SDK</h3>
<p>For a React / Next.js front end, the Vercel AI SDK is the closest fit. Server route:</p>
<pre><code class="language-ts">// app/api/chat/route.ts: illustrative; check current AI SDK docs (APIs changed across major versions)
import { streamText, tool } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { z } from 'zod';

export async function POST(req: Request) {
  const { messages } = await req.json();
  const result = streamText({
    model: anthropic('claude-sonnet-5-5'),
    system: 'You help tenants with maintenance questions. Read-only tools only.',
    messages,
    tools: {
      getTicket: tool({
        description: 'Look up a maintenance ticket by id. Read-only.',
        inputSchema: z.object({ ticketId: z.string() }),
        execute: async ({ ticketId }) =&gt; ticketsApi.get(ticketId),
      }),
    },
    // stop after a few tool steps; option names differ by version
  });
  return result.toUIMessageStreamResponse();
}</code></pre>
<p>On the client, a <code>useChat</code> hook renders the streamed messages. This is a natural place for a React / React Native engineer to add value fast: streaming UI, optimistic states, tool-call status chips.</p>

<h3>Example 6 — Wrapping a framework behind your own interface</h3>
<pre><code class="language-python"># app/ai/service.py: the only API the rest of the app sees
from typing import Protocol

class Answerer(Protocol):
    def answer(self, question: str, tenant_id: str) -&gt; "Answer": ...

class Answer:
    def __init__(self, text: str, source_ids: list[str], trace_id: str):
        self.text, self.source_ids, self.trace_id = text, source_ids, trace_id

def get_answerer() -&gt; Answerer:
    if settings.AI_BACKEND == "langchain":
        from app.ai.adapters.langchain_impl import LangChainAnswerer
        return LangChainAnswerer()
    from app.ai.adapters.sdk_impl import SdkAnswerer
    return SdkAnswerer()</code></pre>
<p>Both adapters run against the same eval set. You can switch with a config flag, and a framework upgrade is a change to one file plus an eval run.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Default prompts you never read</h3>
<p>A LlamaIndex query engine or LangChain prebuilt chain answers with a built-in prompt. It may not say "only use the context" or "say you don't know". Print the final prompt from a trace and override the template.</p>

<h3>2. Hidden retries double your bill</h3>
<p>A wrapper retries on timeout, your own code retries, and the HTTP client retries. One failure becomes eight calls. Decide on one retry layer and log every retry.</p>

<h3>3. Silent truncation of context</h3>
<p>Some memory and chat classes trim history to fit a token limit. The user's earlier constraint disappears and the answer changes. Know where trimming happens and log it.</p>

<h3>4. Async and streaming mismatches</h3>
<p>Mixing <code>invoke</code> and <code>ainvoke</code>, or calling a sync tool inside an async graph, blocks the event loop under load. Pick async end to end in a FastAPI service. See <a href="#/topic/fde-fastapi">FastAPI</a>.</p>

<h3>5. Checkpointer left in memory</h3>
<p>The tutorial uses an in-memory saver. In production, a deploy or crash wipes every pending approval. Use a durable checkpointer (Postgres) and test a restart mid-approval.</p>

<h3>6. Resume replays a side effect</h3>
<p>When a graph resumes, a node may run again from its start. If that node already sent an email or issued a refund, it happens twice. Put side effects in their own node after the interrupt, and use idempotency keys.</p>

<h3>7. Vector store schema owned by the library</h3>
<p>The framework creates its own tables or collections. Later you need tenant filters or row-level security and the schema does not support it. Design metadata (tenant id, ACL, source, version) up front, or own the table yourself.</p>

<h3>8. Embedding model mismatch</h3>
<p>Ingestion used one embedding model (often a default) and queries use another after a config change. Similarity becomes noise. Store the embedding model name with every vector and fail loudly on mismatch.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Anti-pattern 1 — Framework first, problem second</h3>
<p>"We'll use LangChain" decided before knowing whether the task is one call or an agent. Start from the task, the eval and the constraints. Pick tools last.</p>

<h3>Anti-pattern 2 — Business logic inside framework classes</h3>
<p>Pricing rules, permissions and validation written inside custom chain subclasses. Now they cannot be tested or reused without the framework. Keep business logic in plain functions and call them from tools.</p>

<h3>Anti-pattern 3 — Unpinned versions</h3>
<p><code>pip install langchain</code> with no version pin. A deploy picks up a new minor release with renamed imports and the service fails to start. Pin, lock, and upgrade deliberately with the eval set.</p>

<h3>Anti-pattern 4 — Copying tutorial code into production</h3>
<p>Tutorials use in-memory stores, default prompts, no auth on tools and no limits. Treat them as a sketch of the API, not as a design.</p>

<h3>Anti-pattern 5 — Multi-agent crew for a single-agent job</h3>
<p>A CrewAI "researcher, writer, reviewer" crew for a task one well-prompted call handles. Three times the tokens, harder to debug, no measured gain.</p>

<h3>Anti-pattern 6 — Safety rule in the prompt only</h3>
<p>"Never issue credits above $50" in the system prompt, while the tool accepts any amount. Enforce limits inside the tool and in the API. Route writes through an approval node.</p>

<h3>Anti-pattern 7 — No tracing until something breaks</h3>
<p>A customer reports a wrong answer and nobody can see which chunks were retrieved. Turn on tracing (LangSmith, Langfuse or OTel) from the first commit, with PII redaction.</p>

<h3>Anti-pattern 8 — Rewriting the customer's framework in your favourite one</h3>
<p>The customer runs LlamaIndex and you prefer plain SDK. A rewrite delays value and hurts trust. Fix the real problem in their stack, wrap it thinly, and propose a migration only with evidence.</p>

<h3>Anti-pattern 9 — Treating the framework as the eval</h3>
<p>"It works in the LangSmith playground" is not an evaluation. Build a fixed test set with expected answers and run it on every change. See <a href="#/topic/ai-evals">Evals &amp; Guardrails</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. When would you use a framework like LangChain instead of calling the model SDK directly?</div>
  <div class="qa-answer">
    <p>I start with the SDK for single calls, short chains and small RAG endpoints, because I can see the exact prompt and use new model features immediately. I add a framework when it gives me something I would otherwise build: LangGraph for durable agent state, checkpoints and human approval; LlamaIndex when ingestion of many messy sources is the hard part; LangChain when the customer needs to swap providers easily or already uses it. Either way I wrap it behind my own interface and pin the version.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain LCEL and runnables.</div>
  <div class="qa-answer">
    <p>A runnable is any LangChain object with a standard interface: <code>invoke</code>, <code>batch</code>, <code>stream</code> and async versions. Prompts, models, parsers and retrievers are all runnables. LCEL composes them with the pipe operator, so <code>prompt | model | parser</code> is itself a runnable. You get streaming, batching and tracing for free across the whole chain. <code>RunnableParallel</code> runs branches side by side, which is how you fetch context while passing the question through.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What does LangGraph add over a plain agent loop?</div>
  <div class="qa-answer">
    <p>Explicit state, explicit control flow and persistence. The state is a typed object with reducers. Nodes are functions and edges can be conditional, so the flow is visible and testable. A checkpointer saves state after each step keyed by thread id, which gives resume after a crash, multi-turn memory and the ability to inspect past steps. Interrupts pause the graph for a human and resume later. I could build all of this myself with a database and a queue, but LangGraph saves that work when the agent really needs it.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How would you build a human approval step for risky actions?</div>
  <div class="qa-answer">
    <p>Classify tools by risk. After the model proposes a tool call, route by tool name: reads run directly, writes go to an approval node. That node interrupts the graph with a payload describing the action, and state is saved in a durable checkpointer. A reviewer sees it in a UI and approves or rejects. On approval the graph resumes and runs the tool with an idempotency key. On rejection the denial goes back to the model as a tool result. I also re-validate at execution time, because the world may have changed while waiting, and expire approvals after a set time.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. What is LlamaIndex good at, and what are its main concepts?</div>
  <div class="qa-answer">
    <p>It is data-first. Readers load documents from many sources. Node parsers split them into nodes with metadata. An ingestion pipeline applies transformations and embeddings, with caching. Indexes store nodes; the vector index is the common one. Retrievers fetch nodes, postprocessors rerank or filter them, and a query engine retrieves and synthesises an answer with source nodes. It shines when the hard part is getting many document types indexed well. I would always set chunk size, top-k, embedding model and prompt explicitly instead of trusting defaults.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. How do you deal with version churn in these libraries?</div>
  <div class="qa-answer">
    <p>Pin exact versions and use a lock file. Keep a single adapter module that imports the framework, with my own types at the boundary. Own the prompts in the repo. Keep an eval set and run it before and after any upgrade, and compare traces. Upgrade on a schedule, not as a side effect of an unrelated deploy. Keep a plain-SDK path for the critical call so I can bypass the framework when something strange happens.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. Which vector database would you choose for a customer?</div>
  <div class="qa-answer">
    <p>It depends on what they already run and their constraints. If they have Postgres, I start with pgvector: vectors next to the data, simple joins, one place for access control, fine for millions of vectors. If they want zero ops at large scale and accept SaaS, Pinecone. If they want open source with strong filtering or hybrid search, Qdrant or Weaviate. Chroma for prototypes. Data residency, existing ops skills and tenant isolation usually decide it more than benchmark speed.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. How do you trace and debug an LLM pipeline built on a framework?</div>
  <div class="qa-answer">
    <p>Turn on tracing from day one: LangSmith if they are on LangChain, Langfuse if they want self-hosting, or OpenTelemetry into their existing stack. Each run gets an id. Each model call, retrieval and tool call is a span with inputs, outputs, tokens, latency and cost. When an answer is wrong, I open the trace and check left to right: was the right chunk retrieved, was it in the prompt, did the model ignore it, or did a parser drop something. I redact PII before export.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. Compare the Vercel AI SDK, provider Agents SDKs and LangGraph.</div>
  <div class="qa-answer">
    <p>The Vercel AI SDK is TypeScript-first: a unified API for text generation, streaming, structured output and tools, plus React hooks for chat UIs. Great for a Next.js product. Provider Agents SDKs (Anthropic, OpenAI) give a ready agent loop with tools, handoffs and guardrails close to one provider's API, with less abstraction but more lock-in. LangGraph is provider-neutral and focuses on stateful graphs with checkpoints and interrupts, which suits long-running agents with approvals. I would pick based on language, whether I need durable state, and lock-in tolerance.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. What is DSPy and when would you use it?</div>
  <div class="qa-answer">
    <p>DSPy treats prompts as programs. You declare signatures (inputs and outputs) and modules, and an optimiser searches for better instructions and few-shot examples against a metric you define on a labelled set. It is useful when you have many prompts, a clear metric and data to tune against, for example a classification or extraction pipeline. It is not worth it without a good eval set, and the team has to learn a new mental model.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. The customer has a slow, flaky LangChain app. How do you approach it?</div>
  <div class="qa-answer">
    <p>First, observe: turn on tracing and collect a sample of slow and failing runs. Then find where time and errors go: retrieval, model calls, retries, or serial steps that could run in parallel. Common fixes are removing stacked retries, running independent steps with <code>RunnableParallel</code>, adding prompt caching, cutting context size, using a smaller model for routing steps, and pinning versions. I build a small eval set before changing anything so I can prove the fix did not hurt quality. I would not propose a rewrite unless the data shows the framework itself is the problem.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. You haven't used LangChain in production. How would you get productive quickly?</div>
  <div class="qa-answer">
    <p>I would map it onto primitives I already know. I have built tool calling directly on the Claude API, including scoped read-only tools and an offline fallback, so I know what a chat model wrapper, a tool and an agent loop do underneath. I would read the customer's code with tracing on, rebuild one path in plain SDK to compare outputs, and then work inside their framework with a thin adapter. Day-to-day I use Claude Code, which also helps me read unfamiliar library code quickly.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Explains frameworks in terms of the primitives they wrap: model call, prompt, tools, retrieval, control flow, tracing.</li>
    <li>Defaults to the plain SDK and can name concrete reasons to add a framework.</li>
    <li>Knows LangGraph state, nodes, edges, checkpointer, interrupts and thread ids.</li>
    <li>Puts approval rules in the graph and limits in the tools, not in the prompt.</li>
    <li>Pins versions, owns prompts, wraps the framework, and traces from day one.</li>
    <li>Is honest about which tools they have used and which they would learn.</li>
  </ul>
</div>
` },

  ]
});
