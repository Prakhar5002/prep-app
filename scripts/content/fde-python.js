window.PREP_SITE.registerTopic({
  id: "fde-python",
  module: "fde-code",
  title: "Python for FDEs",
  estimatedReadTime: "60 min",
  tags: ["fde","python","typing","dataclasses","asyncio","httpx","pandas","pytest","uv","csv","json","live-coding"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Python is the <strong>glue language of FDE work</strong>. You use it to read a customer's CSV or JSON export, call their APIs, clean and dedupe records, and ship a small script or service. For a JavaScript developer the logic is the same; what changes is the syntax, the data structures (list, dict, set, tuple), the tooling (venv, pip, uv) and a few traps like mutable default arguments.</p>
  <p class="interview-say-why"><span>Why it matters</span> Most FDE postings ask for Python, and most live-coding rounds are "here is some messy data, transform it" tasks. Clean, readable Python with type hints and small tests is what they want to see.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the summary. I can walk through how I'd parse an export, call an API with retries and pagination, and dedupe the records, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Think in dicts and lists, write small typed functions, and test them.</strong> Read the data (csv / json), normalise it (comprehensions, dataclasses), call APIs safely (httpx with timeouts, retries, pagination), and keep every script runnable from the command line with a venv and a pinned dependency file.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Types:</strong> <code>None</code> (one null, not two), <code>int</code> (unlimited size) and <code>float</code> are separate, <code>True</code>/<code>False</code> are capitalised. <code>//</code> is integer division, <code>/</code> always gives a float.</li>
    <li><strong>Truthiness:</strong> empty list, dict, set, string, <code>0</code> and <code>None</code> are falsy. Unlike JS, <code>[]</code> and <code>{}</code> are <em>falsy</em>. Use <code>is None</code> to check for None, never <code>== None</code>.</li>
    <li><strong>Equality:</strong> <code>==</code> compares values (deep for lists and dicts), <code>is</code> compares identity. There is no <code>===</code> and no type coercion: <code>"1" == 1</code> is <code>False</code>.</li>
    <li><strong>Collections:</strong> list (array), dict (object/Map, keeps insertion order), set (Set), tuple (immutable list, can be a dict key). Comprehensions replace most <code>map</code>/<code>filter</code>.</li>
    <li><strong>Functions:</strong> keyword arguments, <code>*args</code>/<code>**kwargs</code>, and the <strong>mutable default trap</strong>: <code>def f(x=[])</code> shares one list across calls. Use <code>None</code> as the default.</li>
    <li><strong>Classes:</strong> explicit <code>self</code>; use <code>@dataclass</code> for plain records; Pydantic when data comes from outside and must be validated.</li>
    <li><strong>Type hints</strong> are not checked at runtime. Run <code>mypy</code> or <code>pyright</code> to get TypeScript-like checking.</li>
    <li><strong>Errors:</strong> <code>try / except SomeError as e / else / finally</code>; catch specific exceptions; <code>raise ... from e</code> keeps the cause.</li>
    <li><strong>Tooling:</strong> one virtual environment per project. <code>uv</code> is the fast modern choice (<code>uv init</code>, <code>uv add httpx</code>, <code>uv run</code>); pip + <code>requirements.txt</code> still works everywhere.</li>
    <li><strong>I/O:</strong> <code>with open(...)</code> closes files; <code>csv.DictReader</code> gives dict rows; <code>json.load</code>/<code>json.dumps</code>; always pass <code>encoding="utf-8"</code> and <code>newline=""</code> for CSV.</li>
    <li><strong>HTTP:</strong> <code>requests</code> (sync) or <code>httpx</code> (sync + async). Always set a timeout, call <code>raise_for_status()</code>, retry only on 429/5xx with backoff, and follow the pagination cursor until it is empty.</li>
    <li><strong>Async:</strong> <code>async def</code> + <code>await</code> like JS, but you need an event loop: <code>asyncio.run(main())</code>. <code>asyncio.gather</code> is <code>Promise.all</code>; use a <code>Semaphore</code> to limit concurrency.</li>
    <li><strong>Generators</strong> (<code>yield</code>) stream large files row by row; <strong>context managers</strong> (<code>with</code>) handle cleanup.</li>
    <li><strong>pandas</strong> for quick analysis of customer data (<code>read_csv</code>, filter, <code>groupby</code>, <code>merge</code>, <code>drop_duplicates</code>); plain Python for simple transforms you must explain line by line.</li>
    <li><strong>pytest:</strong> plain <code>assert</code>, files named <code>test_*.py</code>, fixtures for setup, <code>parametrize</code> for many cases.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Writing JavaScript in Python syntax.</strong> Checking <code>if items == []</code>, using <code>def add(item, items=[])</code>, comparing with <code>== None</code>, building strings with <code>+</code> in a loop, or forgetting that an HTTP call without a timeout can hang forever. Fix: use truthiness (<code>if not items</code>), <code>None</code> defaults, <code>is None</code>, f-strings and <code>"".join</code>, and set <code>timeout=</code> on every request.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I come from TypeScript, so I write Python with type hints and run a type checker. It catches the same class of bugs before the customer sees them."</div>
  <div class="revision-say">"For a messy export I first load a sample, look at the real columns and bad rows, then write one small normalise function and test it, before I process the whole file."</div>
  <div class="revision-say">"Every API call I write has a timeout, retries only on 429 and 5xx with backoff, and a loop that follows the pagination cursor until it runs out."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>Why Python matters for an FDE</h3>
<ul>
  <li><strong>It is the default language of data and AI.</strong> The Anthropic and OpenAI SDKs, pandas, most ETL tools, Jupyter notebooks and most ML libraries are Python first. Customer data teams already speak it.</li>
  <li><strong>FDE work is integration work.</strong> You pull data from a CRM, clean it, push it to another system, and wrap it in a small API. Python is short and readable for exactly this. See <a href="#/topic/fde-data-pipelines">Data Pipelines</a> and <a href="#/topic/fde-integrations">Integrations</a>.</li>
  <li><strong>Interviews test it directly.</strong> A common FDE round is 45–60 minutes of "here is a JSON export and an API, produce a cleaned report". They judge clarity, edge cases and speed, not clever tricks.</li>
  <li><strong>Customers read your code.</strong> An FDE often hands over scripts to the customer's team. Plain, typed, tested Python is easier for them to own than a clever one-liner.</li>
</ul>

<h3>What you already know (and can reuse)</h3>
<p>If you know TypeScript you already know the hard parts: functions, closures, async/await, classes, JSON, HTTP, error handling and testing. Python changes the <em>surface</em>:</p>
<ul>
  <li>Indentation defines blocks. No braces, no semicolons.</li>
  <li>Names are <code>snake_case</code> for variables and functions, <code>PascalCase</code> for classes, <code>UPPER_CASE</code> for constants.</li>
  <li>The standard library is large ("batteries included"): <code>csv</code>, <code>json</code>, <code>datetime</code>, <code>pathlib</code>, <code>collections</code>, <code>itertools</code>, <code>argparse</code>, <code>logging</code>, <code>asyncio</code>. You need fewer packages than in Node.</li>
  <li>Code runs top to bottom when a file is executed. There is no bundler and no build step.</li>
</ul>

<h3>Where Python differs in ways that bite</h3>
<table>
  <thead><tr><th>Area</th><th>JavaScript / TypeScript</th><th>Python</th></tr></thead>
  <tbody>
    <tr><td>Null values</td><td><code>null</code> and <code>undefined</code></td><td>Only <code>None</code>. Missing dict key raises <code>KeyError</code> instead of returning undefined.</td></tr>
    <tr><td>Empty collections</td><td><code>[]</code> and <code>{}</code> are truthy</td><td><code>[]</code> and <code>{}</code> are falsy</td></tr>
    <tr><td>Numbers</td><td>One <code>number</code> type (float)</td><td><code>int</code> (no overflow) and <code>float</code>; <code>Decimal</code> for money</td></tr>
    <tr><td>Equality</td><td><code>===</code> is identity for objects</td><td><code>==</code> compares contents of lists and dicts deeply</td></tr>
    <tr><td>Types</td><td>TypeScript checks at compile time</td><td>Hints are ignored at runtime; a separate checker (mypy/pyright) checks them</td></tr>
    <tr><td>Concurrency</td><td>Event loop always running</td><td>Sync by default; async needs <code>asyncio.run()</code>; CPU work uses processes</td></tr>
    <tr><td>Packages</td><td><code>node_modules</code> per project, automatic</td><td>Global by default; you must create a virtual environment per project</td></tr>
  </tbody>
</table>

<h3>How much Python is "enough" for an FDE interview</h3>
<p>You do not need metaclasses or descriptors. You need to be fluent in: collections and comprehensions, functions and dataclasses, type hints, exceptions, file and JSON/CSV handling, one HTTP client, basic asyncio, a little pandas, and pytest. That is what this page covers. The next step is serving it over HTTP: see <a href="#/topic/fde-fastapi">FastAPI &amp; Pydantic</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<h3>The FDE data script, as a pipeline</h3>
<div class="diagram">
<pre>
  source                 parse                 normalise              act                  output
  ───────                ─────                 ─────────              ───                  ──────
  CSV / JSON export ──►  csv.DictReader   ──►  clean_row(row)   ──►  dedupe by key   ──►  JSON / CSV file
  REST API (paged)  ──►  resp.json()      ──►  -&gt; dataclass     ──►  enrich via API  ──►  POST to target API
  Database          ──►  cursor rows      ──►  validate / skip  ──►  group / count   ──►  summary for customer
                                                    │
                                                    ▼
                                          bad rows ──► errors.csv (never drop silently)
</pre>
</div>
<p>Almost every FDE live-coding task is this shape. Name each step as a small function. Each function takes plain data in and returns plain data out, so each one is easy to test.</p>

<h3>Everything is an object; names point to objects</h3>
<div class="diagram">
<pre>
  a = [1, 2]        a ──┐
  b = a                 ├──► [1, 2]      b.append(3)  →  a is now [1, 2, 3]
                    b ──┘
  c = a.copy()      c ────► [1, 2]       (separate list; shallow copy)

  Mutable:   list, dict, set, most objects       → can change in place
  Immutable: int, float, str, tuple, frozenset   → "changing" makes a new object
</pre>
</div>
<p>This is the same as JS references. The difference is that Python has real immutable containers (<code>tuple</code>, <code>frozenset</code>) that you can use as dict keys or set members, which is very handy for deduplication keys.</p>

<h3>Translate, don't relearn</h3>
<table>
  <thead><tr><th>You think (JS/TS)</th><th>You write (Python)</th></tr></thead>
  <tbody>
    <tr><td><code>arr.map(x =&gt; x * 2)</code></td><td><code>[x * 2 for x in arr]</code></td></tr>
    <tr><td><code>arr.filter(x =&gt; x &gt; 0)</code></td><td><code>[x for x in arr if x &gt; 0]</code></td></tr>
    <tr><td><code>arr.reduce((s, x) =&gt; s + x, 0)</code></td><td><code>sum(arr)</code> (or a loop)</td></tr>
    <tr><td><code>Object.entries(obj)</code></td><td><code>obj.items()</code></td></tr>
    <tr><td><code>Promise.all([...])</code></td><td><code>await asyncio.gather(...)</code></td></tr>
    <tr><td><code>interface User { ... }</code></td><td><code>@dataclass class User: ...</code> or <code>TypedDict</code></td></tr>
    <tr><td><code>zod.parse(data)</code></td><td><code>User.model_validate(data)</code> (Pydantic)</td></tr>
    <tr><td><code>package.json</code> + <code>npm i</code></td><td><code>pyproject.toml</code> + <code>uv add</code></td></tr>
    <tr><td><code>jest</code></td><td><code>pytest</code></td></tr>
  </tbody>
</table>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Type hints make Python typed like TypeScript." They do not, on their own. <code>def f(x: int)</code> happily accepts a string at runtime. Hints only help when you run a checker (mypy, pyright) or use a library that reads them at runtime (Pydantic, FastAPI). That is why external data should go through Pydantic, not just a type hint.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<h3>1. Syntax and basic types</h3>
<pre><code class="language-python">name = "Asha"            # str
count = 3                # int (arbitrary size, never overflows)
price = 19.99            # float (use Decimal for money)
active = True            # bool: True / False, capitalised
owner = None             # the only "null"

# f-strings: like JS template literals, but with an f prefix and {}
print(f"{name} has {count} items, total {count * price:.2f}")

# Integer vs float division
7 / 2    # 3.5
7 // 2   # 3   (floor division)
7 % 2    # 1
2 ** 10  # 1024

# Logic words, not symbols
if active and not owner:
    print("no owner")
x = owner or "unassigned"     # like JS ||, falls back on any falsy value

# Ternary
label = "big" if count &gt; 2 else "small"

# Chained comparison (no JS equivalent)
if 0 &lt;= count &lt; 10:
    print("single digit")
</code></pre>

<h4>Truthiness and None</h4>
<pre><code class="language-python">bool([])      # False  (JS: true!)
bool({})      # False  (JS: true!)
bool("")      # False
bool(0)       # False
bool("0")     # True   (non-empty string)

items = []
if not items:            # idiomatic empty check
    print("empty")

if owner is None:        # always use 'is' for None
    print("no owner")

# Careful: 0 is falsy. If 0 is a valid value, check None explicitly.
discount = 0
value = discount if discount is not None else 10   # keeps 0
</code></pre>

<h4>Strings</h4>
<pre><code class="language-python">s = "  Asha.Rao@Example.COM "
s.strip().lower()                # "asha.rao@example.com"
"a,b,c".split(",")               # ["a", "b", "c"]
", ".join(["a", "b"])            # "a, b"   (join is on the separator)
s.startswith("  A"), "rao" in s.lower()
"hello"[1:4]                     # "ell"    (slicing)
"hello"[-1]                      # "o"      (negative index from the end)
"Room {} on floor {}".format(4, 2)
len(s)                           # length is a function, not a property
</code></pre>

<h3>2. Collections and comprehensions</h3>
<pre><code class="language-python"># list: ordered, mutable (JS array)
nums = [3, 1, 2]
nums.append(4); nums.extend([5, 6]); nums.sort()
first, *rest = nums             # destructuring with a rest variable
nums[-1], nums[1:3], len(nums)

# dict: key/value, keeps insertion order (JS object / Map)
user = {"id": 1, "email": "a@x.com"}
user["email"]                   # KeyError if missing
user.get("phone")               # None if missing
user.get("phone", "n/a")        # default
user |= {"active": True}        # merge (like {...user, active: true})
for key, value in user.items():
    print(key, value)

# set: unique values, fast membership (JS Set)
seen = {"a@x.com"}
seen.add("b@x.com")
"a@x.com" in seen               # O(1) lookup
{1, 2, 3} &amp; {2, 3, 4}          # intersection {2, 3}
{1, 2} | {3}                    # union

# tuple: immutable, hashable -&gt; can be a dict key or set member
key = ("asha", "rao", "1990-01-01")
pairs = {key: 1}

# Comprehensions
emails = [u["email"].lower() for u in users if u.get("email")]
by_id = {u["id"]: u for u in users}                 # index by id
domains = {e.split("@")[1] for e in emails}         # set comprehension
total = sum(o["amount"] for o in orders)            # generator expression, no list built
</code></pre>

<h4>Useful standard helpers</h4>
<pre><code class="language-python">from collections import Counter, defaultdict

Counter(["a", "b", "a"]).most_common(1)    # [("a", 2)]

groups = defaultdict(list)                 # no "if key not in" checks
for o in orders:
    groups[o["customer_id"]].append(o)

for i, row in enumerate(rows, start=1):    # index + value
    ...
for name, score in zip(names, scores):     # pair two lists
    ...
sorted(users, key=lambda u: (u["last"], u["first"]))   # sort by several fields
max(orders, key=lambda o: o["amount"])
any(o["status"] == "failed" for o in orders)
all(r.get("email") for r in rows)
</code></pre>

<h3>3. Functions</h3>
<pre><code class="language-python">def greet(name: str, greeting: str = "Hello") -&gt; str:
    return f"{greeting}, {name}"

greet("Asha")
greet(name="Asha", greeting="Hi")      # keyword arguments: order no longer matters

# *args collects extra positional args (like ...rest), **kwargs collects keyword args
def log(event: str, *args, **kwargs) -&gt; None:
    print(event, args, kwargs)

log("login", 1, 2, user="asha")        # login (1, 2) {'user': 'asha'}

# Spreading
values = [1, 2]
opts = {"timeout": 10}
fn(*values, **opts)                     # like fn(...values) plus named options

# Keyword-only arguments after *
def fetch(url: str, *, timeout: float = 10.0, retries: int = 3): ...
fetch("https://x", timeout=5)           # fetch("https://x", 5) is an error: clearer call sites

# Lambdas are single expressions only
square = lambda x: x * x
</code></pre>

<h4>The mutable default argument gotcha</h4>
<pre><code class="language-python"># BUG: the default list is created ONCE, when the function is defined
def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags

add_tag("a")   # ['a']
add_tag("b")   # ['a', 'b']   &lt;- surprise, shared state

# FIX: use None and create a new list inside
def add_tag(tag: str, tags: list[str] | None = None) -&gt; list[str]:
    if tags is None:
        tags = []
    tags.append(tag)
    return tags
</code></pre>

<h3>4. Classes and dataclasses</h3>
<pre><code class="language-python">class Account:
    def __init__(self, owner: str, balance: float = 0.0):   # constructor
        self.owner = owner                                   # explicit self, no 'this'
        self.balance = balance

    def deposit(self, amount: float) -&gt; None:
        if amount &lt;= 0:
            raise ValueError("amount must be positive")
        self.balance += amount

    def __repr__(self) -&gt; str:                               # like toString for debugging
        return f"Account({self.owner!r}, {self.balance})"

class Savings(Account):                                      # inheritance
    def __init__(self, owner: str, rate: float):
        super().__init__(owner)
        self.rate = rate
</code></pre>
<p>For plain records, use a dataclass. It writes <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> for you, like a TypeScript interface that is also a constructor.</p>
<pre><code class="language-python">from dataclasses import dataclass, field, asdict
from datetime import date

@dataclass(frozen=True)          # frozen = immutable and hashable
class Customer:
    id: str
    email: str
    name: str
    signed_up: date
    tags: list[str] = field(default_factory=list)   # safe mutable default

c = Customer("c1", "a@x.com", "Asha", date(2025, 1, 2))
asdict(c)                        # to a plain dict (then json.dumps)
</code></pre>
<p>Rule of thumb: <strong>dataclass</strong> for data you create in your own code; <strong>Pydantic model</strong> for data that arrives from outside (API bodies, files) and must be validated and coerced.</p>

<h3>5. Type hints</h3>
<pre><code class="language-python">from typing import TypedDict, Literal, Protocol, Any
from collections.abc import Iterable, Iterator, Callable

def total(amounts: list[float]) -&gt; float: ...
def find(users: dict[str, "User"], uid: str) -&gt; "User | None": ...   # union with |

Status = Literal["active", "paused", "closed"]       # like a TS string union

class Row(TypedDict):                                 # typed dict shape (like a TS type for JSON)
    id: str
    email: str
    amount: float

class Notifier(Protocol):                             # structural typing, like a TS interface
    def send(self, to: str, body: str) -&gt; None: ...

def apply(fn: Callable[[int], int], xs: Iterable[int]) -&gt; list[int]:
    return [fn(x) for x in xs]
</code></pre>
<p>Run <code>uv run mypy src</code> or <code>pyright</code> in CI. Use <code>Any</code> sparingly, like <code>any</code> in TS.</p>

<h3>6. Exceptions</h3>
<pre><code class="language-python">import json

class ImportError_(Exception):          # custom exceptions subclass Exception
    pass

def load(path: str) -&gt; dict:
    try:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
    except FileNotFoundError:
        raise ImportError_(f"missing file {path}")
    except json.JSONDecodeError as e:
        raise ImportError_(f"bad JSON in {path}") from e    # keep the original cause
    else:
        return data                     # runs only if no exception
    finally:
        print("done")                   # always runs
</code></pre>
<ul>
  <li>Catch the <strong>narrowest</strong> exception you can handle. A bare <code>except:</code> also swallows Ctrl+C.</li>
  <li>Common built-ins: <code>ValueError</code>, <code>KeyError</code>, <code>TypeError</code>, <code>IndexError</code>, <code>FileNotFoundError</code>, <code>TimeoutError</code>.</li>
  <li>"Easier to ask forgiveness than permission" (EAFP) is normal in Python: try the operation and catch the error, instead of checking first.</li>
</ul>

<h3>7. Modules, packages and the entry point</h3>
<pre><code class="language-text">my_tool/
├── pyproject.toml          # like package.json
├── src/my_tool/
│   ├── __init__.py         # marks a package
│   ├── clean.py
│   └── cli.py
└── tests/
    └── test_clean.py
</code></pre>
<pre><code class="language-python">from my_tool.clean import normalise_email     # absolute import
from .clean import normalise_email            # relative import inside the package
import pandas as pd                           # alias

if __name__ == "__main__":     # only runs when the file is executed, not imported
    main()
</code></pre>

<h3>8. Environments: venv, pip, uv, poetry</h3>
<table>
  <thead><tr><th>Tool</th><th>What it does</th><th>Commands</th></tr></thead>
  <tbody>
    <tr><td><code>venv</code> + <code>pip</code></td><td>Built in. Isolated folder of packages per project.</td><td><code>python -m venv .venv</code>, <code>source .venv/bin/activate</code>, <code>pip install httpx</code>, <code>pip freeze &gt; requirements.txt</code></td></tr>
    <tr><td><code>uv</code></td><td>Very fast all-in-one: Python versions, venv, lock file, runner. Good default for new work.</td><td><code>uv init</code>, <code>uv add httpx pandas</code>, <code>uv add --dev pytest</code>, <code>uv run python main.py</code>, <code>uv sync</code></td></tr>
    <tr><td><code>poetry</code></td><td>Older all-in-one with <code>poetry.lock</code>; common in existing customer repos.</td><td><code>poetry install</code>, <code>poetry add httpx</code>, <code>poetry run pytest</code></td></tr>
  </tbody>
</table>
<p>Never install project packages into the system Python. Commit <code>pyproject.toml</code> and the lock file (<code>uv.lock</code> / <code>poetry.lock</code>), and git-ignore <code>.venv</code>. That is the same discipline as committing <code>package-lock.json</code> and ignoring <code>node_modules</code>.</p>

<h3>9. Files, JSON and CSV</h3>
<pre><code class="language-python">import csv, json
from pathlib import Path

path = Path("data") / "customers.csv"          # pathlib joins paths safely

# Read CSV as dicts (header row becomes keys)
with path.open(encoding="utf-8-sig", newline="") as f:   # utf-8-sig strips Excel's BOM
    rows = list(csv.DictReader(f))

# Write CSV
with open("out.csv", "w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=["id", "email"])
    writer.writeheader()
    writer.writerows(clean_rows)

# JSON
data = json.loads(Path("export.json").read_text(encoding="utf-8"))
Path("out.json").write_text(json.dumps(data, indent=2, default=str), encoding="utf-8")
# default=str turns dates and Decimals into strings instead of crashing
</code></pre>

<h3>10. HTTP: requests and httpx</h3>
<pre><code class="language-python">import httpx

with httpx.Client(base_url="https://api.example.com",
                  headers={"Authorization": f"Bearer {token}"},
                  timeout=10.0) as client:          # ALWAYS set a timeout
    r = client.get("/customers", params={"limit": 100})
    r.raise_for_status()                            # throws on 4xx/5xx (fetch does not!)
    customers = r.json()
</code></pre>
<p><code>requests</code> has almost the same API (<code>requests.get(url, params=..., timeout=10)</code>) but is sync only. <code>httpx</code> gives you both <code>Client</code> and <code>AsyncClient</code>, so it is a good single choice.</p>

<h3>11. async / await with asyncio</h3>
<pre><code class="language-python">import asyncio, httpx

async def fetch_one(client: httpx.AsyncClient, cid: str, sem: asyncio.Semaphore) -&gt; dict:
    async with sem:                                   # limit concurrency
        r = await client.get(f"/customers/{cid}")
        r.raise_for_status()
        return r.json()

async def main(ids: list[str]) -&gt; list[dict]:
    sem = asyncio.Semaphore(10)
    async with httpx.AsyncClient(base_url=BASE, timeout=10) as client:
        return await asyncio.gather(*(fetch_one(client, i, sem) for i in ids))

results = asyncio.run(main(["c1", "c2", "c3"]))       # starts the event loop
</code></pre>
<ul>
  <li><code>asyncio.gather</code> ≈ <code>Promise.all</code>. Pass <code>return_exceptions=True</code> for <code>Promise.allSettled</code>-like behaviour.</li>
  <li><code>asyncio.wait_for(coro, timeout=5)</code> ≈ a timeout race. <code>asyncio.TaskGroup</code> (3.11+) is the structured way to run tasks together.</li>
  <li>Calling a blocking function (<code>requests.get</code>, <code>time.sleep</code>) inside async code blocks the whole loop. Use <code>await asyncio.sleep</code> and async clients, or <code>await asyncio.to_thread(fn)</code>.</li>
  <li>Async helps with waiting on I/O. It does not speed up CPU work; for that use <code>multiprocessing</code> or <code>concurrent.futures.ProcessPoolExecutor</code>. See <a href="#/topic/js-promises">Promises</a> for the JS side.</li>
</ul>

<h3>12. Generators</h3>
<pre><code class="language-python">from collections.abc import Iterator

def read_rows(path: str) -&gt; Iterator[dict]:
    with open(path, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            yield row                       # hands back one row, pauses here

def batched(items, size: int):
    batch = []
    for item in items:
        batch.append(item)
        if len(batch) == size:
            yield batch
            batch = []
    if batch:
        yield batch

for chunk in batched(read_rows("big.csv"), 500):   # memory stays flat on a 5 GB file
    upload(chunk)
</code></pre>
<p>Same idea as JS generators (<code>function*</code>), but used far more in Python because <code>for</code> loops, <code>sum</code>, <code>any</code> and friends all accept any iterable. Python 3.12 also has <code>itertools.batched</code>.</p>

<h3>13. Context managers</h3>
<pre><code class="language-python">from contextlib import contextmanager
import time

@contextmanager
def timer(label: str):
    start = time.perf_counter()
    try:
        yield                                   # the body of the 'with' block runs here
    finally:
        print(f"{label}: {time.perf_counter() - start:.2f}s")

with timer("import"):
    run_import()
</code></pre>
<p><code>with</code> guarantees cleanup, like <code>try/finally</code> wrapped in a reusable helper. Files, HTTP clients, DB sessions and locks all use it. The async version is <code>async with</code>.</p>

<h3>14. pandas basics for customer data</h3>
<pre><code class="language-python">import pandas as pd

df = pd.read_csv("orders.csv", parse_dates=["created_at"], dtype={"zip": str})
df.head(); df.info(); df.describe()               # first look: columns, types, nulls

df["email"] = df["email"].str.strip().str.lower()
df = df.dropna(subset=["email"])                  # drop rows without email
df = df.drop_duplicates(subset=["email"], keep="last")

paid = df[(df["status"] == "paid") &amp; (df["amount"] &gt; 0)]   # use &amp; and |, with brackets
summary = (paid.groupby("customer_id")
               .agg(orders=("id", "count"), revenue=("amount", "sum"))
               .reset_index()
               .sort_values("revenue", ascending=False))

joined = summary.merge(customers_df, left_on="customer_id", right_on="id", how="left")
joined.to_csv("summary.csv", index=False)
</code></pre>
<p>Keep IDs and zip codes as strings (<code>dtype=str</code>), or pandas drops leading zeros. Use pandas for exploration and reports; use plain Python when each row needs custom logic you must explain step by step.</p>

<h3>15. Small CLI scripts</h3>
<pre><code class="language-python">import argparse, logging, sys

log = logging.getLogger(__name__)

def main(argv: list[str] | None = None) -&gt; int:
    p = argparse.ArgumentParser(description="Clean a customer export")
    p.add_argument("input")
    p.add_argument("-o", "--output", default="clean.csv")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        n = run(args.input, args.output, dry_run=args.dry_run)
    except FileNotFoundError as e:
        log.error("input not found: %s", e)
        return 1
    log.info("wrote %d rows", n)
    return 0

if __name__ == "__main__":
    sys.exit(main())     # exit code 0 = success, non-zero = failure (for cron / CI)
</code></pre>
<p>Read secrets from environment variables (<code>os.environ["API_TOKEN"]</code>), never from code. <code>typer</code> or <code>click</code> are nicer CLI libraries, but <code>argparse</code> needs no install.</p>

<h3>16. pytest basics</h3>
<pre><code class="language-python"># tests/test_clean.py
import pytest
from my_tool.clean import normalise_email, dedupe

def test_normalise_email_trims_and_lowercases():
    assert normalise_email("  A@X.COM ") == "a@x.com"

@pytest.mark.parametrize("raw", ["", "   ", None, "not-an-email"])
def test_normalise_email_rejects_bad_values(raw):
    assert normalise_email(raw) is None

@pytest.fixture
def rows():
    return [{"email": "a@x.com", "updated": "2025-01-01"},
            {"email": "A@x.com", "updated": "2025-02-01"}]

def test_dedupe_keeps_latest(rows):
    out = dedupe(rows)
    assert len(out) == 1 and out[0]["updated"] == "2025-02-01"

def test_raises_on_negative():
    with pytest.raises(ValueError):
        Account("a").deposit(-1)
</code></pre>
<p>Run with <code>uv run pytest -q</code>. Fixtures are like <code>beforeEach</code> but injected by argument name. <code>monkeypatch</code> replaces env vars or functions; <code>respx</code> or <code>pytest-httpx</code> mock httpx calls. See <a href="#/topic/test-api">API testing</a>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<h3>Example 1 — JS → Python cheat-sheet</h3>
<table>
  <thead><tr><th>Task</th><th>JavaScript / TypeScript</th><th>Python</th></tr></thead>
  <tbody>
    <tr><td>Print</td><td><code>console.log(x)</code></td><td><code>print(x)</code></td></tr>
    <tr><td>Variables</td><td><code>const x = 1; let y = 2</code></td><td><code>x = 1</code> (no keyword; <code>UPPER</code> = constant by convention)</td></tr>
    <tr><td>Template string</td><td>backtick string with placeholders</td><td><code>f"Hi {name}"</code></td></tr>
    <tr><td>Null check</td><td><code>x == null</code></td><td><code>x is None</code></td></tr>
    <tr><td>Optional chaining</td><td><code>user?.address?.city</code></td><td><code>(user or {}).get("address", {}).get("city")</code></td></tr>
    <tr><td>Nullish default</td><td><code>x ?? 10</code></td><td><code>x if x is not None else 10</code></td></tr>
    <tr><td>Array length</td><td><code>arr.length</code></td><td><code>len(arr)</code></td></tr>
    <tr><td>Includes</td><td><code>arr.includes(x)</code></td><td><code>x in arr</code></td></tr>
    <tr><td>Map / filter</td><td><code>arr.filter(f).map(g)</code></td><td><code>[g(x) for x in arr if f(x)]</code></td></tr>
    <tr><td>Find</td><td><code>arr.find(f)</code></td><td><code>next((x for x in arr if f(x)), None)</code></td></tr>
    <tr><td>Sort by key</td><td><code>arr.sort((a,b) =&gt; a.n - b.n)</code></td><td><code>arr.sort(key=lambda a: a["n"])</code></td></tr>
    <tr><td>Slice</td><td><code>arr.slice(1, 3)</code></td><td><code>arr[1:3]</code></td></tr>
    <tr><td>Last item</td><td><code>arr.at(-1)</code></td><td><code>arr[-1]</code></td></tr>
    <tr><td>Spread array</td><td><code>[...a, ...b]</code></td><td><code>[*a, *b]</code> or <code>a + b</code></td></tr>
    <tr><td>Spread object</td><td><code>{...a, k: 1}</code></td><td><code>{**a, "k": 1}</code> or <code>a | {"k": 1}</code></td></tr>
    <tr><td>Destructure</td><td><code>const {id, email} = u</code></td><td><code>id, email = u["id"], u["email"]</code></td></tr>
    <tr><td>Keys / entries</td><td><code>Object.keys(o)</code>, <code>Object.entries(o)</code></td><td><code>o.keys()</code>, <code>o.items()</code></td></tr>
    <tr><td>JSON</td><td><code>JSON.parse</code> / <code>JSON.stringify</code></td><td><code>json.loads</code> / <code>json.dumps</code></td></tr>
    <tr><td>Arrow fn</td><td><code>(x) =&gt; x * 2</code></td><td><code>lambda x: x * 2</code></td></tr>
    <tr><td>Try/catch</td><td><code>try {} catch (e) {}</code></td><td><code>try: ... except ValueError as e: ...</code></td></tr>
    <tr><td>Throw</td><td><code>throw new Error("x")</code></td><td><code>raise ValueError("x")</code></td></tr>
    <tr><td>Class field</td><td><code>this.name</code></td><td><code>self.name</code></td></tr>
    <tr><td>Fetch JSON</td><td><code>await (await fetch(u)).json()</code></td><td><code>httpx.get(u, timeout=10).json()</code></td></tr>
    <tr><td>Sleep</td><td><code>await new Promise(r =&gt; setTimeout(r, 1000))</code></td><td><code>await asyncio.sleep(1)</code> / <code>time.sleep(1)</code></td></tr>
    <tr><td>Promise.all</td><td><code>await Promise.all(ps)</code></td><td><code>await asyncio.gather(*coros)</code></td></tr>
    <tr><td>Env var</td><td><code>process.env.TOKEN</code></td><td><code>os.environ["TOKEN"]</code> / <code>os.getenv("TOKEN")</code></td></tr>
    <tr><td>Switch</td><td><code>switch (x) {...}</code></td><td><code>match x: case "a": ...</code> (3.10+)</td></tr>
    <tr><td>Install a package</td><td><code>npm i axios</code></td><td><code>uv add httpx</code> / <code>pip install httpx</code></td></tr>
  </tbody>
</table>

<h3>Example 2 — Live-coding task: clean and dedupe a CRM CSV export</h3>
<p><em>Task:</em> "Here is <code>contacts.csv</code> from the customer's CRM. Emails have mixed case and spaces, some rows are duplicates, some have no email. Produce a clean file with one row per email, keeping the most recently updated record, and report the bad rows."</p>
<pre><code class="language-python">import csv
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path

@dataclass
class Contact:
    email: str
    name: str
    company: str
    updated_at: datetime

def normalise_email(raw: str | None) -&gt; str | None:
    if not raw:
        return None
    email = raw.strip().lower()
    return email if "@" in email and "." in email.split("@")[-1] else None

def parse_row(row: dict[str, str]) -&gt; Contact:
    email = normalise_email(row.get("Email"))
    if email is None:
        raise ValueError("missing or invalid email")
    return Contact(
        email=email,
        name=" ".join((row.get("Name") or "").split()),        # collapse extra spaces
        company=(row.get("Company") or "").strip(),
        updated_at=datetime.fromisoformat(row["Updated At"]),  # raises ValueError if bad
    )

def dedupe_latest(contacts: list[Contact]) -&gt; list[Contact]:
    best: dict[str, Contact] = {}
    for c in contacts:
        current = best.get(c.email)
        if current is None or c.updated_at &gt; current.updated_at:
            best[c.email] = c
    return sorted(best.values(), key=lambda c: c.email)

def run(src: Path, dst: Path, errors: Path) -&gt; tuple[int, int]:
    good: list[Contact] = []
    bad: list[dict] = []
    with src.open(encoding="utf-8-sig", newline="") as f:
        for line_no, row in enumerate(csv.DictReader(f), start=2):   # header is line 1
            try:
                good.append(parse_row(row))
            except (ValueError, KeyError) as e:
                bad.append({"line": line_no, "error": str(e), **row})

    clean = dedupe_latest(good)
    with dst.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["email", "name", "company", "updated_at"])
        w.writeheader()
        w.writerows(asdict(c) for c in clean)
    if bad:
        with errors.open("w", encoding="utf-8", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(bad[0].keys()))
            w.writeheader()
            w.writerows(bad)
    return len(clean), len(bad)
</code></pre>
<p>What the interviewer looks for: bad rows are <strong>reported, not dropped silently</strong>; the dedupe rule ("keep latest") is stated and tested; email normalisation is in one function; line numbers make errors easy to trace back.</p>

<h3>Example 3 — Live-coding task: call a paginated API with retries</h3>
<p><em>Task:</em> "Fetch all tickets from <code>GET /tickets?cursor=...</code>. The API sometimes returns 429 or 503. Return every ticket."</p>
<pre><code class="language-python">import random, time
import httpx

RETRYABLE = {429, 500, 502, 503, 504}

def get_with_retry(client: httpx.Client, url: str, params: dict, max_attempts: int = 5) -&gt; dict:
    for attempt in range(1, max_attempts + 1):
        try:
            r = client.get(url, params=params)
            if r.status_code in RETRYABLE:
                raise httpx.HTTPStatusError("retryable", request=r.request, response=r)
            r.raise_for_status()               # 400/401/404: do NOT retry
            return r.json()
        except (httpx.TransportError, httpx.HTTPStatusError) as e:
            is_status = isinstance(e, httpx.HTTPStatusError)
            if is_status and e.response.status_code not in RETRYABLE:
                raise
            if attempt == max_attempts:
                raise
            retry_after = e.response.headers.get("Retry-After") if is_status else None
            delay = float(retry_after) if retry_after and retry_after.isdigit() \\
                else min(30, 2 ** attempt) + random.uniform(0, 1)     # backoff + jitter
            time.sleep(delay)
    raise RuntimeError("unreachable")

def fetch_all_tickets(base_url: str, token: str) -&gt; list[dict]:
    tickets: list[dict] = []
    cursor: str | None = None
    with httpx.Client(base_url=base_url, timeout=15,
                      headers={"Authorization": f"Bearer {token}"}) as client:
        while True:
            params = {"limit": 100}
            if cursor:
                params["cursor"] = cursor
            page = get_with_retry(client, "/tickets", params)
            tickets.extend(page["data"])
            cursor = page.get("next_cursor")
            if not cursor:                     # stop when the API says there is no next page
                return tickets
</code></pre>
<p>Talk through: only 429/5xx and network errors are retried; <code>Retry-After</code> is respected; exponential backoff with jitter avoids hammering; there is a cap on attempts; a timeout is set on the client. If the API uses page numbers instead of cursors, the loop stops when a page comes back empty. If results can change while paging, cursors are safer than offsets.</p>

<h3>Example 4 — Transform nested JSON and join two sources</h3>
<pre><code class="language-python">import json
from collections import defaultdict

orders = json.load(open("orders.json", encoding="utf-8"))      # list of orders with nested items
customers = {c["id"]: c for c in json.load(open("customers.json", encoding="utf-8"))}

# Flatten: one output row per order line, with the customer's name joined in
rows = [
    {
        "order_id": o["id"],
        "customer": customers.get(o["customer_id"], {}).get("name", "UNKNOWN"),
        "sku": item["sku"],
        "qty": int(item.get("qty", 1)),
        "line_total": round(float(item["price"]) * int(item.get("qty", 1)), 2),
    }
    for o in orders
    for item in o.get("items", [])          # nested loop in a comprehension: outer first
]

# Revenue per customer, highest first
revenue: dict[str, float] = defaultdict(float)
for r in rows:
    revenue[r["customer"]] += r["line_total"]
top = sorted(revenue.items(), key=lambda kv: kv[1], reverse=True)[:5]
</code></pre>
<p>Mention that money should really be <code>Decimal</code> (floats give <code>0.1 + 0.2 != 0.3</code>), and that unknown customer IDs are kept and labelled, not silently lost.</p>

<h3>Example 5 — Async fan-out to enrich records, with a concurrency limit</h3>
<pre><code class="language-python">import asyncio, httpx

async def enrich(records: list[dict], base_url: str, limit: int = 8) -&gt; list[dict]:
    sem = asyncio.Semaphore(limit)

    async def one(client: httpx.AsyncClient, rec: dict) -&gt; dict:
        async with sem:
            try:
                r = await client.get(f"/companies/{rec['company_id']}")
                r.raise_for_status()
                return {**rec, "company": r.json()["name"], "enrich_error": None}
            except httpx.HTTPError as e:
                return {**rec, "company": None, "enrich_error": str(e)}   # keep going

    async with httpx.AsyncClient(base_url=base_url, timeout=10) as client:
        return await asyncio.gather(*(one(client, r) for r in records))

enriched = asyncio.run(enrich(records, "https://api.example.com"))
</code></pre>
<p>One failed call does not kill the batch; the error is stored on the row so it can be retried or reported. <code>gather</code> keeps the output in the same order as the input.</p>

<h3>Example 6 — pandas: a quick customer report</h3>
<pre><code class="language-python">import pandas as pd

df = pd.read_csv("bookings.csv", parse_dates=["start"], dtype={"room_id": str})
df["month"] = df["start"].dt.to_period("M").astype(str)

report = (df[df["status"] != "cancelled"]
          .groupby(["month", "room_id"])
          .agg(bookings=("id", "count"), hours=("duration_h", "sum"))
          .reset_index())

pivot = report.pivot_table(index="room_id", columns="month", values="hours", fill_value=0)
pivot.to_csv("room_hours_by_month.csv")
print(df["status"].value_counts(dropna=False))    # quick sanity check, includes NaN
</code></pre>

<h3>Example 7 — A context manager + generator together</h3>
<pre><code class="language-python">import json
from collections.abc import Iterator

def read_jsonl(path: str) -&gt; Iterator[dict]:
    """Stream a JSON Lines file (one JSON object per line) without loading it all."""
    with open(path, encoding="utf-8") as f:
        for n, line in enumerate(f, start=1):
            line = line.strip()
            if not line:
                continue
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                print(f"skipping bad line {n}")

active = sum(1 for rec in read_jsonl("events.jsonl") if rec.get("type") == "login")
</code></pre>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>1. Empty collections are falsy</h3>
<p>Coming from JS, <code>if data:</code> looks like a "data exists" check. In Python an empty list or dict is falsy, so <code>if response_json:</code> is false for <code>{}</code>. That is often what you want, but be deliberate when <code>0</code>, <code>""</code> or <code>[]</code> are valid values; then compare with <code>is None</code>.</p>

<h3>2. Missing dict keys raise</h3>
<p><code>row["phone"]</code> raises <code>KeyError</code> if the column is absent. Use <code>row.get("phone")</code> when the field is optional, and <code>row["id"]</code> when it must exist and you want a loud failure.</p>

<h3>3. CSV encoding and the Excel BOM</h3>
<p>Files exported from Excel often start with a byte-order mark, so the first header becomes <code>"\\ufeffEmail"</code> and <code>row["Email"]</code> fails. Open with <code>encoding="utf-8-sig"</code>. Also pass <code>newline=""</code> to the <code>csv</code> module, or you get blank lines on Windows.</p>

<h3>4. Leading zeros and IDs as numbers</h3>
<p>pandas reads <code>"00123"</code> as the number 123 and phone numbers as floats. Use <code>dtype=str</code> for IDs, zip codes and phone numbers.</p>

<h3>5. Floats for money</h3>
<p><code>0.1 + 0.2 == 0.30000000000000004</code>, same as JS. Use <code>decimal.Decimal("19.99")</code> (built from a string) or integer cents for currency.</p>

<h3>6. Naive vs timezone-aware datetimes</h3>
<p><code>datetime.now()</code> has no timezone. Comparing naive and aware datetimes raises <code>TypeError</code>. Use <code>datetime.now(timezone.utc)</code>, store UTC, and convert with <code>zoneinfo.ZoneInfo("Asia/Kolkata")</code> only for display.</p>

<h3>7. Late binding in closures</h3>
<p><code>[lambda: i for i in range(3)]</code> gives three functions that all return 2, because they look up <code>i</code> when called. Bind it as a default: <code>lambda i=i: i</code>. (Same trap as <code>var</code> in old JS loops.)</p>

<h3>8. Modifying a list or dict while looping over it</h3>
<p>Removing items from a list during a <code>for</code> loop skips elements; changing a dict's size during iteration raises <code>RuntimeError</code>. Build a new collection with a comprehension instead.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>9. Mutable default arguments</h3>
<p><code>def f(items=[])</code> or <code>def f(cache={})</code> shares one object across every call. Use <code>None</code> and create inside the function, or <code>field(default_factory=list)</code> in dataclasses.</p>

<h3>10. No timeout on HTTP calls</h3>
<p><code>requests.get(url)</code> with no timeout can hang forever and freeze a cron job. Always pass <code>timeout=</code>. httpx defaults to 5 seconds, but set it explicitly so readers can see it.</p>

<h3>11. Forgetting <code>raise_for_status()</code></h3>
<p>A 500 response still has a body, and <code>r.json()</code> may parse an error page. Like <code>fetch</code>, neither library throws on 4xx/5xx unless you ask.</p>

<h3>12. Bare <code>except:</code> and swallowed errors</h3>
<p><code>except: pass</code> hides bugs and even catches <code>KeyboardInterrupt</code>. Catch specific exceptions, log with context (row number, record id), and re-raise what you cannot handle.</p>

<h3>13. Blocking calls inside async code</h3>
<p><code>requests.get</code> or <code>time.sleep</code> inside an <code>async def</code> blocks every other task on the loop. Use <code>httpx.AsyncClient</code> and <code>asyncio.sleep</code>, or wrap the blocking call with <code>asyncio.to_thread</code>.</p>

<h3>14. Forgetting to await</h3>
<p>Calling an async function without <code>await</code> returns a coroutine object and does nothing (Python warns "coroutine was never awaited"). In JS a forgotten await still runs the promise; in Python it never runs.</p>

<h3>15. Installing into the global Python</h3>
<p><code>pip install</code> without an active venv pollutes the system Python and breaks other projects. Use <code>uv</code> or activate <code>.venv</code> first; pin versions in a lock file so the customer can reproduce your run.</p>

<h3>16. Loading a huge file into memory</h3>
<p><code>f.read()</code> or <code>list(csv.DictReader(f))</code> on a multi-GB export can exhaust memory. Iterate with a generator and process in batches; in pandas use <code>chunksize=</code>.</p>

<h3>17. Shadowing built-ins</h3>
<p>Naming a variable <code>list</code>, <code>dict</code>, <code>id</code>, <code>type</code> or <code>input</code> hides the built-in. Later <code>list(x)</code> fails with a confusing error. Use <code>items</code>, <code>record_id</code> and so on.</p>

<h3>18. Naming your file after a library</h3>
<p>A script called <code>csv.py</code> or <code>pandas.py</code> gets imported instead of the real module. Use descriptive names like <code>clean_contacts.py</code>.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<div class="qa-block">
  <div class="qa-question">Q1. You know TypeScript well. What are the biggest differences you watch for in Python?</div>
  <div class="qa-answer">
    <p>Five things. First, truthiness: empty lists and dicts are falsy, and there is only <code>None</code>, no <code>undefined</code>; missing dict keys raise <code>KeyError</code>. Second, types: hints are not enforced at runtime, so I run mypy or pyright and validate outside data with Pydantic. Third, mutable default arguments are shared across calls, so I default to <code>None</code>. Fourth, async is opt-in: I need <code>asyncio.run</code>, and a blocking call inside async code blocks everything. Fifth, tooling: I create a virtual environment per project and pin dependencies with uv or pip.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Explain the mutable default argument bug and how you fix it.</div>
  <div class="qa-answer">
    <p>Default values are evaluated once, when the <code>def</code> line runs, not on each call. So <code>def add(x, items=[])</code> keeps appending to the same list across calls. The fix is <code>items: list | None = None</code> and <code>if items is None: items = []</code> inside the function. In dataclasses use <code>field(default_factory=list)</code>; Pydantic copies defaults for you, so it is safe there.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. List vs tuple vs set vs dict: when do you use each?</div>
  <div class="qa-answer">
    <p>List: ordered, mutable sequence, the default "array". Tuple: fixed, immutable group of values, such as a return of two values or a composite key; it is hashable, so it can be a dict key or set member. Set: unique values with O(1) membership tests; great for "have I seen this email?" Dict: key to value lookup, keeps insertion order; great for indexing records by id. For dedupe I usually use a dict keyed by a normalised tuple, so I can also decide which duplicate wins.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. What is a generator and why would you use one in a data script?</div>
  <div class="qa-answer">
    <p>A function with <code>yield</code> returns a lazy iterator: it produces one value at a time and pauses between them. For a large CSV or JSONL export, a generator lets me read, clean and upload row by row or in batches, so memory stays flat regardless of file size. Generator expressions like <code>sum(x["amount"] for x in rows)</code> do the same thing without building an intermediate list. The trade-off is that a generator can be consumed only once.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. dataclass vs Pydantic model vs TypedDict: which do you pick?</div>
  <div class="qa-answer">
    <p>TypedDict when the data stays a plain dict (JSON from an API) and I only want the type checker to know its shape; there is no runtime cost or check. Dataclass for records my own code creates: I get a constructor, equality and repr, and can freeze it. Pydantic when data crosses a trust boundary, such as an API body, a file or an LLM output: it validates, coerces types and gives clear errors. In FastAPI the request and response models are Pydantic.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q6. How does asyncio compare to the Node event loop?</div>
  <div class="qa-answer">
    <p>The model is the same: a single thread runs coroutines and switches at each <code>await</code>. The differences are that Python is synchronous by default, so you start the loop with <code>asyncio.run(main())</code>; calling an async function without <code>await</code> does not run it at all; and much of the ecosystem is still sync, so a blocking library call freezes the loop. <code>gather</code> maps to <code>Promise.all</code>, <code>wait_for</code> to a timeout race, and I use a <code>Semaphore</code> to cap concurrency against a customer API. For CPU-heavy work neither helps; in Python I would use processes.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q7. What is the GIL and does it matter for FDE work?</div>
  <div class="qa-answer">
    <p>The Global Interpreter Lock lets only one thread run Python bytecode at a time in standard CPython. So threads do not speed up CPU-bound Python code, but they work well for I/O, because the lock is released while waiting on the network or disk. Most FDE work is I/O bound (API calls, DB queries, files), so asyncio or a thread pool is fine. For heavy CPU work I would use multiprocessing, or push the work into pandas/NumPy, which run in C. Newer Python versions also offer an optional free-threaded build, but I would not rely on it for customer code yet.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q8. Walk me through calling a third-party API that is paginated and rate-limited.</div>
  <div class="qa-answer">
    <p>I create one <code>httpx.Client</code> with a base URL, auth header and an explicit timeout. In a loop I request a page, call <code>raise_for_status</code>, extend my results and read the next cursor; I stop when the cursor is empty (or the page is empty, for page numbers). Each request goes through a retry helper that retries only on network errors, 429 and 5xx, honours <code>Retry-After</code>, and otherwise uses exponential backoff with jitter and a max attempt count. 4xx errors other than 429 fail fast, because retrying will not fix them. I log progress per page so a long sync can be resumed from the last cursor.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q9. How do you dedupe customer records that have small differences?</div>
  <div class="qa-answer">
    <p>First, agree the rule with the customer: what makes two records "the same", and which one wins. Then normalise into a key: lower-case and trim emails, strip non-digits from phones, collapse whitespace in names. Group by that key in a dict, and choose the winner by a stated rule such as latest <code>updated_at</code>, or merge fields by preferring non-empty values. I keep a report of merged groups so the customer can review them. For fuzzy matching (typos in names) I would use a similarity library and send borderline pairs for human review instead of auto-merging.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q10. How do you set up a Python project so a customer's team can run it?</div>
  <div class="qa-answer">
    <p>A <code>pyproject.toml</code> with pinned dependencies and a lock file (uv or poetry), a <code>src/</code> package, a <code>tests/</code> folder, and a README with three commands: install (<code>uv sync</code>), test (<code>uv run pytest</code>) and run. Configuration and secrets come from environment variables with a <code>.env.example</code>. The entry point is a CLI with <code>argparse</code> that returns a proper exit code, logs with the <code>logging</code> module, and has a <code>--dry-run</code> flag. If they need it on a server, I add a Dockerfile. See <a href="#/topic/fde-docker-k8s">Docker</a>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q11. When would you reach for pandas and when for plain Python?</div>
  <div class="qa-answer">
    <p>pandas for tabular exploration and reports: quick profiling (<code>info</code>, <code>value_counts</code>), filtering, <code>groupby</code>, joins and pivots on data that fits in memory. Plain Python when each record needs custom logic, when the data is nested JSON, when the job is streaming or row-by-row, or when the code must be easy for a non-data engineer to read and own. In a live interview I often start in plain Python, because it is easier to explain every step and its edge cases.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q12. How do you test a script that calls an external API?</div>
  <div class="qa-answer">
    <p>I separate pure logic (parse, normalise, dedupe) from I/O, and test the pure functions with plain pytest and <code>parametrize</code> for edge cases: empty values, bad dates, duplicates. For the HTTP layer I mock the transport with <code>respx</code> or <code>pytest-httpx</code> and test the important paths: a two-page pagination, a 429 followed by success, and a 400 that should not be retried. I inject the client or base URL so tests never hit the real API, and use <code>monkeypatch</code> for env vars.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q13. You are new to Python. How would you handle a live-coding round in it?</div>
  <div class="qa-answer">
    <p>I would say it openly: I have years of TypeScript and I am currently learning Python, so I may ask about an exact method name, but the approach will be the same. Then I work in small steps: restate the task and edge cases, load a sample and print it, write small typed functions (parse, clean, dedupe, output), run them on the sample after each step, and add a couple of asserts. Clear structure and honest edge-case handling matter more than remembering every standard library function.</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>Reads a sample of the data before writing the full transform.</li>
    <li>Small, named, typed functions; pure logic separated from I/O.</li>
    <li>Bad rows reported with line numbers, never silently dropped.</li>
    <li>Timeouts, targeted retries and pagination on every API call.</li>
    <li>Knows the Python-specific traps: mutable defaults, falsy empties, <code>is None</code>, encoding.</li>
    <li>Writes at least a couple of pytest cases without being asked.</li>
  </ul>
</div>
` },

  ]
});
