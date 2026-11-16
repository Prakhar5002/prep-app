// Dynamic Programming, rewritten in plain English (Nov 2026). Main picture: a notebook of answers.
// Plain recursion asks the same small question again and again; DP writes each answer down once.
// Order on the page: plain recursion -> memoization (remember answers) -> bottom-up table -> space saving.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-dp",
  module: "dsa",
  title: "Dynamic Programming",
  estimatedReadTime: "75 min",
  tags: ["dynamic-programming","dp","memoization","tabulation","knapsack","lis","edit-distance","recursion","optimal-substructure"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Dynamic programming is <strong>recursion with a notebook</strong>. When a problem keeps asking the same smaller questions, you solve each one once, write the answer down, and look it up next time. You can fill the notebook from the top with memoization, or from the smallest case up with a loop.</p>
  <p class="interview-say-why"><span>Why it matters</span> It turns exponential-time recursion into polynomial time for problems like climbing stairs, knapsack and edit distance.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can walk through the state, choice and base case on the stairs example, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><a href="#/topic/dsa-words#w-dp">Dynamic programming (DP)</a> is <strong>plain recursion plus a notebook</strong>: the recursive answer keeps asking the same smaller question again and again, so you write each answer down the first time and look it up after that. Each smaller question is then solved once, not millions of times.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Start from plain <a href="#/topic/dsa-words#w-recursion">recursion</a></strong> (a function that calls itself on a smaller input). Then add a notebook (<a href="#/topic/dsa-words#w-memoization">memoization</a>, "top-down"). Then fill the notebook in a loop from the smallest case up (<a href="#/topic/dsa-words#w-tabulation">tabulation</a>, "bottom-up"). Then keep only the pages you still need (space optimisation).</li>
    <li><strong>Two preconditions:</strong> <em>overlapping <a href="#/topic/dsa-words#w-subproblem">subproblems</a></em> (the same smaller question comes up many times) AND <em>optimal substructure</em> (the best answer is built from the best answers to smaller questions). Miss either one and DP is the wrong tool.</li>
    <li><strong>Every DP has three parts. Say them out loud before coding:</strong>
      <ul>
        <li><strong>State</strong> (<a href="#/topic/dsa-words#w-state">state</a>): the few numbers that pin down one smaller question. Example: "<code>dp[i][j]</code> = fewest edits to turn the first i letters of A into the first j letters of B".</li>
        <li><strong>Choice</strong>, also called the recurrence or <a href="#/topic/dsa-words#w-transition">transition</a>: how one answer is built from smaller answers. Usually a decision: take it or skip it, match or edit.</li>
        <li><strong><a href="#/topic/dsa-words#w-base-case">Base case</a>:</strong> the tiny questions you can answer without any work, like "0 stairs: 1 way".</li>
      </ul>
    </li>
    <li><strong>Two styles, same <a href="#/topic/dsa-words#w-big-o">Big-O</a></strong> (the growth rate of the work). Top-down is easier to write and only solves the questions it needs. Bottom-up has no function-call overhead and no risk of <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a> (running out of room for nested calls).</li>
    <li><strong>Time = (number of states) × (work per state).</strong> Edit distance: (m + 1) × (n + 1) cells, 3 lookups each, so O(m × n): the work grows with the product of the two word lengths.</li>
    <li><strong>Space = the notebook size, plus the recursion depth for top-down.</strong> A memoized solution also uses one <a href="#/topic/dsa-words#w-call-stack">call stack</a> frame per nested call, so climbing stairs top-down is <a href="#/topic/dsa-words#w-o-n">O(n)</a> (grows in step with n) for the Map <em>plus</em> O(n) for the stack.</li>
    <li><strong>Recognition signals:</strong> "how many ways" → counting DP. "Min / max" → optimisation DP. "Can it be done?" → yes/no DP. "Longest / shortest <a href="#/topic/dsa-words#w-subsequence">subsequence</a>" → LIS / LCS (longest increasing / longest common subsequence). "Pick some items under a weight or money limit" → knapsack (packing a bag for the most value). Grids, two strings, ranges, trees and small sets each have their own shape.</li>
    <li><strong>Classic shapes:</strong> 1D (one number of state): climbing stairs, house robber, coin change, LIS, word break, decode ways. 2D (two numbers): grid paths, edit distance, LCS, knapsack, partition, regex matching, longest palindromic substring (a range i..j).</li>
    <li><strong>Save space last.</strong> If <code>dp[i]</code> only reads <code>dp[i - 1]</code> and <code>dp[i - 2]</code>, two variables replace the whole array. Get the full table right first.</li>
    <li><strong>Indexing:</strong> use a table of length <code>n + 1</code>. <code>dp[0]</code> is the "empty" base case, and <code>dp[i]</code> reads <code>nums[i - 1]</code>. Pick this and stick to it.</li>
    <li><strong>Watch for:</strong> a notebook key that leaves out part of the state; the wrong starting value (<code>Infinity</code> for min, <code>-Infinity</code> for max, <code>false</code> for yes/no, 0 for counting); forgetting <code>% 1_000_000_007</code> when counts get huge; and deep top-down recursion overflowing at a few thousand levels.</li>
    <li><strong>Know when NOT to use DP:</strong> a <a href="#/topic/dsa-words#w-greedy">greedy</a> rule (always take the best-looking option now) is simpler when it is provably safe, as in activity selection, fractional knapsack and job scheduling. Plain recursion is enough when the smaller questions never repeat.</li>
    <li><strong>Mantra:</strong> "State. Choice. Base case. Top-down or bottom-up. Save space last."</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Coding before you can say what the state means, then getting the loop direction wrong.</strong> The classic case: 0/1 knapsack squeezed into one row must loop the capacity <em>downwards</em>. Looping upwards quietly lets you take the same item twice, which turns it into unbounded knapsack. Likewise, coin-change <em>combinations</em> (coins outer loop) and <em>orderings</em> (amount outer loop) differ only in loop order. Fix: write "<code>dp[i][j]</code> = ___" and the base case first, then fill a tiny table by hand before you trust the code.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"DP is recursion where I write down each answer the first time. It needs repeated smaller questions and an answer built from best smaller answers. If the questions don't repeat, plain recursion is enough; if a local best choice is provably safe, greedy is simpler."</div>
  <div class="revision-say">"Let me define the state first: <code>dp[i][j]</code> means ___. The answer is in <code>dp[m][n]</code>. The choice at each step is ___, and the base cases are ___."</div>
  <div class="revision-say">"I'll write it top-down with a memo to get the recurrence right. Then I'll turn it into a bottom-up table, and drop to one row because each row only reads the row before it."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The idea: a notebook of answers</h3>
<p>Your little cousin writes <code>1 + 1 + 1 + 1 + 1 + 1 + 1 + 1</code> on a slate and asks for the total. You count: 8. Then he adds <code>+ 1</code> at the end and asks again. You don't count all nine ones. You say "9" at once, because you remember the 8.</p>
<p>That is all <a href="#/topic/dsa-words#w-dp">dynamic programming (DP)</a> is: <strong>remember answers you already worked out, and build bigger answers from them.</strong></p>
<p>In code, the "memory" is a notebook: a <code>Map</code> or an array. The key is the question, and the value is its answer. <code>notebook.set(5, 8)</code> means "I worked out that the answer for 5 is 8; never work it out again." This whole page keeps coming back to that notebook.</p>

<h3>A real problem: ways to climb the stairs</h3>
<p>Your office staircase has <code>n</code> steps. Each stride you climb either 1 step or 2 steps. <em>In how many different ways can you reach the top?</em></p>
<p>For 4 steps there are 5 ways: 1+1+1+1, 1+1+2, 1+2+1, 2+1+1 and 2+2.</p>
<p>Listing every way gets out of hand fast. Here is the key thought. Look at your <strong>last stride</strong>. It was either 1 step (so you came from step <code>n - 1</code>) or 2 steps (so you came from step <code>n - 2</code>). Those two groups never overlap, and together they cover every way. So:</p>
<div class="diagram"><pre>ways(n) = ways(n - 1) + ways(n - 2)

ways(4) = ways(3) + ways(2)
        =    3    +    2     = 5</pre></div>
<p>This page describes every DP problem with the same three plain-word parts:</p>
<ul>
  <li><strong>State</strong> (<a href="#/topic/dsa-words#w-state">state</a>): what one smaller question is about. Here: "which step am I trying to reach?", one number <code>n</code>.</li>
  <li><strong>Choice</strong>: how an answer is built from smaller answers. Here: "the last stride was 1 or 2 steps", so add the two smaller answers. This rule is also called the <em>recurrence</em> or the <a href="#/topic/dsa-words#w-transition">transition</a>.</li>
  <li><strong><a href="#/topic/dsa-words#w-base-case">Base case</a></strong>: the tiny questions you answer without any work. Here: 0 steps or 1 step, exactly 1 way each. (For 0 steps the one way is "do nothing". That sounds odd, but it makes <code>ways(2) = ways(1) + ways(0) = 2</code> come out right.)</li>
</ul>

<h3>The slow way: plain recursion, counted in steps</h3>
<p>The rule above turns straight into a function that calls itself. That is <a href="#/topic/dsa-words#w-recursion">recursion</a>: a function that solves a big input by calling itself on smaller inputs, until it reaches a base case.</p>
<pre><code class="language-js">function countWaysSlow(steps) {
  if (steps &lt;= 1) {
    return 1; // base case: 0 or 1 step left = exactly one way
  }
  // the last stride was 1 step or 2 steps: add both groups
  return countWaysSlow(steps - 1) + countWaysSlow(steps - 2);
}
console.log(countWaysSlow(4)); // 5
console.log(countWaysSlow(5)); // 8</code></pre>
<p>It is correct. Now draw what it actually does for 5 steps. Each line is one function call. The calls under a line are the calls it makes. This picture is called the <strong>call tree</strong>.</p>
<div class="diagram"><pre>ways(5)
├─ ways(4)
│  ├─ ways(3)
│  │  ├─ ways(2)
│  │  │  ├─ ways(1) = 1
│  │  │  └─ ways(0) = 1
│  │  └─ ways(1) = 1
│  └─ ways(2)                 ← ways(2) again: same work, done twice
│     ├─ ways(1) = 1
│     └─ ways(0) = 1
└─ ways(3)                    ← the whole ways(3) branch, all over again
   ├─ ways(2)                 ← ways(2) a third time
   │  ├─ ways(1) = 1
   │  └─ ways(0) = 1
   └─ ways(1) = 1

15 calls in total to get the answer 8.</pre></div>
<p>Count how often each question was worked out:</p>
<div class="diagram"><pre>answer  question  times worked out
8       ways(5)   1
5       ways(4)   1
3       ways(3)   2
2       ways(2)   3
1       ways(1)   5
1       ways(0)   3</pre></div>
<p>There are only 6 different questions, but the function did 15 calls. It gets much worse as <code>n</code> grows, because every call starts two more:</p>
<ul>
  <li>10 steps: 177 calls.</li>
  <li>30 steps: 2,692,537 calls.</li>
  <li>50 steps: about <strong>40.7 billion</strong> calls, for only 51 different questions. On a laptop that takes about a minute (n = 40 already takes half a second).</li>
</ul>
<p>Each extra step multiplies the work by about 1.6. Work that multiplies by a fixed amount for every extra item is called <em>exponential</em>. It is written <a href="#/topic/dsa-words#w-o-2-n">O(2ⁿ)</a>: "each extra item roughly doubles the work". (O(2ⁿ) is the usual upper-limit label; for stairs the real factor is about 1.6 per extra step.) <a href="#/topic/dsa-words#w-big-o">Big-O</a> is the shorthand for how the work grows as the input grows.</p>

<h3>What DP fixes</h3>
<p>The slow way forgets every answer the moment it returns it. DP keeps a notebook. The first time a question is worked out, write the answer down. Every later time, read it from the notebook. Now each of the 51 questions is worked out once:</p>
<ul>
  <li>5 steps: 9 calls instead of 15.</li>
  <li>50 steps: 99 calls instead of 40.7 billion.</li>
</ul>
<p>The work now grows in step with <code>n</code>: twice the steps, twice the work. That is <a href="#/topic/dsa-words#w-o-n">O(n)</a>.</p>
<p>This page builds every solution in the same four moves. Each move is a small change to the one before:</p>
<table>
  <thead><tr><th>Move</th><th>What changes</th><th>Stairs: time</th><th>Stairs: extra memory</th></tr></thead>
  <tbody>
    <tr><td>1. Plain recursion</td><td>Nothing remembered. Easy to write, very slow.</td><td>O(2ⁿ)</td><td>O(n): the chain of waiting calls</td></tr>
    <tr><td>2. <a href="#/topic/dsa-words#w-memoization">Memoization</a> ("top-down")</td><td>Same recursion, plus a notebook (the "memo"). Look up before working; write down after.</td><td>O(n)</td><td>O(n) notebook + O(n) chain of waiting calls</td></tr>
    <tr><td>3. <a href="#/topic/dsa-words#w-tabulation">Tabulation</a> ("bottom-up")</td><td>No recursion. A loop fills the notebook (an array called <code>dp</code>) from the smallest question up.</td><td>O(n)</td><td>O(n) array</td></tr>
    <tr><td>4. Space optimisation</td><td>Keep only the pages the next answer reads. For stairs, the last two.</td><td>O(n)</td><td><a href="#/topic/dsa-words#w-o-1">O(1)</a>: two variables, whatever n is</td></tr>
  </tbody>
</table>
<p>"The chain of waiting calls" needs a word. When <code>ways(5)</code> calls <code>ways(4)</code>, <code>ways(5)</code> waits, half finished. Node keeps every waiting call in a memory area called the <a href="#/topic/dsa-words#w-call-stack">call stack</a>. For stairs the chain is n calls deep, so recursion always costs O(n) memory here, memo or not. If the chain gets too deep (a few thousand calls in Node), the program crashes with a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a>. Bottom-up loops have no chain, so they can't overflow.</p>
<p>The <a href="#/topic/dsa-dp#mental-model">Mental Model</a> traces all four moves on the stairs. The <a href="#/topic/dsa-dp#mechanics">Mechanics</a> section has the code for each.</p>

<h3>What is Dynamic Programming?</h3>
<p>DP is a way of solving problems, not one algorithm. The recipe, in plain words:</p>
<ol>
  <li>Write a function <code>f(state)</code> that returns the answer to one smaller question.</li>
  <li>Write <code>f(state)</code> using the answers to smaller questions: <code>f(smaller question 1)</code>, <code>f(smaller question 2)</code>, and so on. That rule is the <strong>recurrence</strong> (the "choice" step).</li>
  <li>Name the <strong>base cases</strong>: the questions whose answer you know without asking anything smaller.</li>
  <li>Work out <code>f</code> for every question you need, and make sure each one is worked out only once.</li>
</ol>
<p>The word "dynamic" means nothing technical. Richard Bellman, who invented DP in the 1950s, picked the name because it sounded impressive. A better name would be "recursion with remembered answers".</p>

<h3>Two preconditions</h3>
<p>DP only helps when both of these are true. A <a href="#/topic/dsa-words#w-subproblem">subproblem</a> is one of the smaller questions.</p>
<table>
  <thead><tr><th>Property</th><th>Means</th><th>Stairs example</th></tr></thead>
  <tbody>
    <tr><td><strong>Overlapping subproblems</strong></td><td>The same smaller question comes up many times in the call tree. Without this, the notebook never gets a second look, so it saves nothing.</td><td><code>ways(2)</code> is asked 3 times for n = 5.</td></tr>
    <tr><td><strong>Optimal substructure</strong></td><td>The best answer to the whole question can be built from the best answers to its parts. Without this, you would have to try every mix of good <em>and</em> bad partial answers.</td><td>For a "fewest strides" version: the fewest strides to step n is 1 + the fewest strides to step n − 1 or n − 2.</td></tr>
  </tbody>
</table>
<p>A road-trip picture of optimal substructure: if the fastest Delhi → Mumbai route passes through Jaipur, its Delhi → Jaipur part must itself be the fastest Delhi → Jaipur route. If it weren't, you could swap in the faster part and beat the "fastest" route.</p>

<h3>Why both matter</h3>
<table>
  <thead><tr><th>Smaller questions repeat?</th><th>Best answer built from best parts?</th><th>What to use</th></tr></thead>
  <tbody>
    <tr><td>Yes</td><td>Yes</td><td>DP. A perfect fit.</td></tr>
    <tr><td>Yes</td><td>No</td><td>You still have to try many combinations. A notebook can cut repeated work, but it doesn't make the problem simple.</td></tr>
    <tr><td>No</td><td>Yes</td><td><a href="#/topic/dsa-words#w-greedy">Greedy</a> (always take the best-looking option now) or <a href="#/topic/dsa-words#w-divide-and-conquer">divide and conquer</a> (split into parts that don't share work, like merge sort). Nothing to remember.</td></tr>
    <tr><td>No</td><td>No</td><td><a href="#/topic/dsa-words#w-brute-force">Brute force</a> (try everything) or <a href="#/topic/dsa-words#w-backtracking">backtracking</a> (try choices one by one and undo the ones that fail).</td></tr>
  </tbody>
</table>

<h3>Why DP is hard</h3>
<p>Most candidates find DP the hardest interview topic. Three reasons:</p>
<ol>
  <li><strong>Choosing the state takes insight.</strong> No formula tells you which numbers matter. You have to ask "what do I need to know to carry on from here?"</li>
  <li><strong>The recurrence isn't always obvious.</strong> Edit distance and regex matching have neat recurrences, but they are not things you would guess on first sight.</li>
  <li><strong>Indexes and base cases bite.</strong> An <a href="#/topic/dsa-words#w-off-by-one">off-by-one</a> error (one position too far or too short), a wrong starting value, or a 0 where the minimum is 1 gives a wrong answer with no error message.</li>
</ol>
<p>The cure used on this page: <strong>always start from the plain recursion</strong>. If you can write the slow version, the other three moves are mechanical.</p>

<h3>The two implementation styles</h3>
<table>
  <thead><tr><th>Top-down (memoization)</th><th>Bottom-up (tabulation)</th></tr></thead>
  <tbody>
    <tr><td>Recursive. Answers are cached in a Map or array.</td><td>A loop fills an array in an order where every answer it reads is already there.</td></tr>
    <tr><td>Easier to write: take the plain recursion, add a notebook.</td><td>Faster in practice: no function-call overhead.</td></tr>
    <tr><td>Only works out the questions that are actually reached.</td><td>Works out every question in the table, needed or not.</td></tr>
    <tr><td>Uses call-stack memory and can overflow on deep recursion.</td><td>No call stack, no overflow risk.</td></tr>
    <tr><td>Same Big-O time.</td><td>Same Big-O time.</td></tr>
  </tbody>
</table>

<h3>Where DP appears in real code</h3>
<ul>
  <li><strong>Comparing text:</strong> <code>git diff</code>-style tools and spell checkers measure how different two strings are. That is edit distance and longest common subsequence, both DP.</li>
  <li><strong>Route-finding with rules:</strong> <a href="#/topic/dsa-words#w-shortest-path">shortest-path</a> algorithms on a map. Dijkstra's algorithm (the classic way to find the shortest route from one place to all others, used by map apps) has a DP flavour: the best distance to a place is built from the best distance to the place before it.</li>
  <li><strong>Sharing out a limited budget:</strong> "which items fit in this weight or money limit for the most value" is the knapsack problem.</li>
  <li><strong>DNA matching</strong> in biology lines up two sequences with an edit-distance-style table.</li>
  <li><strong>Layout:</strong> breaking a paragraph into lines with the least ragged right edge (TeX, the typesetting program behind most maths papers, does this).</li>
  <li><strong>Bellman-Ford</strong> (another shortest-route algorithm, slower than Dijkstra's but it also copes with negative road lengths) works as DP over "best distance using at most k roads".</li>
</ul>

<h3>Why interviewers ask</h3>
<ol>
  <li>It tests whether you spot a pattern under pressure.</li>
  <li>It tests whether you can define a state: the creative part.</li>
  <li>It tests care with base cases and indexes.</li>
  <li>It separates people who memorised answers from people who can work them out.</li>
  <li>DP is common in mid-level and senior coding rounds.</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You name the state in one sentence: "<code>dp[i][j]</code> = fewest edits to turn the first i letters of A into the first j letters of B."</li>
  <li>You write the recurrence before coding.</li>
  <li>You handle the base cases first.</li>
  <li>You write top-down first for clarity, then turn it into bottom-up if asked.</li>
  <li>You state the cost: time = states × work per state; space = table size, plus the recursion depth for top-down.</li>
  <li>You shrink the space only after the full version is right.</li>
  <li>You don't reach for DP when greedy or a simple loop is enough.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>One problem, four versions, each traced step by step. A <strong>trace</strong> is a table of what the program holds after each step. All four use the stairs problem from <a href="#/topic/dsa-dp#what-why">What &amp; Why</a> with n = 5 (answer: 8 ways), so you can compare them. The answer column is always first.</p>

<h3>Trace 1: plain recursion repeats work</h3>
<p>You saw the call tree already: 15 calls, with <code>ways(3)</code> worked out twice and <code>ways(2)</code> three times. Keep that number, 15, in mind.</p>

<h3>Trace 2: the notebook filling up (top-down memoization)</h3>
<p>Same recursion, plus a notebook. Before working anything out, the function looks in the notebook. After working something out, it writes the answer down. Rows are in the order things happen. A "-" in the answer column means "not known yet: this call is now waiting for its two smaller calls".</p>
<div class="diagram"><pre>answer  call      what happens                   notebook after
-       ways(5)   not in notebook: ask 4 and 3   {}
-       ways(4)   not in notebook: ask 3 and 2   {}
-       ways(3)   not in notebook: ask 2 and 1   {}
-       ways(2)   not in notebook: ask 1 and 0   {}
1       ways(1)   base case                      {}
1       ways(0)   base case                      {}
2       ways(2)   1 + 1, write it down           {2:2}
1       ways(1)   base case                      {2:2}
3       ways(3)   2 + 1, write it down           {2:2, 3:3}
2       ways(2)   FOUND in notebook: no work     {2:2, 3:3}
5       ways(4)   3 + 2, write it down           {2:2, 3:3, 4:5}
3       ways(3)   FOUND in notebook: no work     {2:2, 3:3, 4:5}
8       ways(5)   5 + 3, write it down           {2:2, 3:3, 4:5, 5:8}

9 calls instead of 15. For n = 50: 99 calls instead of 40.7 billion.
Deepest chain of waiting calls: ways(5) → 4 → 3 → 2 → 1 = 5 deep.</pre></div>
<p>Two things to notice. First, the right-hand side of the old call tree (the second <code>ways(3)</code>) is now a single lookup. Second, the chain of waiting calls is still n deep. That is why memoization costs O(n) call-stack memory on top of the O(n) notebook.</p>

<h3>Trace 3: filling the table from the bottom (tabulation)</h3>
<p>Now drop the recursion. Make an array <code>dp</code> of length n + 1, where <code>dp[i]</code> = the number of ways to reach step i. Fill the base cases, then loop upwards. Every answer the loop reads is already filled in, because it is smaller.</p>
<div class="diagram"><pre>dp[i]  i  how it is filled
1      0  base case: stand still
1      1  base case: one 1-step stride
2      2  dp[1] + dp[0] = 1 + 1
3      3  dp[2] + dp[1] = 2 + 1
5      4  dp[3] + dp[2] = 3 + 2
8      5  dp[4] + dp[3] = 5 + 3     ← answer: dp[5]

dp = [1, 1, 2, 3, 5, 8]   six slots, each filled exactly once.</pre></div>
<p>No calls wait on each other, so there is no call stack to overflow. Memory: the array, O(n).</p>

<h3>Trace 4: keeping only the last two pages (space optimisation)</h3>
<p>Look at the "how it is filled" column above. Each row reads only the <em>two rows just before it</em>. Rows further back are never read again. So keep two variables instead of the array: <code>twoBack</code> (the answer two steps back) and <code>oneBack</code> (the answer one step back).</p>
<div class="diagram"><pre>current  i  twoBack  oneBack   (values after the step)
-        -  1        1         start: ways(0) and ways(1)
2        2  1        2         current = 1 + 1
3        3  2        3         current = 1 + 2
5        4  3        5         current = 2 + 3
8        5  5        8         current = 3 + 5   ← answer: oneBack

Each step: current = twoBack + oneBack; twoBack = oneBack;
           oneBack = current.</pre></div>
<p>Same answer, same O(n) time, but now O(1) memory: two numbers, whether n is 5 or 5 million.</p>

<h3>Trace 5: a 2D table (paths through a grid)</h3>
<p>Some problems need two numbers to pin down a question. Example: a robot starts at the top-left of a 3-row × 4-column grid and may only move right or down. How many different routes reach the bottom-right?</p>
<ul>
  <li><strong>State:</strong> <code>paths[row][col]</code> = number of routes from the start to that cell.</li>
  <li><strong>Choice:</strong> you arrived from the cell above or the cell to the left. So <code>paths[row][col] = paths[row - 1][col] + paths[row][col - 1]</code>.</li>
  <li><strong>Base case:</strong> every cell in the top row and left column has exactly 1 route (straight right, or straight down).</li>
</ul>
<div class="diagram"><pre>Fill row by row, left to right. Each cell = the cell above + the cell left.

          col 0  col 1  col 2  col 3
row 0       1      1      1      1       ← base case row
row 1       1      2      3      4       2 = 1 + 1, 3 = 1 + 2, 4 = 1 + 3
row 2       1      3      6     10       3 = 2 + 1, 6 = 3 + 3, 10 = 4 + 6
            ↑                     ↑
       base case column      answer: 10 routes</pre></div>
<p>That is the whole picture of a 2D DP: a grid of answers, filled in an order where the cells each one reads are already done. The answer sits in one corner.</p>

<h3>The 4-step DP framework</h3>
<ol>
  <li><strong>Define the state.</strong> Pick the fewest numbers that pin down one smaller question. Fewer numbers means a smaller table and faster code.</li>
  <li><strong>Write the recurrence (the choice).</strong> Write <code>f(state)</code> using <code>f</code> of smaller states. It is usually a decision with two or three options: take or skip, from above or from the left, match or edit.</li>
  <li><strong>Define the base cases.</strong> What does <code>f</code> return for the tiny states: length 0, amount 0, empty input?</li>
  <li><strong>Implement.</strong> Top-down: the recursive function plus a notebook. Bottom-up: an array filled in an order where everything read is already filled.</li>
</ol>

<h3>The "what's the state?" rubric</h3>
<p>Ask yourself: <em>"If someone froze me halfway through this problem, what would I need to know to carry on?"</em> Those facts are the state.</p>
<table>
  <thead><tr><th>Problem</th><th>State</th><th>In plain words</th></tr></thead>
  <tbody>
    <tr><td>Climbing stairs</td><td><code>(step #)</code>: 1D</td><td>Which step am I trying to reach?</td></tr>
    <tr><td>House robber</td><td><code>(house #)</code>: 1D</td><td>How far down the street have I got?</td></tr>
    <tr><td>Coin change</td><td><code>(amount remaining)</code>: 1D</td><td>How much money do I still have to make?</td></tr>
    <tr><td>Longest increasing subsequence</td><td><code>(end index)</code>: 1D</td><td>Which number does my run end on?</td></tr>
    <tr><td>Edit distance</td><td><code>(prefix-of-A length, prefix-of-B length)</code>: 2D</td><td>How many letters of each word have I handled?</td></tr>
    <tr><td>0/1 Knapsack</td><td><code>(items considered, capacity remaining)</code>: 2D</td><td>How many items have I decided on, and how much room is left?</td></tr>
    <tr><td>LCS</td><td><code>(prefix-of-A, prefix-of-B)</code>: 2D</td><td>How many letters of each string have I handled?</td></tr>
    <tr><td>Stock with cooldown</td><td><code>(day, holding-stock?, in-cooldown?)</code>: 1D + state flags</td><td>Which day is it, and am I holding a share or resting?</td></tr>
    <tr><td>Word break</td><td><code>(prefix length)</code>: 1D</td><td>How many letters from the start have I split into words?</td></tr>
    <tr><td>Regex match</td><td><code>(string index, pattern index)</code>: 2D</td><td>How far into the text and into the pattern am I?</td></tr>
  </tbody>
</table>
<p>A <em>prefix</em> is a piece taken from the start, like "hor" from "horse" (<a href="#/topic/dsa-words#w-prefix-suffix">prefix</a>). "1D" means one number of state, so the table is a plain array. "2D" means two numbers, so the table is a grid (an array of arrays).</p>

<h3>The shape catalog</h3>
<table>
  <thead><tr><th>Shape</th><th>Recognised by</th><th>Where on this page</th></tr></thead>
  <tbody>
    <tr><td>Linear DP (1D)</td><td>Each step decides using the step or two before it.</td><td>Climbing stairs, house robber, coin change (<a href="#/topic/dsa-dp#mechanics">Mechanics</a>)</td></tr>
    <tr><td>Grid DP (2D)</td><td>Moving on a grid; counting routes; cheapest route.</td><td>Unique paths, min path sum</td></tr>
    <tr><td>Two-string DP</td><td>Comparing two strings letter by letter.</td><td>LCS, edit distance, <a href="#/topic/dsa-dp#ex-7">regex matching</a></td></tr>
    <tr><td>Knapsack family</td><td>Pick some items under a limit to get the most value.</td><td>0/1 and unbounded knapsack, <a href="#/topic/dsa-dp#ex-1">partition</a></td></tr>
    <tr><td>Interval DP</td><td>The answer for a range i..j is built from smaller ranges inside it. An <a href="#/topic/dsa-words#w-interval">interval</a> is just a range. Classic examples: matrix chain multiplication, palindrome partitioning.</td><td>Longest palindromic substring, <a href="#/topic/dsa-dp#ex-9">burst balloons</a></td></tr>
    <tr><td>Tree DP</td><td>Each <a href="#/topic/dsa-words#w-node">node</a> of a <a href="#/topic/dsa-words#w-tree">tree</a> combines its children's answers. Examples: tree diameter, robbing houses laid out as a tree.</td><td>House Robber III</td></tr>
    <tr><td>Bitmask DP</td><td>A small set (up to about 20 items) stored as one number whose binary digits mean "in / out". That number is a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>. Examples: travelling salesman, small subset problems.</td><td>Travelling salesman</td></tr>
    <tr><td>Digit DP</td><td>"How many numbers up to N have some property?", decided one digit at a time.</td><td>(Recognition only: rare in interviews.)</td></tr>
    <tr><td>State machine DP</td><td>Each day you are in one of a few modes (holding, sold, resting), and the rules say which mode can follow which. Examples: stock with cooldown, paint house.</td><td>Stock with cooldown, <a href="#/topic/dsa-dp#ex-6">stock with k trades</a></td></tr>
  </tbody>
</table>

<h3>Top-down recipe</h3>
<p>Start from the plain recursion and make three small changes:</p>
<ol>
  <li>Create a notebook (a <code>Map</code>) <em>outside</em> the recursive function, so every call shares it.</li>
  <li>After the base-case checks, look the state up. If it is there, return it straight away.</li>
  <li>Before returning a freshly worked-out answer, write it into the notebook.</li>
</ol>
<p>If the state has two numbers, turn them into one key, such as the string <code>"2,3"</code>. (Why a string? See <a href="#/topic/dsa-dp#pit-hashing-tuples">Hashing tuples for memo</a>.) Here is the recipe on the grid problem from Trace 5:</p>
<pre><code class="language-js">function countGridPathsMemo(rows, cols) {
  const notebook = new Map(); // "row,col" -&gt; number of routes to that cell
  function paths(row, col) {
    if (row === 0 || col === 0) {
      return 1; // base case: top row or left column, one straight route
    }
    const key = row + "," + col; // two numbers of state -&gt; one Map key
    if (notebook.has(key)) {
      return notebook.get(key); // worked out before: reuse it
    }
    const fromAbove = paths(row - 1, col);
    const fromLeft = paths(row, col - 1);
    const answer = fromAbove + fromLeft; // the choice: arrived from above or from the left
    notebook.set(key, answer); // write it down before returning
    return answer;
  }
  return paths(rows - 1, cols - 1); // the bottom-right cell
}
console.log(countGridPathsMemo(3, 4)); // 10
console.log(countGridPathsMemo(3, 7)); // 28</code></pre>
<p><strong>Cost:</strong> (rows × cols) states, each O(1) work: O(rows × cols) time. Space: O(rows × cols) for the notebook, plus O(rows + cols) for the chain of waiting calls (each call moves one step up or left).</p>

<h3>Bottom-up recipe</h3>
<ol>
  <li>Make a table with one slot per state.</li>
  <li>Fill the base cases.</li>
  <li>Loop over the states in an order where everything a slot reads is already filled. For "above and left", that is row by row, left to right.</li>
  <li>Return the slot that holds the full question.</li>
</ol>
<pre><code class="language-js">function countGridPathsTable(rows, cols) {
  const paths = []; // paths[row][col] = number of routes to that cell
  for (let row = 0; row &lt; rows; row++) {
    paths.push(new Array(cols).fill(1)); // 1 is right for the base cases; inner cells get overwritten
  }
  for (let row = 1; row &lt; rows; row++) {
    for (let col = 1; col &lt; cols; col++) {
      paths[row][col] = paths[row - 1][col] + paths[row][col - 1]; // above + left, both already filled
    }
  }
  return paths[rows - 1][cols - 1];
}
console.log(countGridPathsTable(3, 4)); // 10</code></pre>
<p><strong>Cost:</strong> O(rows × cols) time and O(rows × cols) space, with no call stack.</p>

<h3>Space optimization mental model</h3>
<p>If <code>dp[i]</code> reads only <code>dp[i - 1]</code> and <code>dp[i - 2]</code>, you don't need an array of length n. Two variables are enough. Here are both versions on the Fibonacci numbers (0, 1, 1, 2, 3, 5, 8, …, where each number is the sum of the two before it):</p>
<pre><code class="language-js">function fibonacciArray(n) {
  if (n === 0) {
    return 0;
  }
  const dp = new Array(n + 1); // O(n) space: one slot per number
  dp[0] = 0;
  dp[1] = 1;
  for (let i = 2; i &lt;= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
  }
  return dp[n];
}

function fibonacciTwoVariables(n) {
  if (n === 0) {
    return 0;
  }
  let twoBack = 0; // fib(i - 2)
  let oneBack = 1; // fib(i - 1)
  for (let i = 2; i &lt;= n; i++) {
    const current = oneBack + twoBack;
    twoBack = oneBack; // slide both "pages" forward by one
    oneBack = current;
  }
  return oneBack; // O(1) space: same answer
}

console.log(fibonacciArray(10)); // 55
console.log(fibonacciTwoVariables(10)); // 55</code></pre>
<p>The same idea works for 2D tables: if each row reads only the row above, keep one row instead of the whole grid. The rule: <strong>find the oldest slot that is still read, and throw away everything older.</strong></p>

<h3>Why memoization makes recursion polynomial</h3>
<p>"Polynomial" means the work grows like n, n² or n³: a fixed power of n. "Exponential" means it multiplies with every extra item, like 2ⁿ. Plain recursive Fibonacci makes about 1.6ⁿ calls (that is O(2ⁿ) as an upper limit). With a notebook, each <code>fib(i)</code> is worked out once, so there are about 2n calls: every number is worked out once and looked up at most once more. The explosion came only from <em>repeating the same question</em>, and the notebook removes the repeats. Count it yourself:</p>
<pre><code class="language-js">function countCalls(n) {
  let plainCalls = 0;
  function fibPlain(i) {
    plainCalls++;
    if (i &lt;= 1) {
      return i;
    }
    return fibPlain(i - 1) + fibPlain(i - 2);
  }

  let memoCalls = 0;
  const notebook = new Map();
  function fibMemo(i) {
    memoCalls++;
    if (i &lt;= 1) {
      return i;
    }
    if (notebook.has(i)) {
      return notebook.get(i);
    }
    const answer = fibMemo(i - 1) + fibMemo(i - 2);
    notebook.set(i, answer);
    return answer;
  }

  fibPlain(n);
  fibMemo(n);
  return "plain: " + plainCalls + " calls, memo: " + memoCalls + " calls";
}
console.log(countCalls(10)); // plain: 177 calls, memo: 19 calls
console.log(countCalls(25)); // plain: 242785 calls, memo: 49 calls</code></pre>

<h3>The "decision tree → recurrence" mental shift</h3>
<p>Many DP problems are "at each step, choose A or B". Trying every combination is a decision tree: it doubles at each step, so it is exponential. DP notices that different paths through the tree often arrive at the <em>same question</em>, and works that question out once.</p>
<p>Example: a bag that holds 3 kg, and items weighing 1 kg, 1 kg and 2 kg. "Should I take item i?" Write each question as <code>f(next item, room left)</code>:</p>
<div class="diagram"><pre>f(item 0, room 3)
├─ take item 0 (1 kg) → f(item 1, room 2)
│  ├─ take item 1 (1 kg) → f(item 2, room 1)
│  └─ skip item 1        → f(item 2, room 2)   ← this question...
└─ skip item 0           → f(item 1, room 3)
   ├─ take item 1 (1 kg) → f(item 2, room 2)   ← ...asked again
   └─ skip item 1        → f(item 2, room 3)</pre></div>
<p>"Take the first, skip the second" and "skip the first, take the second" both leave you at item 2 with 2 kg of room. From there the best you can do is the same, so work it out once. There are only (number of items) × (capacity + 1) different questions, so the notebook version costs O(n × capacity) instead of O(2ⁿ).</p>

<h3>The "include vs skip" pattern</h3>
<p>Most DP problems come down to a yes/no decision at each step:</p>
<div class="diagram"><pre>best(i) = the better of:
  INCLUDE item i:  value of item i + best(what is left after taking it)
  SKIP item i:     best(what is left after skipping it)</pre></div>
<table>
  <thead><tr><th>Problem</th><th>Include means</th><th>Skip means</th></tr></thead>
  <tbody>
    <tr><td>0/1 Knapsack</td><td>Put item i in the bag (uses its weight)</td><td>Leave it out</td></tr>
    <tr><td>House robber</td><td>Rob house i (then house i − 1 is off-limits)</td><td>Walk past it</td></tr>
    <tr><td>LIS</td><td>Add <code>nums[i]</code> to the end of an increasing run</td><td>Leave it out of this run</td></tr>
    <tr><td>Buy/sell stock</td><td>Trade today (buy or sell)</td><td>Hold your position</td></tr>
  </tbody>
</table>

<h3>How to recognise a DP question</h3>
<p>Look for two things together:</p>
<ol>
  <li><strong>The question asks for a count, a best value, or a yes/no:</strong> "how many ways", "minimum cost", "maximum profit", "longest", "can you…".</li>
  <li><strong>The answer is built from a sequence of choices</strong>, and the slow way tries every combination of them: take or skip, go right or go down, split here or there.</li>
</ol>
<table>
  <thead><tr><th>The question says…</th><th>Use…</th></tr></thead>
  <tbody>
    <tr><td>"how many ways / distinct ways"</td><td>Counting DP: add the smaller answers</td></tr>
    <tr><td>"minimum / maximum / cheapest / most"</td><td>Optimisation DP: take the min or max of the options</td></tr>
    <tr><td>"is it possible / can you"</td><td>Yes/no DP: true if any option works</td></tr>
    <tr><td>"two strings", "convert A into B", "common"</td><td>2D table over two prefixes</td></tr>
    <tr><td>"grid", "move right or down"</td><td>2D table over cells</td></tr>
    <tr><td>"pick items with a weight / budget limit"</td><td>Knapsack</td></tr>
    <tr><td>n ≤ 20 and "visit all" / "every subset"</td><td>Bitmask DP</td></tr>
  </tbody>
</table>
<p><strong>Red flags that it is NOT DP:</strong> the question wants <em>every</em> solution listed (that is backtracking, and the output itself is huge); a simple greedy rule is provably safe; or the smaller questions never repeat (plain recursion or divide and conquer).</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"DP means filling a table." No: DP means <em>not solving the same smaller question twice</em>. A table is one place to keep the answers; a Map in a recursive function is another. If you can't write the plain recursion, you aren't ready to draw the table.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Fifteen core problems. Each one follows the same order: the problem in plain words; its <strong>state</strong>, <strong>choice</strong> and <strong>base case</strong>; a trace (every 2D problem gets a small table); the code; and its cost. Every code block runs on its own: paste it into Node or a browser console.</p>

<h3>Climbing Stairs (the canonical first example)</h3>
<p><strong>The problem:</strong> a staircase has n steps. Each stride is 1 or 2 steps. How many different ways reach the top?</p>
<ul>
  <li><strong>State:</strong> <code>step</code>, the step you are trying to reach.</li>
  <li><strong>Choice:</strong> the last stride was 1 step or 2 steps, so <code>ways(step) = ways(step - 1) + ways(step - 2)</code>.</li>
  <li><strong>Base case:</strong> <code>ways(0) = 1</code> (do nothing) and <code>ways(1) = 1</code>.</li>
</ul>
<p>The traces are in the <a href="#/topic/dsa-dp#mental-model">Mental Model</a>. Here are the four moves as code.</p>
<p><strong>Move 1: plain recursion.</strong></p>
<pre><code class="language-js">function climbStairsPlain(n) {
  if (n &lt;= 1) {
    return 1; // base case
  }
  return climbStairsPlain(n - 1) + climbStairsPlain(n - 2); // last stride: 1 or 2
}
console.log(climbStairsPlain(5)); // 8</code></pre>
<p>Time O(2ⁿ) (about 1.6ⁿ calls). Space O(n): the chain of waiting calls is n deep.</p>
<p><strong>Move 2: top-down, with a notebook.</strong></p>
<pre><code class="language-js">function climbStairsMemo(n) {
  const notebook = new Map(); // step -&gt; number of ways (the "memo")
  function ways(step) {
    if (step &lt;= 1) {
      return 1; // base case
    }
    if (notebook.has(step)) {
      return notebook.get(step); // already worked out: reuse it
    }
    const answer = ways(step - 1) + ways(step - 2);
    notebook.set(step, answer); // write it down before returning
    return answer;
  }
  return ways(n);
}
console.log(climbStairsMemo(5)); // 8
console.log(climbStairsMemo(50)); // 20365011074</code></pre>
<p>Time O(n): each step is worked out once. Space O(n) for the notebook <em>plus</em> O(n) for the call stack. In Node 22 on a laptop, this version crashes with a stack overflow at roughly n = 6,000–8,000 (it varies by machine and Node version).</p>
<p><strong>Move 3: bottom-up, with a table.</strong></p>
<pre><code class="language-js">function climbStairsTable(n) {
  if (n &lt;= 1) {
    return 1;
  }
  const dp = new Array(n + 1); // dp[i] = ways to reach step i
  dp[0] = 1; // base cases
  dp[1] = 1;
  for (let i = 2; i &lt;= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2]; // both already filled: they are smaller
  }
  return dp[n];
}
console.log(climbStairsTable(5)); // 8</code></pre>
<p>Time O(n). Space O(n) for the array, and no call stack.</p>
<p><strong>Move 4: two variables.</strong></p>
<pre><code class="language-js">function climbStairs(n) {
  let twoBack = 1; // ways(i - 2), starting as ways(0)
  let oneBack = 1; // ways(i - 1), starting as ways(1)
  for (let i = 2; i &lt;= n; i++) {
    const current = oneBack + twoBack;
    twoBack = oneBack; // slide forward one step
    oneBack = current;
  }
  return oneBack; // for n = 0 or 1 the loop never runs and this is 1
}
console.log(climbStairs(5)); // 8
console.log(climbStairs(1)); // 1</code></pre>
<p>Time O(n). Space O(1).</p>
<p><strong>Walkthrough of the change from move 1 to move 4:</strong> move 2 adds a <code>Map</code> and two lines (look up, write down). Move 3 swaps the recursion for a loop running from small to big, so every value it reads already exists. Move 4 notices the loop reads only the last two values.</p>

<h3>House Robber</h3>
<p><strong>The problem:</strong> houses stand in a row, each with some cash. If you rob two neighbouring houses, the alarm goes off. What is the most cash you can take?</p>
<ul>
  <li><strong>State:</strong> <code>best(i)</code> = the most cash from houses 0 to i (only those).</li>
  <li><strong>Choice:</strong> rob house i (then house i − 1 must be skipped, so add <code>best(i - 2)</code>) or skip it (keep <code>best(i - 1)</code>). Take the bigger: <code>best(i) = max(best(i - 1), cash[i] + best(i - 2))</code>.</li>
  <li><strong>Base case:</strong> <code>best(0) = cash[0]</code>; <code>best(1) = max(cash[0], cash[1])</code>, since you can only rob one of the first two.</li>
</ul>
<div class="diagram"><pre>cash = [2, 7, 9, 3, 1]

best  i  cash  rob it: cash + best(i-2)  skip it: best(i-1)
2     0  2     base: only house 0
7     1  7     base: max(2, 7)
11    2  9     9 + 2 = 11                7
11    3  3     3 + 7 = 10                11
12    4  1     1 + 11 = 12               11

Answer: 12 (rob houses 0, 2 and 4: 2 + 9 + 1)</pre></div>
<pre><code class="language-js">function rob(cash) {
  const count = cash.length;
  if (count === 0) {
    return 0; // no houses, no cash
  }
  if (count === 1) {
    return cash[0];
  }
  let twoBack = cash[0]; // best(i - 2)
  let oneBack = Math.max(cash[0], cash[1]); // best(i - 1)
  for (let i = 2; i &lt; count; i++) {
    const robIt = cash[i] + twoBack; // rob house i, so house i - 1 was skipped
    const skipIt = oneBack; // walk past house i
    const current = Math.max(robIt, skipIt);
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}
console.log(rob([2, 7, 9, 3, 1])); // 12
console.log(rob([1, 2, 3, 1])); // 4
console.log(rob([])); // 0</code></pre>
<p><strong>Cost:</strong> time O(n), one pass. Space O(1): only the last two answers are kept, because each answer reads only the two before it.</p>

<h3>Coin Change (min coins to reach amount)</h3>
<p><strong>The problem:</strong> you have unlimited coins of some values. What is the fewest coins that add up to an amount? Return −1 if it can't be done.</p>
<ul>
  <li><strong>State:</strong> <code>fewest[a]</code> = fewest coins that make the amount <code>a</code>.</li>
  <li><strong>Choice:</strong> the last coin used was one of the coins. If it was <code>coin</code>, the rest makes <code>a - coin</code>. So <code>fewest[a] = 1 + min(fewest[a - coin])</code> over every coin that fits.</li>
  <li><strong>Base case:</strong> <code>fewest[0] = 0</code> (no coins make 0). Every other amount starts as <code>Infinity</code>, meaning "not possible yet".</li>
</ul>
<div class="diagram"><pre>coins = [1, 3, 4]    amount = 6

fewest  a  options (1 + fewest[a - coin])          best last coin
0       0  base case                                -
1       1  1+f[0]=1                                 1
2       2  1+f[1]=2                                 1
1       3  1+f[2]=3   1+f[0]=1                      3
1       4  1+f[3]=2   1+f[1]=2   1+f[0]=1           4
2       5  1+f[4]=2   1+f[2]=3   1+f[1]=2           1 or 4
2       6  1+f[5]=3   1+f[3]=2   1+f[2]=3           3

Answer: 2 coins (3 + 3). Greedy "biggest coin first" would give 4+1+1 = 3.</pre></div>
<pre><code class="language-js">function coinChange(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity); // Infinity = "can't make it yet"
  fewest[0] = 0; // base case: zero coins make zero
  for (let a = 1; a &lt;= amount; a++) {
    for (const coin of coins) {
      if (coin &lt;= a) {
        const withThisCoin = fewest[a - coin] + 1; // Infinity + 1 stays Infinity
        fewest[a] = Math.min(fewest[a], withThisCoin);
      }
    }
  }
  if (fewest[amount] === Infinity) {
    return -1; // no mix of coins makes this amount
  }
  return fewest[amount];
}
console.log(coinChange([1, 3, 4], 6)); // 2
console.log(coinChange([1, 2, 5], 11)); // 3
console.log(coinChange([2], 3)); // -1</code></pre>
<p><strong>Cost:</strong> time O(amount × number of coins): every amount tries every coin. Space O(amount) for the table.</p>

<h3>Longest Increasing Subsequence</h3>
<p><strong>The problem:</strong> what is the longest run of numbers you can pick, in order, where each is bigger than the last? You may skip numbers. Picking in order but skipping some gives a <a href="#/topic/dsa-words#w-subsequence">subsequence</a>. LIS is short for "longest increasing subsequence".</p>
<ul>
  <li><strong>State:</strong> <code>lengthEndingAt[i]</code> = the longest increasing run that <em>ends</em> on <code>nums[i]</code>.</li>
  <li><strong>Choice:</strong> the number before <code>nums[i]</code> in the run is some earlier, smaller <code>nums[j]</code>. Try every such j and take the best: <code>1 + lengthEndingAt[j]</code>.</li>
  <li><strong>Base case:</strong> every number on its own is a run of length 1.</li>
  <li><strong>Answer:</strong> the biggest value anywhere in the table (the run can end anywhere).</li>
</ul>
<div class="diagram"><pre>nums = [10, 9, 2, 5, 3, 7, 101, 18]

length  i  nums[i]  extends the best run ending at
1       0  10       nothing smaller before it
1       1  9        nothing smaller before it
1       2  2        nothing smaller before it
2       3  5        2      → [2, 5]
2       4  3        2      → [2, 3]
3       5  7        5 or 3 → [2, 5, 7]
4       6  101      7      → [2, 5, 7, 101]
4       7  18       7      → [2, 5, 7, 18]

Answer: 4</pre></div>
<pre><code class="language-js">function lengthOfLIS(nums) {
  const count = nums.length;
  if (count === 0) {
    return 0;
  }
  const lengthEndingAt = new Array(count).fill(1); // base case: each number alone
  let bestLength = 1;
  for (let i = 1; i &lt; count; i++) {
    for (let j = 0; j &lt; i; j++) {
      if (nums[j] &lt; nums[i]) {
        // nums[i] can follow nums[j]: extend the best run that ends at j
        lengthEndingAt[i] = Math.max(lengthEndingAt[i], lengthEndingAt[j] + 1);
      }
    }
    bestLength = Math.max(bestLength, lengthEndingAt[i]); // track the best as we go
  }
  return bestLength;
}
console.log(lengthOfLIS([10, 9, 2, 5, 3, 7, 101, 18])); // 4
console.log(lengthOfLIS([7, 7, 7])); // 1</code></pre>
<p><strong>Cost:</strong> time <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a> (a loop inside a loop: twice the numbers, four times the work). Space O(n).</p>
<p><strong>The faster O(n log n) version</strong> uses <a href="#/topic/dsa-words#w-binary-search">binary search</a> (halving a sorted range to find a spot). Think of card piles in a patience game. Keep an array <code>tails</code>, where <code>tails[k]</code> is the smallest possible last number of an increasing run of length k + 1. Each new number either goes on the end (a longer run) or replaces the first tail that is ≥ it (a run of that length that ends lower, which is easier to extend later). <code>tails</code> stays <a href="#/topic/dsa-words#w-sorted">sorted</a>, so binary search finds the spot.</p>
<div class="diagram"><pre>nums = [10, 9, 2, 5, 3, 7, 101, 18]

runs found  number  tails after
1           10      [10]
1           9       [9]               9 replaces 10
1           2       [2]               2 replaces 9
2           5       [2, 5]            goes on the end
2           3       [2, 3]            3 replaces 5
3           7       [2, 3, 7]
4           101     [2, 3, 7, 101]
4           18      [2, 3, 7, 18]     18 replaces 101

Answer: tails.length = 4.
Careful: tails is not the run itself. [2, 3, 7, 18] happens to be one here.</pre></div>
<pre><code class="language-js">function lengthOfLISFast(nums) {
  const tails = []; // tails[k] = smallest end of an increasing run of length k + 1
  for (const value of nums) {
    let low = 0;
    let high = tails.length; // search the range low .. high - 1
    while (low &lt; high) {
      const middle = Math.floor((low + high) / 2);
      if (tails[middle] &lt; value) {
        low = middle + 1; // the spot is to the right
      } else {
        high = middle; // this tail is &gt;= value: the spot is here or to the left
      }
    }
    tails[low] = value; // replace that tail, or add to the end if low === tails.length
  }
  return tails.length;
}
console.log(lengthOfLISFast([10, 9, 2, 5, 3, 7, 101, 18])); // 4
console.log(lengthOfLISFast([0, 1, 0, 3, 2, 3])); // 4</code></pre>
<p><strong>Cost:</strong> time <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a>: n numbers, each with a binary search of about log₂ n steps (about 17 steps for 100,000 numbers). Space O(n) for <code>tails</code>.</p>

<h3>Edit Distance (Levenshtein)</h3>
<p><strong>The problem:</strong> what is the fewest single-letter edits (insert a letter, delete a letter, or replace a letter) to turn word A into word B? Spell checkers use this to suggest "horse" when you type "hrose". Its other name is Levenshtein distance.</p>
<ul>
  <li><strong>State:</strong> <code>edits[i][j]</code> = fewest edits to turn the first i letters of A into the first j letters of B.</li>
  <li><strong>Choice:</strong> look at the last letters, <code>A[i - 1]</code> and <code>B[j - 1]</code>.
    <ul>
      <li>Same letter: no edit needed. <code>edits[i][j] = edits[i - 1][j - 1]</code>.</li>
      <li>Different: 1 edit, plus the best of three: delete A's letter (<code>edits[i - 1][j]</code>), insert B's letter (<code>edits[i][j - 1]</code>), or replace one with the other (<code>edits[i - 1][j - 1]</code>).</li>
    </ul>
  </li>
  <li><strong>Base case:</strong> <code>edits[i][0] = i</code> (delete all i letters); <code>edits[0][j] = j</code> (insert all j letters).</li>
</ul>
<div class="diagram"><pre>A = "horse" (rows)   B = "ros" (columns)
Each cell = fewest edits for (first i letters of A, first j letters of B).

          ""   r    o    s
   ""      0    1    2    3      ← base row: insert j letters
   h       1    1    2    3
   o       2    2    1    2      o = o: copy the diagonal (h vs r = 1)
   r       3    2    2    2
   s       4    3    3    2      s = s: copy the diagonal (hor vs ro = 2)
   e       5    4    4    3      ← answer: 3 edits
   ↑ base column: delete i letters

Cell (h, r) = 1: h ≠ r, so 1 + min(above 1, left 1, diagonal 0) = 1.
The 3 edits: replace h with r (rorse), delete r (rose), delete e (ros).</pre></div>
<pre><code class="language-js">function minDistance(wordA, wordB) {
  const rows = wordA.length;
  const cols = wordB.length;
  const edits = []; // edits[i][j]: first i letters of A -&gt; first j letters of B
  for (let i = 0; i &lt;= rows; i++) {
    edits.push(new Array(cols + 1).fill(0));
  }
  for (let i = 0; i &lt;= rows; i++) {
    edits[i][0] = i; // base case: delete all i letters
  }
  for (let j = 0; j &lt;= cols; j++) {
    edits[0][j] = j; // base case: insert all j letters
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      if (wordA[i - 1] === wordB[j - 1]) {
        edits[i][j] = edits[i - 1][j - 1]; // last letters match: free
      } else {
        const deleteFromA = edits[i - 1][j];
        const insertIntoA = edits[i][j - 1];
        const replace = edits[i - 1][j - 1];
        edits[i][j] = 1 + Math.min(deleteFromA, insertIntoA, replace);
      }
    }
  }
  return edits[rows][cols];
}
console.log(minDistance("horse", "ros")); // 3
console.log(minDistance("intention", "execution")); // 5
console.log(minDistance("", "abc")); // 3</code></pre>
<p><strong>Cost:</strong> time O(m × n), with m and n the two word lengths: (m + 1) × (n + 1) cells, 3 lookups each. Space O(m × n) for the table. Each row reads only the row above, so it can drop to two rows, O(min(m, n)) if the shorter word is put along the columns.</p>

<h3>Longest Common Subsequence (LCS)</h3>
<p><strong>The problem:</strong> what is the longest sequence of letters that appears, in order, in both strings? Letters can be skipped. For "abcde" and "ace" it is "ace", length 3. Diff tools use this to find the lines two files share.</p>
<ul>
  <li><strong>State:</strong> <code>common[i][j]</code> = LCS length of the first i letters of A and the first j letters of B.</li>
  <li><strong>Choice:</strong> last letters equal → use them both: <code>1 + common[i - 1][j - 1]</code>. Different → drop one letter from A or one from B, whichever leaves more: <code>max(common[i - 1][j], common[i][j - 1])</code>.</li>
  <li><strong>Base case:</strong> an empty string shares nothing: row 0 and column 0 are all 0.</li>
</ul>
<div class="diagram"><pre>A = "abcde" (rows)   B = "ace" (columns)

         ""   a    c    e
   ""     0    0    0    0     ← base: empty string shares nothing
   a      0    1    1    1     a = a: 1 + diagonal 0
   b      0    1    1    1     b matches nothing: bigger of above / left
   c      0    1    2    2     c = c: 1 + diagonal 1
   d      0    1    2    2     d matches nothing: bigger of above / left
   e      0    1    2    3     e = e: 1 + diagonal 2 ← answer: 3 ("ace")</pre></div>
<pre><code class="language-js">function longestCommonSubsequence(textA, textB) {
  const rows = textA.length;
  const cols = textB.length;
  const common = []; // common[i][j] = LCS length of first i of A and first j of B
  for (let i = 0; i &lt;= rows; i++) {
    common.push(new Array(cols + 1).fill(0)); // row 0 and column 0 stay 0: base case
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      if (textA[i - 1] === textB[j - 1]) {
        common[i][j] = 1 + common[i - 1][j - 1]; // use this shared letter
      } else {
        common[i][j] = Math.max(common[i - 1][j], common[i][j - 1]); // drop a letter from one side
      }
    }
  }
  return common[rows][cols];
}
console.log(longestCommonSubsequence("abcde", "ace")); // 3
console.log(longestCommonSubsequence("abc", "def")); // 0</code></pre>
<p><strong>Cost:</strong> time O(m × n). Space O(m × n), or two rows if you only need the length. To print the actual letters you need the full table: see "How do you reconstruct the optimal path?" in <a href="#/topic/dsa-dp#interview-qa">Interview Q&amp;A</a>.</p>

<h3>0/1 Knapsack</h3>
<p><strong>The problem:</strong> you have a bag that holds W kg and some items, each with a weight and a value. Each item can be taken once or not at all ("0/1"). What is the most value that fits? Example: packing a 7 kg cabin bag.</p>
<ul>
  <li><strong>State:</strong> <code>best[i][w]</code> = the most value using only the first i items, with room for w kg.</li>
  <li><strong>Choice:</strong> skip item i (<code>best[i - 1][w]</code>), or take it if it fits (its value + <code>best[i - 1][w - its weight]</code>). Take the bigger.</li>
  <li><strong>Base case:</strong> no items (row 0) or no room (column 0) gives value 0.</li>
</ul>
<div class="diagram"><pre>items: #1 1kg ₹1   #2 3kg ₹4   #3 4kg ₹5   #4 5kg ₹7      bag: 7 kg

room w →       0  1  2  3  4  5  6  7
no items       0  0  0  0  0  0  0  0    ← base row
+ #1 (1kg,₹1)  0  1  1  1  1  1  1  1
+ #2 (3kg,₹4)  0  1  1  4  5  5  5  5    w=4: take #2 → 4 + row above[1] = 5
+ #3 (4kg,₹5)  0  1  1  4  5  6  6  9    w=7: take #3 → 5 + row above[3] = 9
+ #4 (5kg,₹7)  0  1  1  4  5  7  8  9    w=7: take #4 → 7 + 1 = 8 &lt; skip 9

Answer: ₹9 (items #2 + #3 = 7 kg)</pre></div>
<pre><code class="language-js">function knapsack(items, capacity) {
  const count = items.length;
  const best = []; // best[i][w] = most value from the first i items with w kg of room
  for (let i = 0; i &lt;= count; i++) {
    best.push(new Array(capacity + 1).fill(0)); // row 0 = no items = 0
  }
  for (let i = 1; i &lt;= count; i++) {
    const item = items[i - 1]; // row i is about item i - 1 (rows start at "no items")
    for (let w = 0; w &lt;= capacity; w++) {
      best[i][w] = best[i - 1][w]; // skip this item
      if (item.weight &lt;= w) {
        const takeIt = item.value + best[i - 1][w - item.weight]; // row above: each item once
        best[i][w] = Math.max(best[i][w], takeIt);
      }
    }
  }
  return best[count][capacity];
}
const cabinItems = [
  { weight: 1, value: 1 },
  { weight: 3, value: 4 },
  { weight: 4, value: 5 },
  { weight: 5, value: 7 },
];
console.log(knapsack(cabinItems, 7)); // 9</code></pre>
<p><strong>Cost:</strong> time O(n × W), with n items and capacity W. Space O(n × W). Note that W is a <em>value</em>, not a count: a 1,000,000 kg capacity means a million columns. That is why knapsack is called "pseudo-polynomial": polynomial in the value W, but exponential in the number of digits needed to write W (one more digit makes W ten times bigger).</p>
<p><strong>Space-optimised to one row, O(W).</strong> Each row reads only the row above, so keep one row and overwrite it. The catch: <code>best[w]</code> reads <code>best[w - weight]</code>, a <em>smaller</em> w. If you loop w upwards, that smaller slot was already overwritten for <em>this</em> item, so you would count the item twice. Loop w <strong>downwards</strong> so smaller slots still hold the previous row's values.</p>
<div class="diagram"><pre>One item: 2 kg, ₹3. Bag: 4 kg. Start: best = [0, 0, 0, 0, 0]
Each update: best[w] = max(best[w], 3 + best[w - 2])

answer  loop  updates, in the order they happen    final row
3       DOWN  w=4: 3+0=3   w=3: 3+0=3   w=2: 3+0=3  [0, 0, 3, 3, 3]
6       UP    w=2: 3+0=3   w=3: 3+0=3   w=4: 3+3=6  [0, 0, 3, 3, 6]

DOWN reads best[2] before it changes: the item is used once. Right.
UP reads the NEW best[2] at w=4: the item is used twice. Wrong.</pre></div>
<pre><code class="language-js">function knapsackOneRow(items, capacity) {
  const best = new Array(capacity + 1).fill(0); // best[w] for the items seen so far
  for (const item of items) {
    for (let w = capacity; w &gt;= item.weight; w--) { // DOWNWARDS: best[w - weight] is still the old row
      const takeIt = item.value + best[w - item.weight];
      best[w] = Math.max(best[w], takeIt);
    }
  }
  return best[capacity];
}
const cabinItems = [
  { weight: 1, value: 1 },
  { weight: 3, value: 4 },
  { weight: 4, value: 5 },
  { weight: 5, value: 7 },
];
console.log(knapsackOneRow(cabinItems, 7)); // 9
console.log(knapsackOneRow([{ weight: 2, value: 3 }], 4)); // 3</code></pre>
<p><strong>Cost:</strong> time O(n × W), space O(W).</p>

<h3>Unbounded Knapsack (each item infinitely available)</h3>
<p><strong>The problem:</strong> same bag, but each item can be taken as many times as you like (think of buying packets from a shop).</p>
<ul>
  <li><strong>State:</strong> <code>best[w]</code> = the most value with w kg of room.</li>
  <li><strong>Choice:</strong> for each item that fits, take one more of it: value + <code>best[w - weight]</code>, where <code>best[w - weight]</code> may <em>already include</em> this item.</li>
  <li><strong>Base case:</strong> <code>best[0] = 0</code>; everything starts at 0.</li>
</ul>
<p>It is the same one-row code as above with one change: loop w <strong>upwards</strong>. Exactly the "bug" from the wrong-direction trace is now what we want.</p>
<div class="diagram"><pre>One item: 2 kg, ₹3. Bag: 6 kg. Loop UP.

best[w]  w  how
0        0  base
0        1  item doesn't fit
3        2  3 + best[0] = 3     one packet
3        3  3 + best[1] = 3
6        4  3 + best[2] = 6     two packets (reuses best[2])
6        5  3 + best[3] = 6
9        6  3 + best[4] = 9     three packets</pre></div>
<pre><code class="language-js">function unboundedKnapsack(items, capacity) {
  const best = new Array(capacity + 1).fill(0);
  for (const item of items) {
    for (let w = item.weight; w &lt;= capacity; w++) { // UPWARDS: best[w - weight] may already use this item
      const takeOneMore = item.value + best[w - item.weight];
      best[w] = Math.max(best[w], takeOneMore);
    }
  }
  return best[capacity];
}
console.log(unboundedKnapsack([{ weight: 2, value: 3 }], 6)); // 9
console.log(unboundedKnapsack([{ weight: 1, value: 1 }, { weight: 3, value: 4 }, { weight: 4, value: 5 }], 7)); // 9</code></pre>
<p><strong>Cost:</strong> time O(n × W), space O(W).</p>

<h3>Word Break</h3>
<p><strong>The problem:</strong> can a string be split into words that are all in a dictionary? "applepenapple" with ["apple", "pen"] → yes: "apple pen apple".</p>
<ul>
  <li><strong>State:</strong> <code>canSplit[i]</code> = can the first i letters be split into dictionary words?</li>
  <li><strong>Choice:</strong> the last word is some piece <code>text.substring(j, i)</code>. If that piece is a word <em>and</em> <code>canSplit[j]</code> is true, then <code>canSplit[i]</code> is true.</li>
  <li><strong>Base case:</strong> <code>canSplit[0] = true</code>: the empty start needs no words.</li>
</ul>
<div class="diagram"><pre>text = "applepenapple"   words = { apple, pen }

canSplit  i   last word found                  (only true slots shown)
true      0   base case: empty start
true      5   "apple"  (0..5),  canSplit[0] is true
true      8   "pen"    (5..8),  canSplit[5] is true
true      13  "apple"  (8..13), canSplit[8] is true   ← answer

All other slots stay false: no word ends there with a good start.</pre></div>
<pre><code class="language-js">function wordBreak(text, wordList) {
  const dictionary = new Set(wordList); // O(1) average lookups
  const length = text.length;
  const canSplit = new Array(length + 1).fill(false);
  canSplit[0] = true; // base case: the empty start
  for (let end = 1; end &lt;= length; end++) {
    for (let start = 0; start &lt; end; start++) {
      // last word = text[start .. end - 1]; the part before it must be splittable
      if (canSplit[start] &amp;&amp; dictionary.has(text.substring(start, end))) {
        canSplit[end] = true;
        break; // one way is enough for a yes/no answer
      }
    }
  }
  return canSplit[length];
}
console.log(wordBreak("applepenapple", ["apple", "pen"])); // true
console.log(wordBreak("catsandog", ["cats", "dog", "sand", "and", "cat"])); // false</code></pre>
<p><strong>Cost:</strong> about n²/2 (start, end) pairs. Each <code>substring</code> copies up to n letters before it is looked up, so the worst case is O(n³) time. A common speed-up: only try pieces no longer than the longest dictionary word. Space O(n) for the table, plus the Set of words.</p>

<h3>Unique Paths in Grid</h3>
<p><strong>The problem:</strong> a robot starts at the top-left of an m × n grid and can only move right or down. How many different routes reach the bottom-right?</p>
<ul>
  <li><strong>State:</strong> <code>paths[row][col]</code> = routes from the start to that cell.</li>
  <li><strong>Choice:</strong> you came from above or from the left: add the two.</li>
  <li><strong>Base case:</strong> top row and left column are all 1.</li>
</ul>
<p>The full table trace for a 3 × 4 grid is <a href="#/topic/dsa-dp#mental-model">Trace 5 in the Mental Model</a>: answer 10. The one-row version keeps a single row: before the update, <code>row[col]</code> still holds the value from the row above, and <code>row[col - 1]</code> was just updated for the current row, so it is the cell to the left.</p>
<div class="diagram"><pre>3 × 4 grid, one row, updated in place:

row       after processing grid row    how
1 1 1 1   row 0 (base)                 all ones
1 2 3 4   row 1                        2 = 1 + 1, 3 = 1 + 2, 4 = 1 + 3
1 3 6 10  row 2                        3 = 2 + 1, 6 = 3 + 3, 10 = 4 + 6
          answer: last slot = 10       (old value above + new value left)</pre></div>
<pre><code class="language-js">function uniquePaths(rows, cols) {
  const paths = []; // paths[row][col] = routes to that cell
  for (let row = 0; row &lt; rows; row++) {
    paths.push(new Array(cols).fill(1)); // base case: first row and column stay 1
  }
  for (let row = 1; row &lt; rows; row++) {
    for (let col = 1; col &lt; cols; col++) {
      paths[row][col] = paths[row - 1][col] + paths[row][col - 1]; // from above + from the left
    }
  }
  return paths[rows - 1][cols - 1];
}

function uniquePathsOneRow(rows, cols) {
  const paths = new Array(cols).fill(1); // the top row
  for (let row = 1; row &lt; rows; row++) {
    for (let col = 1; col &lt; cols; col++) {
      // paths[col] still holds "above"; paths[col - 1] already holds "left" for this row
      paths[col] = paths[col] + paths[col - 1];
    }
  }
  return paths[cols - 1];
}

console.log(uniquePaths(3, 7)); // 28
console.log(uniquePathsOneRow(3, 7)); // 28
console.log(uniquePathsOneRow(3, 4)); // 10</code></pre>
<p><strong>Cost:</strong> time O(m × n). Space O(m × n) for the grid version, O(n) for the one-row version.</p>

<h3>Min Path Sum (grid)</h3>
<p><strong>The problem:</strong> each grid cell has a cost (think toll booths). Moving only right or down from top-left to bottom-right, what is the cheapest total?</p>
<ul>
  <li><strong>State:</strong> <code>cheapest[row][col]</code> = cheapest total to reach that cell, including its own cost.</li>
  <li><strong>Choice:</strong> come from above or from the left, whichever is cheaper, then pay this cell.</li>
  <li><strong>Base case:</strong> the start cell costs itself. The top row can only be reached from the left, and the left column only from above, so they are running totals.</li>
</ul>
<div class="diagram"><pre>grid:              cheapest:
1  3  1            1   4   5      top row: running total 1, 1+3, 4+1
1  5  1            2   7   6      7 = 5 + min(4, 2);  6 = 1 + min(5, 7)
4  2  1            6   8   7      8 = 2 + min(7, 6);  7 = 1 + min(6, 8)
                                  ← answer: 7  (1 → 3 → 1 → 1 → 1)</pre></div>
<pre><code class="language-js">function minPathSum(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  const cheapest = []; // cheapest[row][col] = cheapest total to reach that cell
  for (let row = 0; row &lt; rows; row++) {
    cheapest.push(new Array(cols).fill(0));
  }
  cheapest[0][0] = grid[0][0]; // base case: the start
  for (let row = 1; row &lt; rows; row++) {
    cheapest[row][0] = cheapest[row - 1][0] + grid[row][0]; // left column: only from above
  }
  for (let col = 1; col &lt; cols; col++) {
    cheapest[0][col] = cheapest[0][col - 1] + grid[0][col]; // top row: only from the left
  }
  for (let row = 1; row &lt; rows; row++) {
    for (let col = 1; col &lt; cols; col++) {
      const fromAbove = cheapest[row - 1][col];
      const fromLeft = cheapest[row][col - 1];
      cheapest[row][col] = grid[row][col] + Math.min(fromAbove, fromLeft);
    }
  }
  return cheapest[rows - 1][cols - 1];
}
console.log(minPathSum([[1, 3, 1], [1, 5, 1], [4, 2, 1]])); // 7
console.log(minPathSum([[1, 2, 3], [4, 5, 6]])); // 12</code></pre>
<p><strong>Cost:</strong> time O(m × n). Space O(m × n); like unique paths, it can drop to one row, O(n).</p>

<h3>State machine DP — Best Time to Buy/Sell Stock with Cooldown</h3>
<p><strong>The problem:</strong> you get a share's price for each day. You may buy and sell many times, holding at most one share. After a sale you must rest one day before buying again (the "cooldown"). What is the most profit?</p>
<p>Here the state is the day <em>plus</em> which "mode" you are in. Each day you are in exactly one of three modes, and the rules say which mode can follow which. That set of modes and rules is called a <em>state machine</em>.</p>
<ul>
  <li><strong>State:</strong> for each day, three numbers: the best profit so far if you are <code>holding</code> a share, if you <code>justSold</code> today, or if you are <code>resting</code> (no share, free to buy tomorrow).</li>
  <li><strong>Choice:</strong>
    <ul>
      <li><code>holding</code> today = keep yesterday's share, or buy today from <code>resting</code> (pay the price).</li>
      <li><code>justSold</code> today = sell yesterday's share (<code>holding</code> + price).</li>
      <li><code>resting</code> today = keep resting, or come off yesterday's sale (the cooldown day).</li>
    </ul>
  </li>
  <li><strong>Base case:</strong> before day 1: <code>resting = 0</code>, <code>justSold = 0</code>, and <code>holding = -Infinity</code>, meaning "impossible: you can't hold a share before buying one".</li>
</ul>
<div class="diagram"><pre>prices = [1, 2, 3, 0, 2]   (values after each day)

best  day  price  holding  justSold  resting   what changed
-     -    -      -inf     0         0         start
0     1    1      -1       -inf      0         buy at 1
1     2    2      -1       1         0         selling now would give 1
2     3    3      -1       2         1         sell at 3 → 2
2     4    0      1        -1        2         buy at 0 after the cooldown
3     5    2      1        3         2         sell at 2 → 1 + 2 = 3

best = max(justSold, resting). Answer: 3
(buy at 1, sell at 3, rest a day, buy at 0, sell at 2)</pre></div>
<pre><code class="language-js">function maxProfitWithCooldown(prices) {
  let holding = -Infinity; // best profit while holding a share; impossible at the start
  let justSold = 0; // best profit if we sold today
  let resting = 0; // best profit with no share and free to buy
  for (const price of prices) {
    const soldYesterday = justSold; // remember before we overwrite it
    justSold = holding + price; // sell the share we were holding
    holding = Math.max(holding, resting - price); // keep it, or buy today (only from resting)
    resting = Math.max(resting, soldYesterday); // keep resting, or finish the cooldown
  }
  return Math.max(justSold, resting); // ending while holding a share is never best
}
console.log(maxProfitWithCooldown([1, 2, 3, 0, 2])); // 3
console.log(maxProfitWithCooldown([1])); // 0</code></pre>
<p><strong>Cost:</strong> time O(n), one pass. Space O(1): three numbers per day, and only the previous day is read.</p>

<h3>Longest Palindromic Substring (interval DP)</h3>
<p><strong>The problem:</strong> find the longest <a href="#/topic/dsa-words#w-substring">substring</a> (side-by-side letters) that reads the same backwards. That is a <a href="#/topic/dsa-words#w-palindrome">palindrome</a>, like "racecar". For "babad" the answer is "bab" ("aba" is also fine).</p>
<ul>
  <li><strong>State:</strong> <code>isPal[i][j]</code> = is the piece from index i to index j a palindrome? This is a range, which is why it is called interval DP.</li>
  <li><strong>Choice:</strong> <code>text[i..j]</code> is a palindrome when its two end letters match <em>and</em> the inside <code>text[i+1..j-1]</code> is a palindrome.</li>
  <li><strong>Base case:</strong> every single letter is a palindrome. A two-letter piece is one if both letters match (its "inside" is empty).</li>
  <li><strong>Order:</strong> fill short pieces before long ones, because a piece reads the piece two letters shorter.</li>
</ul>
<div class="diagram"><pre>text = "babad"     T = palindrome, . = not   (only j ≥ i is used)

       j=0  j=1  j=2  j=3  j=4
        b    a    b    a    d
i=0 b   T    .    T    .    .     "bab" (0..2): b = b, inside "a" is T
i=1 a        T    .    T    .     "aba" (1..3): a = a, inside "b" is T
i=2 b             T    .    .
i=3 a                  T    .
i=4 d                       T

Longest T: length 3, first found at i=0 → "bab"</pre></div>
<pre><code class="language-js">function longestPalindrome(text) {
  const length = text.length;
  if (length &lt; 2) {
    return text; // "" or one letter is already a palindrome
  }
  const isPal = []; // isPal[i][j]: is text[i..j] a palindrome?
  for (let i = 0; i &lt; length; i++) {
    isPal.push(new Array(length).fill(false));
    isPal[i][i] = true; // base case: one letter
  }
  let bestStart = 0;
  let bestLength = 1;
  for (let size = 2; size &lt;= length; size++) { // short pieces before long ones
    for (let i = 0; i + size &lt;= length; i++) {
      const j = i + size - 1; // the last index of this piece
      const endsMatch = text[i] === text[j];
      const insideIsPal = size === 2 || isPal[i + 1][j - 1]; // size 2 has an empty inside
      if (endsMatch &amp;&amp; insideIsPal) {
        isPal[i][j] = true;
        if (size &gt; bestLength) {
          bestLength = size;
          bestStart = i;
        }
      }
    }
  }
  return text.substring(bestStart, bestStart + bestLength);
}
console.log(longestPalindrome("babad")); // bab
console.log(longestPalindrome("cbbd")); // bb</code></pre>
<p><strong>Cost:</strong> time O(n²), space O(n²) for the table. Interview note: "expand around the centre" (try each letter and each gap as a middle, and grow outwards while the ends match) is also O(n²) time but only O(1) space. It is often the preferred answer.</p>

<h3>Tree DP — House Robber III</h3>
<p><strong>The problem:</strong> the houses now form a <a href="#/topic/dsa-words#w-binary-tree">binary tree</a> (each house has up to two "child" houses below it). The alarm rings if you rob a house <em>and</em> its direct parent. What is the most cash?</p>
<ul>
  <li><strong>State:</strong> for each node, two numbers: <code>robThis</code> (the best for its subtree if this house is robbed) and <code>skipThis</code> (the best if it is not).</li>
  <li><strong>Choice:</strong> rob this house → its children must be skipped: <code>value + left.skipThis + right.skipThis</code>. Skip it → each child is free to be robbed or not: <code>max(left's two) + max(right's two)</code>.</li>
  <li><strong>Base case:</strong> an empty spot (no node) gives <code>[0, 0]</code>.</li>
  <li>Answers flow <em>up</em> from the <a href="#/topic/dsa-words#w-root-leaf">leaves</a> (nodes with no children) to the root, so each node is visited once. No notebook is needed: each answer is handed straight to the parent.</li>
</ul>
<div class="diagram"><pre>        3              tree [3, 2, 3, null, 3, null, 1]
       / \\
      2   3
       \\   \\
        3   1

robThis  skipThis  node       how
3        0         leaf 3     rob: 3;  skip: 0
1        0         leaf 1     rob: 1;  skip: 0
2        3         node 2     rob: 2 + 0;  skip: max(3, 0) = 3
3        1         right 3    rob: 3 + 0;  skip: max(1, 0) = 1
7        6         root 3     rob: 3 + 3 + 1 = 7;  skip: 3 + 3 = 6

Answer: max(7, 6) = 7  (root 3 + leaf 3 + leaf 1)</pre></div>
<pre><code class="language-js">function robTree(root) {
  function bestPair(node) {
    if (node === null) {
      return [0, 0]; // base case: [robThis, skipThis] for an empty spot
    }
    const left = bestPair(node.left);
    const right = bestPair(node.right);
    const robThis = node.value + left[1] + right[1]; // children must be skipped
    const skipThis = Math.max(left[0], left[1]) + Math.max(right[0], right[1]); // children are free
    return [robThis, skipThis];
  }
  const rootPair = bestPair(root);
  return Math.max(rootPair[0], rootPair[1]);
}

function makeNode(value, left, right) {
  return { value: value, left: left, right: right }; // one house with up to two child houses
}

// the tree drawn above
const root = makeNode(3,
  makeNode(2, null, makeNode(3, null, null)),
  makeNode(3, null, makeNode(1, null, null)));
console.log(robTree(root)); // 7</code></pre>
<p><strong>Cost:</strong> time O(n), each node visited once. Space O(h) for the call stack, where h is the tree's <a href="#/topic/dsa-words#w-depth-height">height</a> (number of levels). That is O(log n) for a balanced tree and O(n) for a tree that is one long chain.</p>

<h3>Bitmask DP — Traveling Salesman (small N)</h3>
<p><strong>The problem:</strong> a delivery rider starts at city 0, must visit every city once, and come back. What is the shortest total trip? There is no fast exact method, but for up to about 16–20 cities DP is far better than trying every order (n! orders: 20! is about 2.4 × 10¹⁸).</p>
<p><strong>The set of visited cities as one number.</strong> Give each city one binary digit (a <a href="#/topic/dsa-words#w-bit">bit</a>): city 0 is the "1s" digit, city 1 the "2s", city 2 the "4s". A number then <em>is</em> a set. Visited {0, 2} = 1 + 4 = 5, which is <code>101</code> in binary. That number is a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>. To test whether city c is in it, look at its c-th binary digit. To add city c, add 2ᶜ. (Many solutions write these as <code>mask &amp; (1 &lt;&lt; c)</code> and <code>mask | (1 &lt;&lt; c)</code>; the <a href="#/topic/dsa-words#w-bitmask">bitmask</a> glossary entry explains those operators. The code below uses plain arithmetic instead.)</p>
<ul>
  <li><strong>State:</strong> <code>cost[visited][last]</code> = the shortest route that starts at city 0, visits exactly the cities in <code>visited</code>, and ends at city <code>last</code>.</li>
  <li><strong>Choice:</strong> from there, go to any city <code>next</code> not yet visited: <code>cost[visited + next][next]</code> = min(itself, <code>cost[visited][last] + distance</code>).</li>
  <li><strong>Base case:</strong> <code>cost[{0}][0] = 0</code>: at the start, only city 0 visited. Everything else starts at Infinity.</li>
  <li><strong>Answer:</strong> with every city visited, add the trip back to city 0, and take the smallest.</li>
</ul>
<div class="diagram"><pre>3 cities. distance: 0↔1 = 1,  1↔2 = 2,  0↔2 = 4

cost  visited (binary)  last  how
0     {0}     (001)     0     base case
1     {0,1}   (011)     1     0 → 1: 0 + 1
4     {0,2}   (101)     2     0 → 2: 0 + 4
3     {0,1,2} (111)     2     0 → 1 → 2: 1 + 2
6     {0,1,2} (111)     1     0 → 2 → 1: 4 + 2

Back home: end at 2: 3 + 4 = 7;  end at 1: 6 + 1 = 7.  Answer: 7</pre></div>
<pre><code class="language-js">function shortestTour(distance) {
  const cityCount = distance.length;
  if (cityCount === 1) {
    return 0; // only the start city: no trip at all
  }
  const setCount = 2 ** cityCount; // every possible set of visited cities
  const allVisited = setCount - 1; // binary 111...1: every city in the set
  const cost = [];
  for (let visited = 0; visited &lt; setCount; visited++) {
    cost.push(new Array(cityCount).fill(Infinity)); // Infinity = "no such route yet"
  }
  cost[1][0] = 0; // base case: set {0} (binary 001), standing at city 0
  for (let visited = 1; visited &lt; setCount; visited++) { // bigger sets always come later
    for (let last = 0; last &lt; cityCount; last++) {
      if (!hasCity(visited, last) || cost[visited][last] === Infinity) {
        continue; // not a real route
      }
      for (let next = 0; next &lt; cityCount; next++) {
        if (hasCity(visited, next)) {
          continue; // each city once
        }
        // add city "next" to the set: safe only because next is not in the set;
        // adding a city twice would carry into, and corrupt, another city's digit
        const biggerSet = visited + 2 ** next;
        const tripLength = cost[visited][last] + distance[last][next];
        cost[biggerSet][next] = Math.min(cost[biggerSet][next], tripLength);
      }
    }
  }
  let best = Infinity;
  for (let last = 1; last &lt; cityCount; last++) {
    const roundTrip = cost[allVisited][last] + distance[last][0]; // ride back to city 0
    best = Math.min(best, roundTrip);
  }
  return best;
}

function hasCity(visited, city) {
  // the city's binary digit: divide by 2^city, drop the fraction, check if odd
  return Math.floor(visited / (2 ** city)) % 2 === 1;
}

console.log(shortestTour([[0, 1, 4], [1, 0, 2], [4, 2, 0]])); // 7
console.log(shortestTour([[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]])); // 80
console.log(shortestTour([[0]])); // 0</code></pre>
<p><strong>Cost:</strong> time O(2ⁿ × n²): 2ⁿ sets × n last cities × n next cities. For 16 cities that is about 16.8 million steps, fine. For 30 it is far too many. Space O(2ⁿ × n) for the table.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Twelve classic interview problems. Each one has the problem in plain words, the idea (state, choice, base case), a short trace, code you can paste into a console, and its cost in words.</p>

<h3 id="ex-1">Example 1: Partition Equal Subset Sum</h3>
<p><strong>The problem:</strong> two friends split a pile of bills. Can the numbers be split into two groups with exactly the same total? <code>[1, 5, 11, 5]</code> → yes: {1, 5, 5} and {11}, both 11. <code>[1, 2, 3, 5]</code> → no.</p>
<p><strong>The idea:</strong> if the total is odd, it can't split evenly. If it is even, the question becomes: <em>can some of the numbers add up to exactly half?</em> (The rest then makes the other half.) That is a yes/no 0/1 knapsack: each number is used once or not at all. A group of numbers picked from a set is a <a href="#/topic/dsa-words#w-subset">subset</a>.</p>
<ul>
  <li><strong>State:</strong> <code>canMake[s]</code> = can some of the numbers seen so far add up to exactly s?</li>
  <li><strong>Choice:</strong> for each new number x, a sum s becomes reachable if it already was (skip x) or if <code>s - x</code> was (take x).</li>
  <li><strong>Base case:</strong> <code>canMake[0] = true</code>: picking nothing makes 0.</li>
  <li>The full table would be (numbers) × (target + 1). Like 0/1 knapsack, it collapses to one row if s is looped <strong>downwards</strong>, so each number is used at most once.</li>
</ul>
<div class="diagram"><pre>nums = [1, 5, 11, 5]   total 22, target 11   (T = reachable, . = not)

done?  after number  s: 0 1 2 3 4 5 6 7 8 9 10 11
no     (start)          T . . . . . . . . . .  .
no     1                T T . . . . . . . . .  .
no     5                T T . . . T T . . . .  .
yes    11               T T . . . T T . . . .  T    11 = 0 + 11
yes    5                T T . . . T T . . . T  T    10 = 5 + 5; 11 = 6 + 5

canMake[11] is T → answer: true</pre></div>
<pre><code class="language-js">function canPartition(nums) {
  let total = 0;
  for (const value of nums) {
    total += value;
  }
  if (total % 2 !== 0) {
    return false; // an odd total can't split into two equal halves
  }
  const target = total / 2;
  const canMake = new Array(target + 1).fill(false);
  canMake[0] = true; // base case: picking nothing makes 0
  for (const value of nums) {
    for (let sum = target; sum &gt;= value; sum--) { // downwards: each number used at most once
      if (canMake[sum - value]) {
        canMake[sum] = true; // reach "sum" by adding this number to "sum - value"
      }
    }
  }
  return canMake[target];
}
console.log(canPartition([1, 5, 11, 5])); // true
console.log(canPartition([1, 2, 3, 5])); // false</code></pre>
<p><strong>Cost:</strong> time O(n × target): every number visits every sum. Space O(target) for the one row. (target is half the total, so a big total means a long row.)</p>

<h3 id="ex-2">Example 2: Decode Ways</h3>
<p><strong>The problem:</strong> a secret message maps letters to numbers: A = 1, B = 2, …, Z = 26. Given only the digits, how many ways can they be read back? "12" → "AB" (1, 2) or "L" (12): 2 ways. "226" → 3 ways (2 2 6, 22 6, 2 26). "06" → 0 ways ("06" is not a letter, and a lone "0" isn't either).</p>
<ul>
  <li><strong>State:</strong> <code>ways[i]</code> = number of ways to read the first i digits.</li>
  <li><strong>Choice:</strong> the last letter used either 1 digit or 2 digits.
    <ul>
      <li>One digit: allowed if it is not "0". Add <code>ways[i - 1]</code>.</li>
      <li>Two digits: allowed if they form 10 to 26. Add <code>ways[i - 2]</code>.</li>
    </ul>
  </li>
  <li><strong>Base case:</strong> <code>ways[0] = 1</code> (empty start, one way). <code>ways[1] = 1</code> if the first digit isn't "0".</li>
</ul>
<p>It is the stairs problem with rules on which strides are allowed.</p>
<div class="diagram"><pre>digits = "226"

ways  i  last 1 digit       last 2 digits        sum
1     0  base case
1     1  "2" ok: ways[0]=1  -
2     2  "2" ok: ways[1]=1  "22" ok: ways[0]=1   1 + 1
3     3  "6" ok: ways[2]=2  "26" ok: ways[1]=1   2 + 1

Answer: 3</pre></div>
<pre><code class="language-js">function numDecodings(digits) {
  const length = digits.length;
  if (length === 0 || digits[0] === "0") {
    return 0; // nothing to read, or a leading 0 that can't be a letter
  }
  const ways = new Array(length + 1).fill(0); // ways[i] = readings of the first i digits
  ways[0] = 1; // base case: the empty start
  ways[1] = 1; // the first digit is 1-9, so one reading
  for (let i = 2; i &lt;= length; i++) {
    const oneDigit = digits[i - 1];
    if (oneDigit !== "0") {
      ways[i] += ways[i - 1]; // last letter used 1 digit
    }
    const twoDigits = Number(digits.substring(i - 2, i)); // e.g. "26" -&gt; 26, "06" -&gt; 6
    if (twoDigits &gt;= 10 &amp;&amp; twoDigits &lt;= 26) {
      ways[i] += ways[i - 2]; // last letter used 2 digits
    }
  }
  return ways[length];
}
console.log(numDecodings("12")); // 2
console.log(numDecodings("226")); // 3
console.log(numDecodings("06")); // 0
console.log(numDecodings("100")); // 0  ("00" and a lone "0" are not letters)</code></pre>
<p><strong>Cost:</strong> time O(n). Space O(n) for the table; it reads only the two slots before, so two variables would make it O(1).</p>

<h3 id="ex-3">Example 3: Maximum Subarray (Kadane's)</h3>
<p><strong>The problem:</strong> daily profit and loss for a shop: <code>[-2, 1, -3, 4, -1, 2, 1, -5, 4]</code>. Which stretch of days in a row made the most? Here: days 3 to 6, <code>[4, -1, 2, 1]</code> = 6. A side-by-side stretch of an array is a <a href="#/topic/dsa-words#w-subarray">subarray</a>. This one-pass method is <a href="#/topic/dsa-words#w-kadane">Kadane's algorithm</a>: DP at its simplest.</p>
<ul>
  <li><strong>State:</strong> <code>bestEndingHere</code> = the best total of a stretch that <em>ends</em> today.</li>
  <li><strong>Choice:</strong> either extend yesterday's best stretch with today, or start fresh with today alone. <code>bestEndingHere = max(today, bestEndingHere + today)</code>. If the running stretch has gone negative, starting fresh wins.</li>
  <li><strong>Base case:</strong> day 0: the only stretch ending there is <code>[nums[0]]</code>.</li>
  <li><strong>Answer:</strong> the biggest <code>bestEndingHere</code> seen on any day.</li>
</ul>
<div class="diagram"><pre>nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]

best  day  value  bestEndingHere
-2    0    -2     -2       base case
1     1    1      1        start fresh (1 &gt; -2 + 1)
1     2    -3     -2       extend: 1 - 3
4     3    4      4        start fresh (4 &gt; -2 + 4)
4     4    -1     3        extend
5     5    2      5        extend
6     6    1      6        extend          ← best stretch [4, -1, 2, 1]
6     7    -5     1        extend
6     8    4      5        extend

Answer: 6</pre></div>
<pre><code class="language-js">function maxSubArray(nums) {
  if (nums.length === 0) {
    return null; // no stretch exists; the caller decides what that means
  }
  let bestEndingHere = nums[0]; // base case: the stretch [nums[0]]
  let best = nums[0]; // NOT 0: with all-negative input the answer is negative
  for (let i = 1; i &lt; nums.length; i++) {
    const extend = bestEndingHere + nums[i];
    const startFresh = nums[i];
    bestEndingHere = Math.max(extend, startFresh);
    best = Math.max(best, bestEndingHere);
  }
  return best;
}
console.log(maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4])); // 6
console.log(maxSubArray([-3, -1, -2])); // -1
console.log(maxSubArray([])); // null</code></pre>
<p><strong>Cost:</strong> time O(n), one pass. Space O(1): the full <code>dp</code> array is never needed because each day reads only the day before.</p>

<h3 id="ex-4">Example 4: Maximum Product Subarray</h3>
<p><strong>The problem:</strong> same as above, but multiply instead of add. <code>[2, 3, -2, 4]</code> → 6 (<code>[2, 3]</code>). <code>[-2, 3, -4]</code> → 24 (the whole array).</p>
<p><strong>The idea:</strong> a negative times a negative is positive. So the <em>smallest</em> (most negative) product ending yesterday can become the <em>biggest</em> today. Track both.</p>
<ul>
  <li><strong>State:</strong> <code>biggestHere</code> and <code>smallestHere</code> = the biggest and smallest products of a stretch ending at i.</li>
  <li><strong>Choice:</strong> the new value alone, or the new value times yesterday's biggest, or times yesterday's smallest. The new biggest is the max of those three; the new smallest is the min.</li>
  <li><strong>Base case:</strong> both start at <code>nums[0]</code>.</li>
</ul>
<div class="diagram"><pre>nums = [-2, 3, -4]

best  i  value  options (alone, ×big, ×small)   biggestHere  smallestHere
-2    0  -2     base case                       -2           -2
3     1  3      3, -6, -6                       3            -6
24    2  -4     -4, -12, 24                     24           -12

Answer: 24   (-6 × -4: yesterday's smallest became today's biggest)</pre></div>
<pre><code class="language-js">function maxProduct(nums) {
  let biggestHere = nums[0]; // biggest product of a stretch ending here
  let smallestHere = nums[0]; // smallest (most negative) product ending here
  let best = nums[0];
  for (let i = 1; i &lt; nums.length; i++) {
    const value = nums[i];
    const timesBiggest = biggestHere * value; // compute both BEFORE overwriting either
    const timesSmallest = smallestHere * value;
    biggestHere = Math.max(value, timesBiggest, timesSmallest);
    smallestHere = Math.min(value, timesBiggest, timesSmallest);
    best = Math.max(best, biggestHere);
  }
  return best;
}
console.log(maxProduct([2, 3, -2, 4])); // 6
console.log(maxProduct([-2, 3, -4])); // 24
console.log(maxProduct([-2, 0, -1])); // 0</code></pre>
<p><strong>Cost:</strong> time O(n), space O(1).</p>

<h3 id="ex-5">Example 5: Combination Sum IV (count permutations)</h3>
<p><strong>The problem:</strong> given step sizes <code>[1, 2, 3]</code>, how many <em>ordered</em> sequences add up to 4? Order matters: 1+3 and 3+1 count separately. Answer: 7. Ordered arrangements are <a href="#/topic/dsa-words#w-permutation">permutations</a>; unordered groups are <a href="#/topic/dsa-words#w-combination">combinations</a>. Despite its name, this problem counts permutations.</p>
<ul>
  <li><strong>State:</strong> <code>ways[t]</code> = number of ordered sequences that add up to t.</li>
  <li><strong>Choice:</strong> the <em>last</em> number in the sequence is any x that fits: add <code>ways[t - x]</code> for each.</li>
  <li><strong>Base case:</strong> <code>ways[0] = 1</code>: the empty sequence.</li>
  <li><strong>Loop order:</strong> amount on the <em>outside</em>, numbers on the <em>inside</em>. For each total, every number gets a turn at being last, so 1+3 and 3+1 are both counted.</li>
</ul>
<div class="diagram"><pre>nums = [1, 2, 3]   target = 4

ways  t  last = 1      last = 2      last = 3
1     0  base case
1     1  ways[0] = 1   -             -
2     2  ways[1] = 1   ways[0] = 1   -             1+1, 2
4     3  ways[2] = 2   ways[1] = 1   ways[0] = 1
7     4  ways[3] = 4   ways[2] = 2   ways[1] = 1   ← answer

Compare: counting unordered combinations of [1, 2, 3] to 4 gives 4:
1+1+1+1, 1+1+2, 2+2, 1+3. Same table, loops swapped.</pre></div>
<pre><code class="language-js">function combinationSum4(nums, target) {
  const ways = new Array(target + 1).fill(0);
  ways[0] = 1; // base case: one way to make 0, the empty sequence
  for (let total = 1; total &lt;= target; total++) { // OUTER: the total
    for (const last of nums) { // INNER: every number gets a turn at being last
      if (last &lt;= total) {
        ways[total] += ways[total - last];
      }
    }
  }
  return ways[target];
}

function countCombinations(nums, target) {
  const ways = new Array(target + 1).fill(0);
  ways[0] = 1;
  for (const value of nums) { // OUTER: the numbers, so each group is built in one fixed order
    for (let total = value; total &lt;= target; total++) {
      ways[total] += ways[total - value];
    }
  }
  return ways[target];
}

console.log(combinationSum4([1, 2, 3], 4)); // 7
console.log(countCombinations([1, 2, 3], 4)); // 4</code></pre>
<p><strong>Cost:</strong> time O(target × n). Space O(target). (The counts can grow very fast; see "Counting "number of ways" overflows" in <a href="#/topic/dsa-dp#pitfalls">Pitfalls</a>.)</p>

<h3 id="ex-6">Example 6: Best Time to Buy/Sell Stock (k transactions)</h3>
<p><strong>The problem:</strong> daily share prices, and you may make at most k trades (one buy followed by one sell is one trade). Hold at most one share at a time. Most profit? With k = 2 and <code>[3, 2, 6, 5, 0, 3]</code>: buy at 2, sell at 6 (+4); buy at 0, sell at 3 (+3). Total 7.</p>
<ul>
  <li><strong>State:</strong> for each trade number j (1 to k), two numbers: <code>buy[j]</code> = best money in hand while holding the share of trade j; <code>sell[j]</code> = best money after finishing trade j. The full state is (day, j, holding or not), a 3D table; we keep only the current day.</li>
  <li><strong>Choice:</strong> each day, for each j:
    <ul>
      <li><code>sell[j]</code> = keep it, or sell today: <code>buy[j] + price</code>.</li>
      <li><code>buy[j]</code> = keep it, or buy today after finishing trade j − 1: <code>sell[j - 1] - price</code>.</li>
    </ul>
  </li>
  <li><strong>Base case:</strong> <code>sell[0] = 0</code> (no trades, no money made). Every <code>buy[j]</code> starts at <code>-Infinity</code> ("impossible: nothing bought yet"); every <code>sell[j]</code> at 0.</li>
  <li><strong>Shortcut:</strong> if k ≥ n / 2 you can make every profitable trade there is. Then just add every day-to-day rise. (Some solutions call this "Kadane-style". It is simpler than Kadane: no stretches, just add each positive difference.)</li>
</ul>
<div class="diagram"><pre>k = 2   prices = [3, 2, 6, 5, 0, 3]   (values after each day)

sell2  day  price  buy1  sell1  buy2   what happened
0      1    3      -3    0      -3     buy at 3 (best so far)
0      2    2      -2    0      -2     buying at 2 is better
4      3    6      -2    4      -2     trade 1: buy 2, sell 6 → +4
4      4    5      -2    4      -1     trade 2 could buy at 5: 4 - 5
4      5    0      0     4      4      trade 2 buys at 0: 4 - 0
7      6    3      0     4      4      trade 2 sells at 3: 4 + 3 = 7

Answer: sell2 = 7</pre></div>
<pre><code class="language-js">function maxProfitKTrades(k, prices) {
  const days = prices.length;
  if (days === 0) {
    return 0;
  }
  if (k &gt;= days / 2) {
    // enough trades to catch every rise: add up every day-to-day increase
    let total = 0;
    for (let day = 1; day &lt; days; day++) {
      const rise = prices[day] - prices[day - 1];
      if (rise &gt; 0) {
        total += rise;
      }
    }
    return total;
  }
  const buy = new Array(k + 1).fill(-Infinity); // buy[j]: best while holding trade j's share
  const sell = new Array(k + 1).fill(0); // sell[j]: best after finishing trade j
  for (const price of prices) {
    for (let j = k; j &gt;= 1; j--) { // high j first, so sell[j - 1] is still yesterday's value
      sell[j] = Math.max(sell[j], buy[j] + price); // sell today
      buy[j] = Math.max(buy[j], sell[j - 1] - price); // buy today after trade j - 1
    }
  }
  return sell[k];
}
console.log(maxProfitKTrades(2, [3, 2, 6, 5, 0, 3])); // 7
console.log(maxProfitKTrades(2, [2, 4, 1])); // 2
console.log(maxProfitKTrades(0, [1, 3])); // 0</code></pre>
<p><strong>Cost:</strong> time O(n × k): every day updates every trade. Space O(k). The shortcut path is O(n) time and O(1) space.</p>

<h3 id="ex-7">Example 7: Regular Expression Matching</h3>
<p><strong>The problem:</strong> does the whole text match a pattern where <code>.</code> means "any one letter" and <code>*</code> means "zero or more of the letter just before it"? <code>"aab"</code> matches <code>"c*a*b"</code>: zero c's, two a's, one b.</p>
<ul>
  <li><strong>State:</strong> <code>match[i][j]</code> = do the first i letters of the text match the first j characters of the pattern?</li>
  <li><strong>Choice:</strong> look at the pattern's last character, <code>p[j - 1]</code>.
    <ul>
      <li>A letter or <code>.</code>: it must match the text's last letter, then the rest must match: <code>match[i - 1][j - 1]</code>.</li>
      <li><code>*</code> (paired with the letter before it, say <code>a*</code>): either use it zero times (drop <code>a*</code>: <code>match[i][j - 2]</code>), or, if the text's last letter is <code>a</code> (or the pair is <code>.*</code>), use it once more (drop that letter from the text, keep <code>a*</code>: <code>match[i - 1][j]</code>).</li>
    </ul>
  </li>
  <li><strong>Base case:</strong> <code>match[0][0] = true</code> (empty matches empty). An empty text can still match patterns like <code>a*</code> or <code>a*b*</code>, so row 0 is filled using the "zero times" rule.</li>
  <li>The code assumes a valid pattern: <code>*</code> never comes first. (With <code>"*"</code> as the pattern it would read <code>match[0][-1]</code>, which is <code>undefined</code>.)</li>
</ul>
<div class="diagram"><pre>text = "aab" (rows)   pattern = "c*a*b" (columns)   T = match, . = no

        ""   c    *    a    *    b
  ""    T    .    T    .    T    .     "" matches "c*" and "c*a*"
  a     .    .    .    T    T    .     "a" matches "c*a" and "c*a*"
  a     .    .    .    .    T    .     "aa" matches "c*a*" (a* used twice)
  b     .    .    .    .    .    T     ← answer: "aab" matches "c*a*b"

The T at (b, b) comes from the diagonal: (aa, c*a*) is T, and b = b.</pre></div>
<pre><code class="language-js">function isMatch(text, pattern) {
  const rows = text.length;
  const cols = pattern.length;
  const match = []; // match[i][j]: first i letters of text vs first j chars of pattern
  for (let i = 0; i &lt;= rows; i++) {
    match.push(new Array(cols + 1).fill(false));
  }
  match[0][0] = true; // base case: empty matches empty
  for (let j = 2; j &lt;= cols; j++) {
    if (pattern[j - 1] === "*") {
      match[0][j] = match[0][j - 2]; // empty text: "x*" can be used zero times
    }
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      const patternChar = pattern[j - 1];
      if (patternChar === "*") {
        const repeated = pattern[j - 2]; // the letter the star repeats
        const zeroTimes = match[i][j - 2]; // drop "x*" from the pattern
        let oneMore = false;
        if (repeated === "." || repeated === text[i - 1]) {
          oneMore = match[i - 1][j]; // the star eats this text letter and stays
        }
        match[i][j] = zeroTimes || oneMore;
      } else if (patternChar === "." || patternChar === text[i - 1]) {
        match[i][j] = match[i - 1][j - 1]; // one letter matches one letter
      }
    }
  }
  return match[rows][cols];
}
console.log(isMatch("aab", "c*a*b")); // true
console.log(isMatch("aa", "a")); // false
console.log(isMatch("ab", ".*")); // true
console.log(isMatch("mississippi", "mis*is*p*.")); // false</code></pre>
<p><strong>Cost:</strong> time O(m × n) (text length × pattern length), each cell O(1). Space O(m × n).</p>

<h3 id="ex-8">Example 8: Longest Common Subsequence variant — Longest Palindromic Subsequence</h3>
<p><strong>The problem:</strong> the longest <em>subsequence</em> (letters in order, gaps allowed) that is a palindrome. "bbbab" → 4 ("bbbb").</p>
<p><strong>The idea:</strong> a palindrome reads the same both ways. So the longest palindromic subsequence of s is the longest common subsequence of s and s reversed. Reuse <a href="#/topic/dsa-dp#mechanics">the LCS code</a>.</p>
<ul>
  <li><strong>State, choice, base case:</strong> exactly those of LCS, with A = s and B = reverse(s).</li>
</ul>
<div class="diagram"><pre>s = "bbbab"   reversed = "babbb"

         ""  b   a   b   b   b
   ""    0   0   0   0   0   0
   b     0   1   1   1   1   1
   b     0   1   1   2   2   2
   b     0   1   1   2   3   3
   a     0   1   2   2   3   3
   b     0   1   2   3   3   4    ← answer: 4 ("bbbb")</pre></div>
<pre><code class="language-js">function longestPalindromeSubseq(text) {
  const reversed = text.split("").reverse().join("");
  return longestCommonSubsequence(text, reversed);
}

function longestCommonSubsequence(textA, textB) {
  const rows = textA.length;
  const cols = textB.length;
  const common = [];
  for (let i = 0; i &lt;= rows; i++) {
    common.push(new Array(cols + 1).fill(0)); // row 0 and column 0 stay 0
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      if (textA[i - 1] === textB[j - 1]) {
        common[i][j] = 1 + common[i - 1][j - 1];
      } else {
        common[i][j] = Math.max(common[i - 1][j], common[i][j - 1]);
      }
    }
  }
  return common[rows][cols];
}

console.log(longestPalindromeSubseq("bbbab")); // 4
console.log(longestPalindromeSubseq("cbbd")); // 2</code></pre>
<p><strong>Cost:</strong> time O(n²), space O(n²) (two rows would do, O(n)).</p>

<h3 id="ex-9">Example 9: Burst Balloons (interval DP)</h3>
<p><strong>The problem:</strong> balloons in a row each have a number. Bursting one earns (left neighbour × it × right neighbour), using the neighbours still standing; past the ends, count 1. Then its neighbours become next to each other. Burst them all in the best order. <code>[3, 1, 5, 8]</code> → 167.</p>
<p><strong>The idea:</strong> thinking "which balloon first?" is messy, because bursting changes who the neighbours are. Flip it: <em>which balloon in a range bursts <strong>last</strong>?</em> If balloon k is last in the range between walls i and j, then when it bursts, its neighbours are exactly the walls i and j. And the two sides of k never affect each other.</p>
<ul>
  <li><strong>State:</strong> add a 1 at each end (<code>padded = [1, 3, 1, 5, 8, 1]</code>). <code>coins[i][j]</code> = most coins from bursting every balloon strictly <em>between</em> positions i and j, with i and j still standing.</li>
  <li><strong>Choice:</strong> try each k between i and j as the last to burst: <code>padded[i] × padded[k] × padded[j] + coins[i][k] + coins[k][j]</code>. Keep the best.</li>
  <li><strong>Base case:</strong> when i and j are next to each other, nothing is between them: 0.</li>
  <li><strong>Order:</strong> narrow ranges before wide ones.</li>
</ul>
<div class="diagram"><pre>padded = [1, 3, 1, 5, 8, 1]   (positions 0..5)
coins[i][j] for j &gt; i + 1   (zeros for neighbours not shown)

       j=2   j=3   j=4   j=5
i=0    3     30    159   167    ← answer: coins[0][5]
i=1          15    135   159
i=2                40    48
i=3                      40

coins[0][2] = 1×3×1 = 3 (only balloon 3 between).
coins[0][5]: best last is k = 4 (the 8): 1×8×1 + coins[0][4] + 0
           = 8 + 159 = 167</pre></div>
<pre><code class="language-js">function maxCoins(balloons) {
  const padded = [1]; // an invisible 1 at each end
  for (const value of balloons) {
    padded.push(value);
  }
  padded.push(1);
  const size = padded.length;
  const coins = []; // coins[i][j] = best for everything strictly between i and j
  for (let i = 0; i &lt; size; i++) {
    coins.push(new Array(size).fill(0)); // base case: nothing between neighbours = 0
  }
  for (let gap = 2; gap &lt; size; gap++) { // narrow ranges before wide ones
    for (let left = 0; left + gap &lt; size; left++) {
      const right = left + gap;
      for (let last = left + 1; last &lt; right; last++) { // the balloon burst last
        const burstLast = padded[left] * padded[last] * padded[right]; // its neighbours are the walls
        const total = burstLast + coins[left][last] + coins[last][right];
        coins[left][right] = Math.max(coins[left][right], total);
      }
    }
  }
  return coins[0][size - 1];
}
console.log(maxCoins([3, 1, 5, 8])); // 167
console.log(maxCoins([1, 5])); // 10</code></pre>
<p><strong>Cost:</strong> time <em>O(n³)</em>: about n² ranges, each trying up to n "last" balloons. Space O(n²).</p>

<h3 id="ex-10">Example 10: Egg Drop (advanced 2D DP)</h3>
<p><strong>The problem:</strong> you have k identical eggs and a building with n floors. There is a highest floor from which an egg survives a drop (it could be 0). A broken egg is gone; a survivor can be reused. What is the fewest drops that <em>guarantees</em> you find that floor, however unlucky you are?</p>
<p><strong>The classic formulation:</strong></p>
<ul>
  <li><strong>State:</strong> <code>drops[e][f]</code> = fewest drops that always work with e eggs and f floors still in question.</li>
  <li><strong>Choice:</strong> drop from floor x. If it breaks, the answer is below x: <code>drops[e - 1][x - 1]</code>. If not, it is above: <code>drops[e][f - x]</code>. You must plan for the worse of the two, and you pick the x that makes that worst case smallest: <code>drops[e][f] = 1 + min over x of max(breaks, survives)</code>.</li>
  <li><strong>Base case:</strong> 0 floors → 0 drops. 1 egg → f drops (you must go floor by floor from the bottom).</li>
</ul>
<div class="diagram"><pre>k = 2 eggs, n = 6 floors: drops[e][f]

eggs   floors f:  0  1  2  3  4  5  6
1                 0  1  2  3  4  5  6    base: one egg, floor by floor
2                 0  1  2  2  3  3  3    ← answer: 3 drops for 6 floors

drops[2][3] = 2: drop at floor 2. Breaks → 1 egg, 1 floor: 1 more.
Survives → 2 eggs, 1 floor: 1 more. Worst case 1 + 1 = 2.</pre></div>
<pre><code class="language-js">function eggDropClassic(eggs, floors) {
  const drops = []; // drops[e][f] = fewest drops that always work
  for (let e = 0; e &lt;= eggs; e++) {
    drops.push(new Array(floors + 1).fill(0)); // f = 0: no floors, no drops
  }
  for (let f = 1; f &lt;= floors; f++) {
    drops[1][f] = f; // base case: one egg, test floor by floor
  }
  for (let e = 2; e &lt;= eggs; e++) {
    for (let f = 1; f &lt;= floors; f++) {
      let best = Infinity;
      for (let x = 1; x &lt;= f; x++) { // try dropping from floor x
        const breaks = drops[e - 1][x - 1]; // search the x - 1 floors below
        const survives = drops[e][f - x]; // search the f - x floors above
        const worstCase = 1 + Math.max(breaks, survives);
        best = Math.min(best, worstCase);
      }
      drops[e][f] = best;
    }
  }
  return drops[eggs][floors];
}
console.log(eggDropClassic(2, 6)); // 3
console.log(eggDropClassic(1, 2)); // 2</code></pre>
<p><strong>Cost:</strong> time O(k × n²): k × n cells, each trying n floors. Space O(k × n). Since <code>breaks</code> grows with x and <code>survives</code> shrinks, binary search can find the best x, giving O(k × n × log n). A common myth is that binary search gets this to O(k × n); it doesn't, because binary search still costs log n per cell. O(k × n) does exist by another route: for a fixed number of eggs, the best floor x never moves down as f grows, so a pointer that only moves upwards can replace the binary search.</p>
<p><strong>The faster flip:</strong> instead of "fewest drops for n floors", ask "with e eggs and m drops, how many floors can I fully check?" Call that <code>reach[e]</code> for the current m. One drop from the right floor checks that floor, plus whatever the remaining drops can check below (with one fewer egg, if it broke) and above (same eggs, if it survived): <code>reach_new[e] = reach_old[e - 1] + reach_old[e] + 1</code>. Add drops until <code>reach[k] ≥ n</code>.</p>
<div class="diagram"><pre>k = 2 eggs, n = 6 floors: floors checkable after m drops

answer  m  reach[1]  reach[2]
-       0  0         0
-       1  1         1         one drop checks one floor
-       2  2         3         reach[2] = old reach[1] + old reach[2] + 1
3       3  3         6         6 ≥ 6: stop. Answer: 3 drops</pre></div>
<pre><code class="language-js">function superEggDrop(eggs, floors) {
  const reach = new Array(eggs + 1).fill(0); // reach[e] = floors checkable with e eggs
  let movesUsed = 0;
  while (reach[eggs] &lt; floors) {
    movesUsed++;
    for (let e = eggs; e &gt;= 1; e--) { // high e first, so reach[e - 1] is still the old value
      // below (egg broke) + above (egg survived) + the floor we dropped from
      reach[e] = reach[e - 1] + reach[e] + 1;
    }
  }
  return movesUsed;
}
console.log(superEggDrop(2, 6)); // 3
console.log(superEggDrop(3, 14)); // 4
console.log(superEggDrop(2, 100)); // 14</code></pre>
<p><strong>Cost:</strong> time O(k × m), where m is the answer (at most n, and much smaller when there are several eggs). Space O(k).</p>

<h3 id="ex-11">Example 11: Word Break II (memoized backtracking)</h3>
<p><strong>The problem:</strong> like <a href="#/topic/dsa-dp#mechanics">Word Break</a>, but return <em>every</em> way to split the text into dictionary words. "catsanddog" with ["cat", "cats", "and", "sand", "dog"] → "cat sand dog" and "cats and dog".</p>
<p><strong>The idea:</strong> <a href="#/topic/dsa-words#w-backtracking">backtracking</a> tries each first word, then splits the rest. The rest of the string, starting at some index, may be reached by several first-word choices. So remember the list of sentences for each start index.</p>
<ul>
  <li><strong>State:</strong> <code>start</code>, the index where the remaining text begins. The notebook maps <code>start</code> → every sentence that splits <code>text[start..]</code>.</li>
  <li><strong>Choice:</strong> the first word is <code>text[start..end - 1]</code> for each end where that piece is a word. Put it in front of every sentence for <code>end</code>.</li>
  <li><strong>Base case:</strong> <code>start === text.length</code> → one empty sentence, <code>[""]</code> (nothing left: one way, just stop).</li>
</ul>
<div class="diagram"><pre>text = "catsanddog"

sentences          start  first words found
[""]               10     base case: end of text
["dog"]            7      "dog" + [""]
["sand dog"]       3      "sand" + ["dog"]
["and dog"]        4      "and" + ["dog"]
["cat sand dog",   0      "cat" + start 3,  "cats" + start 4
 "cats and dog"]</pre></div>
<pre><code class="language-js">function wordBreakAll(text, wordList) {
  const dictionary = new Set(wordList);
  const notebook = new Map(); // start index -&gt; every sentence for text[start..]
  function sentencesFrom(start) {
    if (notebook.has(start)) {
      return notebook.get(start);
    }
    if (start === text.length) {
      return [""]; // base case: nothing left, one way (an empty sentence)
    }
    const sentences = [];
    for (let end = start + 1; end &lt;= text.length; end++) {
      const word = text.substring(start, end);
      if (!dictionary.has(word)) {
        continue;
      }
      for (const rest of sentencesFrom(end)) {
        if (rest === "") {
          sentences.push(word); // this word ends the text
        } else {
          sentences.push(word + " " + rest);
        }
      }
    }
    notebook.set(start, sentences);
    return sentences;
  }
  return sentencesFrom(0);
}
console.log(wordBreakAll("catsanddog", ["cat", "cats", "and", "sand", "dog"])); // [ 'cat sand dog', 'cats and dog' ]
console.log(wordBreakAll("catsandog", ["cats", "dog", "sand", "and", "cat"])); // []</code></pre>
<p><strong>Cost:</strong> the output itself can be huge. "aaaa…a" with ["a", "aa"] has a Fibonacci number of splits, so no method can be faster than the size of the answer. Without the notebook, a text with no valid split can take exponential time. With it, the splitting work is O(n²) substring checks (O(n³) counting the copying, as in Word Break), plus the time to build every sentence. Space: the notebook holds every sentence for every start, plus O(n) for the call stack.</p>

<h3 id="ex-12">Example 12: Minimum Insertions to Make Palindrome</h3>
<p><strong>The problem:</strong> fewest letters to insert anywhere to make the string a palindrome. "mbadm" → 2 (to "mbdadbm"). "leetcode" → 5.</p>
<p><strong>The idea:</strong> keep the longest palindromic subsequence (<a href="#/topic/dsa-dp#ex-8">Example 8</a>) as it is. Every other letter needs a mirror partner inserted. So the answer is <code>length - LPS(text)</code>.</p>
<ul>
  <li><strong>State, choice, base case:</strong> those of LPS, which are those of LCS of the text and its reverse.</li>
</ul>
<div class="diagram"><pre>answer  text        length  LPS             length - LPS
2       "mbadm"     5       3 ("mam")       5 - 3
5       "leetcode"  8       3 ("ete")       8 - 3
0       "zzazz"     5       5 (all of it)   already a palindrome</pre></div>
<pre><code class="language-js">function minInsertions(text) {
  return text.length - longestPalindromeSubseq(text); // letters outside the LPS need a partner
}

function longestPalindromeSubseq(text) {
  const reversed = text.split("").reverse().join("");
  return longestCommonSubsequence(text, reversed);
}

function longestCommonSubsequence(textA, textB) {
  const rows = textA.length;
  const cols = textB.length;
  const common = [];
  for (let i = 0; i &lt;= rows; i++) {
    common.push(new Array(cols + 1).fill(0));
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      if (textA[i - 1] === textB[j - 1]) {
        common[i][j] = 1 + common[i - 1][j - 1];
      } else {
        common[i][j] = Math.max(common[i - 1][j], common[i][j - 1]);
      }
    }
  }
  return common[rows][cols];
}

console.log(minInsertions("mbadm")); // 2
console.log(minInsertions("leetcode")); // 5
console.log(minInsertions("zzazz")); // 0</code></pre>
<p><strong>Cost:</strong> time O(n²), space O(n²) (or O(n) with two rows).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `
<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, size 1, all negative, huge, and so on. Each item says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Off-by-one in array indexing</h3>
<p><strong>What goes wrong:</strong> most DP tables have length n + 1, so that <code>dp[0]</code> can mean "nothing yet" (the empty base case). Then <code>dp[i]</code> is about the first i items, and the i-th item is <code>nums[i - 1]</code>. Mixing that up with <code>nums[i]</code> is the most common DP bug.</p>
<p><strong>Tiny example:</strong> in coin change or word break, <code>dp[3]</code> is about the first 3 letters, which are <code>text[0]</code>, <code>text[1]</code>, <code>text[2]</code>. Reading <code>text[3]</code> there is one letter too far.</p>
<p><strong>Fix:</strong> write the convention as a comment above the table ("<code>dp[i]</code> = first i items; item i is <code>nums[i - 1]</code>") and stick to it everywhere.</p>

<h3>Wrong base case</h3>
<p><strong>What goes wrong:</strong> the base case is the foundation; every other answer is built on it. A wrong one gives wrong answers everywhere.</p>
<p><strong>Tiny example:</strong> house robber, where <code>best[i]</code> = the most from houses 0..i. <code>best[1]</code> is the best of the <em>first two</em> houses, so it is <code>max(cash[0], cash[1])</code>, not <code>cash[1]</code>.</p>
<pre><code class="language-js">function robWithBase(cash, useCorrectBase) {
  let twoBack = cash[0];
  let oneBack = cash[1]; // WRONG: ignores that house 0 alone might be richer
  if (useCorrectBase) {
    oneBack = Math.max(cash[0], cash[1]); // right: the best of the first two houses
  }
  for (let i = 2; i &lt; cash.length; i++) {
    const current = Math.max(oneBack, cash[i] + twoBack);
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}
console.log(robWithBase([9, 1, 1], false)); // 10  (happens to be right: 9 + 1)
console.log(robWithBase([9, 1, 1, 9], false)); // 10  (wrong: rob 0 and 3 for 18)
console.log(robWithBase([9, 1, 1, 9], true)); // 18</code></pre>
<p><strong>Fix:</strong> say in words what the state means for the smallest inputs, then check the base values against that sentence.</p>

<h3>Iteration order</h3>
<p><strong>What goes wrong:</strong> in a one-row knapsack, the loop direction decides whether an item can be reused. 0/1 knapsack (each item once) must loop capacity <em>downwards</em>. Unbounded knapsack (reuse allowed) loops <em>upwards</em>. Mixing them up gives a believable but wrong number.</p>
<p><strong>Tiny example:</strong> one item, 2 kg worth ₹3, bag 4 kg. Downwards gives ₹3 (right for 0/1). Upwards gives ₹6 (the item counted twice). The full trace is in <a href="#/topic/dsa-dp#mechanics">Mechanics › 0/1 Knapsack</a>.</p>
<p><strong>Fix:</strong> ask "when I read <code>best[w - weight]</code>, do I want the old row (no reuse → go down) or the new row (reuse → go up)?" Then test on a one-item example.</p>

<h3>Loop order matters in two-coin DP</h3>
<p><strong>What goes wrong:</strong> "count the ways to make an amount" has two meanings. Combinations (1+2 and 2+1 are the same) put coins in the <em>outer</em> loop. Permutations (they are different) put the amount in the <em>outer</em> loop. Swapping the loops gives the other answer, silently.</p>
<pre><code class="language-js">function countWays(coins, amount, coinsOutside) {
  const ways = new Array(amount + 1).fill(0);
  ways[0] = 1; // one way to make 0: use no coins
  if (coinsOutside) {
    // combinations: each coin is fully used before the next is considered
    for (const coin of coins) {
      for (let a = coin; a &lt;= amount; a++) {
        ways[a] += ways[a - coin];
      }
    }
  } else {
    // permutations: at every amount, any coin can be the last one
    for (let a = 1; a &lt;= amount; a++) {
      for (const coin of coins) {
        if (coin &lt;= a) {
          ways[a] += ways[a - coin];
        }
      }
    }
  }
  return ways[amount];
}
console.log(countWays([1, 2], 3, true)); // 2  (1+1+1, 1+2)
console.log(countWays([1, 2], 3, false)); // 3  (1+1+1, 1+2, 2+1)</code></pre>
<p><strong>Fix:</strong> decide first whether order matters, then pick the loop order on purpose. Check with amount 3 and coins [1, 2].</p>

<h3>Memoization with mutable state</h3>
<p><strong>What goes wrong:</strong> a memoized function must return the same answer every time it gets the same arguments. If it also reads a variable from outside that changes (mutable state), the notebook will hand back an answer that was right for the <em>old</em> value.</p>
<p><strong>Tiny example:</strong> a function reads a global <code>discount</code>, caches <code>price(3)</code>, then <code>discount</code> changes. The next <code>price(3)</code> returns the stale cached value. See Bug 5 and Bug 8 below for runnable versions.</p>
<p><strong>Fix:</strong> pass everything the answer depends on as arguments, and put all of it in the key. Or clear the notebook when the outside value changes.</p>

<h3 id="pit-hashing-tuples">Hashing tuples for memo</h3>
<p><strong>What goes wrong:</strong> with a two-number state, it is tempting to use <code>[i, j]</code> as the Map key. But a JS Map compares arrays by <em>identity</em> (are they the same object?), not by contents. A new <code>[2, 3]</code> is a different object every time, so the lookup always misses.</p>
<pre><code class="language-js">const arrayKeyed = new Map();
arrayKeyed.set([2, 3], "answer");
console.log(arrayKeyed.has([2, 3])); // false  (a different array object)

const stringKeyed = new Map();
const row = 2;
const col = 3;
stringKeyed.set(row + "," + col, "answer"); // key "2,3"
console.log(stringKeyed.has(2 + "," + 3)); // true

// or a 2D array, when the sizes are known up front
const rows = 4;
const cols = 5;
const grid = [];
for (let i = 0; i &lt; rows; i++) {
  grid.push(new Array(cols).fill(-1)); // -1 = "not worked out yet"
}
grid[row][col] = 42;
console.log(grid[2][3]); // 42</code></pre>
<p><strong>Fix:</strong> use a string key with a separator (<code>row + "," + col</code>), a nested array, or a single number like <code>row * cols + col</code>.</p>

<h3>Large values overflow</h3>
<p><strong>What goes wrong:</strong> JS numbers are 64-bit decimals. Whole numbers are exact only up to 2⁵³ − 1 (<code>Number.MAX_SAFE_INTEGER</code>, about 9 × 10¹⁵). Past that, numbers silently lose their last digits. This is <a href="#/topic/dsa-words#w-overflow">overflow</a> in JS: not a crash, but a wrong answer. Counting DPs grow fast: stairs for 78 steps is already past the limit.</p>
<pre><code class="language-js">function climbStairsNumber(n) {
  let twoBack = 1;
  let oneBack = 1;
  for (let i = 2; i &lt;= n; i++) {
    const current = oneBack + twoBack;
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}

function climbStairsBigInt(n) {
  let twoBack = 1n; // the "n" suffix makes a BigInt: exact at any size
  let oneBack = 1n;
  for (let i = 2; i &lt;= n; i++) {
    const current = oneBack + twoBack;
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}

console.log(Number.isSafeInteger(climbStairsNumber(77))); // true
console.log(Number.isSafeInteger(climbStairsNumber(78))); // false
console.log(String(climbStairsBigInt(78))); // 14472334024676221</code></pre>
<p><strong>Fix:</strong> use <code>BigInt</code> when the exact huge number is wanted, or apply the problem's modulus at every step (next item).</p>

<h3>Empty input handling</h3>
<p><strong>What goes wrong:</strong> with length 0, code like <code>nums[0]</code> reads <code>undefined</code>, and <code>Math.max(...[])</code> is <code>-Infinity</code>. The function returns nonsense instead of a clear answer.</p>
<p><strong>Tiny example:</strong> Kadane code that starts with <code>nums[0]</code> and has no empty check returns <code>undefined</code> for <code>[]</code>.</p>
<p><strong>Fix:</strong> decide the empty answer from the problem (0, <code>true</code>, <code>""</code>, −1 or <code>null</code>) and return it at the top, as <code>rob</code> and <code>maxSubArray</code> on this page do: <code>if (nums.length === 0) { return 0; }</code>.</p>

<h3>Negative numbers and DP</h3>
<p><strong>What goes wrong:</strong> starting a "best so far" at 0 assumes the answer is never negative. For max subarray with all-negative input, the answer is the largest single number, which is negative.</p>
<p><strong>Tiny example:</strong> <code>[-3, -1, -2]</code> → the right answer is −1. Code that starts <code>best = 0</code> returns 0, a stretch of zero days, which the problem doesn't allow.</p>
<p><strong>Fix:</strong> start <code>best</code> at <code>nums[0]</code> or <code>-Infinity</code>, as <a href="#/topic/dsa-dp#ex-3">Example 3</a> does.</p>

<h3>Counting "number of ways" overflows</h3>
<p><strong>What goes wrong:</strong> many counting problems say "return the answer modulo 10⁹ + 7" because the true count is enormous. If you only apply <code>%</code> at the end, the numbers have already passed 2⁵³ and lost digits along the way.</p>
<pre><code class="language-js">function countStairsMod(n) {
  const MOD = 1_000_000_007; // 10^9 + 7, a common choice in problems
  let twoBack = 1;
  let oneBack = 1;
  for (let i = 2; i &lt;= n; i++) {
    const current = (oneBack + twoBack) % MOD; // mod at EVERY addition keeps numbers small
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}
console.log(countStairsMod(1000)); // 107579939</code></pre>
<p><strong>Fix:</strong> take <code>% MOD</code> after every addition. Adding two numbers below 10⁹ + 7 stays far below 2⁵³, so this is safe. <em>Multiplying</em> two of them can reach about 10¹⁸, which is past 2⁵³: use <code>BigInt</code> for that step.</p>

<h3>Recursion depth in top-down</h3>
<p><strong>What goes wrong:</strong> every waiting recursive call takes a frame on the call stack. Node's default stack holds only a few thousand to about ten thousand frames, depending on how big each frame is. Past that: <code>RangeError: Maximum call stack size exceeded</code>.</p>
<p><strong>Tiny example:</strong> the memoized <code>climbStairsMemo</code> in Mechanics crashed at about n = 6,000–8,000 (it varies by machine and Node version; measured about 6,300 on Node 22 on a laptop). The bottom-up version handles n = 10,000,000 with no trouble.</p>
<pre><code class="language-js">function climbStairsMemo(n) {
  const notebook = new Map();
  function ways(step) {
    if (step &lt;= 1) {
      return 1;
    }
    if (notebook.has(step)) {
      return notebook.get(step);
    }
    const answer = ways(step - 1) + ways(step - 2); // waits on a chain of n calls
    notebook.set(step, answer);
    return answer;
  }
  return ways(n);
}

function tryIt(n) {
  try {
    climbStairsMemo(n);
    return "ok";
  } catch (error) {
    return error.name; // RangeError = stack overflow
  }
}

console.log(tryIt(1000)); // ok
console.log(tryIt(100000)); // RangeError</code></pre>
<p><strong>Fix:</strong> for deep inputs, switch to bottom-up. (A "trampoline" also works: it turns the recursion into a loop so the stack doesn't grow. It does not make the stack bigger.)</p>

<h3>Memo key collisions</h3>
<p><strong>What goes wrong:</strong> joining two numbers into a key without a separator can make two different states share one key.</p>
<pre><code class="language-js">const row1 = 1;
const col1 = 23;
const row2 = 12;
const col2 = 3;
console.log(String(row1) + String(col1)); // 123
console.log(String(row2) + String(col2)); // 123  (same key: a collision)
console.log(row1 + "," + col1); // 1,23
console.log(row2 + "," + col2); // 12,3</code></pre>
<p><strong>Fix:</strong> always put a separator between the parts: <code>row + "," + col</code>.</p>

<h3>Initial array values</h3>
<p><strong>What goes wrong:</strong> slots that are not base cases need a starting value that can't win by accident.</p>
<table>
  <thead><tr><th>Kind of DP</th><th>Start other slots at</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Minimum</td><td><code>Infinity</code></td><td>Any real answer is smaller, so it replaces it. "Still Infinity" means "impossible".</td></tr>
    <tr><td>Maximum</td><td><code>-Infinity</code></td><td>Any real answer is bigger.</td></tr>
    <tr><td>Yes / no</td><td><code>false</code></td><td>Becomes true only when some option works.</td></tr>
    <tr><td>Counting</td><td><code>0</code></td><td>Ways get added on.</td></tr>
  </tbody>
</table>
<p><strong>Tiny example:</strong> coin change with the table filled with 0: every <code>Math.min(0, …)</code> stays 0, so it claims every amount needs 0 coins. See Bug 4.</p>
<p><strong>Fix:</strong> pick the starting value from the table above, then set the base cases on top of it.</p>

<h3>Duplicate work in top-down</h3>
<p><strong>What goes wrong:</strong> you add a notebook but forget to <em>check</em> it before recursing (or forget to <em>write</em> to it). The code still gives the right answer, so tests pass, but it is just as slow as plain recursion.</p>
<p><strong>Tiny example:</strong> a stairs function that calls <code>notebook.set</code> but never <code>notebook.has</code> still makes 2,692,537 calls for n = 30.</p>
<p><strong>Fix:</strong> after the base-case checks, the very first thing is <code>if (notebook.has(key)) { return notebook.get(key); }</code>. Count calls once to be sure (as in <a href="#/topic/dsa-dp#mental-model">Why memoization makes recursion polynomial</a>).</p>

<h3>Multi-value memo (returning structures)</h3>
<p><strong>What goes wrong:</strong> if the function returns an array or object, the notebook stores a <em>reference</em> to it. If a caller later changes that array (for example with <code>push</code>), it changes the notebook's copy too, and every later lookup sees the damage.</p>
<pre><code class="language-js">const notebook = new Map();
function pathsFrom(start) {
  if (notebook.has(start)) {
    return notebook.get(start);
  }
  const result = ["route A", "route B"]; // pretend this was expensive to work out
  notebook.set(start, result);
  return result;
}
const mine = pathsFrom(0);
mine.push("my extra"); // changes the array that the notebook also holds
console.log(pathsFrom(0).length); // 3  (the cached answer was damaged)</code></pre>
<p><strong>Fix:</strong> never change a returned structure. Build a new one instead (<code>[...cached, extra]</code>), or return a copy. Keep the cache key simple: numbers or a string.</p>

<h3>Path reconstruction</h3>
<p><strong>What goes wrong:</strong> DP gives the best <em>value</em> ("3 edits", "₹9"), not <em>which</em> choices made it. Interviewers often follow up with "now show me the items".</p>
<p><strong>Tiny example:</strong> the knapsack table knows the best is ₹9 but not that it was items #2 and #3.</p>
<p><strong>Fix:</strong> keep the full table (not the one-row version), then walk back from the answer cell. At each cell, ask which option produced its value and step to that cell. This costs O(states) memory for the table. Runnable code is in <a href="#/topic/dsa-dp#interview-qa">Interview Q&amp;A › Deep questions</a>.</p>

<h3>Floating-point DP</h3>
<p><strong>What goes wrong:</strong> decimals like 0.1 can't be stored exactly. Sums drift, so <code>===</code> checks fail.</p>
<pre><code class="language-js">console.log(0.1 + 0.2 === 0.3); // false
console.log(0.1 + 0.2); // 0.30000000000000004
const priceInPaise = 10 + 20; // work in whole paise (1 rupee = 100 paise) instead
console.log(priceInPaise === 30); // true</code></pre>
<p><strong>Fix:</strong> scale to whole numbers (rupees → paise) when you can. Otherwise compare with a small tolerance: <code>Math.abs(a - b) &lt; 1e-9</code>.</p>

<h3>Iterative vs recursive correctness</h3>
<p><strong>What goes wrong:</strong> the top-down version works, but your bottom-up copy gives a different answer. The conversion missed something, usually a base row or column (i = 0 or j = 0), or it starts the loop at the wrong index.</p>
<p><strong>Tiny example:</strong> in min path sum, forgetting to fill the top row as a running total leaves it as 0s, so the answer comes out too small.</p>
<p><strong>Fix:</strong> run both versions on the same small inputs and compare. The base cases in the recursion (<code>if (row === 0 …)</code>) must become filled rows or columns in the table.</p>

<h3>Order of cell filling in 2D DP</h3>
<p><strong>What goes wrong:</strong> a cell is read before it is filled, so it still holds its starting value.</p>
<p><strong>Tiny example:</strong> grid problems read above, left and the diagonal, so "row by row, left to right" works. Longest palindromic substring reads <code>isPal[i + 1][j - 1]</code>, the row <em>below</em>; filling row by row from the top reads empty cells. It has to go by piece length instead.</p>
<p><strong>Fix:</strong> for each cell, list the cells it reads, and pick a fill order where they are always done first: row by row, by length, or rows from the bottom.</p>

<h3>State explosion</h3>
<p><strong>What goes wrong:</strong> each extra number in the state multiplies the table size. Five numbers that each go up to 100 is 100⁵ = 10 billion cells.</p>
<p><strong>Tiny example:</strong> tracking (day, holding?, trades left, last price, …) when the last price is never needed.</p>
<p><strong>Fix:</strong> drop any part of the state that can be worked out from the others or isn't needed to carry on. If it still won't shrink, the problem may not be DP.</p>

<h3>Greedy beats DP</h3>
<p><strong>What goes wrong:</strong> some problems look like DP but have a simpler <a href="#/topic/dsa-words#w-greedy">greedy</a> solution: a rule that picks the best-looking option now and can be proven never to need undoing. Writing DP there is slower to code and often slower to run.</p>
<ul>
  <li><strong>Activity selection</strong> (intervals): sort by end-time, greedy. (Most meetings in one room: always keep the meeting that ends first.)</li>
  <li><strong>Fractional knapsack</strong>: greedy by value/weight ratio. (You may take part of an item, like rice by the kilo, so take the best value-per-kg first.)</li>
  <li><strong>Min number of platforms</strong>: sort starts and ends, sweep. (Trains at a station: walk through arrivals and departures in time order and count the most trains present at once.)</li>
  <li><strong>Job scheduling with deadlines</strong>: sort by profit, greedy. (Each job takes one slot; give the most profitable jobs the latest free slot before their deadline.)</li>
</ul>
<p><strong>Tiny example:</strong> with coins [1, 5, 10], greedy "biggest coin first" is always right. With [1, 3, 4] and amount 6 it gives 4+1+1 (3 coins) but the best is 3+3 (2 coins). So coin change in general needs DP.</p>
<p><strong>Fix:</strong> before writing DP, ask "is there a rule that is always safe?" Try to break it with a small example, like the [1, 3, 4] case. If you can't, and you can argue why, use greedy.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: Memoize but state is incomplete</h3>
<p><strong>What goes wrong:</strong> the function depends on two numbers, but the notebook key uses only one. Different states share a slot and return each other's answers.</p>
<pre><code class="language-js">function gridPathsBuggy(rows, cols) {
  const notebook = new Map();
  function paths(row, col) {
    if (row === 0 || col === 0) {
      return 1;
    }
    if (notebook.has(row)) {
      return notebook.get(row); // WRONG: ignores col, so (2, 1) and (2, 3) share a slot
    }
    const answer = paths(row - 1, col) + paths(row, col - 1);
    notebook.set(row, answer);
    return answer;
  }
  return paths(rows - 1, cols - 1);
}

function gridPathsFixed(rows, cols) {
  const notebook = new Map();
  function paths(row, col) {
    if (row === 0 || col === 0) {
      return 1;
    }
    const key = row + "," + col; // the FULL state
    if (notebook.has(key)) {
      return notebook.get(key);
    }
    const answer = paths(row - 1, col) + paths(row, col - 1);
    notebook.set(key, answer);
    return answer;
  }
  return paths(rows - 1, cols - 1);
}

console.log(gridPathsBuggy(3, 4)); // 13  (wrong: the right answer is 10)
console.log(gridPathsFixed(3, 4)); // 10</code></pre>
<p><strong>Fix:</strong> the key must include every argument the answer depends on.</p>

<h3>Bug 2: Off-by-one between dp and nums</h3>
<p><strong>What goes wrong:</strong> with an (n + 1)-length table, <code>dp[i]</code> is about the first i items, so it must read <code>nums[i - 1]</code>. Reading <code>nums[i]</code> skips the first item and reads past the end.</p>
<pre><code class="language-js">function prefixTotals(nums, buggy) {
  const dp = new Array(nums.length + 1).fill(0); // dp[i] = total of the first i numbers
  for (let i = 1; i &lt;= nums.length; i++) {
    if (buggy) {
      dp[i] = dp[i - 1] + nums[i]; // WRONG: skips nums[0], reads nums[length] = undefined
    } else {
      dp[i] = dp[i - 1] + nums[i - 1]; // right: the i-th number is nums[i - 1]
    }
  }
  return dp[nums.length];
}
console.log(prefixTotals([5, 6, 7], true)); // NaN
console.log(prefixTotals([5, 6, 7], false)); // 18</code></pre>
<p><strong>Fix:</strong> one convention, written as a comment, used everywhere.</p>

<h3>Bug 3: Wrong loop order</h3>
<p><strong>What goes wrong:</strong> a one-row 0/1 knapsack with the capacity loop running <em>upwards</em> lets an item be used twice.</p>
<pre><code class="language-js">function knapsackOneRowLoop(items, capacity, upwards) {
  const best = new Array(capacity + 1).fill(0);
  for (const item of items) {
    if (upwards) {
      for (let w = item.weight; w &lt;= capacity; w++) { // WRONG for 0/1: reuses the item
        best[w] = Math.max(best[w], item.value + best[w - item.weight]);
      }
    } else {
      for (let w = capacity; w &gt;= item.weight; w--) { // right: each item once
        best[w] = Math.max(best[w], item.value + best[w - item.weight]);
      }
    }
  }
  return best[capacity];
}
const oneItem = [{ weight: 2, value: 3 }];
console.log(knapsackOneRowLoop(oneItem, 4, true)); // 6  (item taken twice)
console.log(knapsackOneRowLoop(oneItem, 4, false)); // 3</code></pre>
<p><strong>Fix:</strong> 0/1 → loop downwards. Unbounded → loop upwards.</p>

<h3>Bug 4: Initial value</h3>
<p><strong>What goes wrong:</strong> a minimum-DP table filled with 0 never gets bigger values, so <code>Math.min</code> keeps the 0.</p>
<pre><code class="language-js">function fewestCoins(coins, amount, startValue) {
  const fewest = new Array(amount + 1).fill(startValue);
  fewest[0] = 0; // base case
  for (let a = 1; a &lt;= amount; a++) {
    for (const coin of coins) {
      if (coin &lt;= a) {
        fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
      }
    }
  }
  return fewest[amount];
}
console.log(fewestCoins([1, 2, 5], 11, 0)); // 0  (wrong: min(0, anything) is 0)
console.log(fewestCoins([1, 2, 5], 11, Infinity)); // 3</code></pre>
<p><strong>Fix:</strong> min → <code>Infinity</code>, then set <code>fewest[0] = 0</code>.</p>

<h3>Bug 5: Mutable state captured in recursion</h3>
<p><strong>What goes wrong:</strong> the recursive function changes an outside variable (a "side effect"). Once memoized, cached calls skip that change, so the side effect happens fewer times than you expect.</p>
<pre><code class="language-js">let visitCount = 0; // outside state changed by the function: a side effect
const notebook = new Map();
function ways(step) {
  visitCount++; // counts every call; cached answers mean fewer calls, so the count changes
  if (step &lt;= 1) {
    return 1;
  }
  if (notebook.has(step)) {
    return notebook.get(step);
  }
  const answer = ways(step - 1) + ways(step - 2);
  notebook.set(step, answer);
  return answer;
}
ways(10);
const afterFirst = visitCount;
ways(10); // answered from the notebook in one call
console.log(afterFirst); // 19
console.log(visitCount - afterFirst); // 1  (if anything relied on visitCount, it is now wrong)</code></pre>
<p><strong>Fix:</strong> keep memoized functions free of side effects: everything in through the arguments, everything out through the return value.</p>

<h3>Bug 6: Forgetting to apply MOD</h3>
<p><strong>What goes wrong:</strong> the problem says "answer mod 10⁹ + 7". Adding first and taking <code>%</code> only at the end lets the numbers pass 2⁵³ in between, and the last digits are lost. (JS doesn't wrap around like C or Java; it rounds.)</p>
<pre><code class="language-js">function stairsModAtEnd(n) {
  const MOD = 1_000_000_007;
  let twoBack = 1;
  let oneBack = 1;
  for (let i = 2; i &lt;= n; i++) {
    const current = oneBack + twoBack; // WRONG: grows past 2^53 and rounds
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack % MOD;
}

function stairsModEveryStep(n) {
  const MOD = 1_000_000_007;
  let twoBack = 1;
  let oneBack = 1;
  for (let i = 2; i &lt;= n; i++) {
    const current = (oneBack + twoBack) % MOD; // right: stays small
    twoBack = oneBack;
    oneBack = current;
  }
  return oneBack;
}

console.log(stairsModAtEnd(100) === stairsModEveryStep(100)); // false
console.log(stairsModEveryStep(100)); // 782204094</code></pre>
<p><strong>Fix:</strong> <code>% MOD</code> after every addition.</p>

<h3>Bug 7: Wrong base case</h3>
<p><strong>What goes wrong:</strong> climbing stairs with <code>dp[0] = 0</code>. "Zero steps, zero ways" sounds right, but the recurrence needs "zero steps, one way (do nothing)". With 0, <code>dp[2] = dp[1] + dp[0]</code> becomes 1 instead of 2, and every answer after it is wrong.</p>
<pre><code class="language-js">function stairsWithBase(n, zeroStepWays) {
  const dp = new Array(n + 1).fill(0);
  dp[0] = zeroStepWays;
  dp[1] = 1;
  for (let i = 2; i &lt;= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
  }
  return dp[n];
}
console.log(stairsWithBase(4, 0)); // 3  (wrong)
console.log(stairsWithBase(4, 1)); // 5</code></pre>
<p><strong>Fix:</strong> check the base case against the smallest real input by hand: 2 steps really has 2 ways (1+1, 2).</p>

<h3>Bug 8: Memoizing impure function</h3>
<p><strong>What goes wrong:</strong> an <em>impure</em> function's answer depends on something besides its arguments, here a global array that changes between calls. The notebook hands back answers worked out for the old data.</p>
<pre><code class="language-js">let prices = [10, 20, 30]; // global data the function reads
const notebook = new Map();
function totalUpTo(i) {
  if (notebook.has(i)) {
    return notebook.get(i);
  }
  let total = 0;
  for (let k = 0; k &lt;= i; k++) {
    total += prices[k]; // reads the global: the answer is not determined by i alone
  }
  notebook.set(i, total);
  return total;
}
console.log(totalUpTo(2)); // 60
prices = [1, 1, 1]; // the data changes...
console.log(totalUpTo(2)); // 60  (stale: the true answer is now 3)</code></pre>
<p><strong>Fix:</strong> pass the data in and include it in the key, start a fresh notebook for each new input, or don't memoize.</p>

<h3>Bug 9: 2D DP with row index but dp is 1D</h3>
<p><strong>What goes wrong:</strong> you squeezed a 2D table into one row, but forgot what each slot holds at the moment you read it. During the update, slots you've already passed hold the <em>new</em> row, and slots you haven't reached still hold the <em>old</em> row. Read the wrong one and the answer is wrong.</p>
<p><strong>Tiny example:</strong> in LCS with one row, the diagonal value <code>common[i - 1][j - 1]</code> was overwritten one step ago (it is now "left" of the new row). You need to save it in a variable before overwriting.</p>
<pre><code class="language-js">function lcsOneRow(textA, textB) {
  const row = new Array(textB.length + 1).fill(0); // holds one row of the LCS table
  for (let i = 1; i &lt;= textA.length; i++) {
    let diagonal = 0; // old row's value at j - 1, saved before it is overwritten
    for (let j = 1; j &lt;= textB.length; j++) {
      const above = row[j]; // not yet overwritten: still the old row
      if (textA[i - 1] === textB[j - 1]) {
        row[j] = 1 + diagonal;
      } else {
        row[j] = Math.max(above, row[j - 1]); // row[j - 1] is already the new row: "left"
      }
      diagonal = above; // the old row[j] is the next cell's diagonal
    }
  }
  return row[textB.length];
}
console.log(lcsOneRow("abcde", "ace")); // 3</code></pre>
<p><strong>Fix:</strong> for every read, say whether you need the old row or the new row, and save old values that will be overwritten before you need them.</p>

<h3>Bug 10: Returning the wrong cell</h3>
<p><strong>What goes wrong:</strong> with the (n + 1) convention, the full question is in <code>dp[m][n]</code>, not <code>dp[m - 1][n - 1]</code>. The second one answers the question for strings missing their last letter.</p>
<p><strong>Tiny example:</strong> edit distance "ab" → "ac". The answer, <code>edits[2][2]</code>, is 1 (replace b with c). <code>edits[1][1]</code> only compares "a" with "a", so it returns 0.</p>
<p><strong>Fix:</strong> return the cell your state sentence names for the <em>whole</em> input: <code>return edits[rows][cols];</code>.</p>

<h3>Anti-pattern 1: DP for problems greedy solves</h3>
<p><strong>What goes wrong:</strong> activity selection (most meetings in one room) can be solved by sorting by end time and taking each meeting that starts after the last one ends: O(n log n). A DP for it is O(n²) and harder to get right.</p>
<p><strong>Fix:</strong> look for a provably safe greedy rule first (see "Greedy beats DP" above).</p>

<h3>Anti-pattern 2: Premature space optimization</h3>
<p><strong>What goes wrong:</strong> writing the one-row version first. If it is wrong, you have nothing to compare it with, and loop-direction bugs are very hard to see.</p>
<p><strong>Fix:</strong> get the full table right first. Then shrink it, and check both give the same answers on a few inputs.</p>

<h3>Anti-pattern 3: Top-down with deep recursion</h3>
<p><strong>What goes wrong:</strong> top-down on inputs of more than a few thousand levels can crash with a stack overflow (see "Recursion depth in top-down").</p>
<p><strong>Fix:</strong> top-down is great for <em>finding</em> the recurrence. For deep inputs (say n above about 5,000), ship the bottom-up version.</p>

<h3>Anti-pattern 4: 5+ dimensional state</h3>
<p><strong>What goes wrong:</strong> a state like <code>dp[a][b][c][d][e]</code> is almost always a sign that some part is redundant, or that the problem isn't DP-shaped. The table won't fit in memory.</p>
<p><strong>Fix:</strong> for each dimension ask "can I work this out from the others?" and "do I really need it to carry on?" (see "State explosion").</p>

<h3>Anti-pattern 5: Memoizing without proving overlapping subproblems exist</h3>
<p><strong>What goes wrong:</strong> if every call has different arguments, the notebook is written but never read. You pay for a Map and its lookups and gain nothing.</p>
<p><strong>Tiny example:</strong> summing an array by recursion (<code>sum(i) = nums[i] + sum(i + 1)</code>) asks each <code>sum(i)</code> exactly once. A notebook doesn't help.</p>
<p><strong>Fix:</strong> draw the call tree for a small input, or count calls per argument. Only add a notebook if the same arguments really repeat.</p>

<h3>Anti-pattern 6: Pretending it's DP when it's recursion</h3>
<p><strong>What goes wrong:</strong> calling something "DP" because it is recursive. Tree height, merge sort and binary search are recursive, but no smaller question is asked twice, so there is nothing to remember.</p>
<p><strong>Fix:</strong> say "this is plain recursion / divide and conquer" when the subproblems don't overlap. Interviewers notice the difference.</p>

<h3>Anti-pattern 7: Building a giant table for small subproblems</h3>
<p><strong>What goes wrong:</strong> a full n × n table when only a small fraction of the states is ever reached. Bottom-up fills every cell, needed or not.</p>
<p><strong>Tiny example:</strong> a recursion that only ever visits states near the diagonal of a 10,000 × 10,000 table touches tens of thousands of cells, not 100 million.</p>
<p><strong>Fix:</strong> use top-down with a <code>Map</code> (a "sparse" memo): it only stores the states that are actually reached.</p>

<h3>Anti-pattern 8: Skipping "explain the state" step</h3>
<p><strong>What goes wrong:</strong> coding before you can say what <code>dp[i][j]</code> means is the top cause of subtle DP bugs: wrong base cases, wrong returned cell, wrong indexes.</p>
<p><strong>Fix:</strong> say it out loud first: "<code>dp[i][j]</code> = ____, using ____, and the answer is in ____."</p>

<h3>Anti-pattern 9: Copy-pasting from memory</h3>
<p><strong>What goes wrong:</strong> memorising five solutions and forcing every problem into one of them. Interviews ask variants ("what if each item can be used twice?", "what if the street is a circle?").</p>
<p><strong>Fix:</strong> learn to derive: state, choice, base case. The memorised solutions are examples of that process, not answers to reuse blindly.</p>

<h3>Anti-pattern 10: Skipping examples</h3>
<p><strong>What goes wrong:</strong> trusting code you haven't traced. DP bugs (off-by-one, wrong base, wrong direction) don't throw errors; they just give a slightly wrong number.</p>
<p><strong>Fix:</strong> fill a tiny table by hand, like the traces on this page, and compare with your code. Five minutes catches the bug before the interviewer does.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 16 problems worth memorizing patterns for</h3>
<p>Not the code: the <em>shape</em>. If you can say the state, choice and base case for each of these, most interview DPs are a variation.</p>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Climbing Stairs</td><td>1D: <code>dp[i] = dp[i-1] + dp[i-2]</code></td></tr>
    <tr><td>House Robber I / II / III</td><td>1D in a row / a circle (run twice: without the first house, then without the last) / tree DP</td></tr>
    <tr><td>Coin Change (min) / Coin Change II (count)</td><td>1D unbounded knapsack (each coin reusable)</td></tr>
    <tr><td>Longest Increasing Subsequence</td><td>1D O(n²), or O(n log n) with binary search on <code>tails</code></td></tr>
    <tr><td>Maximum Subarray (Kadane's)</td><td>O(n): extend or start fresh; track the best</td></tr>
    <tr><td>Maximum Product Subarray</td><td>Track the biggest AND smallest product ending at i</td></tr>
    <tr><td>Edit Distance</td><td>2D over two strings: 1 + min(insert, delete, replace)</td></tr>
    <tr><td>Longest Common Subsequence</td><td>2D over two strings: match → diagonal + 1, else max(above, left)</td></tr>
    <tr><td>0/1 Knapsack / Partition Equal Subset Sum</td><td>2D (items × capacity); one row if looped downwards</td></tr>
    <tr><td>Unique Paths / Min Path Sum</td><td>2D grid: combine above and left</td></tr>
    <tr><td>Word Break</td><td>1D over prefixes; is the last piece a word?</td></tr>
    <tr><td>Decode Ways</td><td>1D, looks back one or two digits</td></tr>
    <tr><td>Best Time to Buy/Sell Stock (with cooldown / k)</td><td>State machine DP</td></tr>
    <tr><td>Longest Palindromic Substring / Subsequence</td><td>Interval DP / LCS with the reverse</td></tr>
    <tr><td>Regular Expression Matching</td><td>2D over two strings; <code>*</code> looks two pattern characters back</td></tr>
    <tr><td>Burst Balloons</td><td>Interval DP: try each k as the last balloon between i and j</td></tr>
  </tbody>
</table>

<h3>The "shape recognition" cheatsheet</h3>
<table>
  <thead><tr><th>Problem says...</th><th>Reach for</th></tr></thead>
  <tbody>
    <tr><td>"How many ways..."</td><td>Counting DP (add up the options)</td></tr>
    <tr><td>"Minimum / maximum..."</td><td>Optimisation DP (min or max of the options)</td></tr>
    <tr><td>"Can it be done?"</td><td>Yes/no DP (true if any option works)</td></tr>
    <tr><td>"Longest / shortest sequence..."</td><td>Subsequence DP (LIS, LCS)</td></tr>
    <tr><td>"Optimal partition / split..."</td><td>Interval DP</td></tr>
    <tr><td>"Pick subset under constraint"</td><td>Knapsack family</td></tr>
    <tr><td>"On a grid / matrix..."</td><td>2D grid DP (a <a href="#/topic/dsa-words#w-matrix">matrix</a> is a grid of numbers)</td></tr>
    <tr><td>"Compare two strings"</td><td>2D string DP</td></tr>
    <tr><td>"Tree problem with optimal at each node"</td><td>Tree DP</td></tr>
    <tr><td>"N up to 20" + subsets</td><td>Bitmask DP (2²⁰ is about a million sets: fine)</td></tr>
  </tbody>
</table>

<h3>The "Solve It in 4 Steps" interview move</h3>
<ol>
  <li>"Let me define the state. <code>dp[i]</code> means ..., and the answer to the whole problem is at <code>dp[n]</code>."</li>
  <li>"The recurrence: <code>dp[i] = ____</code>, from these choices: ..."</li>
  <li>"Base cases: <code>dp[0] = ____</code> because ..."</li>
  <li>"I'll code it top-down with a memo first, then bottom-up. Time: states × work per state. Space: the table, plus the recursion depth for top-down; I can drop to one row if each row only reads the one before."</li>
</ol>
<p>Saying this out loud shows you have a method, and it gives the interview a clear structure.</p>

<h3>Live coding warmups</h3>
<p>Practise these until each takes under 10 minutes. All of them are on this page.</p>
<ol>
  <li>Climbing stairs: top-down, bottom-up and two variables.</li>
  <li>House robber.</li>
  <li>Coin change.</li>
  <li>LIS in O(n²) and O(n log n).</li>
  <li>Edit distance.</li>
  <li>0/1 knapsack with one row, O(W) space.</li>
  <li>Word break.</li>
</ol>

<h3>Spot the issue</h3>
<ul>
  <li>The memo isn't speeding anything up → the key is missing part of the state, or the notebook is never checked (<a href="#/topic/dsa-dp#pitfalls">Bug 1</a>, Duplicate work).</li>
  <li>Off-by-one between <code>dp</code> and <code>nums</code> → <code>dp[i]</code> must read <code>nums[i - 1]</code> (Bug 2).</li>
  <li>0/1 knapsack reuses items → loop capacity downwards (Bug 3).</li>
  <li>Min DP returns 0 when there is no answer → start at <code>Infinity</code> (Bug 4).</li>
  <li>Combinations vs permutations mixed up → check which loop is outside.</li>
  <li>Top-down crashes on large n → switch to bottom-up.</li>
  <li>Counting answer is wrong for big n → forgot <code>% MOD</code> at each step (Bug 6).</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>State-definition rigor</td><td>You write "<code>dp[i][j]</code> = ____" before coding.</td></tr>
    <tr><td>Recurrence clarity</td><td>You derive the choice with named cases ("match", "insert", "delete").</td></tr>
    <tr><td>Base case handling</td><td>You list the edge cases: length 0, one item, all negative.</td></tr>
    <tr><td>Pattern recognition</td><td>You name the family (knapsack, LIS, edit distance) when it fits.</td></tr>
    <tr><td>Top-down / bottom-up fluency</td><td>You can convert between the two on request.</td></tr>
    <tr><td>Space optimization</td><td>You offer "I can get this to O(1) extra space because each step only reads the two before it."</td></tr>
    <tr><td>Complexity articulation</td><td>You say "states × work per state" and include the recursion stack in the space for top-down.</td></tr>
    <tr><td>Greedy awareness</td><td>You notice when greedy is enough and say why.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li>DP rarely appears in mobile product code, but it does appear in FAANG mobile interview loops.</li>
  <li><strong>Text diffing</strong> (showing what changed between two versions of a note or a chat draft) uses LCS or edit distance. A common myth: React's reconciliation is DP. It is <strong>not</strong>. A full tree diff would cost about O(n³), so React uses a fast O(n) rule of thumb instead (compare by element type and <code>key</code>). That is why stable <code>key</code>s matter in lists.</li>
  <li><strong>Layout caching:</strong> FlatList's <code>getItemLayout</code> and RecyclerView's measured item sizes avoid measuring the same row twice. That is memoization in spirit: remember an answer instead of recomputing it.</li>
  <li><strong>Spell check / autocomplete</strong> uses edit distance for fuzzy matching ("did you mean…?").</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Top-down vs bottom-up — when to use each?"</em> Top-down is easier to derive: take the plain recursion and add a notebook. Bottom-up runs faster in practice and can't overflow the stack. Use top-down to find the recurrence; ship bottom-up when inputs are deep.</li>
  <li><em>"Why is space optimization possible?"</em> When <code>dp[i]</code> reads only <code>dp[i - 1]</code> (or a fixed few rows back), everything older is never read again. Keep only the rows still needed, as rolling variables or a single row.</li>
  <li><em>"How do you reconstruct the optimal path?"</em> Keep the full table. Start at the answer cell and ask which option produced its value; step to that cell; repeat until a base case. Here it is for 0/1 knapsack, returning the chosen items:
<pre><code class="language-js">function knapsackWithItems(items, capacity) {
  const count = items.length;
  const best = []; // full table: best[i][w] = most value from the first i items, room w
  for (let i = 0; i &lt;= count; i++) {
    best.push(new Array(capacity + 1).fill(0));
  }
  for (let i = 1; i &lt;= count; i++) {
    const item = items[i - 1];
    for (let w = 0; w &lt;= capacity; w++) {
      best[i][w] = best[i - 1][w]; // skip
      if (item.weight &lt;= w) {
        best[i][w] = Math.max(best[i][w], item.value + best[i - 1][w - item.weight]); // take
      }
    }
  }
  // walk back from the answer cell
  const chosen = [];
  let room = capacity;
  for (let i = count; i &gt;= 1; i--) {
    if (best[i][room] !== best[i - 1][room]) {
      // the value changed when item i was allowed, so item i was taken
      const item = items[i - 1];
      chosen.push(item.name);
      room -= item.weight;
    }
  }
  chosen.reverse(); // we walked backwards; put them in the original order
  return { value: best[count][capacity], items: chosen };
}
const cabinItems = [
  { name: "#1", weight: 1, value: 1 },
  { name: "#2", weight: 3, value: 4 },
  { name: "#3", weight: 4, value: 5 },
  { name: "#4", weight: 5, value: 7 },
];
const packed = knapsackWithItems(cabinItems, 7);
console.log(packed.value); // 9
console.log(packed.items.join(" + ")); // #2 + #3</code></pre>
  Cost: O(n × W) time and space; the walk back adds only O(n). The one-row version can't do this, because the older rows are gone.</li>
  <li><em>"How do you decide between top-down and bottom-up?"</em> If nearly every state gets used, bottom-up. If only a few of a huge number of states are reached, top-down with a Map does less work and uses less memory. Top-down is also easier when the recurrence is complicated.</li>
  <li><em>"Why doesn't greedy work for 0/1 knapsack?"</em> Greedy by value per kg works when you may take part of an item (fractional knapsack). In 0/1 you can't split items, so the best-ratio item can block a better combination. Example: bag 50 kg; items 10 kg ₹60, 20 kg ₹100, 30 kg ₹120. Greedy by ratio takes 10 kg + 20 kg = ₹160, with 20 kg left that fits nothing. The best is 20 kg + 30 kg = ₹220.</li>
  <li><em>"What's the relationship between DP and Dijkstra?"</em> Dijkstra is DP on a <a href="#/topic/dsa-words#w-graph">graph</a> (places joined by roads): <code>dist[v]</code> = the shortest distance from the start to v, built from <code>dist</code> of a neighbour plus one road. The <a href="#/topic/dsa-words#w-priority-queue">priority queue</a> (always hands you the closest unfinished place) decides the fill order, so each <code>dist[v]</code> is final before anything reads it. It needs non-negative road lengths for that order to be right.</li>
</ul>

<h3>"What I'd do day one prepping for DP interviews"</h3>
<ul>
  <li>Pick the 16 problems in the table above: one per pattern.</li>
  <li>Solve each one top-down first, then bottom-up, then save space.</li>
  <li>Say the state, choice and base case out loud before coding each.</li>
  <li>Fill the table by hand for a small input.</li>
  <li>Time yourself, as in a real interview.</li>
  <li>Practise variants: "what if each item can be used twice?", "what if the street is a circle?"</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd add path reconstruction so the answer also shows the choices made."</li>
  <li>"I'd benchmark top-down against bottom-up for our real input sizes; the constant factors can matter."</li>
  <li>"I'd pull the notebook logic into a reusable <code>memoize</code> helper."</li>
  <li>"For a huge state space where few states are reached, I'd use a Map instead of a full array."</li>
  <li>"I'd validate the input: this code assumes positive whole numbers, so I'd document or reject anything else."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. How do you define the state and the recurrence for a DP problem?</div>
  <div class="qa-answer">
    <p><strong>State:</strong> ask "if I were frozen halfway, what would I need to know to carry on?" Those few numbers are the state. Say it in one sentence before coding, and say where the final answer lives. For edit distance: "<code>edits[i][j]</code> = fewest edits to turn the first i letters of A into the first j letters of B; the answer is <code>edits[m][n]</code>."</p>
    <p><strong>Recurrence (the choice):</strong> look at the last decision. List every option (take or skip; match, insert, delete or replace), write each option's cost using smaller states, and combine them: add them for counting, min or max for optimising, OR for yes/no.</p>
    <p><strong>Base cases:</strong> the tiny states whose answer you know without asking anything smaller: length 0, amount 0, an empty string.</p>
<pre><code class="language-js">// State:  edits[i][j] = fewest edits: first i letters of A -&gt; first j letters of B
// Choice: last letters equal -&gt; edits[i-1][j-1];
//         else 1 + min(delete: edits[i-1][j], insert: edits[i][j-1],
//                      replace: edits[i-1][j-1])
// Base:   edits[i][0] = i (delete all), edits[0][j] = j (insert all)
// Answer: edits[m][n]
function minDistance(wordA, wordB) {
  const rows = wordA.length;
  const cols = wordB.length;
  const edits = [];
  for (let i = 0; i &lt;= rows; i++) {
    edits.push(new Array(cols + 1).fill(0));
  }
  for (let i = 0; i &lt;= rows; i++) {
    edits[i][0] = i;
  }
  for (let j = 0; j &lt;= cols; j++) {
    edits[0][j] = j;
  }
  for (let i = 1; i &lt;= rows; i++) {
    for (let j = 1; j &lt;= cols; j++) {
      if (wordA[i - 1] === wordB[j - 1]) {
        edits[i][j] = edits[i - 1][j - 1];
      } else {
        const deleteFromA = edits[i - 1][j];
        const insertIntoA = edits[i][j - 1];
        const replace = edits[i - 1][j - 1];
        edits[i][j] = 1 + Math.min(deleteFromA, insertIntoA, replace);
      }
    }
  }
  return edits[rows][cols];
}
console.log(minDistance("horse", "ros")); // 3</code></pre>
    <p>Time O(m × n): (m + 1)(n + 1) states × O(1) work. Space O(m × n).</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. How do you convert a top-down memoized solution to bottom-up?</div>
  <div class="qa-answer">
    <p>The recurrence doesn't change. Only the way you visit the states does:</p>
    <ol>
      <li>Replace the notebook (Map) with an array indexed by the same state.</li>
      <li>Turn the recursion's base cases into filled slots: <code>fewest[0] = 0</code>.</li>
      <li>Loop over the states in an order where every slot you read is already filled. If <code>f(a)</code> reads <code>f(a - coin)</code>, loop a upwards from 1.</li>
      <li>Return the slot for the full question.</li>
    </ol>
    <p>Here is coin change both ways:</p>
<pre><code class="language-js">function coinChangeTopDown(coins, amount) {
  const notebook = new Map(); // amount -&gt; fewest coins (Infinity = impossible)
  function fewest(remaining) {
    if (remaining === 0) {
      return 0; // base case
    }
    if (notebook.has(remaining)) {
      return notebook.get(remaining);
    }
    let best = Infinity;
    for (const coin of coins) {
      if (coin &lt;= remaining) {
        const withThisCoin = 1 + fewest(remaining - coin); // last coin = this coin
        best = Math.min(best, withThisCoin);
      }
    }
    notebook.set(remaining, best);
    return best;
  }
  const answer = fewest(amount);
  if (answer === Infinity) {
    return -1;
  }
  return answer;
}

function coinChangeBottomUp(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity); // same state, now an array
  fewest[0] = 0; // the recursion's base case becomes a filled slot
  for (let remaining = 1; remaining &lt;= amount; remaining++) { // smaller amounts first
    for (const coin of coins) {
      if (coin &lt;= remaining) {
        const withThisCoin = 1 + fewest[remaining - coin]; // already filled: it is smaller
        fewest[remaining] = Math.min(fewest[remaining], withThisCoin);
      }
    }
  }
  if (fewest[amount] === Infinity) {
    return -1;
  }
  return fewest[amount];
}

console.log(coinChangeTopDown([1, 2, 5], 11)); // 3
console.log(coinChangeBottomUp([1, 2, 5], 11)); // 3
console.log(coinChangeTopDown([2], 3)); // -1</code></pre>
    <p>Both take O(amount × coins) time. Top-down space: O(amount) notebook + up to O(amount) call stack (with a 1-coin, the chain is <code>amount</code> calls deep). Bottom-up space: O(amount), no stack.</p>
    <p>Common slips: forgetting to fill the i = 0 row or j = 0 column in a 2D table. If top-down works and bottom-up doesn't, compare them on tiny inputs: the conversion missed an edge case. Bottom-up also removes the stack-overflow risk: Node's default stack only holds a few thousand to about ten thousand nested calls.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. How do you recognize overlapping subproblems and optimal substructure?</div>
  <div class="qa-answer">
    <p><strong>Overlapping subproblems:</strong> draw the call tree of the plain recursion for a small input, or count how often each argument appears. If the same call shows up many times, as <code>fib(2)</code> does, a notebook turns exponential time into polynomial. If every call is different, a notebook does nothing:</p>
<pre><code class="language-js">function countRepeats(n) {
  const timesAsked = new Map(); // argument -&gt; how many times it was called
  function fib(i) {
    let before = 0; // read the count into a variable first
    if (timesAsked.has(i)) {
      before = timesAsked.get(i);
    }
    timesAsked.set(i, before + 1);
    if (i &lt;= 1) {
      return i;
    }
    return fib(i - 1) + fib(i - 2);
  }
  fib(n);
  return timesAsked.get(2); // how often fib(2) was worked out
}

function countSumRepeats(nums) {
  const timesAsked = new Map();
  function sumFrom(i) {
    let before = 0;
    if (timesAsked.has(i)) {
      before = timesAsked.get(i);
    }
    timesAsked.set(i, before + 1);
    if (i === nums.length) {
      return 0;
    }
    return nums[i] + sumFrom(i + 1); // one smaller question: never repeated
  }
  sumFrom(0);
  let mostRepeats = 0;
  for (const count of timesAsked.values()) {
    mostRepeats = Math.max(mostRepeats, count);
  }
  return mostRepeats;
}

console.log(countRepeats(10)); // 34  (fib(2) worked out 34 times: overlap, DP helps)
console.log(countSumRepeats([4, 8, 15, 16])); // 1  (each call once: no overlap)</code></pre>
    <p><strong>Optimal substructure:</strong> the best answer for a state is made from the best answers of smaller states. Check it by asking: "if the best solution's smaller part weren't the best for that smaller question, could I swap in a better part and improve the whole?" If yes, the property holds.</p>
    <p><strong>Phrase signals:</strong> "how many ways", "minimum / maximum", "can it be done", "longest subsequence", "pick a subset under a limit". If the questions don't overlap, use plain recursion. If a greedy choice is provably safe, greedy is simpler.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. What is the base-case / initialization trap in DP?</div>
  <div class="qa-answer">
    <p>A wrong starting value doesn't crash. It gives a believable wrong number. The rules: min-DP starts at <code>Infinity</code> (otherwise it returns 0 when there is no answer), max-DP at <code>-Infinity</code>, yes/no DP at <code>false</code>, counting DP at 0. "Best so far" must start at the first item or <code>-Infinity</code>, never 0, when answers can be negative.</p>
<pre><code class="language-js">function fewestCoins(coins, amount, startValue) {
  const fewest = new Array(amount + 1).fill(startValue);
  fewest[0] = 0; // base case
  for (let a = 1; a &lt;= amount; a++) {
    for (const coin of coins) {
      if (coin &lt;= a) {
        fewest[a] = Math.min(fewest[a], fewest[a - coin] + 1);
      }
    }
  }
  return fewest[amount];
}

function bestStretch(nums, startBest) {
  let bestEndingHere = 0;
  let best = startBest;
  for (const value of nums) {
    bestEndingHere = Math.max(value, bestEndingHere + value);
    best = Math.max(best, bestEndingHere);
  }
  return best;
}

console.log(fewestCoins([2], 3, 0)); // 0  (wrong: 3 can't be made from 2s)
console.log(fewestCoins([2], 3, Infinity)); // Infinity  (right: "impossible", then return -1)
console.log(bestStretch([-3, -1, -2], 0)); // 0  (wrong: no empty stretch allowed)
console.log(bestStretch([-3, -1, -2], -Infinity)); // -1</code></pre>
    <p><strong>Indexing is the other half.</strong> With an (n + 1)-length table, <code>dp[0]</code> is the empty base case and <code>dp[i]</code> reads <code>nums[i - 1]</code>. Mixing the two conventions is the most frequent DP bug. And check the base case against the smallest real input: stairs needs <code>dp[0] = 1</code>, not 0, or <code>dp[2]</code> comes out as 1 instead of 2.</p>
  </div>
</div>
` },

  ]
});
