// Binary Search, rewritten in plain English (Nov 2026). Main picture: a paper dictionary held
// open with two thumbs. The left thumb is the variable "low", the right thumb is "high", and you
// always open the page in the middle ("mid"). DSA words link to #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-binary-search",
  module: "dsa",
  title: "Binary Search",
  estimatedReadTime: "55 min",
  tags: ["binary-search","sorted-array","lower-bound","upper-bound","binary-search-on-answer","search-rotated","invariant"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Binary search finds a value in a <strong>sorted list</strong> by checking the middle and throwing away the half that can't contain the answer, then repeating. Like opening a dictionary in the middle, each step halves the range. A million items take about twenty checks, which is O of log n.</p>
  <p class="interview-say-why"><span>Why it matters</span> Use it whenever data is sorted, or when you can search over an answer range with a yes or no check.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the idea. I can go into the loop template and the off-by-one pitfalls, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">In a <a href="#/topic/dsa-words#w-sorted">sorted</a> list, look at the <strong>middle</strong>, throw away the half where the answer cannot be, and repeat. That is <a href="#/topic/dsa-words#w-binary-search">binary search</a>: about 20 checks for a million items, <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a>. The idea is easy; the bugs are in the details, so <strong>say what <code>low</code> and <code>high</code> mean, then stick to ONE loop shape</strong>.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Halving is the speed:</strong> each check cuts the range in half. O(log n) means "how many times can you halve n before 1 is left". 1,000,000 items → about 20 checks; 1 billion → about 30.</li>
    <li><strong>Pick one template and say its <a href="#/topic/dsa-words#w-invariant">invariant</a></strong> (the fact that stays true every round). Favourite: the <a href="#/topic/dsa-words#w-half-open-range">half-open</a> range <code>[low, high)</code> (<code>low</code> included, <code>high</code> not): <code>low = 0</code>, <code>high = arr.length</code>, <code>while (low &lt; high)</code>, then <code>high = mid</code> or <code>low = mid + 1</code>. When the loop stops, <code>low === high</code> is the answer position.</li>
    <li><strong>The other template</strong> is the closed range <code>[low, high]</code>: <code>high = arr.length - 1</code>, <code>while (low &lt;= high)</code>, updates <code>mid - 1</code> / <code>mid + 1</code>. Fine for "find it or say -1". Never mix their parts: a closed start with the <code>mid ± 1</code> body needs <code>&lt;=</code>, and a half-open start needs <code>&lt;</code>.</li>
    <li><strong>A third shape, "converge to one value":</strong> <code>[low, high]</code> with the answer <em>guaranteed</em> inside, <code>while (low &lt; high)</code>, updates <code>high = mid</code> / <code>low = mid + 1</code> (or <code>low = mid</code> / <code>high = mid - 1</code> with the middle rounded up), return <code>low</code>. Binary search on the answer (Koko, ship, sqrt, cows) uses it.</li>
    <li><strong>Three question shapes:</strong> exact match (index or -1), <strong>lower bound</strong> (first index with value ≥ target), <strong>upper bound</strong> (first index with value &gt; target).</li>
    <li><strong>Think in yes/no:</strong> "find the first index where the answer to a yes/no question turns into yes". That question (the <strong>predicate</strong>) must be <a href="#/topic/dsa-words#w-monotonic">monotonic</a>: no, no, no, yes, yes. Once yes, always yes.</li>
    <li><strong>Exact match = lower bound + a check:</strong> <code>if (low &lt; arr.length &amp;&amp; arr[low] === target)</code> found, else -1.</li>
    <li><strong>First and last copy of a value:</strong> first = lower bound; last = upper bound − 1.</li>
    <li><strong>Binary search on the answer:</strong> the input is not sorted, but the possible <em>answers</em> are (speeds 1, 2, 3 …), and "does this answer work?" flips from no to yes once. Search the answers. Koko, ship packages, split array. Cost O(n log A), A = how many answers you search.</li>
    <li><strong>Infinite-loop trap:</strong> <code>low = mid</code> with a rounded-down <code>mid</code> may never move. Use <code>low = mid + 1</code>, or round <code>mid</code> <em>up</em> when you must write <code>low = mid</code> ("largest x that works").</li>
    <li><strong>Middle without <a href="#/topic/dsa-words#w-overflow">overflow</a></strong> (a number too big for its storage, which wraps around)<strong>:</strong> write <code>low + Math.floor((high - low) / 2)</code>. In JS, <code>low + high</code> is exact up to 2^53, but <code>(low + high) &gt;&gt; 1</code> wraps around (comes out negative, for example) once <code>low + high</code> reaches 2^31. In Java/C++, <code>low + high</code> itself overflows a 32-bit int.</li>
    <li><strong>Rotated sorted array</strong> (a sorted list with a chunk moved from the front to the back)<strong>:</strong> each round, one half is still in order. Check if the target lies in that half; if not, go to the other.</li>
    <li><strong>Decimal answers:</strong> stop after a fixed number of rounds (or when <code>high - low</code> is tiny), never on <code>low &lt; high</code>.</li>
    <li><strong>Always test</strong> 0, 1 and 2 items, and a target before, after, equal to and missing from everything.</li>
  </ul>
  <h4>Complexity &amp; when to reach for it</h4>
  <ul>
    <li><strong>Time:</strong> O(log n) for one search. Binary search on the answer: O(n log A), because each of the log A rounds runs an O(n) "does it work?" check.</li>
    <li><strong>Space:</strong> <a href="#/topic/dsa-words#w-o-1">O(1)</a> for the loop version (just a few numbers). A recursive version uses O(log n) for its <a href="#/topic/dsa-words#w-call-stack">call stack</a> (the memory that tracks unfinished function calls).</li>
    <li><strong>The signal:</strong> sorted + "find / insert position" → lower bound · "first / last position" → lower + upper bound · "smallest / largest X such that…" or "minimum capacity / maximum distance" → binary search on the answer · "rotated sorted" → check which half is in order · a limit like n up to 10^9 → the answer is usually O(log n) or better.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>The loop that never ends.</strong> With <code>low = mid</code> and a rounded-down <code>mid</code>, when <code>high = low + 1</code> the middle IS <code>low</code>, so nothing moves and the loop spins forever. Use <code>low = mid + 1</code>, or round up. The other classics: <code>while (low &lt;= high)</code> paired with <code>high = arr.length</code> (reads one past the end), forgetting <code>- 1</code> on the upper bound, and reading <code>arr[low]</code> after the loop without checking <code>low &lt; arr.length</code>. Say your invariant, then test with 0, 1 and 2 items.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"I'll use the half-open template: <code>low</code> is the smallest index that could still be the answer, <code>high</code> is one past the largest. One loop condition, one update rule, and when the loop ends <code>low</code> is the answer."</div>
  <div class="revision-say">"I frame it as: find the first index where a yes/no test turns true. That one idea covers exact match, lower bound, upper bound and binary search on the answer."</div>
  <div class="revision-say">"The array isn't sorted, but if a bigger capacity always works when a smaller one does, I can binary search the capacity itself. That's O(n log A)."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The picture: a paper dictionary and two thumbs</h3>
<p>You want the word "pickle" in a 1,000-page paper dictionary. You do not start at page 1. You open it roughly in the middle, at page 500, and see words starting with "m". "Pickle" comes after "m", so the whole first half is useless. You put your left thumb on page 501. Now open the middle of what is left, around page 750: words with "s". Too far. Your right thumb moves to page 749. Each look throws away half of what was left.</p>
<p>That is <a href="#/topic/dsa-words#w-binary-search">binary search</a>. In code:</p>
<ul>
  <li>The dictionary is an <a href="#/topic/dsa-words#w-array">array</a>, and it must be <a href="#/topic/dsa-words#w-sorted">sorted</a> (in order), like a dictionary is.</li>
  <li>A page number is an <a href="#/topic/dsa-words#w-index">index</a> (a position in the array, starting at 0).</li>
  <li>Your left thumb is the variable <code>low</code>: the first page still worth searching.</li>
  <li>Your right thumb is the variable <code>high</code>: the end of the pages still worth searching.</li>
  <li>The page you open is <code>mid</code>, the middle between the thumbs.</li>
</ul>
<p>The pages between your thumbs are the part you have not ruled out yet. Every look moves one thumb to the middle, so that part halves. "Binary" here just means "in two": every check splits the rest into two halves and keeps one.</p>

<h3>A real problem: find a phone number in a sorted contact list</h3>
<p>Your phone keeps 1,000,000 contacts sorted A to Z. To keep it small, here are 8 of them: <code>["Aarav", "Bina", "Chetan", "Divya", "Esha", "Farhan", "Gita", "Harsh"]</code>. Question: <em>at what position is "Gita"?</em> The answer is 6. If the name is missing, say -1.</p>

<h3>The slow way, counted in steps</h3>
<p>The first idea: look at every name from the start until you find it.</p>
<pre><code class="language-js">function findContactSlow(names, wanted) {
  for (let i = 0; i &lt; names.length; i++) {
    if (names[i] === wanted) {
      return i; // found it at position i
    }
  }
  return -1; // looked at every name: not there
}
const contacts = ["Aarav", "Bina", "Chetan", "Divya", "Esha", "Farhan", "Gita", "Harsh"];
console.log(findContactSlow(contacts, "Gita")); // 6
console.log(findContactSlow(contacts, "Zoya")); // -1</code></pre>
<p>It works, but count the checks. A missing name means checking every item: n checks for n items. This is called a <a href="#/topic/dsa-words#w-brute-force">brute force</a> search (try everything) and it is <a href="#/topic/dsa-words#w-o-n">O(n)</a>: twice the items, twice the work.</p>
<ul>
  <li>8 contacts: up to 8 checks. No problem.</li>
  <li>1,000,000 contacts: up to <strong>1,000,000 checks</strong> for every search.</li>
  <li>And the slow way never uses the fact that the list is sorted.</li>
</ul>

<h3>What binary search fixes</h3>
<p>Because the list is sorted, one look at the middle tells you which half to throw away:</p>
<div class="diagram"><pre>names: Aarav Bina Chetan Divya Esha Farhan Gita Harsh
index:   0     1    2      3     4    5      6    7

found  look at        Gita is…            pages left
-      index 3 Divya  after Divya         4 5 6 7
-      index 5 Farhan after Farhan        6 7
6      index 6 Gita   a match!            -
Answer: 6, after 3 looks instead of 7.</pre></div>
<p>Each look halves what is left. Starting from 1,000,000 names: 500,000, then 250,000, then 125,000 … after about <strong>20 looks</strong> only one name is left. 20 instead of 1,000,000.</p>
<p>The number of times you can halve n before 1 is left is written log₂ n ("log base 2 of n"). So binary search is <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a>: when the input doubles, the work grows by just <strong>one</strong> more check. <a href="#/topic/dsa-words#w-big-o">Big-O</a> is the shorthand for "how the work grows as the input grows".</p>

<h3>What is binary search?</h3>
<p>A way to find a value in a <em>sorted</em> list by:</p>
<ol>
  <li>Comparing the middle item with what you want.</li>
  <li>Throwing away the half where it cannot be.</li>
  <li>Repeating on the half that is left, until you find it or nothing is left.</li>
</ol>
<p>n items need at most about log₂ n + 1 looks (rounded down). That is 4 looks for 8 items, 20 for a million, 30 for a billion.</p>

<h3>Three problem shapes</h3>
<p>Almost every binary search question is one of these three. Example list: <code>[2, 4, 4, 4, 7, 9]</code>, target 4.</p>
<table>
  <thead><tr><th>Question</th><th>What you return</th><th>For target 4</th></tr></thead>
  <tbody>
    <tr><td>Is the target there? Where?</td><td>Its index, or -1</td><td>any of 1, 2, 3</td></tr>
    <tr><td><strong>Lower bound</strong>: smallest index with value ≥ target</td><td>Where to insert it so the list stays sorted; also the first copy</td><td>1</td></tr>
    <tr><td><strong>Upper bound</strong>: smallest index with value &gt; target</td><td>Where to insert it after any copies; one past the last copy</td><td>4 (so the last copy is at 3)</td></tr>
  </tbody>
</table>
<p>(C++ calls these <code>lower_bound</code> and <code>upper_bound</code>. Python calls them <code>bisect_left</code> and <code>bisect_right</code>.)</p>

<h3>Why binary search matters</h3>
<ol>
  <li><strong>It is very fast.</strong> 1 billion items → about 30 looks.</li>
  <li><strong>"Binary search on the answer".</strong> Even when the input is NOT sorted, the list of possible <em>answers</em> often is. Example: "what is the slowest speed that still finishes in time?" Speeds 1, 2, 3 … are in order, and "does this speed finish in time?" goes no, no, yes, yes. You can binary search the speeds. The range of possible answers is called the <a href="#/topic/dsa-words#w-search-space">search space</a>.</li>
  <li><strong>Other methods are built on it:</strong> exponential search (double a range until it holds the target, then binary search it), ternary search (thirds instead of halves, for a single peak), and "parametric search" (the fancy name for binary search on the answer).</li>
  <li><strong>It is in real code everywhere:</strong> sorted lists in standard libraries, lookups inside <a href="#/topic/dsa-words#w-balanced">balanced</a> search <a href="#/topic/dsa-words#w-tree">trees</a> (branching structures kept evenly shaped so every lookup stays short), and database indexes all halve the search in the same way.</li>
</ol>

<h3>Why it's hard despite being short</h3>
<p>The code is 5 to 10 lines. But it hides five small choices, and each one can be <a href="#/topic/dsa-words#w-off-by-one">off by one</a> (one step too far or too short):</p>
<ul>
  <li>Does <code>high</code> point AT the last item still in play, or one PAST it?</li>
  <li>Loop while <code>low &lt; high</code>, or while <code>low &lt;= high</code>?</li>
  <li>On a match: stop now, or keep going to find the first or last copy?</li>
  <li>Update: <code>high = mid</code> or <code>high = mid - 1</code>? <code>low = mid</code> or <code>low = mid + 1</code>?</li>
  <li>When the loop stops, what does <code>low</code> mean?</li>
</ul>
<p>One wrong choice means an endless loop or a wrong answer. The fix: <strong>pick one template, know what it promises, and use it everywhere</strong>.</p>

<h3>What "good" looks like</h3>
<ul>
  <li>Before coding, you say what <code>low</code> and <code>high</code> mean: "<code>low</code> is the smallest index that could still be the answer; <code>high</code> is one past the largest."</li>
  <li>You use one template for exact match, lower bound and upper bound.</li>
  <li>An empty array works without a special <code>if</code>.</li>
  <li>You test 0 items, 1 item, and a target before, after and equal to everything.</li>
  <li>For binary search on the answer, you say the yes/no test out loud and why it only flips once.</li>
  <li>You say: O(log n) time, O(1) extra space.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>The traces below are tables of what every variable holds after each step. The <strong>leftmost column is the answer so far</strong>. Most use the same small list, <code>scores = [2, 4, 4, 4, 7, 9]</code>, so you can compare them.</p>

<h3>The half-open invariant template</h3>
<p>One template covers almost everything. The thumbs mean:</p>
<ul>
  <li><code>low</code> = the first index that could still be the answer (included).</li>
  <li><code>high</code> = one <em>past</em> the last index that could still be the answer (not included).</li>
</ul>
<p>So the answer is somewhere in <code>[low, high)</code>. That is a <a href="#/topic/dsa-words#w-half-open-range">half-open range</a>: the square bracket means "included", the round one "not included", like a hotel stay from the 1st to the 4th where you leave on the 4th. This promise, kept true every round, is the loop's <a href="#/topic/dsa-words#w-invariant">invariant</a>.</p>
<p>Question for the trace: <em>what is the first index where <code>scores[i] &gt;= 4</code>?</em> (the lower bound of 4).</p>
<div class="diagram"><pre>scores = [2, 4, 4, 4, 7, 9]        target 4
index:    0  1  2  3  4  5
mid = low + Math.floor((high - low) / 2)

best   step   mid  scores[mid]  &gt;= 4?  move       low  high  still open
none   start  -    -            -      -          0    6     0 1 2 3 4 5
3      1      3    4            yes    high = 3   0    3     0 1 2
1      2      1    4            yes    high = 1   0    1     0
1      3      0    2            no     low = 1    1    1     (none)
Answer: low = high = 1. Three looks for six items.</pre></div>
<p>Read the "move" column:</p>
<ul>
  <li><strong>yes → <code>high = mid</code>.</strong> <code>mid</code> passes, so it might be the answer, or something to its left might. Keep <code>mid</code> in play: it becomes the new "one past" edge. In this template, <code>high</code> always holds the best answer found so far (or <code>arr.length</code> if none yet). That is the "best" column.</li>
  <li><strong>no → <code>low = mid + 1</code>.</strong> <code>mid</code> fails, and so does everything left of it (the list is sorted). Skip past it.</li>
  <li>The loop runs <code>while (low &lt; high)</code>: while at least one index is still open. When <code>low === high</code>, nothing is open, and <code>low</code> is the answer.</li>
</ul>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length; // one PAST the end: the answer may be "after everything"
  while (low &lt; high) {
    // the middle, written so it can never overflow (see below)
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid; // mid passes: the answer is mid or to its left
    } else {
      low = mid + 1; // mid fails: the answer is to its right
    }
  }
  return low; // low === high here; equals arr.length if nothing passes
}
console.log(lowerBound([2, 4, 4, 4, 7, 9], 4)); // 1
console.log(lowerBound([2, 4, 4, 4, 7, 9], 10)); // 6</code></pre>
<p><strong>Why it always stops:</strong> while <code>low &lt; high</code>, the rounded-down <code>mid</code> is at least <code>low</code> and always less than <code>high</code>. So <code>high = mid</code> makes <code>high</code> smaller, and <code>low = mid + 1</code> makes <code>low</code> bigger. The open range shrinks by at least 1 every round.</p>

<h3>The other loop shape: <code>low &lt;= high</code> with a closed range</h3>
<p>The second common template keeps both thumbs <em>on</em> pages still in play: the answer is in <code>[low, high]</code>, both ends included. So <code>high</code> starts at <code>arr.length - 1</code>, and the loop runs <code>while (low &lt;= high)</code>, because when <code>low === high</code> one page is still open and still needs a look. <code>mid</code> itself is checked, so both updates skip it: <code>mid + 1</code> or <code>mid - 1</code>. Use it for "find it, or say -1".</p>
<p>Trace: find 5 in the same list (it is missing).</p>
<div class="diagram"><pre>scores = [2, 4, 4, 4, 7, 9]        target 5
index:    0  1  2  3  4  5

found  step   mid  scores[mid]  compare   move       low  high
-      start  -    -            -         -          0    5
-      1      2    4            4 &lt; 5     low = 3    3    5
-      2      4    7            7 &gt; 5     high = 3   3    3
-      3      3    4            4 &lt; 5     low = 4    4    3
Stop: low (4) &gt; high (3), nothing open. Answer: -1.
Note step 3 ran with low === high: that is why it is &lt;= here.</pre></div>
<table>
  <thead><tr><th></th><th>Half-open <code>[low, high)</code></th><th>Closed <code>[low, high]</code></th><th>Converge to one value</th></tr></thead>
  <tbody>
    <tr><td>Start</td><td><code>low = 0</code>, <code>high = arr.length</code></td><td><code>low = 0</code>, <code>high = arr.length - 1</code></td><td><code>[low, high]</code> with the answer <em>guaranteed</em> inside (e.g. <code>low = 1</code>, <code>high</code> = a value known to work)</td></tr>
    <tr><td>Loop while</td><td><code>low &lt; high</code> (something still open)</td><td><code>low &lt;= high</code> (something still open)</td><td><code>low &lt; high</code> (more than one candidate left)</td></tr>
    <tr><td>Updates</td><td><code>high = mid</code> / <code>low = mid + 1</code></td><td><code>high = mid - 1</code> / <code>low = mid + 1</code></td><td><code>high = mid</code> / <code>low = mid + 1</code>; or the mirror <code>low = mid</code> / <code>high = mid - 1</code> with the middle rounded UP</td></tr>
    <tr><td>On exit</td><td><code>low === high</code> = the answer position</td><td><code>low === high + 1</code>; return -1 (and <code>low</code> is where it would be inserted)</td><td><code>low === high</code>: the one value left; return <code>low</code></td></tr>
    <tr><td>Best for</td><td>lower / upper bound, first / last copy, insert position (the answer may be "past the end")</td><td>"is it there?" with an early return</td><td>binary search on the answer: Koko, ship, split array, books, sqrt, cows; also findMin and peak</td></tr>
  </tbody>
</table>
<p>All three are correct. Bugs come from mixing their parts: a half-open start (<code>high = arr.length</code>) with <code>&lt;=</code>, or a closed start with the exact-match <code>mid ± 1</code> body but <code>&lt;</code> (it skips the last candidate). The third shape uses a closed start with <code>&lt;</code> on purpose: the answer is guaranteed to be inside, and its updates never skip a value that might be the answer, so when one value is left, that value is the answer.</p>

<h3>The "predicate" abstraction</h3>
<p>A <strong>predicate</strong> is just a yes/no test, like "is <code>scores[i] &gt;= 4</code>?". Frame every binary search as: <em>find the smallest index where the predicate says yes.</em></p>
<p>This only works if the answers are <a href="#/topic/dsa-words#w-monotonic">monotonic</a> (go in one direction only): no, no, no, yes, yes, yes. Once yes, yes for every bigger index.</p>
<div class="diagram"><pre>scores:          2    4    4    4    7    9
is it &gt;= 4?      no   yes  yes  yes  yes  yes    lower bound = 1
is it &gt; 4?       no   no   no   no   yes  yes    upper bound = 4
                 ^ one flip from no to yes: binary search finds it</pre></div>
<table>
  <thead><tr><th>Problem</th><th>Predicate</th></tr></thead>
  <tbody>
    <tr><td>Lower bound (≥ target)</td><td><code>arr[i] &gt;= target</code></td></tr>
    <tr><td>Upper bound (&gt; target)</td><td><code>arr[i] &gt; target</code></td></tr>
    <tr><td>Exact match</td><td>Use lower bound, then check <code>arr[low] === target</code></td></tr>
    <tr><td>First true in a list of booleans</td><td><code>arr[i] === true</code></td></tr>
    <tr><td>Capacity to ship in D days</td><td><code>canShip(capacity)</code>: does this capacity finish in time?</td></tr>
  </tbody>
</table>

<h3>The "found / not found" decision</h3>
<p>After a lower-bound loop, <code>low</code> is the first index where <code>arr[i] &gt;= target</code>. That might be the target, a bigger number, or <code>arr.length</code> (everything was smaller). So check both things, in this order:</p>
<pre><code class="language-js">function indexOfSorted(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  // 1) low must be inside the array, 2) the value there must be the target
  if (low &lt; arr.length &amp;&amp; arr[low] === target) {
    return low;
  }
  return -1;
}
console.log(indexOfSorted([2, 4, 4, 4, 7, 9], 7)); // 4
console.log(indexOfSorted([2, 4, 4, 4, 7, 9], 5)); // -1
console.log(indexOfSorted([], 5)); // -1</code></pre>

<h3>Why <code>(lo + hi) &gt;&gt; 1</code> works</h3>
<p>You will see <code>(low + high) &gt;&gt; 1</code> in a lot of code. <code>&gt;&gt; 1</code> shifts the bits one place right, which halves a whole number and drops the remainder. It works <em>most</em> of the time. The full story, precisely:</p>
<ul>
  <li><strong>JS numbers.</strong> Every JS number is a 64-bit floating-point number (it can hold decimals). Whole numbers are exact up to 2^53 (about 9 × 10^15). So <code>low + high</code> itself never goes wrong for any real array.</li>
  <li><strong>But <code>&gt;&gt;</code> works on 32 bits.</strong> It first turns its input into a 32-bit signed whole number (−2,147,483,648 to 2,147,483,647). If <code>low + high</code> is 2^31 (2,147,483,648) or more, it wraps around: anywhere from 2^31 up to 2^32 it comes out negative. That is <a href="#/topic/dsa-words#w-overflow">overflow</a>: a number too big for its box, like an old odometer rolling from 99999 to 00000.</li>
  <li><strong>When does that happen?</strong> Never for array positions in practice (you would need an array of over a billion items). But it <em>does</em> happen in binary search on the answer, where <code>low</code> and <code>high</code> are values, not positions. Example: integer square root of 2,147,483,647.</li>
  <li><strong>Java and C++.</strong> There, <code>int</code> is 32 bits, so <code>low + high</code> itself overflows. That is why interviewers expect <code>low + (high - low) / 2</code>: <code>high - low</code> is never bigger than <code>high</code>.</li>
  <li><strong>The JS version to use:</strong> <code>low + Math.floor((high - low) / 2)</code>. It is exact for any whole numbers up to 2^53, including negative ones. <code>Math.floor((low + high) / 2)</code> is also fine in JS. <code>low + ((high - low) &gt;&gt; 1)</code> is fine while <code>high - low</code> stays under 2^31.</li>
</ul>
<pre><code class="language-js">const low = 0;
const high = 2147483647; // 2^31 - 1, the biggest 32-bit int
console.log((low + high + 1) &gt;&gt; 1); // -1073741824  (wrapped: the bug)
console.log(low + Math.ceil((high - low) / 2)); // 1073741824  (correct)
console.log(low + Math.floor((high - low) / 2)); // 1073741823  (correct, rounded down)</code></pre>

<h3>The "shrinks by 0" infinite-loop trap</h3>
<p>Every round must make the open range smaller. Look at what happens with <code>low = mid</code> when only two indexes are open:</p>
<div class="diagram"><pre>low = 3, high = 4  →  mid = 3 + Math.floor((4 - 3) / 2) = 3

mid rounds DOWN to low. If the code then says "low = mid":
  low = 3, high = 4, mid = 3, low = 3, high = 4, mid = 3 ... forever</pre></div>
<pre><code class="language-js">// BAD: when low === mid, "low = mid" changes nothing
function stuckSearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  let rounds = 0; // a safety counter so this demo cannot hang
  while (low &lt; high &amp;&amp; rounds &lt; 50) {
    rounds = rounds + 1;
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid; // the bug: should be mid + 1
    }
  }
  return rounds;
}
console.log(stuckSearch([1, 3, 5, 7], 7)); // 50  (it hit the safety limit: stuck)</code></pre>
<p>Two ways out:</p>
<ul>
  <li><strong>Use <code>low = mid + 1</code></strong> (the half-open template does). Then <code>low</code> always moves.</li>
  <li><strong>If you really need <code>low = mid</code></strong> ("largest x that works", below), round the middle <em>up</em>: <code>mid = low + Math.ceil((high - low) / 2)</code>. Then <code>mid</code> is always bigger than <code>low</code>, and the update <code>high = mid - 1</code> handles the other side.</li>
</ul>

<h3>Binary search on the answer</h3>
<p>Sometimes the input is not sorted at all, but the <em>answers</em> are. Think of shoe shopping: you want the smallest shoe size that fits. Size 6 is too small, 7 too small, 8 fits, 9 fits, 10 fits. "Does it fit?" flips from no to yes once. You can try the middle size and throw away half the sizes each time. Those sizes are your <a href="#/topic/dsa-words#w-search-space">search space</a>.</p>
<p>Real interview version: <strong>Koko Eating Bananas.</strong> Koko has piles of bananas <code>[3, 6, 7, 11]</code> and 8 hours. Each hour she picks one pile and eats up to <code>speed</code> bananas from it (if the pile has fewer, she finishes it and waits for the next hour). What is the <em>slowest</em> speed that finishes in 8 hours?</p>
<ul>
  <li><strong>The answers:</strong> speeds 1, 2, 3 … 11. Speed 11 (the biggest pile) always works: one hour per pile. So the answer is in <code>[1, 11]</code>.</li>
  <li><strong>The yes/no test:</strong> "at this speed, is the total hours ≤ 8?" Faster never needs more hours, so the answers go no, no, …, yes, yes. It flips once.</li>
  <li><strong>The invariant:</strong> the answer is in <code>[low, high]</code> (both ends included), and <code>high</code> always works. This is the "converge to one value" shape from the table above: <code>while (low &lt; high)</code>, and the same moves as the lower bound: yes → <code>high = mid</code>; no → <code>low = mid + 1</code>. When <code>low === high</code>, that one value is the answer.</li>
</ul>
<div class="diagram"><pre>piles = [3, 6, 7, 11]   hours allowed = 8
hours at a speed = sum of Math.ceil(pile / speed)

best  step   mid  hours at mid             ok?   move       low  high
11    start  -    -                        -     -          1    11
6     1      6    1 + 1 + 2 + 2 = 6        yes   high = 6   1    6
6     2      3    1 + 2 + 3 + 4 = 10       no    low = 4    4    6
5     3      5    1 + 2 + 2 + 3 = 8        yes   high = 5   4    5
4     4      4    1 + 2 + 2 + 3 = 8        yes   high = 4   4    4
Answer: 4. Four tests instead of trying all 11 speeds.</pre></div>
<p>Each test costs O(n) (one pass over the piles), and there are about log₂ A tests, where A is how many answers are in the range. Total: O(n log A). The full code is in <a href="#/topic/dsa-binary-search#mechanics">Mechanics</a> (Koko).</p>
<p>The same shape solves: capacity to ship within D days, split array largest sum, allocate books, aggressive cows (that one wants the <em>largest</em> answer that works, so it uses the round-up version).</p>
<p><strong>The "largest x that works" flip, traced.</strong> Integer square root of 20 = the largest x with x × x ≤ 20. Now <code>low</code> always works, the moves are yes → <code>low = mid</code>, no → <code>high = mid - 1</code>, and the middle rounds UP:</p>
<div class="diagram"><pre>largest x with x * x &lt;= 20
mid = low + Math.ceil((high - low) / 2)     (rounded UP)

best  step   mid  mid * mid  &lt;= 20?  move        low  high
0     start  -    -          -       -           0    20
0     1      10   100        no      high = 9    0    9
0     2      5    25         no      high = 4    0    4
2     3      2    4          yes     low = 2     2    4
3     4      3    9          yes     low = 3     3    4
4     5      4    16         yes     low = 4     4    4
Answer: 4. In step 5, a rounded-DOWN mid would be 3 again: stuck.</pre></div>

<h3>The "discrete" vs "continuous" answer space</h3>
<p>"Discrete" means whole numbers only (1, 2, 3). "Continuous" means any decimal (1.41421…).</p>
<table>
  <thead><tr><th>Type</th><th>Stop when</th><th>Example</th></tr></thead>
  <tbody>
    <tr><td>Whole-number answer</td><td><code>low &lt; high</code> becomes false: the range closed to one value</td><td>Capacity to ship, eating speed</td></tr>
    <tr><td>Decimal answer</td><td>After a fixed number of rounds (say 100), or when <code>high - low</code> is below a small tolerance like 1e-9</td><td>Square root of 2, solving an equation</td></tr>
  </tbody>
</table>
<p>With decimals, <code>low &lt; high</code> may never become false: once <code>low</code> and <code>high</code> are neighbouring decimal values, <code>mid</code> rounds to one of them and the range stops shrinking. Details in <a href="#/topic/dsa-binary-search#pitfalls">Pitfalls</a>.</p>

<h3>Rotated sorted array</h3>
<p>Take a sorted list and move a chunk from the front to the back: <code>[0, 1, 2, 4, 5, 6, 7]</code> becomes <code>[4, 5, 6, 7, 0, 1, 2]</code>. That is a "rotated" sorted array. It is no longer sorted, but binary search still works in O(log n). The trick: <strong>if you cut it at any <code>mid</code>, at least one of the two halves is still in order.</strong> Check whether the target lies inside that ordered half (easy: compare with its two ends). If yes, go there; if not, go to the other half.</p>
<div class="diagram"><pre>nums = [4, 5, 6, 7, 0, 1, 2]   target 0
index:  0  1  2  3  4  5  6

found  low high mid nums[mid]  in-order half    0 inside it?  move
-      0   6    3   7          left: 4..7       no            low = 4
-      4   6    5   1          left: 0..1       yes           high = 4
4      4   4    4   0          match            -             return 4
Answer: 4</pre></div>

<h3>Two-pointer vs binary search</h3>
<p>Both use a sorted array and two index variables, so people mix them up.</p>
<ul>
  <li><a href="#/topic/dsa-words#w-two-pointers">Two pointers</a> walk in from both ends one step at a time, to find a <strong>pair</strong> (or triple) with some sum. O(n).</li>
  <li>Binary search jumps to the middle and throws away half, to find <strong>one</strong> position. O(log n).</li>
</ul>
<p>If the question is about a pair, think two pointers. If it is "where is X" or "the first / smallest that works", think binary search.</p>

<h3>How to recognise a binary-search question</h3>
<ol>
  <li><strong>The data is sorted</strong> (or "non-decreasing", "ascending") and you need a position: "find", "insert position", "first / last position", "how many are less than x".</li>
  <li><strong>"Smallest / minimum X such that…" or "largest / maximum X such that…"</strong>, where a bigger X makes the test easier (or harder) every time. That is binary search on the answer.</li>
  <li><strong>"Minimise the maximum" or "maximise the minimum"</strong>: split array, allocate books, aggressive cows.</li>
  <li><strong>Huge limits:</strong> values or n up to 10^9 means even O(n) can be too slow, so the expected answer is O(log n). These limits are called the problem's <a href="#/topic/dsa-words#w-constraints">constraints</a>.</li>
  <li><strong>"Rotated sorted array", "peak", "sorted matrix", "unknown length".</strong></li>
</ol>
<table>
  <thead><tr><th>The question says…</th><th>Use…</th></tr></thead>
  <tbody>
    <tr><td>"sorted… find the index / insert position"</td><td>Lower bound</td></tr>
    <tr><td>"first and last position of target"</td><td>Lower bound, and upper bound − 1</td></tr>
    <tr><td>"minimum speed / capacity / days so that…"</td><td>Binary search on the answer, smallest that works</td></tr>
    <tr><td>"maximum minimum distance", "largest x with x² ≤ n"</td><td>Binary search on the answer, largest that works (round up)</td></tr>
    <tr><td>"rotated sorted array"</td><td>Find the in-order half each round</td></tr>
    <tr><td>"answer within 10^-6"</td><td>Decimal binary search, fixed number of rounds</td></tr>
  </tbody>
</table>
<p><strong>Red flags that it is NOT binary search:</strong> the data is unsorted and the yes/no test does not flip just once (you would need to sort first, or use a <a href="#/topic/dsa-words#w-hash-map">hash map</a>); or you need a pair that adds to X (two pointers).</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Binary search is only for finding a number in a sorted array." The bigger idea is: <strong>any yes/no test that flips exactly once</strong> over an ordered range can be binary searched. The range can be array positions, version numbers, speeds or capacities.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Each function below is real code you can paste into a console. Every one uses the safe middle, <code>low + Math.floor((high - low) / 2)</code>, explained in <a href="#/topic/dsa-binary-search#mental-model">Mental Model</a>. After each block, a short walkthrough says what the important lines do.</p>

<h3>Lower bound (smallest index with arr[i] ≥ target)</h3>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length; // half-open [low, high): high is one past the end
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid; // mid could be the answer: keep it as the edge
    } else {
      low = mid + 1; // mid is too small, and so is everything left of it
    }
  }
  return low; // arr.length if no element is &gt;= target
}
console.log(lowerBound([2, 4, 4, 4, 7, 9], 4)); // 1
console.log(lowerBound([2, 4, 4, 4, 7, 9], 5)); // 4
console.log(lowerBound([2, 4, 4, 4, 7, 9], 10)); // 6
console.log(lowerBound([], 3)); // 0</code></pre>
<ul>
  <li><code>high = arr.length</code>: the answer can be "after everything" (insert at the end), so that position must be possible.</li>
  <li><code>arr[mid]</code> is always safe to read: inside the loop <code>mid &lt; high &lt;= arr.length</code>.</li>
  <li>The answer is also the <strong>insert position</strong>: put the target there and the list stays sorted.</li>
</ul>
<p><strong>Cost:</strong> time O(log n), space O(1).</p>

<h3>Upper bound (smallest index with arr[i] &gt; target)</h3>
<pre><code class="language-js">function upperBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt; target) {
      high = mid; // the ONLY change from lowerBound: &gt; instead of &gt;=
    } else {
      low = mid + 1;
    }
  }
  return low; // one past the last copy of target
}
console.log(upperBound([2, 4, 4, 4, 7, 9], 4)); // 4
console.log(upperBound([2, 4, 4, 4, 7, 9], 1)); // 0
console.log(upperBound([2, 4, 4, 4, 7, 9], 9)); // 6</code></pre>
<p>Only the test changes. Equal values now count as "too small", so the search walks past every copy of the target. The last copy is at <code>upperBound - 1</code>. And <code>upperBound - lowerBound</code> is how many copies there are (4 − 1 = 3 fours). <strong>Cost:</strong> O(log n) time, O(1) space.</p>

<h3>Exact match (returns index or -1)</h3>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function search(arr, target) {
  const index = lowerBound(arr, target);
  // index may be arr.length (past the end), so check it is inside first
  if (index &lt; arr.length &amp;&amp; arr[index] === target) {
    return index;
  }
  return -1;
}
console.log(search([2, 4, 4, 4, 7, 9], 7)); // 4
console.log(search([2, 4, 4, 4, 7, 9], 4)); // 1  (always the FIRST copy)
console.log(search([2, 4, 4, 4, 7, 9], 5)); // -1</code></pre>
<p>Lower bound already lands on the first copy of the target, if there is one. The two checks after it turn "where would it go?" into "is it there?". A bonus over the early-return loop: with duplicates you always get the first copy, not a random one.</p>
<p>The classic closed-range version, for comparison. It returns as soon as it sees the target:</p>
<pre><code class="language-js">function searchClosed(arr, target) {
  let low = 0;
  let high = arr.length - 1; // closed [low, high]: high is ON the last item
  while (low &lt;= high) { // &lt;= because low === high still leaves one item to check
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
      return mid; // found: stop right away
    }
    if (arr[mid] &lt; target) {
      low = mid + 1; // mid is checked, skip it
    } else {
      high = mid - 1; // mid is checked, skip it
    }
  }
  return -1; // low passed high: nothing left
}
console.log(searchClosed([2, 4, 4, 4, 7, 9], 5)); // -1
console.log(searchClosed([2, 4, 4, 4, 7, 9], 4)); // 2  (a copy, not necessarily the first)
console.log(searchClosed([], 1)); // -1</code></pre>

<h3>Range of target (first and last occurrence)</h3>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function upperBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt; target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function searchRange(arr, target) {
  const first = lowerBound(arr, target);
  if (first === arr.length || arr[first] !== target) {
    return [-1, -1]; // the target is not in the list
  }
  const last = upperBound(arr, target) - 1; // upper bound is one PAST the last copy
  return [first, last];
}
console.log(searchRange([2, 4, 4, 4, 7, 9], 4)); // [ 1, 3 ]
console.log(searchRange([2, 4, 4, 4, 7, 9], 5)); // [ -1, -1 ]
console.log(searchRange([], 0)); // [ -1, -1 ]</code></pre>
<p>Two binary searches: O(log n) time, O(1) space. Do not find one copy and then walk left and right: if the whole list is the target, that walk is O(n).</p>

<h3>Search in rotated sorted array</h3>
<pre><code class="language-js">function searchRotated(nums, target) {
  let low = 0;
  let high = nums.length - 1; // closed range: we return as soon as we see it
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) {
      return mid;
    }
    if (nums[low] &lt;= nums[mid]) {
      // the LEFT half, low..mid, is in order
      const inLeftHalf = nums[low] &lt;= target &amp;&amp; target &lt; nums[mid];
      if (inLeftHalf) {
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    } else {
      // otherwise the RIGHT half, mid..high, is in order
      const inRightHalf = nums[mid] &lt; target &amp;&amp; target &lt;= nums[high];
      if (inRightHalf) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
  }
  return -1;
}
console.log(searchRotated([4, 5, 6, 7, 0, 1, 2], 0)); // 4
console.log(searchRotated([4, 5, 6, 7, 0, 1, 2], 3)); // -1
console.log(searchRotated([1], 1)); // 0</code></pre>
<ul>
  <li><code>nums[low] &lt;= nums[mid]</code> means no "drop" between <code>low</code> and <code>mid</code>, so that half is in order. (The <code>&lt;=</code> handles <code>low === mid</code>.)</li>
  <li>In an in-order half, "is the target inside?" is just a check against its two ends. <code>nums[mid]</code> is left out of the check because we already know it is not the target.</li>
  <li>If the target is not in the in-order half, it can only be in the other half.</li>
</ul>
<p><strong>Cost:</strong> O(log n) time, O(1) space, when all values are different. (With repeated values, see Pitfalls.)</p>

<h3>Find Minimum in Rotated Sorted Array</h3>
<pre><code class="language-js">function findMin(nums) {
  let low = 0;
  let high = nums.length - 1; // the answer is in [low, high]
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] &gt; nums[high]) {
      low = mid + 1; // a drop lies right of mid, so the minimum is right of mid
    } else {
      high = mid; // mid..high is in order: the minimum is mid or left of it
    }
  }
  return nums[low];
}
console.log(findMin([4, 5, 6, 7, 0, 1, 2])); // 0
console.log(findMin([3, 1, 2])); // 1
console.log(findMin([1, 2, 3])); // 1</code></pre>
<p>Compare <code>mid</code> with the <em>right</em> end. If <code>nums[mid] &gt; nums[high]</code>, the values go down somewhere after <code>mid</code>, and the minimum is just after that drop. Otherwise <code>mid..high</code> climbs steadily, so the minimum is at <code>mid</code> or to its left. Comparing with the left end does not work as cleanly: a list that was never rotated would fool it. <strong>Cost:</strong> O(log n) time, O(1) space.</p>

<h3>Peak Element (any peak)</h3>
<p>A <strong>peak</strong> is an item bigger than its neighbours. Pretend there is minus infinity past both ends. Neighbours are never equal in this problem.</p>
<pre><code class="language-js">function findPeakElement(nums) {
  let low = 0;
  let high = nums.length - 1;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2); // mid &lt; high, so mid + 1 exists
    if (nums[mid] &gt; nums[mid + 1]) {
      high = mid; // going downhill: a peak is at mid or to its left
    } else {
      low = mid + 1; // going uphill: a peak is to the right
    }
  }
  return low;
}
console.log(findPeakElement([1, 2, 3, 1])); // 2
console.log(findPeakElement([1, 2, 1, 3, 5, 6, 4])); // 5
console.log(findPeakElement([7])); // 0</code></pre>
<p>The list is not sorted, but each look still tells you a safe side. Walking uphill to the right, you must reach a peak: either the climb stops somewhere, or it reaches the end, and the end counts as a peak. <strong>Cost:</strong> O(log n) time, O(1) space.</p>

<h3>Square Root (integer)</h3>
<p>Return the whole-number part of √x. That is the <em>largest</em> number whose square is ≤ x, so this uses the round-up template.</p>
<pre><code class="language-js">function mySqrt(x) {
  let low = 0; // always works: 0 * 0 &lt;= x
  let high = x; // the answer is never bigger than x (for x &gt;= 0)
  while (low &lt; high) {
    // round UP so that "low = mid" always moves low forward
    const mid = low + Math.ceil((high - low) / 2);
    if (mid * mid &lt;= x) {
      low = mid; // mid works; maybe something bigger does too
    } else {
      high = mid - 1; // mid is too big
    }
  }
  return low;
}
console.log(mySqrt(8)); // 2
console.log(mySqrt(16)); // 4
console.log(mySqrt(0)); // 0
console.log(mySqrt(2147483647)); // 46340</code></pre>
<p>Note the last test: x = 2^31 − 1. With the common shortcut <code>(low + high + 1) &gt;&gt; 1</code>, the first middle is 2^31, which <code>&gt;&gt;</code> wraps to a negative number, and the function returns 0. The <code>Math.ceil</code> version gets 46340. (For very big <code>mid</code>, <code>mid * mid</code> goes past 2^53 and is rounded, but it is then far bigger than <code>x</code>, so the comparison is still right.) <strong>Cost:</strong> O(log x) time, O(1) space.</p>

<h3>Search in 2D Matrix (sorted rows + sorted cols)</h3>
<p>A <a href="#/topic/dsa-words#w-matrix">matrix</a> is a grid: an array of rows, each row an array. There are two different problems with this name.</p>
<p><strong>Variant 1:</strong> each row is sorted, and each row starts after the previous row ends. Read row by row, it is one long sorted list. So binary search positions 0 to rows × cols − 1, and turn each position into a row and column.</p>
<pre><code class="language-js">function searchMatrix(grid, target) {
  if (grid.length === 0) {
    return false;
  }
  const rowCount = grid.length;
  const colCount = grid[0].length;
  let low = 0;
  let high = rowCount * colCount; // half-open over the "flattened" positions
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    const row = Math.floor(mid / colCount); // which row this position is in
    const col = mid % colCount; // and how far along that row
    const value = grid[row][col];
    if (value === target) {
      return true;
    }
    if (value &lt; target) {
      low = mid + 1;
    } else {
      high = mid;
    }
  }
  return false;
}
const grid = [[1, 3, 5, 7], [10, 11, 16, 20], [23, 30, 34, 60]];
console.log(searchMatrix(grid, 3)); // true
console.log(searchMatrix(grid, 13)); // false</code></pre>
<p><strong>Cost:</strong> O(log(rows × cols)) time, O(1) space.</p>
<p><strong>Variant 2:</strong> each row is sorted left to right and each column top to bottom, but rows can overlap. Not one long list, so use the "staircase" walk instead (not a pure binary search). Start at the top-right corner. Everything left of it is smaller; everything below it is bigger. So each look rules out a whole row or a whole column.</p>
<pre><code class="language-js">function searchMatrix2(grid, target) {
  if (grid.length === 0) {
    return false;
  }
  let row = 0;
  let col = grid[0].length - 1; // start at the top-right corner
  while (row &lt; grid.length &amp;&amp; col &gt;= 0) {
    const value = grid[row][col];
    if (value === target) {
      return true;
    }
    if (value &gt; target) {
      col = col - 1; // this whole column below is even bigger: drop it
    } else {
      row = row + 1; // this whole row to the left is even smaller: drop it
    }
  }
  return false;
}
const grid = [[1, 4, 7, 11], [2, 5, 8, 12], [3, 6, 9, 16], [10, 13, 14, 17]];
console.log(searchMatrix2(grid, 5)); // true
console.log(searchMatrix2(grid, 15)); // false</code></pre>
<p><strong>Cost:</strong> O(rows + cols) time, because each step drops a row or a column. O(1) space.</p>

<h3>Capacity to Ship within D Days</h3>
<p>Packages with weights <code>[1, 2, 3, …, 10]</code> must ship <em>in this order</em> within 5 days. Each day the ship carries packages until the next one would go over its capacity. What is the smallest capacity that works? (Answer: 15.)</p>
<pre><code class="language-js">function shipWithinDays(weights, days) {
  // can a ship of this capacity deliver everything within "days" days?
  function canShip(capacity) {
    let daysUsed = 1;
    let loadToday = 0;
    for (const weight of weights) {
      if (loadToday + weight &gt; capacity) {
        daysUsed = daysUsed + 1; // this package waits for tomorrow's ship
        loadToday = 0;
      }
      loadToday = loadToday + weight;
    }
    return daysUsed &lt;= days;
  }
  let heaviest = 0;
  let total = 0;
  for (const weight of weights) {
    heaviest = Math.max(heaviest, weight);
    total = total + weight;
  }
  let low = heaviest; // smaller than this, the heaviest package never fits
  let high = total; // one day carrying everything always works
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canShip(mid)) {
      high = mid; // works: try smaller
    } else {
      low = mid + 1; // too small: go bigger
    }
  }
  return low;
}
console.log(shipWithinDays([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)); // 15
console.log(shipWithinDays([3, 2, 2, 4, 1, 4], 3)); // 6</code></pre>
<ul>
  <li><strong>Why it can be binary searched:</strong> if capacity c works, any bigger capacity also works. So "does it work?" goes no, no, yes, yes.</li>
  <li><code>canShip</code> loads <a href="#/topic/dsa-words#w-greedy">greedily</a> (always take the best-looking step right now): keep adding packages to today's ship until the next would overflow. Filling each day as much as possible never needs more days.</li>
  <li>The heaviest package and the total come from a plain loop. (<code>Math.max(...weights)</code> also works for normal sizes, but passing a huge array as arguments throws a RangeError; in Node that starts somewhere between 100,000 and 200,000 items.)</li>
</ul>
<p><strong>Cost:</strong> O(n log S) time, where S = total − heaviest (the range searched) and each check is O(n). O(1) space.</p>

<h3>Koko Eating Bananas (min speed)</h3>
<pre><code class="language-js">function minEatingSpeed(piles, hoursAllowed) {
  // total hours to finish every pile at this speed
  function hoursNeeded(speed) {
    let total = 0;
    for (const pile of piles) {
      total = total + Math.ceil(pile / speed); // a part-hour still uses the whole hour
    }
    return total;
  }
  let biggestPile = 0;
  for (const pile of piles) {
    biggestPile = Math.max(biggestPile, pile);
  }
  let low = 1; // the slowest possible speed
  let high = biggestPile; // one hour per pile: always enough (given hours &gt;= piles)
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (hoursNeeded(mid) &lt;= hoursAllowed) {
      high = mid; // fast enough: try slower
    } else {
      low = mid + 1; // too slow
    }
  }
  return low;
}
console.log(minEatingSpeed([3, 6, 7, 11], 8)); // 4
console.log(minEatingSpeed([30, 11, 23, 4, 20], 5)); // 30</code></pre>
<p>This is the trace from Mental Model. A faster speed never needs more hours, so the test flips once. <strong>Cost:</strong> O(n log M) time, where M is the biggest pile. O(1) space.</p>

<h3>Median of Two Sorted Arrays</h3>
<p>The <strong>median</strong> is the middle value once everything is sorted (or the average of the two middle values, if the count is even). The task: find it for two sorted arrays in O(log(min(m, n))), without merging them (merging is O(m + n)).</p>
<p><strong>The idea:</strong> cut both arrays into a left part and a right part so that (1) the two left parts together hold half of all the items, and (2) every left item is ≤ every right item. Then the median sits at the cut. Pick where to cut the shorter array with binary search; the cut in the longer one then follows (the left parts must add up to half).</p>
<pre><code class="language-js">function findMedianSortedArrays(first, second) {
  let shorter = first;
  let longer = second;
  if (first.length &gt; second.length) {
    shorter = second; // binary search the shorter array: fewer cut points
    longer = first;
  }
  const shortLength = shorter.length;
  const longLength = longer.length;
  const total = shortLength + longLength;
  if (total === 0) {
    return null; // two empty arrays have no median
  }
  const leftSize = Math.floor((total + 1) / 2); // how many items go in the left part
  let low = 0;
  let high = shortLength; // cut can be anywhere from 0 to shortLength items
  while (low &lt;= high) {
    const cutShort = low + Math.floor((high - low) / 2); // items taken from shorter
    const cutLong = leftSize - cutShort; // the rest come from longer
    // -Infinity / Infinity stand in for "nothing on this side"
    const shortLeft = cutShort === 0 ? -Infinity : shorter[cutShort - 1];
    const shortRight = cutShort === shortLength ? Infinity : shorter[cutShort];
    const longLeft = cutLong === 0 ? -Infinity : longer[cutLong - 1];
    const longRight = cutLong === longLength ? Infinity : longer[cutLong];
    if (shortLeft &lt;= longRight &amp;&amp; longLeft &lt;= shortRight) {
      // a good cut: every left item &lt;= every right item
      const leftMax = Math.max(shortLeft, longLeft);
      if (total % 2 === 1) {
        return leftMax; // odd count: the left part holds the middle item
      }
      const rightMin = Math.min(shortRight, longRight);
      return (leftMax + rightMin) / 2;
    }
    if (shortLeft &gt; longRight) {
      high = cutShort - 1; // took too many from shorter
    } else {
      low = cutShort + 1; // took too few from shorter
    }
  }
  return null; // only reached if an input was not sorted
}
console.log(findMedianSortedArrays([1, 3], [2])); // 2
console.log(findMedianSortedArrays([1, 2], [3, 4])); // 2.5
console.log(findMedianSortedArrays([], [5])); // 5</code></pre>
<ul>
  <li><code>-Infinity</code> and <code>Infinity</code> are <a href="#/topic/dsa-words#w-sentinel">sentinels</a>: stand-in values that mean "nothing here", so a cut at the very edge needs no special case.</li>
  <li>If the shorter array gave too much to the left (<code>shortLeft &gt; longRight</code>), move its cut left. Otherwise move it right. That is a yes/no test that flips once as the cut moves.</li>
  <li>Two empty arrays have no median, so the function returns <code>null</code> for them. Without that check, the maths would give <code>NaN</code> (−Infinity + Infinity).</li>
</ul>
<p><strong>Cost:</strong> O(log(min(m, n))) time, O(1) space.</p>

<h3>Find First Bad Version</h3>
<p>Versions 1 to n of an app. From some version on, every version is bad (no, no, no, yes, yes). You have a function <code>isBadVersion(v)</code>. Find the first bad version with as few calls as possible.</p>
<pre><code class="language-js">// LeetCode hands you isBadVersion and wants a function of n back
function makeFirstBadVersion(isBadVersion) {
  return function firstBadVersion(n) {
    let low = 1; // the first version that could be the answer
    let high = n; // version n is known to be bad, so the answer is in [low, high]
    while (low &lt; high) {
      const mid = low + Math.floor((high - low) / 2);
      if (isBadVersion(mid)) {
        high = mid; // bad: the first bad one is mid or earlier
      } else {
        low = mid + 1; // good: the first bad one is later
      }
    }
    return low;
  };
}
const firstBadVersion = makeFirstBadVersion(function (version) {
  return version &gt;= 4; // in this test, versions 4 and up are bad
});
console.log(firstBadVersion(5)); // 4
console.log(firstBadVersion(4)); // 4</code></pre>
<p>Plain lower bound, where the yes/no test is a function call instead of a comparison. n can be up to 2^31 − 1 here, which is exactly where <code>(low + high) &gt;&gt; 1</code> would break. <strong>Cost:</strong> O(log n) calls, O(1) space.</p>

<h3>Exponential search (unbounded)</h3>
<p>A sorted list whose length you do not know (LeetCode's "ArrayReader": <code>reader.get(i)</code> returns a huge value past the end). First find a range that holds the target by doubling: check positions 1, 2, 4, 8, … until the value is ≥ target. Then binary search inside the last doubling.</p>
<pre><code class="language-js">function exponentialSearch(reader, target) {
  // 1) double "bound" until reader.get(bound) is &gt;= target (or past the end)
  let bound = 1;
  let valueAtBound = reader.get(bound);
  while (valueAtBound &lt; target) {
    bound = bound * 2;
    valueAtBound = reader.get(bound);
  }
  // 2) lower bound inside [bound / 2, bound): everything before bound / 2 is too small
  let low = Math.floor(bound / 2);
  let high = bound;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (reader.get(mid) &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  if (reader.get(low) === target) {
    return low;
  }
  return -1;
}
// a test reader over a hidden sorted list; past the end it returns Infinity
const hidden = [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21];
const reader = {
  get(index) {
    if (index &lt; hidden.length) {
      return hidden[index];
    }
    return Infinity;
  }
};
console.log(exponentialSearch(reader, 13)); // 6
console.log(exponentialSearch(reader, 4)); // -1
console.log(exponentialSearch(reader, 1)); // 0</code></pre>
<p>If the target sits at position p, the doubling takes about log₂ p steps and the binary search about log₂ p more. <strong>Cost:</strong> O(log p) time, O(1) space. (Some versions also check <code>reader.get(bound) !== Infinity</code> in the doubling loop. That check is not needed: <code>Infinity &lt; target</code> is already false, so the loop stops past the end anyway.)</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea, a short trace (answer column first), code you can paste into a console, and its cost in words.</p>

<h3 id="ex-1">Example 1: Find Position to Insert (lower_bound applied)</h3>
<p><strong>The problem:</strong> A sorted list of ticket prices, <code>[1, 3, 5, 6]</code>. A new price arrives. At what index should it go so the list stays sorted? If the price is already there, return its index. ("Search Insert Position".)</p>
<p><strong>The idea:</strong> This is exactly the lower bound: the first index whose price is ≥ the new one.</p>
<div class="diagram"><pre>prices = [1, 3, 5, 6]     new price 2
index:    0  1  2  3

best  step   mid  prices[mid]  &gt;= 2?  move       low  high
none  start  -    -            -      -          0    4
2     1      2    5            yes    high = 2   0    2
1     2      1    3            yes    high = 1   0    1
1     3      0    1            no     low = 1    1    1
Answer: 1  (the list becomes [1, 2, 3, 5, 6])</pre></div>
<pre><code class="language-js">function searchInsert(prices, newPrice) {
  let low = 0;
  let high = prices.length; // inserting at the very end is allowed
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (prices[mid] &gt;= newPrice) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(searchInsert([1, 3, 5, 6], 2)); // 1
console.log(searchInsert([1, 3, 5, 6], 5)); // 2
console.log(searchInsert([1, 3, 5, 6], 7)); // 4
console.log(searchInsert([], 7)); // 0</code></pre>
<p><strong>Cost:</strong> time O(log n), space O(1).</p>

<h3 id="ex-2">Example 2: Search Range (first and last)</h3>
<p><strong>The problem:</strong> A sorted list of exam marks, <code>[5, 7, 7, 8, 8, 10]</code>. Where is the first 8 and the last 8? If there is none, return <code>[-1, -1]</code>. Must be O(log n).</p>
<p><strong>The idea:</strong> First copy = lower bound (first index ≥ 8). Last copy = upper bound (first index &gt; 8) minus 1.</p>
<div class="diagram"><pre>marks = [5, 7, 7, 8, 8, 10]      target 8
index:   0  1  2  3  4  5

Lower bound (&gt;= 8):
best  mid  marks[mid]  &gt;= 8?  move       low  high
none  -    -           -      -          0    6
3     3    8           yes    high = 3   0    3
3     1    7           no     low = 2    2    3
3     2    7           no     low = 3    3    3    first = 3

Upper bound (&gt; 8):
best  mid  marks[mid]  &gt; 8?   move       low  high
none  -    -           -      -          0    6
none  3    8           no     low = 4    4    6
5     5    10          yes    high = 5   4    5
5     4    8           no     low = 5    5    5    last = 5 - 1 = 4
Answer: [3, 4]</pre></div>
<pre><code class="language-js">function searchRange(marks, target) {
  // first index where the test passes; the test decides lower vs upper bound
  function firstPassing(passes) {
    let low = 0;
    let high = marks.length;
    while (low &lt; high) {
      const mid = low + Math.floor((high - low) / 2);
      if (passes(marks[mid])) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    return low;
  }
  const first = firstPassing(function (mark) {
    return mark &gt;= target; // lower bound
  });
  if (first === marks.length || marks[first] !== target) {
    return [-1, -1]; // the target is not there
  }
  const afterLast = firstPassing(function (mark) {
    return mark &gt; target; // upper bound
  });
  return [first, afterLast - 1];
}
console.log(searchRange([5, 7, 7, 8, 8, 10], 8)); // [ 3, 4 ]
console.log(searchRange([5, 7, 7, 8, 8, 10], 6)); // [ -1, -1 ]
console.log(searchRange([], 0)); // [ -1, -1 ]</code></pre>
<p><strong>Cost:</strong> time O(log n) (two searches), space O(1).</p>

<h3 id="ex-3">Example 3: H-Index II (binary search on the answer)</h3>
<p><strong>The problem:</strong> A researcher's papers, with citation counts sorted low to high: <code>[0, 1, 3, 5, 6]</code>. Their <strong>h-index</strong> is the biggest h such that h papers each have at least h citations. Here: 3 papers (3, 5, 6) have at least 3 citations, but there are not 4 papers with at least 4. So h = 3.</p>
<p><strong>The idea:</strong> If you start counting from index i, there are <code>n - i</code> papers from i to the end, and all of them have at least <code>citations[i]</code> citations (sorted). So index i "works" if <code>citations[i] &gt;= n - i</code>. As i grows, the left side grows and the right side shrinks, so the test flips once from no to yes. Find the first index that works; the answer is <code>n - i</code>.</p>
<div class="diagram"><pre>citations = [0, 1, 3, 5, 6]      n = 5
index:       0  1  2  3  4

best  mid  citations[mid]  n - mid  c &gt;= n - mid?  move       low high
none  -    -               -        -              -          0   5
2     2    3               3        yes            high = 2   0   2
2     1    1               4        no             low = 2    2   2
first working index = 2.  Answer: h = n - 2 = 3</pre></div>
<pre><code class="language-js">function hIndex(citations) {
  // citations are sorted from low to high
  const paperCount = citations.length;
  let low = 0;
  let high = paperCount;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    const papersFromMid = paperCount - mid; // papers at index mid or later
    if (citations[mid] &gt;= papersFromMid) {
      high = mid; // works: an earlier index might work too
    } else {
      low = mid + 1;
    }
  }
  return paperCount - low; // if nothing works, low = paperCount and h = 0
}
console.log(hIndex([0, 1, 3, 5, 6])); // 3
console.log(hIndex([1, 2, 100])); // 2
console.log(hIndex([0])); // 0</code></pre>
<p><strong>Cost:</strong> time O(log n), space O(1).</p>

<h3 id="ex-4">Example 4: Split Array Largest Sum</h3>
<p><strong>The problem:</strong> A podcast has episode lengths <code>[7, 2, 5, 10, 8]</code> minutes, in order. Split them into k = 2 <a href="#/topic/dsa-words#w-contiguous">contiguous</a> groups (episodes side by side, order kept). Make the longest group as short as possible. Answer: 18 (<code>[7, 2, 5]</code> = 14 and <code>[10, 8]</code> = 18).</p>
<p><strong>The idea:</strong> Binary search the answer, "the biggest group allowed". Test: "if no group may be bigger than <code>limit</code>, do k groups or fewer suffice?" Fill each group <a href="#/topic/dsa-words#w-greedy">greedily</a> (as full as it can go before starting the next). A bigger limit never needs more groups, so the test flips once. The answer is between the longest single episode (10) and the total (32). This is "minimise the maximum".</p>
<div class="diagram"><pre>nums = [7, 2, 5, 10, 8]   k = 2   answer is in [10, 32]

best  mid  groups when no group may pass mid   count  ok?  low  high
32    -    -                                   -      -    10   32
21    21   [7 2 5] [10 8]                      2      yes  10   21
21    15   [7 2 5] [10] [8]                    3      no   16   21
18    18   [7 2 5] [10 8]                      2      yes  16   18
18    17   [7 2 5] [10] [8]                    3      no   18   18
Answer: 18</pre></div>
<pre><code class="language-js">function splitArray(nums, k) {
  // with no group allowed over maxSum, can we use k groups or fewer?
  function canSplit(maxSum) {
    let groups = 1;
    let currentSum = 0;
    for (const num of nums) {
      if (currentSum + num &gt; maxSum) {
        groups = groups + 1; // start a new group with this number
        currentSum = 0;
      }
      currentSum = currentSum + num;
    }
    return groups &lt;= k;
  }
  let biggest = 0;
  let total = 0;
  for (const num of nums) {
    biggest = Math.max(biggest, num);
    total = total + num;
  }
  let low = biggest; // a group must at least hold the biggest number
  let high = total; // one group holding everything always works
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canSplit(mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(splitArray([7, 2, 5, 10, 8], 2)); // 18
console.log(splitArray([1, 2, 3, 4, 5], 2)); // 9
console.log(splitArray([1, 4, 4], 3)); // 4</code></pre>
<p><strong>Cost:</strong> time O(n log S), where S = total − biggest is the range searched and each test is one O(n) pass. Space O(1).</p>

<h3 id="ex-5">Example 5: Find Kth Smallest in Sorted Matrix</h3>
<p><strong>The problem:</strong> An n × n grid where every row and every column is sorted. Find the k-th smallest value. Grid <code>[[1, 5, 9], [10, 11, 13], [12, 13, 15]]</code>, k = 8 → 13 (sorted: 1, 5, 9, 10, 11, 12, 13, 13, 15; the 8th is 13).</p>
<p><strong>The idea:</strong> Binary search the <em>value</em>, from the smallest (top-left) to the biggest (bottom-right). Test: "are at least k values ≤ v?" A bigger v never has fewer values below it, so the test flips once. The first v that passes is the answer. It is always a real value in the grid, because the count only goes up when v reaches a grid value. To count values ≤ v, use the staircase walk from <a href="#/topic/dsa-binary-search#mechanics">Mechanics</a>: one O(n) pass.</p>
<div class="diagram"><pre>grid = [ 1,  5,  9]
       [10, 11, 13]      k = 8,  values range over [1, 15]
       [12, 13, 15]

best  mid  values &lt;= mid           count  &gt;= 8?  low  high
15    -    -                       -      -      1    15
15    8    1 5                     2      no     9    15
15    12   1 5 9 10 11 12          6      no     13   15
14    14   1 5 9 10 11 13 12 13    8      yes    13   14
13    13   1 5 9 10 11 13 12 13    8      yes    13   13
Answer: 13</pre></div>
<pre><code class="language-js">function kthSmallest(grid, k) {
  const size = grid.length;
  // how many values in the grid are &lt;= target? (staircase walk, O(n))
  function countAtMost(target) {
    let count = 0;
    let col = size - 1; // start at the right end of the top row
    for (let row = 0; row &lt; size; row++) {
      while (col &gt;= 0 &amp;&amp; grid[row][col] &gt; target) {
        col = col - 1; // too big: step left (rows below are bigger still)
      }
      count = count + (col + 1); // grid[row][0..col] are all &lt;= target
    }
    return count;
  }
  let low = grid[0][0]; // the smallest value
  let high = grid[size - 1][size - 1]; // the biggest value
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2); // also right for negative values
    if (countAtMost(mid) &gt;= k) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(kthSmallest([[1, 5, 9], [10, 11, 13], [12, 13, 15]], 8)); // 13
console.log(kthSmallest([[-5, -4], [-3, -1]], 2)); // -4</code></pre>
<p><strong>Cost:</strong> time O(n log R), where R = biggest − smallest value: about log R tests, each O(n) (the column pointer only moves left, n steps at most, plus n rows). Space O(1).</p>

<h3 id="ex-6">Example 6: Successful Pairs of Spells (bs in sorted potions)</h3>
<p><strong>The problem:</strong> Each spell has a strength, each potion has a strength. A pair succeeds if spell × potion ≥ <code>success</code>. For each spell, how many potions succeed? Spells <code>[5, 1, 3]</code>, potions <code>[1, 2, 3, 4, 5]</code>, success 7 → <code>[4, 0, 3]</code>.</p>
<p><strong>The idea:</strong> Sort the potions once. For a spell s, a potion works if it is at least <code>Math.ceil(success / s)</code>. Lower bound finds the first such potion, and every potion after it works too.</p>
<div class="diagram"><pre>potions (sorted) = [1, 2, 3, 4, 5]      success 7
index:              0  1  2  3  4

count  spell  smallest potion needed  first index (lower bound)
4      5      ceil(7 / 5) = 2         1      5 - 1 = 4 potions
0      1      ceil(7 / 1) = 7         5      5 - 5 = 0 potions
3      3      ceil(7 / 3) = 3         2      5 - 2 = 3 potions
Answer: [4, 0, 3]</pre></div>
<pre><code class="language-js">function successfulPairs(spells, potions, success) {
  potions.sort(function (a, b) {
    return a - b; // sort numbers low to high (this changes the caller's array)
  });
  const counts = [];
  for (const spell of spells) {
    const minPotion = Math.ceil(success / spell); // smallest potion that is enough
    let low = 0;
    let high = potions.length;
    while (low &lt; high) {
      const mid = low + Math.floor((high - low) / 2);
      if (potions[mid] &gt;= minPotion) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    counts.push(potions.length - low); // every potion from low onwards works
  }
  return counts;
}
console.log(successfulPairs([5, 1, 3], [1, 2, 3, 4, 5], 7)); // [ 4, 0, 3 ]
console.log(successfulPairs([3, 1, 2], [8, 5, 8], 16)); // [ 2, 0, 2 ]</code></pre>
<p><strong>Cost:</strong> time O(m log m + n log m) for m potions and n spells: one sort, then one binary search per spell. Space: O(n) for the output, plus whatever the sort uses internally (V8's sort can use up to O(m) temporary memory).</p>

<h3 id="ex-7">Example 7: Aggressive Cows (place K cows max-distance apart)</h3>
<p><strong>The problem:</strong> Stalls at positions <code>[1, 2, 8, 4, 9]</code> along a road. Put 3 cows in stalls so that the <em>closest</em> two cows are as far apart as possible. Answer: 3 (stalls 1, 4, 8: gaps 3 and 4).</p>
<p><strong>The idea:</strong> Binary search the answer, "the smallest gap allowed". Test: "can 3 cows be placed with every gap at least d?" Place <a href="#/topic/dsa-words#w-greedy">greedily</a> from the left (each cow in the first stall far enough away). A bigger d is harder, so the test goes yes, yes, no, no. We want the <strong>largest</strong> d that works: that is the round-up template (<code>low = mid</code>, <code>high = mid - 1</code>). This is "maximise the minimum".</p>
<div class="diagram"><pre>sorted stalls = [1, 2, 4, 8, 9]   cows 3   gap range [1, 8]
mid rounds UP: mid = low + Math.ceil((high - low) / 2)

best  mid  cows placed (gap at least mid)  count  ok?  low  high
1     -    -                               -      -    1    8
1     5    1, 8                            2      no   1    4
3     3    1, 4, 8                         3      yes  3    4
3     4    1, 8                            2      no   3    3
Answer: 3</pre></div>
<pre><code class="language-js">function aggressiveCows(stalls, cowCount) {
  stalls.sort(function (a, b) {
    return a - b; // positions low to high (changes the caller's array)
  });
  // can every cow be at least "gap" away from the previous one?
  function canPlace(gap) {
    let placed = 1; // the first cow goes in the first stall
    let lastPosition = stalls[0];
    for (let i = 1; i &lt; stalls.length; i++) {
      if (stalls[i] - lastPosition &gt;= gap) {
        placed = placed + 1;
        lastPosition = stalls[i];
        if (placed === cowCount) {
          return true; // all cows placed: no need to look further
        }
      }
    }
    return placed &gt;= cowCount;
  }
  let low = 1; // the smallest useful gap
  let high = stalls[stalls.length - 1] - stalls[0]; // the widest gap possible
  while (low &lt; high) {
    const mid = low + Math.ceil((high - low) / 2); // round UP: we write low = mid
    if (canPlace(mid)) {
      low = mid; // works: maybe a bigger gap works too
    } else {
      high = mid - 1; // too big
    }
  }
  return low;
}
console.log(aggressiveCows([1, 2, 8, 4, 9], 3)); // 3
console.log(aggressiveCows([0, 3, 4, 7, 10, 9], 4)); // 3</code></pre>
<p>The code assumes at least 2 cows and at least as many stalls as cows (the usual problem limits). <strong>Cost:</strong> time O(n log n) for the sort plus O(n log D) for the search, where D is the distance between the end stalls. Space: O(1) besides the sort's own memory.</p>

<h3 id="ex-8">Example 8: Time Based Key-Value Store</h3>
<p><strong>The problem:</strong> Build a store that remembers every value a key ever had, with a timestamp. <code>set(key, value, time)</code> saves it. <code>get(key, time)</code> returns the value saved at the latest time ≤ <code>time</code>, or <code>""</code> if none. Timestamps for <code>set</code> always increase. Think of a document's version history: "what did it say at 3 o'clock?"</p>
<p><strong>The idea:</strong> For each key, keep a list of <code>[time, value]</code> pairs in a <a href="#/topic/dsa-words#w-hash-map">hash map</a> (a JS <code>Map</code>). New times always arrive in order, so pushing keeps the list sorted. For <code>get</code>, find the upper bound (first time &gt; the asked time); the entry just before it is the answer.</p>
<div class="diagram"><pre>"doc" history: [[1, "draft"], [4, "final"]]      get("doc", 3)
index:            0             1

best   mid  time at mid  &gt; 3?  move       low  high
none   -    -            -     -          0    2
1      1    4            yes   high = 1   0    1
1      0    1            no    low = 1    1    1
upper bound = 1, so use entry 0.   Answer: "draft"</pre></div>
<pre><code class="language-js">class TimeMap {
  constructor() {
    this.history = new Map(); // key -&gt; list of [time, value], times increasing
  }
  set(key, value, time) {
    if (!this.history.has(key)) {
      this.history.set(key, []);
    }
    const entries = this.history.get(key); // read the list into a variable first
    entries.push([time, value]);
  }
  get(key, time) {
    if (!this.history.has(key)) {
      return ""; // never saved
    }
    const entries = this.history.get(key);
    // upper bound: the first entry whose time is AFTER the asked time
    let low = 0;
    let high = entries.length;
    while (low &lt; high) {
      const mid = low + Math.floor((high - low) / 2);
      if (entries[mid][0] &gt; time) {
        high = mid;
      } else {
        low = mid + 1;
      }
    }
    if (low === 0) {
      return ""; // every entry is after the asked time
    }
    return entries[low - 1][1]; // the latest entry at or before the asked time
  }
}
const store = new TimeMap();
store.set("doc", "draft", 1);
store.set("doc", "final", 4);
console.log(store.get("doc", 3)); // draft
console.log(store.get("doc", 4)); // final
console.log(store.get("doc", 0)); // (an empty line: no value yet)
console.log(store.get("other", 5)); // (an empty line: unknown key)</code></pre>
<p><strong>Cost:</strong> <code>set</code> is O(1) <a href="#/topic/dsa-words#w-amortized">amortized</a> (an array push is cheap on average; now and then the array grows its storage). <code>get</code> is O(log m) for m entries under that key. Space O(total number of <code>set</code> calls).</p>

<h3 id="ex-9">Example 9: Find K Closest Elements</h3>
<p><strong>The problem:</strong> A sorted list <code>[1, 3, 5, 7, 9, 11]</code>, k = 3, x = 8. Return the 3 values closest to 8, in sorted order. On a tie, the smaller value wins. Answer: <code>[5, 7, 9]</code> (distances 3, 1, 1; 11 is also 3 away, but 5 is smaller).</p>
<p><strong>The idea:</strong> The answer is k items side by side. Binary search <em>where that block starts</em>: from 0 to <code>n - k</code>. For a start <code>mid</code>, compare the item at the block's left end, <code>arr[mid]</code>, with the item just past its right end, <code>arr[mid + k]</code>. If <code>arr[mid + k]</code> is closer to x, the block should move right. Otherwise it should start at <code>mid</code> or further left.</p>
<div class="diagram"><pre>arr = [1, 3, 5, 7, 9, 11]   k = 3   x = 8   start is in [0, 3]
index: 0  1  2  3  4  5

best  mid  x - arr[mid]  arr[mid+k] - x  move right?  low  high
3     -    -             -               -            0    3
3     1    8 - 3 = 5     9 - 8 = 1       yes (5 &gt; 1)  2    3
2     2    8 - 5 = 3     11 - 8 = 3      no (tie)     2    2
Block starts at 2.   Answer: [5, 7, 9]</pre></div>
<pre><code class="language-js">function findClosestElements(arr, k, x) {
  let low = 0;
  let high = arr.length - k; // the last possible start of a k-long block
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    const leftGap = x - arr[mid]; // NOT Math.abs: the sign says which side of x it is on
    const rightGap = arr[mid + k] - x;
    if (leftGap &gt; rightGap) {
      low = mid + 1; // the item past the right end is closer: slide right
    } else {
      high = mid; // the block at mid is at least as good: stay or go left
    }
  }
  return arr.slice(low, low + k);
}
console.log(findClosestElements([1, 3, 5, 7, 9, 11], 3, 8)); // [ 5, 7, 9 ]
console.log(findClosestElements([1, 2, 3, 4, 5], 4, 3)); // [ 1, 2, 3, 4 ]
console.log(findClosestElements([1, 2, 3, 4, 5], 4, -1)); // [ 1, 2, 3, 4 ]
console.log(findClosestElements([1, 1, 2, 2, 2, 2, 2, 3, 3], 3, 3)); // [ 2, 3, 3 ]</code></pre>
<p>Why no <code>Math.abs</code>? When <code>arr[mid]</code> and <code>arr[mid + k]</code> are on the <em>same side</em> of x, their distances can tie even though moving right is better. Example: <code>[1, 1, 2, 2, 2, 2, 2, 3, 3]</code>, k = 3, x = 3 should give <code>[2, 3, 3]</code>; an <code>abs</code> version returns <code>[2, 2, 2]</code>. The plain differences above get it right. <strong>Cost:</strong> time O(log(n − k) + k): the search, then copying k items. Space O(k) for the result.</p>

<h3 id="ex-10">Example 10: Allocate Books</h3>
<p><strong>The problem:</strong> Books with page counts <code>[12, 34, 67, 90]</code>, in order. Give them to 2 students. Each student gets a side-by-side run of books, at least one book each. Make the most pages any student reads as small as possible. Answer: 113 (<code>[12, 34, 67]</code> = 113 and <code>[90]</code>).</p>
<p><strong>The idea:</strong> The same shape as Split Array (Example 4): binary search "the most pages one student may read". Test: "with that limit, are the given students enough?" Range: the biggest book (90) to all pages (203).</p>
<div class="diagram"><pre>pages = [12, 34, 67, 90]   students 2   answer is in [90, 203]

best  mid  students needed (no one over mid)    count  ok?  low  high
203   -    -                                    -      -    90   203
146   146  [12 34 67] [90]                      2      yes  90   146
118   118  [12 34 67] [90]                      2      yes  90   118
118   104  [12 34] [67] [90]                    3      no   105  118
118   111  [12 34] [67] [90]                    3      no   112  118
115   115  [12 34 67] [90]                      2      yes  112  115
113   113  [12 34 67] [90]                      2      yes  112  113
113   112  [12 34] [67] [90]                    3      no   113  113
Answer: 113</pre></div>
<pre><code class="language-js">// Give books (in order) to the students so the most pages anyone reads is as small as possible.
function allocateBooks(pages, studentCount) {
  if (pages.length &lt; studentCount) {
    return -1; // not enough books for every student to get one
  }
  // with no student over maxPages, are studentCount students enough?
  function canAllocate(maxPages) {
    let students = 1;
    let pagesSoFar = 0;
    for (const bookPages of pages) {
      if (bookPages &gt; maxPages) {
        return false; // one book alone is over the limit (cannot happen once low = biggest book)
      }
      if (pagesSoFar + bookPages &gt; maxPages) {
        students = students + 1; // the next student starts with this book
        pagesSoFar = 0;
      }
      pagesSoFar = pagesSoFar + bookPages;
    }
    return students &lt;= studentCount;
  }
  let biggestBook = 0;
  let totalPages = 0;
  for (const bookPages of pages) {
    biggestBook = Math.max(biggestBook, bookPages);
    totalPages = totalPages + bookPages;
  }
  let low = biggestBook;
  let high = totalPages;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canAllocate(mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(allocateBooks([12, 34, 67, 90], 2)); // 113
console.log(allocateBooks([10, 20, 30, 40], 2)); // 60
console.log(allocateBooks([5], 2)); // -1</code></pre>
<p>Why "students needed ≤ given" is enough even though each student needs at least one book: if fewer students suffice, you can always split a run to give the spare students one book each, without anyone reading more. <strong>Cost:</strong> time O(n log S) with S = total − biggest; space O(1).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, one item, everything equal, and so on. Each item says what goes wrong, gives a tiny example, and gives the fix. The examples use <code>lowerBound</code> and <code>upperBound</code> from <a href="#/topic/dsa-binary-search#mechanics">Mechanics</a>.</p>

<h3>Empty array</h3>
<p><strong>What goes wrong:</strong> Nothing, with the half-open template: <code>low = high = 0</code>, the loop never runs, lower bound returns 0, and the exact-match check returns -1. Templates that read <code>arr[0]</code> or <code>arr[arr.length - 1]</code> before the loop (findMin, for example) return <code>undefined</code> instead.</p>
<p><strong>Tiny example:</strong> <code>lowerBound([], 3)</code> is 0; <code>search([], 3)</code> is -1.</p>
<p><strong>Fix:</strong> Use the half-open template, or add <code>if (arr.length === 0)</code> at the top of templates that read an end first. Always run the empty test.</p>

<h3>Single element</h3>
<p><strong>What goes wrong:</strong> With one item, the very first <code>mid</code> is that item. Off-by-one bugs in the update rules show up here first.</p>
<p><strong>Tiny example:</strong> For <code>[5]</code>: target 5 → found at 0; target 4 → insert at 0; target 6 → insert at 1.</p>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(lowerBound([5], 5)); // 0
console.log(lowerBound([5], 4)); // 0
console.log(lowerBound([5], 6)); // 1</code></pre>
<p><strong>Fix:</strong> Run these three checks every time.</p>

<h3>Target less than all elements</h3>
<p><strong>What goes wrong:</strong> Nothing if the code is right: every test says yes, <code>high</code> walks down to 0. Lower bound and upper bound both return 0 (insert at the front). A version that starts <code>low</code> at 1 (by mistake) can never return 0.</p>
<p><strong>Tiny example:</strong> <code>lowerBound([3, 5, 7], 1)</code> is 0; <code>upperBound([3, 5, 7], 1)</code> is 0.</p>
<p><strong>Fix:</strong> Test a target smaller than everything.</p>

<h3>Target greater than all elements</h3>
<p><strong>What goes wrong:</strong> Lower bound and upper bound both return <code>arr.length</code>, a position <em>past the end</em>. Reading <code>arr[low]</code> then gives <code>undefined</code>. In JS that does not throw; it quietly compares <code>undefined === target</code> (false), which is lucky. Other languages may read out of bounds.</p>
<p><strong>Tiny example:</strong> <code>lowerBound([3, 5, 7], 9)</code> is 3, and <code>[3, 5, 7][3]</code> is <code>undefined</code>.</p>
<p><strong>Fix:</strong> Check <code>low &lt; arr.length</code> before reading <code>arr[low]</code>.</p>

<h3>Target equals all elements</h3>
<p><strong>What goes wrong:</strong> Nothing with lower/upper bound: lower bound returns 0, upper bound returns <code>arr.length</code>, so the range is the whole array. But "find one copy, then walk left and right" turns into an O(n) walk here.</p>
<p><strong>Tiny example:</strong> In <code>[4, 4, 4, 4]</code>, the range of 4 is <code>[0, 3]</code>.</p>
<p><strong>Fix:</strong> Use two binary searches, never a walk.</p>

<h3>Duplicates</h3>
<p><strong>What goes wrong:</strong> The closed-range "return as soon as you see it" search returns <em>some</em> copy, often not the first. In <code>[2, 4, 4, 4, 7, 9]</code> it returns index 2 for target 4.</p>
<p><strong>Tiny example:</strong> "Find the first 4" with the early-return version gives 2; the right answer is 1.</p>
<p><strong>Fix:</strong> First copy = lower bound. Last copy = upper bound − 1.</p>

<h3>Infinite loop on <code>low = mid</code></h3>
<p><strong>What goes wrong:</strong> A rounded-down middle equals <code>low</code> when <code>high = low + 1</code>. Then <code>low = mid</code> changes nothing, and the loop never ends.</p>
<p><strong>Tiny example:</strong> "largest index with value ≤ 6" in <code>[1, 3, 5, 7]</code>: once <code>low = 2</code>, <code>high = 3</code>, <code>mid</code> is 2 forever.</p>
<pre><code class="language-js">// BAD: rounded-down mid with "low = mid"
function lastAtMostBad(arr, limit) {
  let low = 0;
  let high = arr.length - 1;
  let rounds = 0; // a safety counter so this demo cannot hang
  while (low &lt; high &amp;&amp; rounds &lt; 50) {
    rounds = rounds + 1;
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &lt;= limit) {
      low = mid; // no progress when mid === low
    } else {
      high = mid - 1;
    }
  }
  return rounds;
}
console.log(lastAtMostBad([1, 3, 5, 7], 6)); // 50  (stuck)

// FIX 1: round the middle UP when you write "low = mid"
function lastAtMost(arr, limit) {
  let low = 0;
  let high = arr.length - 1;
  while (low &lt; high) {
    const mid = low + Math.ceil((high - low) / 2); // mid is always &gt; low
    if (arr[mid] &lt;= limit) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low; // assumes arr[0] &lt;= limit; check that first in real code
}
console.log(lastAtMost([1, 3, 5, 7], 6)); // 2

// FIX 2: use the "low = mid + 1" template: find the first value &gt; limit, step back one
function lastAtMostViaUpper(arr, limit) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt; limit) {
      high = mid; // shrink high
    } else {
      low = mid + 1; // low always moves
    }
  }
  return low - 1; // -1 means "every value is bigger than limit"
}
console.log(lastAtMostViaUpper([1, 3, 5, 7], 6)); // 2</code></pre>
<p><strong>Fix:</strong> Either always write <code>low = mid + 1</code>, or round the middle up whenever you write <code>low = mid</code>.</p>

<h3>Floating-point convergence</h3>
<p><strong>What goes wrong:</strong> "Floating-point" numbers are decimals with limited precision. With decimals, <code>while (low &lt; high)</code> can loop forever: once <code>low</code> and <code>high</code> are neighbouring decimal values, their middle rounds to one of them, so nothing changes. An epsilon test (<code>while (high - low &gt; 1e-9)</code>) is the usual fix, but it too can loop forever when the numbers are huge: near 10^10, neighbouring decimals are about 0.000002 apart, which is more than 1e-9.</p>
<p><strong>Tiny example:</strong> Square root of 2 with <code>while (low &lt; high)</code> gets stuck at <code>low = 1.414213562373095</code>, <code>high = 1.4142135623730951</code>.</p>
<pre><code class="language-js">// Safest: a fixed number of rounds. Each round halves the range,
// so 100 rounds shrink any starting range far below what a decimal can show.
function squareRoot(value) {
  let low = 0;
  let high = Math.max(1, value); // the root of a value below 1 is below 1
  for (let round = 0; round &lt; 100; round++) {
    const mid = (low + high) / 2; // no rounding: we want decimals here
    if (mid * mid &gt;= value) {
      high = mid;
    } else {
      low = mid;
    }
  }
  return high;
}
console.log(squareRoot(2).toFixed(6)); // 1.414214
console.log(squareRoot(0.25).toFixed(6)); // 0.500000</code></pre>
<p><strong>Fix:</strong> Run a fixed number of rounds (about 100), or stop on <code>high - low &gt; epsilon</code> when you know the values stay small. Never use <code>low &lt; high</code> with decimals. Note that <code>low = mid</code> (without + 1) is correct here: decimals have no "next whole number".</p>

<h3>Integer overflow</h3>
<p><strong>What goes wrong:</strong> JS numbers are 64-bit floating-point numbers (they can hold decimals), exact for whole numbers up to 2^53. But the bit operators (<code>&gt;&gt;</code>, <code>|</code>, <code>&amp;</code>) first squeeze their input into a 32-bit signed whole number. So <code>(low + high) &gt;&gt; 1</code> goes wrong (wraps around, often to a negative number) once <code>low + high</code> reaches 2^31 = 2,147,483,648. That does not happen with array positions in practice, but it does in binary search on the answer, where <code>low</code> and <code>high</code> are values.</p>
<p><strong>Tiny example:</strong></p>
<pre><code class="language-js">const low = 1000000000; // 1 billion
const high = 2000000000; // 2 billion: low + high is 3 billion, over 2^31
console.log((low + high) &gt;&gt; 1); // -647483648  (wrapped: wrong)
console.log(low + Math.floor((high - low) / 2)); // 1500000000  (right)</code></pre>
<p><strong>Fix:</strong> Use <code>low + Math.floor((high - low) / 2)</code>. In Java/C++ the same idea, <code>low + (high - low) / 2</code>, avoids the 32-bit <code>int</code> overflow of <code>low + high</code> (Java wraps to a negative number; in C++ signed overflow is undefined behaviour).</p>

<h3>Searching for the wrong predicate direction</h3>
<p><strong>What goes wrong:</strong> "Smallest k that works" and "largest k that works" need different code. Using the "smallest" code for a "largest" question returns the wrong end.</p>
<p><strong>Tiny example:</strong> Ship packages: "smallest capacity that works" → works means go LEFT (<code>high = mid</code>). Aggressive cows: "largest gap that works" → works means go RIGHT (<code>low = mid</code>, round up).</p>
<p><strong>Fix:</strong> Before coding, say: "I want the smallest / largest value where the test is true", then pick the matching template (see "template flip" below).</p>

<h3>Off-by-one in upper bound</h3>
<p><strong>What goes wrong:</strong> Upper bound returns one <em>past</em> the last copy. Using it directly as "the last copy" is off by one.</p>
<p><strong>Tiny example:</strong> In <code>[2, 4, 4, 4, 7]</code>, upper bound of 4 is 4, which holds a 7. The last 4 is at index 3.</p>
<p><strong>Fix:</strong> Last copy = <code>upperBound(arr, target) - 1</code>, after checking the target exists.</p>

<h3>Predicate that's not monotone</h3>
<p><strong>What goes wrong:</strong> Binary search assumes the yes/no answers flip only once (no … no, yes … yes). If they go yes, no, yes, the search throws away a half that held the answer. It gives a wrong answer with no error.</p>
<p><strong>Tiny example:</strong> In unsorted <code>[1, 5, 3, 7, 2]</code>, "value ≥ 4?" goes no, yes, no, yes, no. A binary search may land on index 3 or miss index 1.</p>
<p><strong>Fix:</strong> Before searching, convince yourself "if x works, every bigger x works" (or every smaller one). If not, sort first or use a different method.</p>

<h3>Rotated array with duplicates</h3>
<p><strong>What goes wrong:</strong> With repeated values, <code>nums[low] === nums[mid] === nums[high]</code> can happen, and then you cannot tell which half is in order. Example: <code>[1, 1, 1, 3, 1]</code> and <code>[1, 3, 1, 1, 1]</code> look the same at both ends and the middle.</p>
<p><strong>Tiny example and fix:</strong> When all three are equal, drop both ends (neither is the target, since <code>nums[mid]</code> is not) and carry on. That makes the worst case O(n), e.g. for <code>[1, 1, 1, …, 1, 2, 1]</code>, but there is no way to avoid it.</p>
<pre><code class="language-js">function searchRotatedWithDuplicates(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) {
      return true;
    }
    const allThreeEqual = nums[low] === nums[mid] &amp;&amp; nums[mid] === nums[high];
    if (allThreeEqual) {
      low = low + 1; // cannot tell which half is in order:
      high = high - 1; // shrink from both ends (both equal nums[mid], not the target)
    } else if (nums[low] &lt;= nums[mid]) {
      // left half in order
      if (nums[low] &lt;= target &amp;&amp; target &lt; nums[mid]) {
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    } else {
      // right half in order
      if (nums[mid] &lt; target &amp;&amp; target &lt;= nums[high]) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
  }
  return false;
}
console.log(searchRotatedWithDuplicates([2, 5, 6, 0, 0, 1, 2], 0)); // true
console.log(searchRotatedWithDuplicates([2, 5, 6, 0, 0, 1, 2], 3)); // false
console.log(searchRotatedWithDuplicates([1, 0, 1, 1, 1], 0)); // true</code></pre>

<h3>Two-pointer disguised as binary search</h3>
<p><strong>What goes wrong:</strong> Some problems can be solved either way, and picking the slower one costs you. "K closest elements" with <a href="#/topic/dsa-words#w-two-pointers">two pointers</a> (trim the farther end until k are left) is O(n − k). The binary search in <a href="#/topic/dsa-binary-search#ex-9">Example 9</a> is O(log(n − k) + k).</p>
<p><strong>Tiny example:</strong> n = 1,000,000 and k = 5: trimming takes about 1,000,000 steps; binary search about 20 + 5.</p>
<p><strong>Fix:</strong> When k is much smaller than n, binary search the block's start.</p>

<h3>Bounds for "binary search on answer"</h3>
<p><strong>What goes wrong:</strong> If the answer is not between <code>low</code> and <code>high</code>, the search still returns something, just the wrong thing.</p>
<ul>
  <li><strong>low</strong> = the smallest value that could possibly work, e.g. the heaviest package (smaller can never carry it), or speed 1.</li>
  <li><strong>high</strong> = the trivially-large feasible answer (often sum, max possible, etc.). Plainly: a value you <em>know</em> works, e.g. the total weight (ship everything in one day), or the biggest pile.</li>
</ul>
<p><strong>Tiny example:</strong> Ship <code>[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]</code> in 5 days with <code>high = 10</code> (a guess): the answer, 15, is outside the range, and the search returns 10, which does not work.</p>
<p><strong>Fix:</strong> Pick bounds you can explain: "smaller than <code>low</code> is impossible; <code>high</code> surely works".</p>

<h3>Checking the boundary value</h3>
<p><strong>What goes wrong:</strong> The loop ends with <code>low === high</code> whether or not that value actually works. If no value in the range works, you get the edge of the range back, not "no answer".</p>
<p><strong>Tiny example:</strong> Koko with 4 piles but only 3 hours: no speed can work (she eats from one pile per hour). The search still returns the biggest pile.</p>
<pre><code class="language-js">function minEatingSpeedChecked(piles, hoursAllowed) {
  function hoursNeeded(speed) {
    let total = 0;
    for (const pile of piles) {
      total = total + Math.ceil(pile / speed);
    }
    return total;
  }
  let biggestPile = 0;
  for (const pile of piles) {
    biggestPile = Math.max(biggestPile, pile);
  }
  let low = 1;
  let high = biggestPile;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (hoursNeeded(mid) &lt;= hoursAllowed) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  if (hoursNeeded(low) &gt; hoursAllowed) {
    return -1; // even the fastest speed in range fails: no answer
  }
  return low;
}
console.log(minEatingSpeedChecked([3, 6, 7, 11], 8)); // 4
console.log(minEatingSpeedChecked([3, 6, 7, 11], 3)); // -1</code></pre>
<p><strong>Fix:</strong> When the answer might not exist, run the test once more on the result.</p>

<h3>Finding the maximum vs minimum (template flip)</h3>
<p>The template depends on what you want:</p>
<ul>
  <li><strong>"Smallest x where pred(x) is true"</strong> (pred = the yes/no test): if <code>pred(mid)</code> → <code>high = mid</code>; else → <code>low = mid + 1</code>. The middle rounds down.</li>
  <li><strong>"Largest x where pred(x) is true"</strong>: if <code>pred(mid)</code> → <code>low = mid</code>; else → <code>high = mid - 1</code>. <strong>Round the middle up</strong>: <code>low + Math.ceil((high - low) / 2)</code>.</li>
</ul>
<pre><code class="language-js">// smallest number in 1..100 whose square is at least 50
function smallestWorking() {
  let low = 1;
  let high = 100;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2); // round down
    if (mid * mid &gt;= 50) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
// largest number in 1..100 whose square is at most 50
function largestWorking() {
  let low = 1;
  let high = 100;
  while (low &lt; high) {
    const mid = low + Math.ceil((high - low) / 2); // round UP
    if (mid * mid &lt;= 50) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
}
console.log(smallestWorking()); // 8
console.log(largestWorking()); // 7</code></pre>
<p>Mixing them up gives an endless loop or the wrong end.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: Wrong loop condition</h3>
<p><strong>What goes wrong:</strong> The half-open template with <code>while (low &lt;= high)</code> keeps going when <code>low === high</code>, although nothing is left to check. Then <code>mid</code> equals <code>low</code>, and if the test passes, <code>high = mid</code> changes nothing: an endless loop. And if <code>low === high === arr.length</code>, it reads <code>arr[arr.length]</code>, past the end.</p>
<pre><code class="language-js">function lowerBoundWrongCondition(arr, target) {
  let low = 0;
  let high = arr.length;
  let rounds = 0; // safety counter for the demo
  while (low &lt;= high &amp;&amp; rounds &lt; 50) { // BUG: half-open needs &lt;
    rounds = rounds + 1;
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return rounds;
}
console.log(lowerBoundWrongCondition([1, 3, 5], 3)); // 50  (stuck at low = high = 1)</code></pre>
<p><strong>Fix:</strong> Half-open → <code>low &lt; high</code>. Closed → <code>low &lt;= high</code>. Match the condition to the start value of <code>high</code>.</p>

<h3>Bug 2: Wrong update on the "go right" branch</h3>
<p><strong>What goes wrong:</strong> <code>low = mid</code> where it should be <code>low = mid + 1</code>. When <code>mid === low</code>, nothing moves.</p>
<pre><code class="language-js">function lowerBoundStuck(arr, target) {
  let low = 0;
  let high = arr.length;
  let rounds = 0; // safety counter for the demo
  while (low &lt; high &amp;&amp; rounds &lt; 50) {
    rounds = rounds + 1;
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &lt; target) {
      low = mid; // BUG
    } else {
      high = mid;
    }
  }
  return rounds;
}
console.log(lowerBoundStuck([1, 3, 5], 5)); // 50  (stuck)

function lowerBoundFixed(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &lt; target) {
      low = mid + 1; // GOOD: mid is too small, skip past it
    } else {
      high = mid;
    }
  }
  return low;
}
console.log(lowerBoundFixed([1, 3, 5], 5)); // 2</code></pre>

<h3>Bug 3: Missing <code>+1</code> on the asymmetric template</h3>
<p><strong>What goes wrong:</strong> In the "largest x" template (<code>low = mid</code>), the middle must round UP. People write the usual rounded-down middle, and it hangs when <code>high = low + 1</code>. In the old shorthand, the missing piece is the <code>+ 1</code> in <code>(low + high + 1) &gt;&gt; 1</code>.</p>
<pre><code class="language-js">// largest x in 0..10 with x * x &lt;= 10 (answer 3)
function largestSquareRoot(roundUp) {
  let low = 0;
  let high = 10;
  let rounds = 0; // safety counter for the demo
  while (low &lt; high &amp;&amp; rounds &lt; 50) {
    rounds = rounds + 1;
    let mid = low + Math.floor((high - low) / 2); // rounds DOWN
    if (roundUp) {
      mid = low + Math.ceil((high - low) / 2); // FIX: rounds UP
    }
    if (mid * mid &lt;= 10) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return "answer " + low + " after " + rounds + " rounds";
}
console.log(largestSquareRoot(false)); // answer 3 after 50 rounds  (stuck at low 3, high 4)
console.log(largestSquareRoot(true)); // answer 3 after 4 rounds</code></pre>

<h3>Bug 4: Forgetting bounds check after loop</h3>
<p><strong>What goes wrong:</strong> After lower bound, <code>low</code> can be <code>arr.length</code>. Reading <code>arr[low]</code> then gives <code>undefined</code> in JS (an out-of-bounds read in other languages). It happens to compare false here, but with a target of <code>undefined</code>, or in Java/C++, it breaks.</p>
<pre><code class="language-js">const arr = [1, 3, 5];
const low = 3; // what lower bound returns for target 9
// BAD: reads past the end
console.log(arr[low]); // undefined
// FIX: check the position first
if (low &lt; arr.length &amp;&amp; arr[low] === 9) {
  console.log("found");
} else {
  console.log(-1); // -1
}</code></pre>

<h3>Bug 5: Off-by-one in upper bound</h3>
<p><strong>What goes wrong:</strong> Using the upper bound itself as "the last copy".</p>
<pre><code class="language-js">function upperBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt; target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
const marks = [2, 4, 4, 4, 7];
const wrongLast = upperBound(marks, 4); // BUG: one past the last copy
const rightLast = upperBound(marks, 4) - 1; // FIX
console.log(wrongLast, marks[wrongLast]); // 4 7
console.log(rightLast, marks[rightLast]); // 3 4</code></pre>

<h3>Bug 6: Treating non-monotone predicate as monotone</h3>
<p><strong>What goes wrong:</strong> Running binary search on an unsorted list. It does not crash; it just answers wrongly.</p>
<pre><code class="language-js">// "is 3 in this list?" on an UNSORTED list
function searchClosed(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    if (arr[mid] &lt; target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
const nums = [1, 5, 3, 7, 2];
console.log(searchClosed(nums, 3)); // 2  (lucky: 3 happens to be in the middle)
console.log(searchClosed(nums, 5)); // -1  (wrong: 5 is at index 1)
console.log(nums.indexOf(5)); // 1  (a plain O(n) scan is right)</code></pre>
<p><strong>Fix:</strong> Sort first (O(n log n), worth it for many searches) or scan once (O(n), for a single search).</p>

<h3>Bug 7: Inclusive vs exclusive confusion</h3>
<p><strong>What goes wrong:</strong> Mixing the two templates. Inclusive ("closed") is <code>[low, high]</code> with <code>high = arr.length - 1</code> and <code>while (low &lt;= high)</code>. Half-open is <code>[low, high)</code> with <code>high = arr.length</code> and <code>while (low &lt; high)</code>. Taking the half-open start (<code>high = arr.length</code>) with the closed loop (<code>&lt;=</code>) and its <code>mid ± 1</code> body reads past the end. The reverse (closed start, <code>&lt;</code>, <code>mid ± 1</code> body) skips the last candidate. Note: a closed start with <code>&lt;</code> is NOT a bug in the "converge to one value" shape (<code>high = mid</code> / <code>low = mid + 1</code>, answer guaranteed inside), which binary search on the answer uses.</p>
<pre><code class="language-js">function mixedTemplates(arr, target) {
  let low = 0;
  let high = arr.length; // half-open start ...
  const reads = [];
  while (low &lt;= high) { // ... with the closed loop: BUG
    const mid = low + Math.floor((high - low) / 2);
    reads.push(mid);
    if (arr[mid] === target) {
      return "found at " + mid;
    }
    if (arr[mid] &lt; target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return "read positions " + reads.join(", ") + "; arr.length is " + arr.length;
}
console.log(mixedTemplates([1, 3, 5], 9)); // read positions 1, 2, 3; arr.length is 3</code></pre>
<p>It read position 3, past the end. <strong>Fix:</strong> Decide which template you are writing (closed, half-open, or converge-to-one-value) first, and use that template's start, loop and updates together.</p>

<h3>Bug 8: Wrong direction on rotated search</h3>
<p><strong>What goes wrong:</strong> In a rotated array you must first find which half is in order, then test whether the target is inside it. Skipping that step, or getting a <code>&lt;</code> / <code>&lt;=</code> wrong in the range test, sends you to the wrong half.</p>
<pre><code class="language-js">// BAD: treats the rotated array like a sorted one
function searchRotatedWrong(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) {
      return mid;
    }
    if (nums[mid] &lt; target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
// GOOD: find the in-order half, then check if the target is inside it
function searchRotated(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) {
      return mid;
    }
    if (nums[low] &lt;= nums[mid]) {
      // left half in order: target in [nums[low], nums[mid]) ?
      if (nums[low] &lt;= target &amp;&amp; target &lt; nums[mid]) {
        high = mid - 1;
      } else {
        low = mid + 1;
      }
    } else {
      // right half in order: target in (nums[mid], nums[high]] ?
      if (nums[mid] &lt; target &amp;&amp; target &lt;= nums[high]) {
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
  }
  return -1;
}
console.log(searchRotatedWrong([4, 5, 6, 7, 0, 1, 2], 1)); // -1  (wrong)
console.log(searchRotated([4, 5, 6, 7, 0, 1, 2], 1)); // 5</code></pre>

<h3>Bug 9: Floating-point loop with integer condition</h3>
<p><strong>What goes wrong:</strong> <code>while (low &lt; high)</code> with decimal values can spin forever (see "Floating-point convergence" above).</p>
<pre><code class="language-js">let low = 0;
let high = 2;
let rounds = 0;
while (low &lt; high &amp;&amp; rounds &lt; 5000) { // BUG with decimals; the cap stops the demo
  rounds = rounds + 1;
  const mid = (low + high) / 2;
  if (mid * mid &gt;= 2) {
    high = mid;
  } else {
    low = mid;
  }
}
console.log(rounds); // 5000  (it would never stop on its own)
// FIX: stop on a tolerance, or after a fixed number of rounds (about 100)
low = 0;
high = 2;
rounds = 0;
while (high - low &gt; 1e-9) {
  rounds = rounds + 1;
  const mid = (low + high) / 2;
  if (mid * mid &gt;= 2) {
    high = mid;
  } else {
    low = mid;
  }
}
console.log(rounds); // 31</code></pre>

<h3>Bug 10: Recomputing predicate on the same value</h3>
<p><strong>What goes wrong:</strong> Calling an expensive test twice for the same <code>mid</code>. In binary search on the answer, each test is a full O(n) pass, so this doubles the work.</p>
<pre><code class="language-js">let calls = 0;
function canShip(capacity) {
  calls = calls + 1; // count how often the O(n) test runs
  return capacity &gt;= 15;
}
// BAD: two calls per round
let low = 10;
let high = 55;
while (low &lt; high) {
  const mid = low + Math.floor((high - low) / 2);
  if (canShip(mid)) {
    high = mid;
  } else if (!canShip(mid)) { // the same test again
    low = mid + 1;
  }
}
console.log(low, calls); // 15 7
// FIX: call once, keep the result in a variable
calls = 0;
low = 10;
high = 55;
while (low &lt; high) {
  const mid = low + Math.floor((high - low) / 2);
  const works = canShip(mid);
  if (works) {
    high = mid;
  } else {
    low = mid + 1;
  }
}
console.log(low, calls); // 15 5</code></pre>

<h3>Anti-pattern 1: linear search where binary search applies</h3>
<p><strong>What goes wrong:</strong> Scanning a sorted list item by item, O(n), when O(log n) is available.</p>
<p><strong>Tiny example:</strong> 1,000 sorted prices and 10,000 lookups: scanning is up to 10,000,000 checks; binary search about 100,000.</p>
<p><strong>Fix:</strong> Sorted data plus repeated lookups → binary search. Even at n = 1,000 it matters.</p>

<h3>Anti-pattern 2: implementing exact match without lower_bound</h3>
<p><strong>What goes wrong:</strong> The early-return exact match only answers "is it there?". Lower bound plus one check answers more with the same loop: "found?", "where to insert?", "first copy", and (with upper bound) "last copy" and "how many".</p>
<p><strong>Fix:</strong> Learn lower bound first and build the others from it.</p>

<h3>Anti-pattern 3: not testing edge cases</h3>
<p><strong>What goes wrong:</strong> Binary search bugs hide on the edges and pass the "normal" test.</p>
<p><strong>Fix:</strong> Six quick tests: empty, one item, target before all, after all, equal to all, missing from the middle. They catch most bugs.</p>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(lowerBound([], 5)); // 0  (empty)
console.log(lowerBound([5], 5)); // 0  (one item)
console.log(lowerBound([3, 5, 7], 1)); // 0  (before all)
console.log(lowerBound([3, 5, 7], 9)); // 3  (after all)
console.log(lowerBound([4, 4, 4], 4)); // 0  (equal to all)
console.log(lowerBound([3, 5, 7], 6)); // 2  (missing from the middle)</code></pre>

<h3>Anti-pattern 4: copy-paste templates without understanding</h3>
<p><strong>What goes wrong:</strong> Templates differ in tiny ways (<code>&lt;</code> vs <code>&lt;=</code>, <code>mid</code> vs <code>mid - 1</code>, rounding). Pasting one and tweaking a comparison makes bugs that only show up on edge inputs.</p>
<p><strong>Fix:</strong> Learn one template, know its invariant ("the answer is in <code>[low, high)</code>"), and be able to explain each line.</p>

<h3>Anti-pattern 5: binary searching on un-monotone predicates</h3>
<p><strong>What goes wrong:</strong> Binary searching a test that does not flip just once. Peak finding looks like a counter-example, but it is not: the list is not sorted, yet the test "is <code>nums[mid] &gt; nums[mid + 1]</code>?" still always tells you a half that is <em>guaranteed</em> to contain a peak. That guarantee is what binary search needs.</p>
<p><strong>Fix:</strong> Before binary searching, say why it is safe to throw half away. If you cannot, don't.</p>

<h3>Anti-pattern 6: not considering "binary search on the answer"</h3>
<p><strong>What goes wrong:</strong> Missing the pattern and trying every answer, or reaching for DP. For "minimum capacity / speed / time" or "maximum distance", trying all values is O(n × A).</p>
<p><strong>Fix:</strong> Ask: "if X works, does every bigger X work too?" If yes, binary search X: O(n log A).</p>

<h3>Anti-pattern 7: implementing your own when the language has one</h3>
<p><strong>What goes wrong:</strong> In Python, use <code>bisect</code>; in C++, <code>lower_bound</code> / <code>upper_bound</code>; in Java, <code>Arrays.binarySearch</code> (which returns <code>-(insert position) - 1</code> when the value is missing). JavaScript has <strong>no</strong> built-in binary search: <code>indexOf</code>, <code>includes</code> and <code>findIndex</code> all scan from the start, O(n). That is one reason JS interviews ask you to write it.</p>
<pre><code class="language-js">const sortedIds = [3, 8, 15, 21, 42];
// findIndex looks at items one by one from the start: O(n), even on sorted data
console.log(sortedIds.findIndex(function (id) { return id &gt;= 21; })); // 3</code></pre>
<p><strong>Fix:</strong> Outside JS, use the library. In JS, keep a small tested <code>lowerBound</code> helper.</p>

<h3>Anti-pattern 8: searching unsorted data</h3>
<p><strong>What goes wrong:</strong> Binary search needs sorted input (see Bug 6).</p>
<p><strong>Fix:</strong> Sort once, O(n log n), if you will search many times. For a single lookup, a plain O(n) scan or a <a href="#/topic/dsa-words#w-hash-set">hash set</a> is better.</p>

<h3>Anti-pattern 9: ignoring the answer's existence</h3>
<p><strong>What goes wrong:</strong> "Find the smallest x that works": if no x in the range works, the loop still returns the right end of the range.</p>
<p><strong>Fix:</strong> When an answer might not exist, test the result once more after the loop (see "Checking the boundary value" above).</p>

<h3>Anti-pattern 10: using <code>Math.floor((low + high) / 2)</code> when <code>(low + high) &gt;&gt; 1</code> works</h3>
<p><strong>The claim you will hear:</strong> "the bit shift is faster and more idiomatic, so prefer it". In JS, both give the same result while <code>low + high</code> stays below 2^31 (fine for array positions). Any speed difference is tiny in modern engines and not worth a bug.</p>
<p><strong>The catch:</strong> past 2^31, the shift is the one that breaks (see "Integer overflow"). <code>Math.floor</code> stays exact up to 2^53.</p>
<pre><code class="language-js">const low = 0;
const high = 3000000000; // 3 billion, e.g. an answer range in binary search on the answer
console.log((low + high) &gt;&gt; 1); // -647483648  (wrong)
console.log(Math.floor((low + high) / 2)); // 1500000000
console.log(low + Math.floor((high - low) / 2)); // 1500000000</code></pre>
<p><strong>Fix:</strong> Use <code>low + Math.floor((high - low) / 2)</code> everywhere. If you use <code>&gt;&gt; 1</code>, use it only for array positions and say why in the interview.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 14 problems worth memorizing patterns for</h3>
<p>"Pattern" here means the one idea that cracks the problem. Learn the idea, not the code.</p>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Search Insert Position</td><td>Lower bound (<a href="#/topic/dsa-binary-search#ex-1">Example 1</a>)</td></tr>
    <tr><td>First &amp; Last Position of Element</td><td>Lower bound, and upper bound − 1 (<a href="#/topic/dsa-binary-search#ex-2">Example 2</a>)</td></tr>
    <tr><td>Search in Rotated Sorted Array I / II</td><td>Find the in-order half each round; II (with repeats) shrinks both ends when all three values match</td></tr>
    <tr><td>Find Minimum in Rotated Sorted Array</td><td>Compare <code>mid</code> with the right end</td></tr>
    <tr><td>Find Peak Element</td><td>Compare <code>mid</code> with <code>mid + 1</code>, walk uphill</td></tr>
    <tr><td>Square Root</td><td>Largest x with x² ≤ n (round the middle up)</td></tr>
    <tr><td>Search 2D Matrix</td><td>Treat as one long list, OR the staircase walk</td></tr>
    <tr><td>Capacity to Ship Within D Days</td><td>Binary search on the answer; test <code>canShip</code></td></tr>
    <tr><td>Koko Eating Bananas</td><td>Binary search the speed; test "hours needed ≤ h"</td></tr>
    <tr><td>Split Array Largest Sum</td><td>Binary search the biggest group sum; test <code>canSplit</code> (<a href="#/topic/dsa-binary-search#ex-4">Example 4</a>)</td></tr>
    <tr><td>Median of Two Sorted Arrays</td><td>Binary search where to cut the shorter array</td></tr>
    <tr><td>Find First Bad Version</td><td>Lower bound on a yes/no function</td></tr>
    <tr><td>H-Index II</td><td>First index with citations ≥ papers from there (<a href="#/topic/dsa-binary-search#ex-3">Example 3</a>)</td></tr>
    <tr><td>Aggressive Cows / Allocate Books</td><td>Binary search the gap (largest that works) / the pages (smallest that works)</td></tr>
  </tbody>
</table>

<h3>Pattern selection cheatsheet</h3>
<table>
  <thead><tr><th>Problem signal</th><th>Reach for</th></tr></thead>
  <tbody>
    <tr><td>Sorted array + "find / insert"</td><td>Lower bound</td></tr>
    <tr><td>Sorted array + "first / last occurrence"</td><td>Lower bound + upper bound</td></tr>
    <tr><td>Rotated sorted array</td><td>Find the in-order half, then decide</td></tr>
    <tr><td>"Smallest x such that test(x)"</td><td>Half-open template with the test; middle rounds down</td></tr>
    <tr><td>"Largest x such that test(x)"</td><td><code>low = mid</code> template; middle rounds UP</td></tr>
    <tr><td>"Min capacity / max distance" optimisation</td><td>Binary search on the answer</td></tr>
    <tr><td>2D sorted matrix</td><td>One-long-list search, or the staircase walk</td></tr>
    <tr><td>Decimal answer</td><td>Fixed number of rounds, or a tolerance</td></tr>
    <tr><td>Sorted stream of unknown length</td><td>Exponential search (doubling), then binary search</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Lower bound + upper bound (learn the half-open template by heart).</li>
  <li>Search in Rotated Sorted Array (no repeated values).</li>
  <li>Find Peak Element.</li>
  <li>Square Root (integer).</li>
  <li>Capacity to Ship within D Days.</li>
  <li>Koko Eating Bananas.</li>
  <li>Median of Two Sorted Arrays (advanced).</li>
</ol>

<h3>Spot the issue</h3>
<p>Each line is a bug an interviewer might plant. The fixes are in <a href="#/topic/dsa-binary-search#pitfalls">Pitfalls</a>.</p>
<ul>
  <li><code>while (low &lt;= high)</code> with <code>high = arr.length</code>: can read one past the end (<code>arr[arr.length]</code>), or loop forever with <code>high = mid</code>.</li>
  <li><code>low = mid</code> in the "test passes → go right" template with a rounded-down middle: endless loop.</li>
  <li>Using <code>arr[low]</code> after lower bound without checking <code>low &lt; arr.length</code>: reads past the end.</li>
  <li>Using the upper bound as the last copy without subtracting 1: off by one.</li>
  <li>Rotated search that does not first find the in-order half: goes the wrong way.</li>
  <li>Decimal search with <code>low &lt; high</code> instead of a tolerance or round count: may never stop.</li>
  <li>A yes/no test that does not flip just once: wrong answer, no error.</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Template fluency</td><td>You write lower bound from memory, bug-free.</td></tr>
    <tr><td>Invariant articulation</td><td>Before coding you say "<code>low</code> is the smallest index that could still be the answer".</td></tr>
    <tr><td>Edge case discipline</td><td>You test empty, one item, target before / after / equal to all, without being asked.</td></tr>
    <tr><td>Predicate framing</td><td>You turn the problem into "smallest x where test(x) is true" and state the test.</td></tr>
    <tr><td>Binary-search-on-answer fluency</td><td>You recognise capacity / Koko / split-array as binary search problems.</td></tr>
    <tr><td>Off-by-one rigor</td><td>You know lower vs upper bound and use each correctly.</td></tr>
    <tr><td>Complexity articulation</td><td>O(log n) for the search; O(n log A) for binary search on the answer, A = size of the answer range.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li><strong>FlatList scroll-to-index:</strong> with rows of different heights, keep a sorted list of each row's top offset. "Which row is at scroll position 4,200 px?" is an upper bound − 1 on that list.</li>
  <li><strong>Time-series queries:</strong> "show events at this time" on a sorted list of timestamps → lower bound (like the TimeMap in <a href="#/topic/dsa-binary-search#ex-8">Example 8</a>).</li>
  <li><strong>Auto-suggest with a prefix:</strong> in a sorted word list, lower bound of "pic" lands on the first word that could start with "pic"; read forward while words still start with it.</li>
  <li><strong>Storage tier selection:</strong> "the smallest plan that fits this payload" → lower bound on the sorted plan sizes.</li>
  <li><strong>Animation timeline:</strong> binary search the keyframe times to find which two keyframes the current time sits between.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why is the half-open template safer?"</em> One loop condition, one update rule (<code>high = mid</code> / <code>low = mid + 1</code>), and a clear finish: <code>low === high</code> is the answer. The closed <code>[low, high]</code> version needs <code>mid - 1</code> and <code>mid + 1</code> plus a separate "not found" exit, so there are more places to slip. Also, "answer past the end" (<code>arr.length</code>) is a normal result instead of a special case.</li>
  <li><em>"When is binary search wrong even with a sorted array?"</em> When the comparison is not a consistent order. Examples: an array containing <code>NaN</code> (every comparison with it is false), mixed numbers and strings, or a buggy custom compare function. And with repeated values, a plain "return on match" search returns <em>a</em> copy, not a particular one, so use lower bound when you need the first.</li>
  <li><em>"How does binary search interact with floating-point?"</em> Use a fixed number of rounds or a tolerance, never <code>low &lt; high</code>. Remember that a tolerance smaller than the gap between neighbouring decimals (for huge values) never ends. For exact results, scale to whole numbers (or <code>BigInt</code>) and search those.</li>
  <li><em>"What's exponential search?"</em> Binary search for a sorted list of unknown length: double a bound (1, 2, 4, 8 …) until its value is ≥ the target, then binary search inside the last doubling. O(log p), where p is the target's position.</li>
  <li><em>"Why does median-of-two-sorted-arrays use binary search?"</em> You are searching for where to cut the shorter array so the two left parts hold exactly half the items and every left item is ≤ every right item. As the cut moves right, "too many from the shorter array" flips from false to true once, so the cut can be binary searched: O(log(min(m, n))).</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd pull <code>lowerBound</code> / <code>upperBound</code> into a small tested helper module, since JS has none built in."</li>
  <li>"I'd add property-based tests: random sorted lists and targets, compared against a plain linear scan."</li>
  <li>"I'd benchmark on 10^6-item arrays to confirm O(log n) holds in practice (memory caching can change the constant factor)."</li>
  <li>"I'd handle the rotated-with-duplicates case and document its O(n) worst case."</li>
  <li>"For binary search on the answer, I'd re-check the result after the loop in case the answer doesn't exist or my bounds were too tight."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. Write the standard binary-search template from memory.</div>
  <div class="qa-answer">
    <p>Use the half-open template. Its invariant is "the answer, if any, is in <code>[low, high)</code>": <code>low</code> is included, <code>high</code> is one past the end. It finds the smallest index where a yes/no test that flips once (no, no, yes, yes) is true:</p>
<pre><code class="language-js">function firstPassing(arr, passes) {
  let low = 0;
  let high = arr.length; // one past the end: "nothing passes" is a valid answer
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2); // overflow-safe middle
    if (passes(arr[mid])) {
      high = mid; // answer is mid or to the left
    } else {
      low = mid + 1; // answer is to the right
    }
  }
  return low; // arr.length if no element passes
}
const scores = [2, 4, 4, 4, 7, 9];
console.log(firstPassing(scores, function (s) { return s &gt;= 4; })); // 1  (lower bound of 4)
console.log(firstPassing(scores, function (s) { return s &gt; 4; })); // 4  (upper bound of 4)
console.log(firstPassing(scores, function (s) { return s &gt;= 100; })); // 6  (none pass)</code></pre>
    <p>One loop condition and one update rule cover exact match, lower bound and upper bound. Only the test changes.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. What is the classic off-by-one / infinite-loop trap in binary search?</div>
  <div class="qa-answer">
    <p>Writing <code>low = mid</code> with a rounded-down middle. When <code>high = low + 1</code>, <code>mid</code> equals <code>low</code>, nothing changes, and the loop spins forever. Two fixes:</p>
    <ul>
      <li>Use <code>low = mid + 1</code> (the half-open template), or</li>
      <li>when you need <code>low = mid</code> ("largest x that works"), round the middle up: <code>low + Math.ceil((high - low) / 2)</code>.</li>
    </ul>
<pre><code class="language-js">// "largest x with x * x &lt;= limit": needs low = mid, so the middle rounds UP
function largestSquareAtMost(limit) {
  let low = 0; // always works
  let high = limit; // the answer is never above limit (limit &gt;= 0)
  while (low &lt; high) {
    const mid = low + Math.ceil((high - low) / 2); // rounding up guarantees mid &gt; low
    if (mid * mid &lt;= limit) {
      low = mid; // works: the answer is mid or bigger
    } else {
      high = mid - 1; // too big
    }
  }
  return low;
}
console.log(largestSquareAtMost(20)); // 4
console.log(largestSquareAtMost(1)); // 1
console.log(largestSquareAtMost(0)); // 0</code></pre>
    <p>The other off-by-ones: mixing <code>&lt;</code> and <code>&lt;=</code> with the wrong start for <code>high</code> (<code>arr.length</code> vs <code>arr.length - 1</code>), and returning the wrong value on a miss. Test with 0, 1 and 2 items to catch them.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. How can you use binary search when the input array isn't sorted?</div>
  <div class="qa-answer">
    <p>Binary search the <em>answers</em> instead of the array. If "does answer k work?" flips once (once it works, every bigger k works too), search the range of possible answers with that test. Koko Eating Bananas: search speeds from 1 to the biggest pile, with the test "hours needed at this speed ≤ h". Capacity-to-ship and split-array work the same way. The signal: "find the smallest / largest x such that …".</p>
<pre><code class="language-js">function minEatingSpeed(piles, hoursAllowed) {
  // total hours to finish all piles at this speed (one pile per hour at most)
  function hoursNeeded(speed) {
    let total = 0;
    for (const pile of piles) {
      total = total + Math.ceil(pile / speed);
    }
    return total;
  }
  let biggestPile = 0;
  for (const pile of piles) {
    biggestPile = Math.max(biggestPile, pile);
  }
  let low = 1; // slowest possible speed
  let high = biggestPile; // always works: one hour per pile
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (hoursNeeded(mid) &lt;= hoursAllowed) {
      high = mid; // fast enough: try slower
    } else {
      low = mid + 1; // too slow
    }
  }
  return low;
}
console.log(minEatingSpeed([3, 6, 7, 11], 8)); // 4
console.log(minEatingSpeed([30, 11, 23, 4, 20], 6)); // 23</code></pre>
    <p>Cost: O(n log A), where A is the size of the answer range (here the biggest pile) and each test is one O(n) pass. Space O(1).</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. What are the time and space complexity of binary search?</div>
  <div class="qa-answer">
    <p><strong>Time:</strong> O(log n), because each step halves what is left: about 20 checks for a million items, about 30 for a billion. That is the <a href="#/topic/dsa-words#w-worst-average-case">worst case</a> too, not just the average.</p>
    <p><strong>Space:</strong> O(1) for the loop version (a few number variables). A recursive version (a function that calls itself on one half) uses O(log n) for its call stack, one frame per halving.</p>
    <p><strong>Binary search on the answer:</strong> O(n log A), where A is the size of the answer range, because each of the about log A rounds runs an O(n) test. <strong>Rotated array with repeated values:</strong> O(n) in the worst case.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q5. How do you find the leftmost and rightmost occurrence of a target?</div>
  <div class="qa-answer">
    <p>Leftmost = <strong>lower bound</strong>: the smallest index with <code>arr[i] &gt;= target</code>. <strong>Upper bound</strong> is the smallest index with <code>arr[i] &gt; target</code>, so the rightmost copy is <code>upperBound - 1</code>. Same template, different test. First check the target exists (<code>first &lt; arr.length &amp;&amp; arr[first] === target</code>); if not, return <code>[-1, -1]</code>.</p>
<pre><code class="language-js">function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function upperBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt; target) { // the only difference: &gt; instead of &gt;=
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}

function searchRange(arr, target) {
  const first = lowerBound(arr, target);
  if (first === arr.length || arr[first] !== target) {
    return [-1, -1];
  }
  return [first, upperBound(arr, target) - 1];
}
console.log(searchRange([5, 7, 7, 8, 8, 10], 8)); // [ 3, 4 ]
console.log(searchRange([5, 7, 7, 8, 8, 10], 6)); // [ -1, -1 ]</code></pre>
    <p>O(log n) time (two searches), O(1) space.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q6. Why do people write <code>low + (high - low) / 2</code> instead of <code>(low + high) / 2</code>? Does it matter in JavaScript?</div>
  <div class="qa-answer">
    <p>In Java and C++, <code>int</code> is 32 bits, so <code>low + high</code> overflows once it passes 2,147,483,647. Java wraps to a negative number; in C++ signed overflow is undefined behaviour (anything may happen). <code>high - low</code> never gets bigger than <code>high</code>, so <code>low + (high - low) / 2</code> is safe.</p>
    <p>In JavaScript, numbers are 64-bit floating-point numbers (they can hold decimals), exact for whole numbers up to 2^53. So <code>low + high</code> does not overflow, but you need <code>Math.floor</code> to drop the .5. The real JS trap is the shortcut <code>(low + high) &gt;&gt; 1</code>: <code>&gt;&gt;</code> works on 32-bit numbers, so it breaks once <code>low + high</code> reaches 2^31. That happens in binary search on the answer, e.g. square root of 2,147,483,647. <code>| 0</code> (a common "drop the decimals" trick) has the same 32-bit trap. The unsigned shift <code>&gt;&gt;&gt; 1</code> works up to 2^32 − 1, but <code>Math.floor</code> is simpler to trust.</p>
<pre><code class="language-js">const low = 0;
const high = 2147483647; // 2^31 - 1
console.log((low + high + 1) &gt;&gt; 1); // -1073741824  (32-bit wrap)
console.log(Math.floor((low + high) / 2)); // 1073741823  (fine in JS)
console.log(low + Math.floor((high - low) / 2)); // 1073741823  (fine everywhere)
console.log((low + high + 1) &gt;&gt;&gt; 1); // 1073741824  (unsigned shift: fine below 2^32)
const threeBillion = 3000000000;
console.log(threeBillion | 0); // -1294967296  (| 0 wraps the same way)</code></pre>
    <p>Say: "I'll use <code>low + Math.floor((high - low) / 2)</code>. It's the JS form of the overflow-safe middle, and it avoids the 32-bit limit of <code>&gt;&gt;</code>."</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q7. When do you use <code>while (low &lt;= high)</code> and when <code>while (low &lt; high)</code>?</div>
  <div class="qa-answer">
    <p>It follows from what <code>high</code> means. The loop must run while at least one candidate is still unchecked.</p>
    <ul>
      <li><strong>Closed range <code>[low, high]</code>:</strong> <code>high = arr.length - 1</code> points AT a candidate. When <code>low === high</code>, one candidate is left, so loop while <code>low &lt;= high</code>. Each round checks <code>mid</code>, so both updates skip it (<code>mid ± 1</code>). Good for "return as soon as you find it".</li>
      <li><strong>Converge to one value <code>[low, high]</code>:</strong> both ends included, but the answer is <em>guaranteed</em> to be inside (e.g. <code>high</code> is a value known to work). Loop while <code>low &lt; high</code>, because when one value is left it must be the answer, with nothing to check. Updates never skip a possible answer: <code>high = mid</code> / <code>low = mid + 1</code>, or the mirror <code>low = mid</code> / <code>high = mid - 1</code> with the middle rounded up. Return <code>low</code>. Koko, ship, sqrt and aggressive cows use this shape.</li>
      <li><strong>Half-open range <code>[low, high)</code>:</strong> <code>high = arr.length</code> points one PAST the last candidate. When <code>low === high</code>, nothing is left, so loop while <code>low &lt; high</code>. <code>mid</code> may be the answer, so the "yes" update keeps it (<code>high = mid</code>). Good for lower / upper bound and binary search on the answer.</li>
    </ul>
<pre><code class="language-js">// closed range: stops as soon as it sees the target
function searchClosed(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  while (low &lt;= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    if (arr[mid] &lt; target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return -1;
}
// half-open range: always narrows to one position
function lowerBound(arr, target) {
  let low = 0;
  let high = arr.length;
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] &gt;= target) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
}
console.log(searchClosed([1, 3, 5, 7], 5)); // 2
console.log(searchClosed([1, 3, 5, 7], 4)); // -1
// converge to one value: answer guaranteed in [low, high]
function smallestSquareAtLeast(limit) {
  let low = 1;
  let high = limit; // limit * limit &gt;= limit (for limit &gt;= 1): high surely works
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (mid * mid &gt;= limit) {
      high = mid; // works: the answer is mid or smaller
    } else {
      low = mid + 1;
    }
  }
  return low; // one value left: the answer
}
console.log(lowerBound([1, 3, 5, 7], 4)); // 2
console.log(smallestSquareAtLeast(50)); // 8</code></pre>
    <p>Mixing parts is the bug: a half-open start with <code>&lt;=</code> reads past the end or loops forever, and a closed start with <code>&lt;</code> plus the exact-match <code>mid ± 1</code> body skips the last candidate. A closed start with <code>&lt;</code> is correct only in the converge shape, where the answer is guaranteed inside and the updates never skip it.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q8. In binary search on the answer, how do you choose <code>low</code> and <code>high</code>, and what if no answer works?</div>
  <div class="qa-answer">
    <p><code>low</code> = a value below which nothing can work (ship: the heaviest package). <code>high</code> = a value you know works (ship: the total weight, everything in one day). The invariant is "the answer is in <code>[low, high]</code>, and <code>high</code> works". If no value can be guaranteed to work, the loop still returns the end of the range, so test it once more afterwards.</p>
<pre><code class="language-js">function shipWithinDays(weights, days) {
  function canShip(capacity) {
    let daysUsed = 1;
    let loadToday = 0;
    for (const weight of weights) {
      if (loadToday + weight &gt; capacity) {
        daysUsed = daysUsed + 1; // the package waits for the next day
        loadToday = 0;
      }
      loadToday = loadToday + weight;
    }
    return daysUsed &lt;= days;
  }
  let heaviest = 0;
  let total = 0;
  for (const weight of weights) {
    heaviest = Math.max(heaviest, weight);
    total = total + weight;
  }
  let low = heaviest; // below this, the heaviest package never fits
  let high = total; // one day carrying everything: always works when days &gt;= 1
  while (low &lt; high) {
    const mid = low + Math.floor((high - low) / 2);
    if (canShip(mid)) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  if (!canShip(low)) {
    return -1; // only possible if days &lt; 1: no capacity works
  }
  return low;
}
console.log(shipWithinDays([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5)); // 15
console.log(shipWithinDays([1, 2, 3, 1, 1], 4)); // 3
console.log(shipWithinDays([1, 2, 3], 0)); // -1</code></pre>
    <p>Cost: O(n log S), S = total − heaviest. Space O(1).</p>
  </div>
</div>
` },

  ]
});
