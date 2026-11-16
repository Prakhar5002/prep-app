// Heaps, rewritten in plain English (Nov 2026). Main picture: a hospital emergency room, where
// the most urgent patient is always seen next. The heap's top (index 0) is "the next patient".
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
// JavaScript has no built-in heap, so every code block carries its own small Heap class.
window.PREP_SITE.registerTopic({
  id: "dsa-heaps",
  module: "dsa",
  title: "Heaps",
  estimatedReadTime: "55 min",
  tags: ["heap","priority-queue","min-heap","max-heap","top-k","kth-largest","merge-k-lists","sort"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A heap is a structure that always keeps the <strong>smallest or largest item on top</strong>, like an emergency room that always sees the most urgent patient next. Peeking at the top is O of 1, and adding or removing takes O of log n. It's stored in a plain array, and only the top is guaranteed to be in order.</p>
  <p class="interview-say-why"><span>Why it matters</span> Use it for top-k problems, running medians, merging sorted lists, and any time you keep taking the next smallest or biggest.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can explain how top-k works with a heap of size k, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">A <a href="#/topic/dsa-words#w-heap">heap</a> is like an emergency room: whatever order patients arrive in, the <strong>most urgent one is always next</strong>. Looking at the top is <a href="#/topic/dsa-words#w-o-1">O(1)</a> (one step), and adding or removing is <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a> (about 20 steps even for a million items). Reach for it for top-k, a running median, merging k sorted lists, and "keep taking the smallest (or biggest)".</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Shape and rule:</strong> a heap is a <a href="#/topic/dsa-words#w-binary-tree">binary tree</a> (each item has at most two items under it) filled level by level with no gaps. Every parent comes before its children: smaller in a <em>min-heap</em>, bigger in a <em>max-heap</em>. So the top (the <a href="#/topic/dsa-words#w-root-leaf">root</a>) is the smallest or the biggest.</li>
    <li><strong>It lives in a plain array.</strong> For the item at <a href="#/topic/dsa-words#w-index">index</a> <code>i</code>, its children are at <code>2i + 1</code> and <code>2i + 2</code>, and its parent at <code>Math.floor((i - 1) / 2)</code>. Push = add at the end and <em>sift up</em> (swap upward). Pop = take the top, move the last item there and <em>sift down</em>. Both O(log n). Peek is O(1).</li>
    <li><strong>A heap is NOT <a href="#/topic/dsa-words#w-sorted">sorted</a>.</strong> Only the top is guaranteed. Finding any other item means checking them all: <a href="#/topic/dsa-words#w-o-n">O(n)</a>.</li>
    <li><strong>JavaScript has no built-in heap.</strong> In the interview you write one: about 40 lines, with a <em>comparator</em> (a function that says which of two items goes first).</li>
    <li><strong><a href="#/topic/dsa-words#w-top-k">Top-k</a>:</strong> for the k <em>largest</em>, keep a <em>min</em>-heap of size k (for the k smallest, a max-heap). When it grows past k, pop. That is O(n log k), better than sorting everything, <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a> (n items × about log n steps each), when k is much smaller than n.</li>
    <li><strong>Median of a stream = two heaps:</strong> a max-heap for the lower half, a min-heap for the upper half, kept within 1 of the same size. The median is one peek, or the average of two.</li>
    <li><strong>Merge k sorted lists:</strong> a min-heap holding the front item of each list, O(N log k) for N items in total. Dijkstra's <a href="#/topic/dsa-words#w-shortest-path">shortest path</a> (cheapest route on a map) and Prim's <a href="#/topic/dsa-words#w-mst">MST</a> (cheapest way to connect every point) also run on a min-heap.</li>
    <li><strong>Build a heap from an array in O(n)</strong> ("heapify": sift down every parent, from the last one back to the top). Not O(n log n), which is what n separate pushes can cost.</li>
    <li><strong>No quick "change" or "delete from the middle".</strong> Use <a href="#/topic/dsa-words#w-lazy-deletion">lazy deletion</a>: push a fresh entry, and skip out-of-date ones when they reach the top.</li>
    <li><strong>The comparator must return a number</strong> (below 0, 0, above 0), never true/false. Equal items come out in no fixed order; add an arrival counter if ties must be first-come, first-served.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>The wrong heap direction for top-k.</strong> For the k <em>largest</em> you need a <em>min</em>-heap of size k: its top is the weakest of your k, the one to throw out. For the k smallest you need a max-heap. Beginners reach for the backwards one. Two more silent killers: a comparator that returns true/false instead of <code>a - b</code>, and building a heap with n pushes (O(n log n)) when heapify does it in O(n).</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"A heap is a priority queue: O(1) peek, O(log n) push and pop. It's stored in an array, so the children of index i sit at 2i + 1 and 2i + 2."</div>
  <div class="revision-say">"For the k largest I keep a min-heap of size k and pop when it grows past k. That's O(n log k), which beats sorting when k is much smaller than n."</div>
  <div class="revision-say">"For a streaming median I keep two heaps, a max-heap for the low half and a min-heap for the high half, balanced in size, so the median is just a peek."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The picture: an emergency room</h3>
<p>Think of a hospital emergency room. Patients walk in all day, in any order. The nurse gives each one an urgency number: <strong>1 means "see right now"</strong>, 5 means "can wait". When a doctor is free, the nurse doesn't call whoever came first. She calls <strong>the most urgent patient</strong>.</p>
<p>That is a <a href="#/topic/dsa-words#w-priority-queue">priority queue</a>: a waiting line where the most important item leaves first, not the oldest. A <a href="#/topic/dsa-words#w-heap">heap</a> is the clever way to build one. It answers "who's next?" instantly and stays cheap while patients keep arriving.</p>
<p>In code, each patient is just a number (the urgency), and the heap is a plain <a href="#/topic/dsa-words#w-array">array</a>. The rest of this page keeps coming back to the ER: <strong>the top of the heap, index 0, is "the next patient".</strong></p>

<h3>A real problem: "who's next?"</h3>
<p>Your hospital app has two buttons. <em>Arrive</em> adds a patient with an urgency number. <em>Next</em> removes and returns the most urgent one (the smallest number). Patients arrive with urgencies <code>[3, 1, 4, 1, 5]</code>. Pressing <em>Next</em> five times should give <code>1, 1, 3, 4, 5</code>.</p>

<h3>The slow way, counted in steps</h3>
<p>The first idea: keep everyone in an array. On <em>Next</em>, scan the whole array for the smallest number and remove it.</p>
<pre><code class="language-js">function nextPatientSlow(waiting) {
  let bestIndex = 0;
  for (let i = 1; i &lt; waiting.length; i++) {
    if (waiting[i] &lt; waiting[bestIndex]) {
      bestIndex = i; // found someone more urgent
    }
  }
  const urgency = waiting[bestIndex];
  waiting.splice(bestIndex, 1); // remove them; everyone after them shifts left
  return urgency;
}
const waiting = [3, 1, 4, 1, 5];
const order = [];
while (waiting.length &gt; 0) {
  order.push(nextPatientSlow(waiting));
}
console.log(order.join(", ")); // 1, 1, 3, 4, 5</code></pre>
<p>It is correct, but count the work. Each <em>Next</em> looks at every waiting patient. To see all n patients you look at n, then n − 1, then n − 2... about n × n / 2 checks in total.</p>
<ul>
  <li>5 patients: about 15 checks. No problem.</li>
  <li>10,000 patients (a busy month in the app's log): about <strong>50 million checks</strong>.</li>
</ul>
<p>Keeping the array <a href="#/topic/dsa-words#w-sorted">sorted</a> instead does not save you. Then <em>Next</em> is instant (take the front), but <em>Arrive</em> must slide everyone over to make room in the right place, up to n moves per arrival. The cost just moves to the other button.</p>

<h3>What the heap fixes</h3>
<p>A heap does not sort everyone. It keeps <em>just enough</em> order that the most urgent patient is always at index 0. Both buttons then cost about <strong>log₂ n</strong> steps, the number of times you can halve n before reaching 1. That is what <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a> means: doubling the patients adds only <em>one</em> more step.</p>
<ul>
  <li>10,000 patients: log₂ 10,000 ≈ 13, so each button costs at most about 13 swaps. Everyone arriving and leaving: about 10,000 × 2 × 13 ≈ <strong>260,000 steps</strong> instead of 50 million.</li>
  <li>Looking at the next patient without removing them (<em>peek</em>) is a single step: <a href="#/topic/dsa-words#w-o-1">O(1)</a>.</li>
</ul>

<h3>What is a heap?</h3>
<p>Draw the ER board as a family tree. At the top is one patient. Under each patient hang at most two others. This shape is a <a href="#/topic/dsa-words#w-binary-tree">binary tree</a>: a <a href="#/topic/dsa-words#w-tree">tree</a> where every item (a <a href="#/topic/dsa-words#w-node">node</a>) has at most two children. The top node is the <a href="#/topic/dsa-words#w-root-leaf">root</a>; nodes with no children are <em>leaves</em>. A heap is a binary tree with two rules:</p>
<ol>
  <li><strong>Complete (no gaps):</strong> every level is full, except maybe the bottom one, and the bottom one fills from left to right. This is what lets it live in an array with no holes.</li>
  <li><strong>The heap rule:</strong>
    <ul>
      <li><em>Min-heap:</em> every parent is ≤ (smaller than or equal to) its children. The root is the smallest. This is the ER: the most urgent (smallest number) on top.</li>
      <li><em>Max-heap:</em> every parent is ≥ its children. The root is the biggest. Think of a leaderboard: the highest score on top.</li>
    </ul>
  </li>
</ol>
<p>Notice what the rule does <em>not</em> say. It says nothing about left vs right, or about cousins. A patient at the bottom can be more urgent than one on another branch higher up. That loose rule is why a heap is cheap to keep up.</p>

<h3>Why heaps exist</h3>
<p>You often need "the smallest (or biggest) item <em>right now</em>", while items keep coming and going. Compare the options:</p>
<table>
  <thead><tr><th>Tool</th><th>Add an item</th><th>Look at the smallest</th><th>Remove the smallest</th></tr></thead>
  <tbody>
    <tr><td>Sorted array</td><td>O(n): shift to make room</td><td>O(1)</td><td>O(1) from the end, if sorted biggest-first</td></tr>
    <tr><td>Unsorted array</td><td>O(1)</td><td>O(n): scan</td><td>O(n): scan</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-hash-map">Hash map</a> (a Map)</td><td>O(1)</td><td>no quick way</td><td>no quick way</td></tr>
    <tr><td>Balanced <a href="#/topic/dsa-words#w-bst">BST</a></td><td>O(log n)</td><td>O(log n)</td><td>O(log n)</td></tr>
    <tr><td><strong>Heap</strong></td><td><strong>O(log n)</strong></td><td><strong>O(1)</strong></td><td><strong>O(log n)</strong></td></tr>
  </tbody>
</table>
<p>A BST (binary search tree: smaller items to the left, bigger to the right) that stays <a href="#/topic/dsa-words#w-balanced">balanced</a> also does everything in O(log n), but it is long and fiddly to write. <strong>The heap is the simplest structure with O(log n) push, O(log n) pop and O(1) peek.</strong> Because it is just one array (no node objects), it is also fast in practice.</p>

<h3>The priority queue abstraction</h3>
<p>"Priority queue" is the <em>job description</em>: "add items; always hand back the most important one". "Heap" is the usual <em>way of doing that job</em>. Other ways exist:</p>
<ul>
  <li>a sorted list: adding is O(n);</li>
  <li>an unsorted list: removing the most important is O(n);</li>
  <li>a <em>Fibonacci heap</em>: a much more complicated heap design with better Big-O on paper, but slow in practice and almost never used.</li>
</ul>
<p>In everyday code and interviews, "priority queue" and "heap" mean the same thing.</p>

<h3>Where heaps appear</h3>
<table>
  <thead><tr><th>Use case</th><th>Why a heap</th></tr></thead>
  <tbody>
    <tr><td>Dijkstra's shortest path (the cheapest route from one place to every other on a map)</td><td>Each step: "take the closest place not finished yet"</td></tr>
    <tr><td>Prim's MST (connect all towns with the least total cable)</td><td>Each step: "take the cheapest cable that reaches a new town"</td></tr>
    <tr><td>Top k items</td><td>A heap of size k; O(n log k)</td></tr>
    <tr><td>Running median</td><td>Two heaps; O(log n) per new number, O(1) to read the median</td></tr>
    <tr><td>Merge k sorted lists</td><td>A heap of the k front items; O(N log k)</td></tr>
    <tr><td>Event simulation (a game or a traffic model)</td><td>"Which event happens next by time?"</td></tr>
    <tr><td>Task scheduler</td><td>"Run the highest-priority task next"</td></tr>
    <tr><td>A* search (a route finder that tries the most promising-looking step first, using an estimate of the distance left)</td><td>"Expand the best-looking state next"</td></tr>
    <tr><td>Heap sort</td><td>Sorts in <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a> with no extra array</td></tr>
  </tbody>
</table>

<h3>Why interviewers love heaps</h3>
<ol>
  <li><strong>Spotting the pattern:</strong> "kth largest", "median", "merge k", "closest", "Dijkstra" all point to a heap.</li>
  <li><strong>Careful coding:</strong> index maths, sift up, sift down. Small, but easy to get wrong by one.</li>
  <li><strong>Cost reasoning:</strong> heap steps are the textbook O(log n), and top-k is a chance to compare a heap with sorting.</li>
  <li><strong>The JavaScript gap:</strong> JS has no built-in priority queue, so you must write one. It shows how fluent you are.</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You write a min-heap in about 40 lines without bugs.</li>
  <li>You pick a min-heap of size k for "find the k largest" without thinking twice.</li>
  <li>You know building a heap from an array is O(n), not O(n log n).</li>
  <li>You don't reach for a heap when the input is small enough to just sort once.</li>
  <li>You handle equal priorities on purpose (ties broken by arrival order or a second key).</li>
  <li>You handle out-of-date entries (lazy deletion, as in Dijkstra).</li>
</ul>

<h3>What heaps are NOT</h3>
<ul>
  <li><strong>Not sorted.</strong> <code>[1, 5, 3, 9, 6, 4]</code> is a valid min-heap: 1 ≤ 5 and 3; 5 ≤ 9 and 6; 3 ≤ 4. Reading the array from left to right is not in order.</li>
  <li><strong>Not searchable.</strong> "Is patient X waiting?" means checking everyone: O(n). Keep a <a href="#/topic/dsa-words#w-hash-set">Set</a> next to the heap if you need that; use the heap only for the order.</li>
  <li><strong>Not stable.</strong> Two patients with the same urgency do not come out in arrival order. (<a href="#/topic/dsa-words#w-stable-sort">Stable</a> means "equal items keep their original order".) If you need that, store <code>[priority, arrivalNumber, value]</code> and break ties on the arrival number.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>A <strong>trace</strong> is a table of what every variable holds after each step. In each trace below, the first column is the result you care about (usually the heap array itself), so you can watch it being built.</p>

<h3>Array layout</h3>
<p>The ER board is drawn as a tree but stored as an array, read level by level, left to right. No pointers are needed: positions are found with simple maths.</p>
<div class="diagram"><pre>index:  0  1  2  3  4  5   6   7   8   9
value: [1, 3, 5, 7, 9, 8, 11, 15, 17, 14]

            1             &lt;- index 0 (the root: the next patient)
          /   \\
         3     5          &lt;- indexes 1, 2
        / \\   / \\
       7   9 8   11       &lt;- indexes 3, 4, 5, 6
      / \\  |
     15 17 14             &lt;- indexes 7, 8, 9

parent of i:   Math.floor((i - 1) / 2)    parent of 9 is 4
left child:    2 * i + 1                  left child of 1 is 3
right child:   2 * i + 2                  right child of 1 is 4</pre></div>
<p>Check the rule: every parent is smaller than both its children (1 &lt; 3 and 5; 3 &lt; 7 and 9; 7 &lt; 15 and 17; 9 &lt; 14). The tree is 4 levels tall for 10 items. Its height (the number of levels below the root) is about log₂ n, and that is the most swaps any push or pop can need.</p>

<h3>Sift up (after push)</h3>
<p>A new patient with urgency 2 arrives. They sit at the end of the array (the next free spot on the bottom row), then swap with their parent while they are more urgent than the parent.</p>
<div class="diagram"><pre>heap array after                       at  parent   what happens
[1,3,5,7,9,8,11,15,17,14,2]            10  4 (9)    append 2 at the end
[1,3,5,7,2,8,11,15,17,14,9]             4  1 (3)    2 &lt; 9: swap up
[1,2,5,7,3,8,11,15,17,14,9]             1  0 (1)    2 &lt; 3: swap up
[1,2,5,7,3,8,11,15,17,14,9]             1  0 (1)    2 &gt; 1: stop

Parent of 10 = Math.floor(9 / 2) = 4.  Parent of 4 = Math.floor(3 / 2) = 1.
2 swaps. Never more than the tree's height: O(log n).</pre></div>

<h3>Sift down (after pop)</h3>
<p>The doctor calls the next patient. Pop does three things: (1) save the root (that is the answer), (2) move the <em>last</em> item of the array to the root, (3) let it sink: swap it with its more urgent child until neither child is more urgent.</p>
<div class="diagram"><pre>Start: [1,2,5,7,3,8,11,15,17,14,9]  (the heap from the sift-up trace)

heap array after             at  children compared  what happens
[9,2,5,7,3,8,11,15,17,14]    0   -                  pop returns 1; 9 to top
[2,9,5,7,3,8,11,15,17,14]    0   2, 5 (smaller 2)   9 &gt; 2: swap; 9 now at 1
[2,3,5,7,9,8,11,15,17,14]    1   7, 3 (smaller 3)   9 &gt; 3: swap; 9 now at 4
[2,3,5,7,9,8,11,15,17,14]    4   14 (only child)    9 &lt; 14: stop

Index 4's only child is index 9 (index 10 is past the end).
2 swaps. Again at most the height: O(log n).</pre></div>
<p>Why swap with the <em>smaller</em> child? Whoever moves up becomes the parent of the other child. Only the smaller of the two is allowed to sit above the other.</p>

<h3>Build heap in O(n)</h3>
<p>Given a whole array at once, you could push the items one by one. Faster: fix it in place. Leaves (nodes with no children) are already fine heaps of one item. So start at the <strong>last parent</strong>, index <code>Math.floor(n / 2) - 1</code>, and sift down every index from there back to 0. This is called <strong>heapify</strong>.</p>
<div class="diagram"><pre>values = [9, 4, 7, 1, 8, 2]   n = 6   last parent = Math.floor(6/2) - 1 = 2

array after          i   value  what happens
[9, 4, 2, 1, 8, 7]   2   7      children: 2. 7 &gt; 2: swap
[9, 1, 2, 4, 8, 7]   1   4      children: 1, 8. 4 &gt; 1: swap
[1, 9, 2, 4, 8, 7]   0   9      children: 1, 2. 9 &gt; 1: swap
[1, 4, 2, 9, 8, 7]   0   9      now at 1: children 4, 8. 9 &gt; 4: swap
Done. A valid min-heap after 4 swaps.</pre></div>
<p><strong>Why it is O(n) and not O(n log n):</strong> half the nodes are leaves and never move. A quarter sit one level up and move at most 1 level. An eighth move at most 2 levels, and so on. Only the root can move the full height. Add it up for 1,023 items (10 full levels): at most 1,013 swaps, which is under n. Pushing the same 1,023 items one by one can cost up to 8,194 swaps in the worst case (when every new item is the new smallest and climbs all the way up). That sum stays below n for any size, so heapify is <a href="#/topic/dsa-words#w-o-n">O(n)</a>: twice the items, twice the work.</p>

<h3>Top-K pattern</h3>
<p>"Find the k largest numbers." Picture a leaderboard with only k spots. A new score gets on only if it beats the <em>weakest</em> score on the board. A min-heap keeps that weakest score on top, ready to be kicked off. That is why the k <em>largest</em> uses a <em>min</em>-heap.</p>
<div class="diagram"><pre>nums = [5, 1, 9, 3, 7, 6, 2]   k = 3   (min-heap, the top is index 0)

top (= kth largest once full)  x  what happens               heap array
5                              5  size &lt; 3: push             [5]
1                              1  size &lt; 3: push             [1, 5]
1                              9  size &lt; 3: push             [1, 5, 9]
3                              3  3 &gt; top 1: pop 1, push 3   [3, 9, 5]
5                              7  7 &gt; top 3: pop 3, push 7   [5, 9, 7]
6                              6  6 &gt; top 5: pop 5, push 6   [6, 9, 7]
6                              2  2 &lt; top 6: ignore          [6, 9, 7]

The 3 largest: 9, 7, 6 (in heap order, not sorted). 3rd largest: 6.</pre></div>
<p>The three ways to find the k largest, and their costs:</p>
<ul>
  <li><strong>Sort, take the last k:</strong> O(n log n).</li>
  <li><strong>Quickselect:</strong> pick one value (the "pivot"). Move every smaller value to its left and every bigger value to its right. Now you know exactly which position the pivot ends up in. If that is position k, you are done; if not, repeat on the one side that holds position k, and ignore the other side. O(n) on <a href="#/topic/dsa-words#w-worst-average-case">average</a>, but <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a> (twice the items, four times the work) in the worst case (when the chosen values keep being bad).</li>
  <li><strong>A min-heap of size k:</strong> O(n log k). Each of the n numbers costs at most one pop and one push on a heap of only k items. For n = 1,000,000 and k = 10: about 1,000,000 × 2 × 3.3 ≈ 7 million steps at most, against about 20 million for a full sort.</li>
</ul>
<p>The heap steps: while the heap has fewer than k items, push. Otherwise, if the new number is bigger than the top, pop and push. At the end the heap holds the k largest, and the top is the kth largest.</p>

<h3>Median maintenance — two heaps</h3>
<p>Numbers arrive one by one; at any moment you must say the median (the middle value once sorted). Split the numbers seen so far into two piles:</p>
<ul>
  <li><code>lowerHalf</code>: a <strong>max</strong>-heap of the smaller half. Its top is the biggest of the small ones.</li>
  <li><code>upperHalf</code>: a <strong>min</strong>-heap of the bigger half. Its top is the smallest of the big ones.</li>
</ul>
<p>Two facts are kept true after every step (each is an <a href="#/topic/dsa-words#w-invariant">invariant</a>: a fact your code never lets break): every number in <code>lowerHalf</code> ≤ every number in <code>upperHalf</code>, and <code>lowerHalf</code> has the same size as <code>upperHalf</code> or one more. So the two tops sit right at the middle.</p>
<div class="diagram"><pre>stream: 5, 15, 1, 3

median  add  lowerHalf (max)  upperHalf (min)  what happens
5       5    [5]              []               lower is empty: put it there
10      15   [5]              [15]             15 &gt; 5: goes to upper
5       1    [5, 1]           [15]             1 &lt;= 5: goes to lower
4       3    [3, 1]           [5, 15]          3 &lt;= 5: lower has 3, upper 1;
                                               move lower's top (5) up

Sizes equal: median = (top of lower + top of upper) / 2 = (3 + 5) / 2.
Lower has one more: median = top of lower.</pre></div>
<p>The steps for each new number x: if <code>lowerHalf</code> is empty or x ≤ its top, push x there; otherwise push it to <code>upperHalf</code>. Then rebalance: if <code>lowerHalf</code> has 2 more, move its top to <code>upperHalf</code>; if <code>upperHalf</code> has more, move its top to <code>lowerHalf</code>.</p>

<h3>The "lazy deletion" trick</h3>
<p>A heap can only remove its <em>top</em> quickly. It has no fast "delete this patient from the middle" or "make this patient more urgent" (called <em>decrease-key</em>). The workaround is <a href="#/topic/dsa-words#w-lazy-deletion">lazy deletion</a>: leave the old entry where it is, remember separately what is still valid, and throw old entries away when they reach the top.</p>
<div class="diagram"><pre>A patient leaves without being seen. Don't dig them out of the heap.
Just note their name in a "gone" Set.

handed back  action           heap (top first)       gone
-            start            Asha 1, Ben 2, Cy 3    {}
-            Ben leaves       Asha 1, Ben 2, Cy 3    {Ben}
Asha         next patient     Ben 2, Cy 3            {Ben}
Cy           next patient     Ben is on top but      {}
                              gone: drop him, then
                              Cy 3 is next</pre></div>
<p>The same idea runs Dijkstra (skip an entry whose distance is no longer the best one known, see <a href="#/topic/dsa-heaps#pitfalls">Bug 6</a>) and the heap version of the sliding window maximum (<a href="#/topic/dsa-heaps#ex-4">Example 4</a>).</p>

<h3>How to recognise a heap question</h3>
<p>The wording gives it away. Look for <strong>"the best one, again and again, while things change"</strong>:</p>
<table>
  <thead><tr><th>The question says…</th><th>Use…</th></tr></thead>
  <tbody>
    <tr><td>"k largest", "k smallest", "kth largest", "top k frequent", "k closest"</td><td>A heap of size k, in the <em>opposite</em> direction</td></tr>
    <tr><td>"median" of numbers that keep arriving</td><td>Two heaps</td></tr>
    <tr><td>"merge k sorted lists / arrays / streams"</td><td>A min-heap of the k front items</td></tr>
    <tr><td>"repeatedly take the two smallest / largest"</td><td>One heap, a pop-pop-push loop</td></tr>
    <tr><td>"schedule by priority", "next event by time", "cheapest next"</td><td>A heap keyed by priority, time or cost</td></tr>
    <tr><td>"shortest path" with weighted edges, no negatives</td><td>Dijkstra with a min-heap</td></tr>
  </tbody>
</table>
<p><strong>Red flags that you don't need a heap:</strong> you need everything in order only once (just sort); you only need the single smallest once (one loop); or you need "is X in here?" (a Set).</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"A heap is a sorted array." It is not. In <code>[1, 4, 2, 9, 8, 7]</code>, index 1 holds 4, but the second smallest is 2. Only index 0 is promised. To get everything in order you must pop n times, and that is heap sort.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>First a plain min-heap of numbers, then the same class with a comparator so it works for anything. JavaScript has no built-in heap and each block on this page runs on its own, so every later block carries a copy of that comparator class. The layout is always the same: <strong>the solution first, then a bare copy of the class (no comments; the commented one is just below), then the calls</strong>. You can skip the copy.</p>

<h3>Min-heap implementation (JS)</h3>
<pre><code class="language-js">class MinHeap {
  constructor() {
    this.items = []; // the tree, stored level by level in a plain array
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the smallest; undefined when empty
  }
  push(value) {
    this.items.push(value); // new item goes in the next free spot on the bottom row
    this.siftUp(this.items.length - 1); // then climbs while it is smaller than its parent
  }
  pop() {
    if (this.items.length === 0) {
      return undefined; // nothing to hand back
    }
    const smallest = this.items[0];
    const last = this.items.pop(); // remove the last item from the array
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move it to the top...
      this.siftDown(0); // ...and let it sink to its place
    }
    return smallest;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent] &lt;= this.items[index]) {
        break; // parent is already smaller or equal: the rule holds
      }
      this.swap(parent, index);
      index = parent; // keep climbing from the parent's spot
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let smallest = index; // the smallest of: this item and its two children
      if (leftChild &lt; count &amp;&amp; this.items[leftChild] &lt; this.items[smallest]) {
        smallest = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.items[rightChild] &lt; this.items[smallest]) {
        smallest = rightChild;
      }
      if (smallest === index) {
        break; // both children are bigger (or missing): the rule holds
      }
      this.swap(index, smallest);
      index = smallest; // keep sinking from the child's spot
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const heap = new MinHeap();
heap.push(5);
heap.push(3);
heap.push(8);
heap.push(1);
console.log(heap.peek()); // 1
const order = [];
while (heap.size() &gt; 0) {
  order.push(heap.pop());
}
console.log(order.join(", ")); // 1, 3, 5, 8</code></pre>
<p>Line by line:</p>
<ul>
  <li><code>items</code> is the whole heap. Index 0 is the root. The children of index i are at 2i + 1 and 2i + 2.</li>
  <li><code>push</code> appends (the tree stays gap-free), then <code>siftUp</code> swaps the new item with its parent while it is smaller.</li>
  <li><code>pop</code> saves the root, then fills the hole with the last item, the only one that can leave without making a gap. That item is probably too big for the top, so <code>siftDown</code> swaps it with its smaller child until both children are bigger.</li>
  <li>The loops are plain <code>while</code> loops, not <a href="#/topic/dsa-words#w-recursion">recursion</a> (a function calling itself), so there is no risk of running out of call depth.</li>
</ul>
<p><strong>Cost:</strong> push and pop O(log n), peek and size O(1). Space: the array itself, O(n) for n items.</p>

<h3>Custom comparator</h3>
<p>A <em>comparator</em> (see <a href="#/topic/dsa-words#w-sorted">sorting</a>) is a function <code>compare(a, b)</code> that returns a number: below 0 if a should come first, above 0 if b should, 0 if it doesn't matter. It is the same kind of function you pass to <code>array.sort</code>. Swap the two <code>&lt;</code> checks in MinHeap for calls to <code>compare</code>, and one class becomes a min-heap, a max-heap, or a heap of objects.</p>
<pre><code class="language-js">// compare(a, b) below 0 means "a belongs nearer the top".
class Heap {
  constructor(compare = (a, b) =&gt; a - b) { // default: a min-heap of numbers
    this.items = []; // the tree, stored level by level in a plain array
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the top item (undefined when empty)
  }
  push(value) {
    this.items.push(value); // the new item takes the next free spot at the bottom
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop(); // take the last item off the end
    if (this.items.length &gt; 0) {
      this.items[0] = last; // put it on top, then let it sink to its place
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break; // the parent rightly stays above: done
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index; // which of the three belongs on top
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break; // no child belongs above it: done
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

// A min-heap of [priority, name] pairs: compare by the priority, slot 0
const patients = new Heap((a, b) =&gt; a[0] - b[0]);
patients.push([3, "Cy"]);
patients.push([1, "Asha"]);
patients.push([2, "Ben"]);
console.log(patients.pop()[1]); // Asha

// A max-heap of numbers: flip the subtraction
const scores = new Heap((a, b) =&gt; b - a);
scores.push(40);
scores.push(95);
scores.push(70);
console.log(scores.pop()); // 95</code></pre>
<p>Line by line:</p>
<ul>
  <li><code>(a, b) =&gt; a - b</code>: smaller first, so a min-heap. <code>(a, b) =&gt; b - a</code>: bigger first, a max-heap.</li>
  <li><code>(a, b) =&gt; a[0] - b[0]</code>: compare only the first slot of each pair. The name rides along.</li>
  <li><code>siftUp</code> stops when <code>compare(parent, child) &lt;= 0</code>: the parent may stay above. <code>siftDown</code> moves a child up only when <code>compare(child, current) &lt; 0</code>: the child must strictly win.</li>
</ul>
<p><strong>Cost:</strong> the same as MinHeap, plus one comparator call per comparison.</p>

<h3>Heapify — build heap from array in O(n)</h3>
<p>The code version of the Mental Model's "Build heap" trace. It copies the array (so the caller's array is not changed; that copy is the heap's own O(n) storage), then sifts down every parent, last one first.</p>
<pre><code class="language-js">function buildHeap(values) {
  const heap = new Heap((a, b) =&gt; a - b); // a min-heap
  heap.items = values.slice(); // copy all values in, in their current (unsorted) order
  const lastParent = Math.floor(heap.items.length / 2) - 1; // later indexes are leaves
  for (let i = lastParent; i &gt;= 0; i--) {
    heap.siftDown(i); // fix this small subtree; everything below it is already fixed
  }
  return heap;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const heap = buildHeap([9, 4, 7, 1, 8, 2]);
console.log(JSON.stringify(heap.items)); // [1,4,2,9,8,7]
console.log(heap.pop()); // 1</code></pre>
<p>Line by line:</p>
<ul>
  <li>Indexes after <code>lastParent</code> have no children, so they are already tiny valid heaps.</li>
  <li>Going backwards matters. When you sift down index i, both subtrees under it are already valid heaps, so one sift-down fixes the whole subtree.</li>
</ul>
<p><strong>Cost:</strong> O(n) time (the swap count stays under n; see the Mental Model). O(n) space for the heap's array.</p>

<h3>Heap sort (in-place)</h3>
<p>Sort an array using a heap, with no second array. <a href="#/topic/dsa-words#w-in-place">In place</a> means it rearranges the items inside the array you gave it. Use a <strong>max</strong>-heap: heapify the array, then repeatedly swap the biggest (index 0) to the end and shrink the "heap part" by one.</p>
<pre><code class="language-js">function siftDownMax(values, index, heapSize) {
  // Like siftDown, but for a max-heap that only uses values[0 .. heapSize-1]
  while (true) {
    const leftChild = 2 * index + 1;
    const rightChild = 2 * index + 2;
    let biggest = index;
    if (leftChild &lt; heapSize &amp;&amp; values[leftChild] &gt; values[biggest]) {
      biggest = leftChild;
    }
    if (rightChild &lt; heapSize &amp;&amp; values[rightChild] &gt; values[biggest]) {
      biggest = rightChild;
    }
    if (biggest === index) {
      break;
    }
    const temp = values[index]; // swap the item with its bigger child:
    values[index] = values[biggest]; // the bigger child moves up...
    values[biggest] = temp; // ...and the item moves down one level
    index = biggest;
  }
}

function heapSort(values) {
  const count = values.length;
  // Step 1: heapify into a MAX-heap, in place. O(n).
  for (let i = Math.floor(count / 2) - 1; i &gt;= 0; i--) {
    siftDownMax(values, i, count);
  }
  // Step 2: the biggest is at index 0. Swap it to the end of the heap part.
  for (let end = count - 1; end &gt; 0; end--) {
    const biggest = values[0];
    values[0] = values[end];
    values[end] = biggest; // this slot is now final
    siftDownMax(values, 0, end); // repair the heap part, indexes 0 .. end-1
  }
  return values;
}
console.log(JSON.stringify(heapSort([5, 2, 9, 1, 7]))); // [1,2,5,7,9]</code></pre>
<p>The array has two parts: the heap on the left, finished sorted items on the right. Each round moves one item across. <strong>Cost:</strong> O(n log n) time (n pops, each O(log n)). O(1) extra space: just a few variables. It is <em>not</em> stable (see Pitfalls).</p>

<h3>Top K largest</h3>
<pre><code class="language-js">function topK(nums, k) {
  const heap = new Heap((a, b) =&gt; a - b); // MIN-heap: its top is the weakest of our k
  for (const value of nums) {
    if (heap.size() &lt; k) {
      heap.push(value); // still room on the board
    } else if (value &gt; heap.peek()) {
      heap.pop(); // kick off the weakest...
      heap.push(value); // ...and let the new one on
    }
  }
  return heap.items; // the k largest, in heap order (not sorted)
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(topK([5, 1, 9, 3, 7, 6, 2], 3))); // [6,9,7]
console.log(JSON.stringify(topK([4, 2], 5))); // [2,4]  (fewer than k items: all of them)
console.log(JSON.stringify(topK([4, 2], 0))); // []</code></pre>
<p>This is the Mental Model's top-k trace as code. With k = 0, nothing is pushed: <code>value &gt; heap.peek()</code> compares with <code>undefined</code>, which is always false. <strong>Cost:</strong> O(n log k) time, O(k) space.</p>

<h3>Kth largest (single value)</h3>
<p>Same idea, shorter: always push, and pop when the heap grows past k. The top is then the kth largest.</p>
<pre><code class="language-js">function kthLargest(nums, k) {
  const heap = new Heap((a, b) =&gt; a - b); // min-heap of size k
  for (const value of nums) {
    heap.push(value);
    if (heap.size() &gt; k) {
      heap.pop(); // drop the smallest: it can't be in the top k
    }
  }
  return heap.peek(); // the smallest of the k largest = the kth largest
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(kthLargest([3, 2, 1, 5, 6, 4], 2)); // 5</code></pre>
<p><strong>Cost:</strong> O(n log k) time, O(k) space. This version does a push and a pop for every item; the topK version above skips both when the item is too small. Same Big-O.</p>

<h3>Merge K sorted lists</h3>
<p>You have k sorted <a href="#/topic/dsa-words#w-linked-list">linked lists</a> (chains of nodes, each pointing to the next) and want one sorted list. The next item of the result must be the smallest of the k <a href="#/topic/dsa-words#w-head-tail">heads</a> (front nodes). A min-heap of those heads gives it in O(log k).</p>
<pre><code class="language-js">function makeList(values) {
  let head = null;
  for (let i = values.length - 1; i &gt;= 0; i--) {
    head = { val: values[i], next: head }; // build from the back so the order is kept
  }
  return head;
}
function listToArray(head) {
  const values = [];
  let node = head;
  while (node !== null) {
    values.push(node.val);
    node = node.next;
  }
  return values;
}

function mergeKLists(lists) {
  const heap = new Heap((a, b) =&gt; a.val - b.val); // min-heap of nodes, by value
  for (const head of lists) {
    if (head !== null) {
      heap.push(head); // one front node per list
    }
  }
  const dummy = { val: 0, next: null }; // a placeholder start, so "append" never special-cases empty
  let tail = dummy;
  while (heap.size() &gt; 0) {
    const node = heap.pop(); // the smallest front node of all lists
    tail.next = node;
    tail = node;
    if (node.next !== null) {
      heap.push(node.next); // that list's next node now competes
    }
  }
  return dummy.next;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const merged = mergeKLists([makeList([1, 4, 5]), makeList([1, 3, 4]), makeList([2, 6])]);
console.log(JSON.stringify(listToArray(merged))); // [1,1,2,3,4,4,5,6]</code></pre>
<p>The <code>dummy</code> is a <a href="#/topic/dsa-words#w-dummy-node">dummy node</a>: a fake first node so the code never has to ask "is the result still empty?". The real result starts at <code>dummy.next</code>. The heap never holds more than k nodes, one per list.</p>
<p><strong>Cost:</strong> O(N log k) time, where N is the total number of nodes and k the number of lists: every node is pushed and popped once, on a heap of at most k. O(k) extra space for the heap (the nodes are re-linked, not copied).</p>

<h3>Median from data stream — two heaps</h3>
<p>The Mental Model's two-heap trace as code.</p>
<pre><code class="language-js">class MedianFinder {
  constructor() {
    this.lowerHalf = new Heap((a, b) =&gt; b - a); // MAX-heap: top = biggest of the small half
    this.upperHalf = new Heap((a, b) =&gt; a - b); // MIN-heap: top = smallest of the big half
  }
  addNum(num) {
    if (this.lowerHalf.size() === 0 || num &lt;= this.lowerHalf.peek()) {
      this.lowerHalf.push(num);
    } else {
      this.upperHalf.push(num);
    }
    // Rebalance: lowerHalf may have the same size as upperHalf, or one more
    if (this.lowerHalf.size() &gt; this.upperHalf.size() + 1) {
      this.upperHalf.push(this.lowerHalf.pop());
    } else if (this.upperHalf.size() &gt; this.lowerHalf.size()) {
      this.lowerHalf.push(this.upperHalf.pop());
    }
  }
  findMedian() {
    if (this.lowerHalf.size() === 0) {
      return null; // no numbers yet (without this check you would get NaN)
    }
    if (this.lowerHalf.size() &gt; this.upperHalf.size()) {
      return this.lowerHalf.peek(); // odd count: the middle one
    }
    return (this.lowerHalf.peek() + this.upperHalf.peek()) / 2; // even count
  }
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const finder = new MedianFinder();
console.log(finder.findMedian()); // null
finder.addNum(5);
finder.addNum(15);
console.log(finder.findMedian()); // 10
finder.addNum(1);
finder.addNum(3);
console.log(finder.findMedian()); // 4</code></pre>
<p><strong>Cost:</strong> <code>addNum</code> is O(log n): one push, maybe one pop and one more push. <code>findMedian</code> is O(1): one or two peeks. Space O(n): every number is kept.</p>

<h3>Top K Frequent Elements</h3>
<p>"Return the k values that appear most often." First count each value in a <a href="#/topic/dsa-words#w-frequency-map">frequency map</a> (a Map from value to how many times it appears). Then run top-k on the counts: a <em>min</em>-heap by count, size k.</p>
<pre><code class="language-js">function topKFrequent(nums, k) {
  const counts = new Map(); // value -&gt; how many times it appears
  for (const value of nums) {
    let current = 0; // a value we have never seen counts as 0
    if (counts.has(value)) {
      current = counts.get(value);
    }
    counts.set(value, current + 1);
  }
  const heap = new Heap((a, b) =&gt; a.count - b.count); // MIN-heap by count
  for (const [value, count] of counts) {
    heap.push({ value: value, count: count });
    if (heap.size() &gt; k) {
      heap.pop(); // drop the least frequent of the k + 1
    }
  }
  const result = [];
  for (const entry of heap.items) {
    result.push(entry.value);
  }
  return result; // in heap order, not sorted by count
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(topKFrequent([1, 1, 1, 2, 2, 3], 2))); // [2,1]</code></pre>
<p><strong>Cost:</strong> O(n) to count, then O(m log k) for the heap, where m is the number of different values (m ≤ n). Space O(m) for the map plus O(k) for the heap.</p>

<h3>K Closest Points to Origin</h3>
<p>"Return the k points closest to (0, 0)." Distance is √(x² + y²), but comparing x² + y² gives the same order and avoids the square root. To keep the k <em>closest</em> (smallest), use a <em>max</em>-heap of size k: its top is the farthest of your k, the one to throw out.</p>
<pre><code class="language-js">function kClosest(points, k) {
  const heap = new Heap((a, b) =&gt; b.distance - a.distance); // MAX-heap: farthest on top
  for (const point of points) {
    const x = point[0];
    const y = point[1];
    const distance = x * x + y * y; // squared distance: same order, no square root
    heap.push({ distance: distance, point: point });
    if (heap.size() &gt; k) {
      heap.pop(); // throw out the farthest of the k + 1
    }
  }
  const result = [];
  for (const entry of heap.items) {
    result.push(entry.point);
  }
  return result;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(kClosest([[1, 3], [-2, 2], [5, 8], [0, 1]], 2))); // [[-2,2],[0,1]]</code></pre>
<p><strong>Cost:</strong> O(n log k) time, O(k) space.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea, a short trace, code you can paste into a console, and its cost in words. In every block the solution comes first, then a bare copy of the Heap class from <a href="#/topic/dsa-heaps#mechanics">Mechanics</a> (skip it), then the calls.</p>

<h3 id="ex-1">Example 1: Last Stone Weight (max-heap pop loop)</h3>
<p><strong>The problem:</strong> You have stones with weights <code>[2, 7, 4, 1, 8, 1]</code>. Each turn, smash the two heaviest together. Equal weights: both vanish. Different: the lighter vanishes and the heavier loses that much weight. What is left at the end (0 if nothing)?</p>
<p><strong>The idea:</strong> "Take the two biggest, again and again" is a max-heap: pop, pop, push the difference.</p>
<div class="diagram"><pre>left at the end  take  heap after (max-heap, any order)
-                -     8 7 4 2 1 1
-                8, 7  4 2 1 1 1        8 - 7 = 1 goes back in
-                4, 2  2 1 1 1          4 - 2 = 2 goes back in
-                2, 1  1 1 1            2 - 1 = 1 goes back in
-                1, 1  1                equal: both vanish
1                -     1                one stone left: stop
Answer: 1</pre></div>
<pre><code class="language-js">function lastStoneWeight(stones) {
  const heap = new Heap((a, b) =&gt; b - a); // max-heap: heaviest on top
  for (const stone of stones) {
    heap.push(stone);
  }
  while (heap.size() &gt; 1) {
    const heaviest = heap.pop();
    const second = heap.pop();
    if (heaviest !== second) {
      heap.push(heaviest - second); // the leftover piece goes back in
    }
  }
  if (heap.size() === 0) {
    return 0; // everything was smashed away
  }
  return heap.peek();
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(lastStoneWeight([2, 7, 4, 1, 8, 1])); // 1
console.log(lastStoneWeight([3, 3])); // 0</code></pre>
<p><strong>Cost:</strong> time O(n log n): each turn removes at least one stone, so at most n turns, each O(log n). Space O(n) for the heap.</p>

<h3 id="ex-2">Example 2: Schedule meetings — minimum rooms</h3>
<p><strong>The problem:</strong> Meetings are given as [start, end] times, for example <code>[[0, 30], [5, 10], [15, 20]]</code>. Each is an <a href="#/topic/dsa-words#w-interval">interval</a> (a stretch of time with a start and an end). What is the fewest meeting rooms so that no two meetings share a room at the same time? A meeting ending at 10 frees its room for one starting at 10.</p>
<p><strong>The idea:</strong> Go through the meetings by start time. Keep a min-heap of the <em>end times</em> of rooms in use. Its top is the room that frees up first. If that room is free by the new meeting's start, reuse it (pop). Either way, push the new meeting's end. The heap's size is the number of rooms.</p>
<div class="diagram"><pre>sorted by start: [0,30] [5,10] [15,20]

rooms  meeting  earliest end  what happens                  ends heap
1      [0,30]   -             no rooms yet: open one        [30]
2      [5,10]   30            30 &gt; 5: busy, open another    [10, 30]
2      [15,20]  10            10 &lt;= 15: reuse that room     [20, 30]
Answer: 2</pre></div>
<pre><code class="language-js">function minMeetingRooms(intervals) {
  const sorted = intervals.slice(); // copy, so we don't reorder the caller's array
  sorted.sort((a, b) =&gt; a[0] - b[0]); // by start time
  const ends = new Heap((a, b) =&gt; a - b); // min-heap of end times of rooms in use
  for (const meeting of sorted) {
    const start = meeting[0];
    const end = meeting[1];
    if (ends.size() &gt; 0 &amp;&amp; ends.peek() &lt;= start) {
      ends.pop(); // the room that frees up first is free by now: reuse it
    }
    ends.push(end); // this meeting now holds a room until "end"
  }
  return ends.size();
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(minMeetingRooms([[0, 30], [5, 10], [15, 20]])); // 2
console.log(minMeetingRooms([[7, 10], [2, 4]])); // 1</code></pre>
<p><strong>Cost:</strong> time O(n log n): the sort, then one push and at most one pop per meeting. Space O(n): the copy and the heap. (Sorting the caller's array directly saves the copy but changes their data.)</p>

<h3 id="ex-3">Example 3: Reorganize String (greedy with max-heap)</h3>
<p><strong>The problem:</strong> Rearrange <code>"aaabb"</code> so that no two neighbours are the same letter, for example <code>"ababa"</code>. If it can't be done (like <code>"aaab"</code>), return <code>""</code>.</p>
<p><strong>The idea:</strong> This is <a href="#/topic/dsa-words#w-greedy">greedy</a>: make the best-looking choice at each step and never undo it. Here the best choice is "place the letter with the most copies left", using a max-heap by count. To avoid placing the same letter twice in a row, hold the letter you just placed out of the heap for one turn, and put it back after the next letter is placed. It is impossible only if one letter has more than half the slots, rounded up: more than <code>Math.ceil(length / 2)</code>.</p>
<div class="diagram"><pre>text = "aaabb"   counts: a 3, b 2   limit = Math.ceil(5 / 2) = 3

output  take  held back (from last turn)  heap after
a       a(3)  -                           b2         a2 now held back
ab      b(2)  a2 -&gt; back in               a2         b1 now held back
aba     a(2)  b1 -&gt; back in               b1         a1 now held back
abab    b(1)  a1 -&gt; back in               a1         b0 held back
ababa   a(1)  b0: none left, not pushed   (empty)    done
Answer: "ababa"</pre></div>
<pre><code class="language-js">function reorganizeString(text) {
  const counts = new Map(); // letter -&gt; copies in the text
  for (const letter of text) {
    let current = 0;
    if (counts.has(letter)) {
      current = counts.get(letter);
    }
    counts.set(letter, current + 1);
  }
  const limit = Math.ceil(text.length / 2); // the most copies any one letter may have
  for (const count of counts.values()) {
    if (count &gt; limit) {
      return ""; // too many of one letter: some two would have to touch
    }
  }
  const heap = new Heap((a, b) =&gt; b.count - a.count); // MAX-heap by copies left
  for (const [letter, count] of counts) {
    heap.push({ letter: letter, count: count });
  }
  let heldBack = null; // the letter placed last turn; it may not go next
  let output = "";
  while (heap.size() &gt; 0) {
    const current = heap.pop(); // the letter with the most copies left
    output += current.letter;
    current.count -= 1; // safe to change: it is out of the heap right now
    if (heldBack !== null &amp;&amp; heldBack.count &gt; 0) {
      heap.push(heldBack); // last turn's letter may be used again
    }
    heldBack = current;
  }
  return output;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(reorganizeString("aaabb")); // ababa
console.log(reorganizeString("aaab") === ""); // true  (3 a's in 4 slots: impossible)</code></pre>
<p><strong>Cost:</strong> time O(n log m), where m is the number of different letters (the heap never holds more than m). With only a–z, m ≤ 26, so this is effectively O(n). Space O(m) for the map and heap, plus the O(n) output string.</p>

<h3 id="ex-4">Example 4: Sliding Window Maximum (deque is faster, but heap works)</h3>
<p><strong>The problem:</strong> For every <a href="#/topic/dsa-words#w-window">window</a> of k side-by-side numbers, report the biggest. A café's hourly customers <code>[4, 2, 12, 3, 8, 1]</code> with k = 3 give <code>[12, 12, 12, 8]</code>.</p>
<p><strong>The idea:</strong> A max-heap of [value, index] pairs. Push each new number. The top might have slid out of the window (its index is too old), so pop old tops until the top is inside the window. That is lazy deletion: old entries that are <em>not</em> on top stay in the heap until they surface.</p>
<div class="diagram"><pre>nums = [4, 2, 12, 3, 8, 1]   k = 3   window = indexes i-2 .. i

answer so far   i  push   top (value@index)  what happens
-               0  4@0    4@0                window not full yet
-               1  2@1    4@0                window not full yet
[12]            2  12@2   12@2               first full window
[12,12]         3  3@3    12@2               index 2 &gt;= 1: inside
[12,12,12]      4  8@4    12@2               index 2 &gt;= 2: inside
[12,12,12,8]    5  1@5    12@2 -&gt; 8@4        index 2 &lt; 3: stale, pop it
Answer: [12, 12, 12, 8]
4@0 and 2@1 are also out of the window but still in the heap. They are
never on top again while they matter, so nobody needs to remove them.</pre></div>
<pre><code class="language-js">function maxSlidingWindow(nums, k) {
  const heap = new Heap((a, b) =&gt; b.value - a.value); // MAX-heap by value
  const result = [];
  for (let i = 0; i &lt; nums.length; i++) {
    heap.push({ value: nums[i], index: i });
    const windowStart = i - k + 1; // the oldest index still inside the window
    while (heap.peek().index &lt; windowStart) {
      heap.pop(); // lazy delete: the top has slid out of the window
    }
    if (i &gt;= k - 1) {
      result.push(heap.peek().value); // the window is full: record its biggest
    }
  }
  return result;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(maxSlidingWindow([4, 2, 12, 3, 8, 1], 3))); // [12,12,12,8]
console.log(JSON.stringify(maxSlidingWindow([1, 3, -1, -3, 5, 3, 6, 7], 3))); // [3,3,5,5,6,7]</code></pre>
<p>The <code>while</code> never empties the heap: the number just pushed (index i) is always inside the window, so the loop stops at it at the latest. This assumes k ≥ 1: with k = 0 there is no window, the loop would pop everything, and <code>peek()</code> would return <code>undefined</code>.</p>
<p><strong>Cost:</strong> time O(n log n). Stale entries are only removed when they reach the top, so the heap can hold up to n entries, and each push or pop is O(log n). Space O(n). The <a href="#/topic/dsa-words#w-monotonic-deque">monotonic deque</a> answer (a two-ended line of indexes whose values only go down; see <a href="#/topic/dsa-sliding-window">Sliding Window</a>) is O(n) time and O(k) space, so prefer it when asked for the best.</p>

<h3 id="ex-5">Example 5: Find Median from Data Stream</h3>
<p><strong>The problem:</strong> Numbers arrive one at a time: 5, 15, 1, 3. After any of them, you may be asked for the median of everything so far. Answers here: 5, then 10, then 5, then 4.</p>
<p><strong>The idea:</strong> Two heaps. A max-heap holds the smaller half, a min-heap the bigger half. Keep the lower one equal in size or one bigger. Then the middle is at the tops.</p>
<div class="diagram"><pre>median  add  lowerHalf (max)  upperHalf (min)  what happens
5       5    [5]              []               empty lower: put it there
10      15   [5]              [15]             15 &gt; 5: upper
5       1    [5, 1]           [15]             1 &lt;= 5: lower
4       3    [3, 1]           [5, 15]          3 &lt;= 5: lower; lower is 2
                                               bigger: move 5 to upper
Answer after each: 5, 10, 5, 4</pre></div>
<pre><code class="language-js">class MedianFinder {
  constructor() {
    this.lowerHalf = new Heap((a, b) =&gt; b - a); // MAX-heap of the smaller half
    this.upperHalf = new Heap((a, b) =&gt; a - b); // MIN-heap of the bigger half
  }
  addNum(num) {
    if (this.lowerHalf.size() === 0 || num &lt;= this.lowerHalf.peek()) {
      this.lowerHalf.push(num);
    } else {
      this.upperHalf.push(num);
    }
    if (this.lowerHalf.size() &gt; this.upperHalf.size() + 1) {
      this.upperHalf.push(this.lowerHalf.pop()); // lower got 2 bigger: move its top up
    } else if (this.upperHalf.size() &gt; this.lowerHalf.size()) {
      this.lowerHalf.push(this.upperHalf.pop()); // upper got bigger: move its top down
    }
  }
  findMedian() {
    if (this.lowerHalf.size() === 0) {
      return null; // no numbers yet
    }
    if (this.lowerHalf.size() &gt; this.upperHalf.size()) {
      return this.lowerHalf.peek();
    }
    return (this.lowerHalf.peek() + this.upperHalf.peek()) / 2;
  }
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const finder = new MedianFinder();
const medians = [];
for (const num of [5, 15, 1, 3]) {
  finder.addNum(num);
  medians.push(finder.findMedian());
}
console.log(medians.join(", ")); // 5, 10, 5, 4</code></pre>
<p><strong>Cost:</strong> O(log n) per added number, O(1) per median. Space O(n). The same code, with more explanation, is in <a href="#/topic/dsa-heaps#mechanics">Mechanics</a>.</p>

<h3 id="ex-6">Example 6: Connect Sticks at Min Cost</h3>
<p><strong>The problem:</strong> Sticks of lengths <code>[1, 8, 3, 5]</code>. Joining two sticks of lengths a and b costs a + b and makes one stick of length a + b. Join them all into one stick for the least total cost.</p>
<p><strong>The idea:</strong> Greedy: always join the two shortest. A stick's length is paid again every time its stick is joined later, so short sticks should be joined early (they get re-paid most) and long sticks last. This is the same reasoning as Huffman coding (a classic compression method). "Take the two smallest, again and again" is a min-heap.</p>
<div class="diagram"><pre>total cost  take  join  heap after (min-heap)
0           -     -     1 3 5 8
4           1, 3  4     4 5 8
13          4, 5  9     8 9
30          8, 9  17    17           one stick left: stop
Answer: 30</pre></div>
<pre><code class="language-js">function connectSticks(sticks) {
  const heap = new Heap((a, b) =&gt; a - b); // min-heap: shortest on top
  for (const stick of sticks) {
    heap.push(stick);
  }
  let totalCost = 0;
  while (heap.size() &gt; 1) {
    const shortest = heap.pop();
    const secondShortest = heap.pop();
    const joined = shortest + secondShortest;
    totalCost += joined; // pay for this join
    heap.push(joined); // the new stick can be joined again later
  }
  return totalCost;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(connectSticks([1, 8, 3, 5])); // 30
console.log(connectSticks([5])); // 0  (nothing to join)</code></pre>
<p><strong>Cost:</strong> time O(n log n): n − 1 joins, each a few O(log n) heap steps. Space O(n).</p>

<h3 id="ex-7">Example 7: Task Scheduler with cooldown</h3>
<p><strong>The problem:</strong> A CPU must run tasks <code>["A","A","A","B","B","B"]</code>. Each takes one time slot. Two copies of the same task must have at least <code>cooldown</code> = 2 slots between them. The CPU may sit idle. What is the fewest slots to finish everything? Answer: 8 (<code>A B idle A B idle A B</code>).</p>
<p><strong>The idea:</strong> Work in rounds of <code>cooldown + 1</code> slots. In each round, run the task types with the most copies left, each at most once (a max-heap of counts gives them). Types that still have copies wait until the next round. If the heap runs dry mid-round, the CPU idles. On the last round, stop as soon as everything is done.</p>
<div class="diagram"><pre>counts: A 3, B 3   cooldown = 2   round = 3 slots

time  round  slot 1      slot 2      slot 3  heap after the round
3     1      A (2 left)  B (2 left)  idle    [2, 2]
6     2      A (1 left)  B (1 left)  idle    [1, 1]
8     3      A (done)    B (done)    -       [] all done: no idle tail
Answer: 8</pre></div>
<pre><code class="language-js">function leastInterval(tasks, cooldown) {
  const counts = new Map(); // task type -&gt; copies to run
  for (const task of tasks) {
    let current = 0;
    if (counts.has(task)) {
      current = counts.get(task);
    }
    counts.set(task, current + 1);
  }
  const heap = new Heap((a, b) =&gt; b - a); // MAX-heap of "copies left" per type
  for (const count of counts.values()) {
    heap.push(count);
  }
  let time = 0;
  while (heap.size() &gt; 0) {
    const stillLeft = []; // types run this round that have more copies to do
    for (let slot = 0; slot &lt;= cooldown; slot++) { // one round = cooldown + 1 slots
      if (heap.size() &gt; 0) {
        const remaining = heap.pop() - 1; // run one copy of the most common type
        if (remaining &gt; 0) {
          stillLeft.push(remaining);
        }
      }
      time++; // this slot is used, by a task or by idling
      if (heap.size() === 0 &amp;&amp; stillLeft.length === 0) {
        break; // everything is done: don't count idle slots at the end
      }
    }
    for (const remaining of stillLeft) {
      heap.push(remaining); // these types may run again next round
    }
  }
  return time;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(leastInterval(["A", "A", "A", "B", "B", "B"], 2)); // 8
console.log(leastInterval(["A", "A", "A", "B", "B", "B"], 0)); // 6</code></pre>
<p>Why run the most common types first? They are the ones that force idle slots later. Using them up early spreads them out.</p>
<p><strong>Cost:</strong> the loop runs once per time slot, and the answer is at most (number of tasks) × (cooldown + 1) slots. Each slot does at most one heap step on a heap holding at most one entry per task type (26 for letters), so each step is a small constant. Space: O(number of task types).</p>

<h3 id="ex-8">Example 8: K Pairs with Smallest Sums</h3>
<p><strong>The problem:</strong> Two sorted arrays, <code>nums1 = [1, 7, 11]</code> and <code>nums2 = [2, 4, 6]</code>. Make pairs with one number from each. Return the k = 3 pairs with the smallest sums: <code>[1,2], [1,4], [1,6]</code>.</p>
<p><strong>The idea:</strong> There are 9 pairs, but you don't need to make them all. Think of a grid: row i is nums1[i], column j is nums2[j]. Because both arrays are sorted, in each row the sums only grow going right. So start with the first pair of every row (column 0). The smallest sum overall is the smallest of those. After you take pair (i, j), the only new pair that can be next from that row is (i, j + 1). A min-heap by sum holds these "front pairs".</p>
<div class="diagram"><pre>nums1 = [1, 7, 11]   nums2 = [2, 4, 6]   k = 3
heap entries: sum(i, j) = nums1[i] + nums2[j]

result so far         pop        push        heap after
-                     -          start       3(0,0) 9(1,0) 13(2,0)
[1,2]                 3(0,0)     5(0,1)      5(0,1) 9(1,0) 13(2,0)
[1,2] [1,4]           5(0,1)     7(0,2)      7(0,2) 9(1,0) 13(2,0)
[1,2] [1,4] [1,6]     7(0,2)     none: j+1=3 9(1,0) 13(2,0)
Answer: [1,2] [1,4] [1,6]   (k pairs found: stop)</pre></div>
<pre><code class="language-js">function kSmallestPairs(nums1, nums2, k) {
  const result = [];
  if (nums1.length === 0 || nums2.length === 0) {
    return result; // no pairs can be made
  }
  const heap = new Heap((a, b) =&gt; a.sum - b.sum); // min-heap by pair sum
  const rows = Math.min(nums1.length, k); // more than k rows can never all be used
  for (let i = 0; i &lt; rows; i++) {
    heap.push({ sum: nums1[i] + nums2[0], i: i, j: 0 }); // each row starts at column 0
  }
  while (result.length &lt; k &amp;&amp; heap.size() &gt; 0) {
    const smallest = heap.pop();
    const i = smallest.i;
    const j = smallest.j;
    result.push([nums1[i], nums2[j]]);
    if (j + 1 &lt; nums2.length) {
      heap.push({ sum: nums1[i] + nums2[j + 1], i: i, j: j + 1 }); // next pair in this row
    }
  }
  return result;
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(kSmallestPairs([1, 7, 11], [2, 4, 6], 3))); // [[1,2],[1,4],[1,6]]
console.log(JSON.stringify(kSmallestPairs([1, 2], [], 2))); // []</code></pre>
<p><strong>Cost:</strong> the heap never holds more than min(n1, k) entries (each pop pushes at most one). At most k pops and k pushes, so time O(k log k), plus the start-up pushes. Space O(k) for the heap and the k result pairs.</p>

<h3 id="ex-9">Example 9: Rate Limiter via Heap</h3>
<p><strong>The problem:</strong> Allow at most n requests in any window of <code>windowMs</code> milliseconds. With n = 3 and a 1,000 ms window, requests at 0, 100, 200 are allowed, 300 is refused, and 1000 is allowed again (the one at 0 has expired).</p>
<p><strong>The idea:</strong> A min-heap of the times of allowed requests. The oldest is on top. On each request, pop every time that is too old (at or before <code>now - windowMs</code>). If fewer than n remain, allow it and push its time.</p>
<div class="diagram"><pre>n = 3   windowMs = 1000

allowed?  now   drop times &lt;= now - 1000   times kept after
yes       0     -                          [0]
yes       100   -                          [0, 100]
yes       200   -                          [0, 100, 200]
no        300   none                       [0, 100, 200]   3 already
yes       1000  0                          [100, 200, 1000]
no        1050  none (100 &gt; 50)            [100, 200, 1000]</pre></div>
<pre><code class="language-js">class RateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.times = new Heap((a, b) =&gt; a - b); // min-heap: the oldest allowed time on top
  }
  allow(now) {
    while (this.times.size() &gt; 0 &amp;&amp; this.times.peek() &lt;= now - this.windowMs) {
      this.times.pop(); // too old to count any more
    }
    if (this.times.size() &lt; this.limit) {
      this.times.push(now);
      return true;
    }
    return false;
  }
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const limiter = new RateLimiter(3, 1000);
const answers = [];
for (const now of [0, 100, 200, 300, 1000, 1050]) {
  answers.push(limiter.allow(now));
}
console.log(answers.join(", ")); // true, true, true, false, true, false</code></pre>
<p>If requests always arrive in time order, a plain <a href="#/topic/dsa-words#w-queue">queue</a> (oldest at the front) does the same job in O(1) per step. The heap also copes with times that arrive out of order. In real code you would pass <code>Date.now()</code> as <code>now</code>.</p>
<p><strong>Cost:</strong> each time is pushed once and popped at most once, so each call is O(log n) on average over many calls (<a href="#/topic/dsa-words#w-amortized">amortized</a>). Space O(n), at most n times kept.</p>

<h3 id="ex-10">Example 10: Heap-based scheduler with priority</h3>
<p><strong>The problem:</strong> A to-do app: <code>schedule(task, priority)</code> adds a task (1 = most urgent), and <code>next()</code> returns the most urgent. Tasks with the same priority should come out first-come, first-served.</p>
<p><strong>The idea:</strong> A min-heap of { priority, order, task }. <code>order</code> is an arrival counter. The comparator looks at priority first, and only on a tie at the arrival order. This costs one extra number per task.</p>
<div class="diagram"><pre>("report" = "write report"; #n = arrival order)

handed back   action                waiting (most urgent first)
-             schedule(report, 3)   report 3#0
-             schedule(FIRE, 1)     FIRE 1#1, report 3#0
-             schedule(coffee, 5)   FIRE 1#1, report 3#0, coffee 5#2
-             schedule(email, 3)    FIRE 1#1, report 3#0, email 3#3,
                                    coffee 5#2
FIRE          next()                report 3#0, email 3#3, coffee 5#2
write report  next()                email 3#3, coffee 5#2

report beats email: same priority 3, but #0 arrived before #3.</pre></div>
<pre><code class="language-js">class Scheduler {
  constructor() {
    this.heap = new Heap((a, b) =&gt; {
      if (a.priority !== b.priority) {
        return a.priority - b.priority; // lower number = more urgent
      }
      return a.order - b.order; // same priority: whoever came first
    });
    this.arrivals = 0; // counts every task ever scheduled
  }
  schedule(task, priority) {
    this.heap.push({ task: task, priority: priority, order: this.arrivals });
    this.arrivals += 1;
  }
  next() {
    const entry = this.heap.pop();
    if (entry === undefined) {
      return undefined; // nothing scheduled
    }
    return entry.task;
  }
  size() {
    return this.heap.size();
  }
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const scheduler = new Scheduler();
scheduler.schedule("write report", 3);
scheduler.schedule("FIRE", 1); // urgent
scheduler.schedule("coffee", 5);
scheduler.schedule("email", 3);
const done = [];
while (scheduler.size() &gt; 0) {
  done.push(scheduler.next());
}
console.log(done.join(", ")); // FIRE, write report, email, coffee</code></pre>
<p><strong>Cost:</strong> <code>schedule</code> and <code>next</code> are O(log n); <code>size</code> is O(1). Space O(n).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, one item, ties, huge numbers. Each item below says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Empty heap pop</h3>
<p><strong>What goes wrong:</strong> Popping an empty heap. A careless pop might hand back an old value that is still sitting in memory, or crash.</p>
<p><strong>Tiny example:</strong> The Heap class on this page returns <code>undefined</code> for <code>pop()</code> and <code>peek()</code> when empty.</p>
<p><strong>Fix:</strong> Return <code>undefined</code> (or throw an error, if that is your team's rule). Never return a stale value.</p>

<h3>Single element</h3>
<p><strong>What goes wrong:</strong> With exactly one item, pop must not move "the last item to the top": the last item <em>is</em> the top, and it is being removed.</p>
<p><strong>Tiny example:</strong> Push 7, then pop. <code>items.pop()</code> takes the 7 off the end; the array is now empty, so the <code>if (this.items.length &gt; 0)</code> check skips the move. Pop returns 7 and the heap is empty.</p>
<p><strong>Fix:</strong> Keep that length check after removing the last item. Test push → pop → peek on a one-item heap.</p>

<h3>Duplicate priorities</h3>
<p><strong>What goes wrong:</strong> A heap does not keep arrival order among equal priorities.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const jobs = new Heap((a, b) =&gt; a.priority - b.priority);
for (const name of ["a", "b", "c", "d"]) {
  jobs.push({ priority: 1, name: name }); // all equally urgent
}
const order = [];
while (jobs.size() &gt; 0) {
  order.push(jobs.pop().name);
}
console.log(order.join(", ")); // a, d, c, b  (not a, b, c, d)</code></pre>
<p><strong>Fix:</strong> If ties must be first-come, first-served, store an arrival counter and compare it when priorities are equal, as in <a href="#/topic/dsa-heaps#ex-10">Example 10</a>.</p>

<h3>Comparator returning truthy / falsy</h3>
<p><strong>What goes wrong:</strong> Writing <code>(a, b) =&gt; a &gt; b</code>. It returns <code>true</code>/<code>false</code>, never a negative number, so the heap's "is it below 0?" checks are wrong and the order breaks without any error.</p>
<p><strong>Tiny example:</strong> Pushing 5, 3, 8, 1, 9, 2 and popping everything gives 1, 8, 9, 5, 2, 3. The full demo is in Bug 1 below.</p>
<p><strong>Fix:</strong> Return a number: <code>(a, b) =&gt; a - b</code>.</p>

<h3>Float comparator overflow</h3>
<p><strong>What goes wrong:</strong> In Java or C, <code>a - b</code> on big whole numbers can <a href="#/topic/dsa-words#w-overflow">overflow</a> (go past the biggest storable value and wrap round to the wrong sign). JavaScript numbers don't wrap: if a and b are different numbers, <code>a - b</code> always has the right sign. The real JavaScript dangers are different: <code>Infinity - Infinity</code> is <code>NaN</code>, strings give <code>NaN</code>, and mixing a BigInt with a normal number throws an error.</p>
<pre><code class="language-js">console.log(Infinity - Infinity); // NaN
console.log("b" - "a"); // NaN
let mixError = "";
try {
  console.log(10n - 5);
} catch (error) {
  mixError = error.name; // BigInt and Number can't be mixed in maths
}
console.log(mixError); // TypeError

// A safe comparator: only uses &lt; and &gt;, which work for numbers, Infinity, strings and BigInt
function safeCompare(a, b) {
  if (a &lt; b) {
    return -1;
  }
  if (a &gt; b) {
    return 1;
  }
  return 0;
}
console.log(safeCompare(Infinity, Infinity)); // 0
console.log(safeCompare("apple", "banana")); // -1</code></pre>
<p><strong>Fix:</strong> For plain finite numbers, <code>a - b</code> is fine. For strings, Infinity or BigInt, use the explicit <code>safeCompare</code> above.</p>

<h3>Heap with mutable items</h3>
<p><strong>What goes wrong:</strong> You change an item's priority after pushing it. The heap doesn't notice, so the rule can now be broken and the wrong item comes out first. (Demo in Bug 10.)</p>
<p><strong>Tiny example:</strong> Push <code>{ priority: 5 }</code>, then set its priority to 1. It still sits where a 5 belongs.</p>
<p><strong>Fix:</strong> Either:</p>
<ul>
  <li><strong>Treat heap entries as immutable.</strong> <a href="#/topic/dsa-words#w-immutable">Immutable</a> means "never changed after creation".</li>
  <li><strong>Reinsert the entry as a new entry; use lazy deletion of the old one.</strong> Push a fresh entry with the new priority, and skip the old one when it reaches the top.</li>
</ul>

<h3>Decrease-key not supported natively</h3>
<p><strong>What goes wrong:</strong> You want "make this waiting item more urgent" (decrease-key). A plain binary heap can't find the item quickly: that is an O(n) search.</p>
<p><strong>Tiny example:</strong> In Dijkstra you find a cheaper route to town B, which is already in the heap with its old, higher cost.</p>
<p><strong>Fix:</strong> Push a new entry with the new cost. Keep a Map of the best cost known per item. On pop, if the popped cost is worse than the Map's, it is stale: skip it. (Code in Bug 6.) This is what Dijkstra and A* usually do.</p>

<h3>Heap of size 0 after construction</h3>
<p><strong>What goes wrong:</strong> Peeking or popping before anything was pushed. <code>peek()</code> returns <code>undefined</code>, and the crash comes on the next line, when you read a property of it.</p>
<p><strong>Tiny example:</strong> <code>heap.peek().index</code> on an empty heap throws "Cannot read properties of undefined". This is the most common runtime crash in heap code.</p>
<p><strong>Fix:</strong> Check <code>heap.size() &gt; 0</code> before peek or pop whenever the heap could be empty.</p>

<h3>Top-K with K = 0 or K &gt; n</h3>
<p><strong>What goes wrong:</strong> k = 0 or k bigger than the number of items.</p>
<p><strong>Tiny example:</strong> <code>topK([4, 2], 0)</code> must be <code>[]</code>; <code>topK([4, 2], 5)</code> should be both items.</p>
<p><strong>Fix:</strong> Decide both answers up front. The <a href="#/topic/dsa-heaps#mechanics">topK in Mechanics</a> handles both: k = 0 never pushes, and k &gt; n just keeps everything. Return them sorted or unsorted, whatever the question says.</p>

<h3>Two-heap median balance violation</h3>
<p><strong>What goes wrong:</strong> Forgetting to rebalance after an insert. The tops are no longer at the middle, so the median is wrong. (Demo in Bug 8.)</p>
<p><strong>Tiny example:</strong> Add 1, 2, 3 all to the lower half: its top is 3, but the median is 2.</p>
<p><strong>Fix:</strong> After <em>every</em> insert, make sure the sizes differ by at most 1, with the lower half the bigger one.</p>

<h3>Large-priority precision loss</h3>
<p><strong>What goes wrong:</strong> JavaScript numbers hold whole numbers exactly only up to 2⁵³ (about 9 × 10¹⁵). Timestamps in nanoseconds (about 10¹⁸) are bigger, so two different times can be stored as the same number.</p>
<pre><code class="language-js">const nanosA = 1700000000000000001;
const nanosB = 1700000000000000000;
console.log(nanosA === nanosB); // true  (they were different, but can't be stored exactly)
console.log(1700000000000000001n === 1700000000000000000n); // false  (BigInt keeps them apart)</code></pre>
<p><strong>Fix:</strong> Use BigInt (with the <code>safeCompare</code> comparator above), or store <code>[seconds, nanos]</code> pairs and compare seconds first.</p>

<h3>Heap inside a hot loop</h3>
<p><strong>What goes wrong:</strong> Creating a new heap on every round of a loop, or on every call of a recursive function, wastes time and memory.</p>
<p><strong>Tiny example:</strong> Inside a loop over 10,000 items, <code>const heap = new Heap()</code> builds and throws away 10,000 heaps.</p>
<p><strong>Fix:</strong> Create the heap once, outside the loop, and reuse it.</p>

<h3>Heap sort stability</h3>
<p><strong>What goes wrong:</strong> Heap sort is not <a href="#/topic/dsa-words#w-stable-sort">stable</a>: items with equal keys may come out in a different order than they went in.</p>
<p><strong>Tiny example:</strong> Sorting people by age with heap sort can put "Ravi, 30" after "Meera, 30" even if Ravi was first in the list.</p>
<p><strong>Fix:</strong> If equal items must keep their order, use a stable sort: merge sort, or JavaScript's own <code>Array.prototype.sort</code>, which is stable since ES2019.</p>

<h3>Min-heap of objects without comparator</h3>
<p><strong>What goes wrong:</strong> The default comparator does <code>a - b</code>. On objects that gives <code>NaN</code>, and every check against <code>NaN</code> is false. So every new item floats to the top and nothing ever sinks. No error is thrown.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const broken = new Heap(); // default compare: a - b, which is NaN for objects
broken.push({ priority: 5 });
broken.push({ priority: 1 });
broken.push({ priority: 3 });
console.log(broken.pop().priority); // 3  (wrong: should be 1)

// FIX: say how to compare
const fixed = new Heap((a, b) =&gt; a.priority - b.priority);
fixed.push({ priority: 5 });
fixed.push({ priority: 1 });
fixed.push({ priority: 3 });
console.log(fixed.pop().priority); // 1</code></pre>
<p><strong>Fix:</strong> Always pass a comparator when the items are not plain numbers.</p>

<h3>Memory churn from <code>Array.shift()</code></h3>
<p><strong>What goes wrong:</strong> <code>shift()</code> removes the first item of an array and moves every other item down one place: O(n). Some hand-made "queues" use it. A heap doesn't need it (it pops from the end), but if heap code is mixed with a <code>shift()</code>-based queue, that part becomes slow.</p>
<p><strong>Tiny example:</strong> Shifting 100,000 times from a 100,000-item array moves about 5 billion items in total.</p>
<p><strong>Fix:</strong> Take the top with the heap's own <code>pop</code>. For a plain queue, keep a head index instead of calling <code>shift()</code> (see <a href="#/topic/dsa-stack-queue">Stack &amp; Queue</a>).</p>

<h3>Heap as a min-heap when you need max</h3>
<p><strong>What goes wrong:</strong> You paste min-heap code and expect the biggest item on top.</p>
<p><strong>Tiny example:</strong> Last Stone Weight with a min-heap smashes the two <em>lightest</em> stones.</p>
<p><strong>Fix:</strong> Flip the comparator: <code>(a, b) =&gt; b - a</code>. Pushing negated numbers (-x) also works for plain numbers, but you can't negate an object, so flipping the comparator is the general fix.</p>

<h3>n &lt; k for top-K problems</h3>
<p><strong>What goes wrong:</strong> The input has fewer than k items, and the code pads with placeholders or throws.</p>
<p><strong>Tiny example:</strong> <code>topK([4, 2], 5)</code> should give <code>[2, 4]</code> (both items), not an error and not <code>[2, 4, undefined, undefined, undefined]</code>.</p>
<p><strong>Fix:</strong> Return all the items. The topK code does this on its own: the heap just never fills up.</p>

<h3>Lazy deletion accumulating</h3>
<p><strong>What goes wrong:</strong> With lazy deletion, stale entries stay in the heap until they reach the top. On a big graph most entries can be stale, so the heap and its memory keep growing.</p>
<p><strong>Tiny example:</strong> Dijkstra that improves each town's cost many times pushes one entry per improvement, up to one per road, even though only one per town matters.</p>
<p><strong>Fix:</strong> Usually accept it: the heap holds at most one entry per road, which keeps Dijkstra at O(E log E) (E = number of roads). If memory matters, rebuild the heap from the valid entries now and then, or use an <em>indexed heap</em> (a heap plus a Map from each item to its current position, which allows a real decrease-key).</p>

<h3>Recursive sift overflowing stack</h3>
<p><strong>What goes wrong:</strong> Sift up and sift down can be written as recursive functions (calling themselves). Each call uses a slot on the <a href="#/topic/dsa-words#w-call-stack">call stack</a>; too many and you get a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a>.</p>
<p><strong>Tiny example:</strong> For a heap, the depth is only about log₂ n: 10 million items need about 23 calls, which is fine. The risk is code that recurses through something deeper than the heap's height.</p>
<p><strong>Fix:</strong> Write sifts as <a href="#/topic/dsa-words#w-iterative">iterative</a> <code>while</code> loops, as every heap on this page does. That is the standard.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: comparator returns boolean</h3>
<p><strong>What goes wrong:</strong> <code>(a, b) =&gt; a &gt; b</code> returns <code>true</code> or <code>false</code>, which act as 1 or 0. It is never below 0. In this page's Heap, sift up happens to still work, but sift down asks "is the child's result below 0?", which is never true, so nothing ever sinks. Pops come out in a scrambled order.</p>
<pre><code class="language-js">function drain(heap) {
  const order = [];
  while (heap.size() &gt; 0) {
    order.push(heap.pop());
  }
  return order.join(", ");
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

// BAD: returns true/false
const bad = new Heap((a, b) =&gt; a &gt; b);
for (const value of [5, 3, 8, 1, 9, 2]) {
  bad.push(value);
}
console.log(drain(bad)); // 1, 8, 9, 5, 2, 3

// GOOD: returns a number
const good = new Heap((a, b) =&gt; a - b);
for (const value of [5, 3, 8, 1, 9, 2]) {
  good.push(value);
}
console.log(drain(good)); // 1, 2, 3, 5, 8, 9</code></pre>
<p><strong>Fix:</strong> For numbers, <code>(a, b) =&gt; a - b</code>. For anything else (strings, BigInt), the <code>safeCompare</code> function from "Float comparator overflow" above: <code>if (a &lt; b) return -1; if (a &gt; b) return 1; return 0;</code>. Avoid writing that as a chained ternary; the three <code>if</code> lines are easier to check.</p>

<h3>Bug 2: forgetting to handle empty</h3>
<p><strong>What goes wrong:</strong> A loop that pops without checking the size. Once the heap is empty, <code>pop()</code> returns <code>undefined</code> forever, so <code>while (true)</code> never ends unless the code handling <code>undefined</code> happens to throw.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const heap = new Heap();
heap.push(2);
heap.push(1);
// BAD (don't run): while (true) { const x = heap.pop(); handle(x); }
// After 2 pops, x is undefined on every round, and the loop never stops.

// FIX: loop only while there is something to take
const handled = [];
while (heap.size() &gt; 0) {
  const value = heap.pop();
  handled.push(value);
}
console.log(handled.join(", ")); // 1, 2</code></pre>
<p><strong>Fix:</strong> <code>while (heap.size() &gt; 0)</code>.</p>

<h3>Bug 3: top-K with wrong heap direction</h3>
<p><strong>What goes wrong:</strong> For the k <em>largest</em>, using a <em>max</em>-heap of size k. When it overflows, it throws out the biggest, the very item you wanted to keep.</p>
<pre><code class="language-js">function keepK(nums, k, compare) {
  const heap = new Heap(compare);
  for (const value of nums) {
    heap.push(value);
    if (heap.size() &gt; k) {
      heap.pop(); // throw out whatever is on top
    }
  }
  return heap.items.slice().sort((a, b) =&gt; b - a); // sorted, biggest first, for reading
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const nums = [5, 1, 9, 3, 7];
console.log(JSON.stringify(keepK(nums, 2, (a, b) =&gt; b - a))); // [3,1]  BAD: max-heap kept the smallest
console.log(JSON.stringify(keepK(nums, 2, (a, b) =&gt; a - b))); // [9,7]  GOOD: min-heap kept the largest</code></pre>
<p><strong>Fix:</strong> "k largest" → MIN-heap (kick out the smallest when too big). "k smallest" → MAX-heap (kick out the largest). The heap's top must be the item you would throw out.</p>

<h3>Bug 4: pop without saving the result</h3>
<p><strong>What goes wrong:</strong> <code>heap.pop();</code> on its own line removes the top and throws it away. If you meant to use it, it is gone.</p>
<p><strong>Tiny example:</strong> <code>heap.pop(); console.log(heap.peek());</code> prints the <em>second</em> item, not the one you removed.</p>
<p><strong>Fix:</strong> <code>const next = heap.pop();</code>, then use <code>next</code>. A bare <code>heap.pop()</code> is only right when you really want to discard the item (as in top-k).</p>

<h3>Bug 5: pushing during iteration over array snapshot</h3>
<p><strong>What goes wrong:</strong> Looping over <code>heap.items</code> while pushing into the same heap. Each push appends to the array you are looping over and swaps items around, so the loop sees some items twice, skips others, and may never end.</p>
<p><strong>Tiny example:</strong> <code>for (const x of heap.items) { heap.push(x + 1); }</code> keeps finding the items it just added: an endless loop.</p>
<p><strong>Fix:</strong> To visit items in order, drain with <code>while (heap.size() &gt; 0) { const x = heap.pop(); ... }</code>. To look without changing, loop over a copy: <code>heap.items.slice()</code>.</p>

<h3>Bug 6: stale entries unhandled in Dijkstra</h3>
<p><strong>What goes wrong:</strong> Dijkstra's shortest path (see <a href="#/topic/dsa-words#w-shortest-path">shortest path</a>) on a <a href="#/topic/dsa-words#w-weighted">weighted</a> <a href="#/topic/dsa-words#w-graph">graph</a> pushes a place again each time it finds a cheaper route there. The old, dearer entry is still in the heap. If you don't skip it when it pops, you "relax" (try to improve) its neighbours with an out-of-date distance: wasted work, and in some variants wrong answers.</p>
<pre><code class="language-js">function dijkstra(roads, start) {
  const best = new Map(); // place -&gt; cheapest known cost from start
  best.set(start, 0);
  const heap = new Heap((a, b) =&gt; a.cost - b.cost); // min-heap: cheapest first
  heap.push({ cost: 0, place: start });
  let skipped = 0;
  while (heap.size() &gt; 0) {
    const entry = heap.pop();
    if (entry.cost &gt; best.get(entry.place)) {
      skipped += 1;
      continue; // GOOD: stale entry, a cheaper route was found later
    }
    for (const road of roads[entry.place]) {
      const next = road[0];
      const newCost = entry.cost + road[1];
      if (!best.has(next) || newCost &lt; best.get(next)) {
        best.set(next, newCost);
        heap.push({ cost: newCost, place: next }); // the old entry for "next" stays, now stale
      }
    }
  }
  return { best: best, skipped: skipped };
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const roads = {
  A: [["B", 4], ["C", 1]],
  C: [["B", 2]],
  B: [["D", 1]],
  D: [],
};
const answer = dijkstra(roads, "A");
console.log(JSON.stringify(Object.fromEntries(answer.best))); // {"A":0,"B":3,"C":1,"D":4}
console.log(answer.skipped); // 1  (the old "B costs 4" entry)</code></pre>
<p><strong>Fix:</strong> Right after popping: <code>if (entry.cost &gt; best.get(entry.place)) continue;</code>.</p>

<h3>Bug 7: heap as a sorted array</h3>
<p><strong>What goes wrong:</strong> Reading <code>heap.items[1]</code> as "the second smallest". Only index 0 is promised.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const heap = new Heap();
for (const value of [1, 4, 2, 9]) {
  heap.push(value);
}
console.log(heap.items[1]); // 4  (but the second smallest is 2)
heap.pop(); // remove the smallest (1)...
console.log(heap.peek()); // 2  ...and now the real second smallest is on top</code></pre>
<p><strong>Fix:</strong> To get the second smallest, pop once and peek. For the k smallest in order, pop k times.</p>

<h3>Bug 8: median two-heap invariant violation</h3>
<p><strong>What goes wrong:</strong> <code>addNum</code> puts the number in the right half but forgets to rebalance.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const lowerHalf = new Heap((a, b) =&gt; b - a); // max-heap
const upperHalf = new Heap((a, b) =&gt; a - b); // min-heap
function addNumBroken(num) {
  if (lowerHalf.size() === 0 || num &lt;= lowerHalf.peek()) {
    lowerHalf.push(num);
  } else {
    upperHalf.push(num);
  }
  // forgot the rebalance step
}
for (const num of [3, 2, 1]) {
  addNumBroken(num);
}
console.log(lowerHalf.size() + " vs " + upperHalf.size()); // 3 vs 0
console.log(lowerHalf.peek()); // 3  (reported as the median, but the median of 1, 2, 3 is 2)</code></pre>
<p><strong>Fix:</strong> Always finish <code>addNum</code> with the two rebalance checks from <a href="#/topic/dsa-heaps#ex-5">Example 5</a>.</p>

<h3>Bug 9: building heap by N pushes instead of heapify</h3>
<p><strong>What goes wrong:</strong> When all the items are known up front, pushing them one by one costs up to O(n log n). Heapify does it in O(n).</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const values = [9, 4, 7, 1, 8, 2];

// O(n log n): n pushes, each up to log n swaps
const slow = new Heap();
for (const value of values) {
  slow.push(value);
}

// O(n): copy once, then sift down every parent, last one first
const fast = new Heap();
fast.items = values.slice();
for (let i = Math.floor(values.length / 2) - 1; i &gt;= 0; i--) {
  fast.siftDown(i);
}
console.log(slow.peek() + " " + fast.peek()); // 1 1  (both valid heaps)</code></pre>
<p><strong>Fix:</strong> Heapify when you have the whole array. Both give a valid heap (the arrays may differ); heapify just gets there with less work.</p>

<h3>Bug 10: priority inversion via mutation</h3>
<p><strong>What goes wrong:</strong> Changing an item's priority after it was pushed. The heap never re-sifts it, so a more urgent item stays buried.</p>
<pre><code class="language-js">class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const heap = new Heap((a, b) =&gt; a.priority - b.priority);
const item = { priority: 5, name: "x" };
heap.push({ priority: 2, name: "y" });
heap.push(item);
item.priority = 1; // the heap doesn't know
console.log(heap.peek().name); // y  (wrong: x is now the most urgent)</code></pre>
<p><strong>Fix:</strong> Don't change items inside a heap. Push a new entry with the new priority and lazily skip the old one.</p>

<h3>Anti-pattern 1: heap when sort suffices</h3>
<p><strong>What goes wrong:</strong> Building a heap and popping everything to get all items in order, when nothing new arrives in between.</p>
<p><strong>Tiny example:</strong> "Print these 50 scores from lowest to highest" is just <code>scores.sort((a, b) =&gt; a - b)</code>: same O(n log n), less code.</p>
<p><strong>Fix:</strong> Sort once when the data is fixed. A heap shines when items keep arriving or leaving while you need the best one.</p>

<h3>Anti-pattern 2: full sort for "top K"</h3>
<p><strong>What goes wrong:</strong> Sorting 10 million items to read off the 10 largest. That is O(n log n): about 230 million steps.</p>
<p><strong>Tiny example:</strong> A min-heap of size 10 is O(n log k): about 10 million × 2 × 3.3 ≈ 66 million steps at most, and usually far fewer, because most items are smaller than the top and are skipped in one comparison.</p>
<p><strong>Fix:</strong> Use the size-k heap when k is much smaller than n.</p>

<h3>Anti-pattern 3: searching the heap</h3>
<p><strong>What goes wrong:</strong> Asking "is X in this heap?" means scanning every item: O(n).</p>
<p><strong>Tiny example:</strong> Checking "is patient Ben still waiting?" on every request turns each request into a full scan.</p>
<p><strong>Fix:</strong> Keep a <a href="#/topic/dsa-words#w-hash-set">Set</a> next to the heap: add on push, delete on pop. Membership becomes O(1).</p>

<h3>Anti-pattern 4: arbitrary deletion</h3>
<p><strong>What goes wrong:</strong> "Remove this particular item" is not something a heap does quickly: finding it is O(n).</p>
<p><strong>Tiny example:</strong> Cancelling a scheduled task by name.</p>
<p><strong>Fix:</strong> Lazy deletion (mark it cancelled in a Set or Map, skip it when it surfaces), or switch to a balanced BST or an indexed priority queue (a heap that also tracks each item's position).</p>

<h3>Anti-pattern 5: rebuilding the heap on every change</h3>
<p><strong>What goes wrong:</strong> Re-creating the heap from the whole array after each insert or removal. Each rebuild is at least O(n), so n changes cost O(n²).</p>
<p><strong>Tiny example:</strong> <code>heap = buildHeap(allItems)</code> inside the loop that adds items.</p>
<p><strong>Fix:</strong> Keep one heap and push or pop as things change: O(log n) each.</p>

<h3>Anti-pattern 6: ignoring tie-breaking</h3>
<p><strong>What goes wrong:</strong> Equal priorities come out in an order that depends on the heap's internals (see "Duplicate priorities" above). It is the same every run, but it looks random to users.</p>
<p><strong>Tiny example:</strong> Four jobs with priority 1 come out a, d, c, b.</p>
<p><strong>Fix:</strong> If the spec says "first-come, first-served among ties", add an arrival counter to the comparator (<a href="#/topic/dsa-heaps#ex-10">Example 10</a>).</p>

<h3>Anti-pattern 7: heap of huge structs</h3>
<p><strong>What goes wrong:</strong> Putting big objects in the heap is fine: swaps only move references (pointers to the objects), not the objects. Cloning each object before pushing is the expensive part.</p>
<p><strong>Tiny example:</strong> <code>heap.push(structuredClone(bigRecord))</code> copies the whole record on every push.</p>
<p><strong>Fix:</strong> Push the reference itself, or a small <code>{ priority, id }</code> entry and look the record up by id.</p>

<h3>Anti-pattern 8: 1-indexed vs 0-indexed mixups</h3>
<p><strong>What goes wrong:</strong> Some textbooks put the root at index 1. Then the parent of i is <code>Math.floor(i / 2)</code> and the children are 2i and 2i + 1. JavaScript arrays start at 0, where the parent is <code>Math.floor((i - 1) / 2)</code> and the children are 2i + 1 and 2i + 2. Mixing the two sets of formulas breaks the heap.</p>
<p><strong>Tiny example:</strong> With 0-indexing, <code>Math.floor(i / 2)</code> says the parent of index 2 is 1. It is really 0.</p>
<p><strong>Fix:</strong> Pick 0-indexed and use one consistent set. You will also see the parent written <code>(i - 1) &gt;&gt; 1</code>; for these non-negative indexes it gives the same answer as <code>Math.floor((i - 1) / 2)</code>, using a bit shift (see <a href="#/topic/dsa-bit">Bit Manipulation</a>).</p>

<h3>Anti-pattern 9: trusting JS PriorityQueue libraries blindly</h3>
<p><strong>What goes wrong:</strong> Some npm "priority queue" packages are slow (for example, they re-sort the whole array on every push, O(n log n) each) or have edge-case bugs.</p>
<p><strong>Tiny example:</strong> A package that calls <code>array.sort()</code> inside <code>push</code> makes 100,000 pushes painfully slow.</p>
<p><strong>Fix:</strong> In interviews you write your own anyway. In production, read the package's code or benchmark it before relying on it.</p>

<h3>Anti-pattern 10: not benchmarking on the actual data shape</h3>
<p><strong>What goes wrong:</strong> Big-O hides the fixed cost of each step. For tiny inputs, a heap's bookkeeping can be slower than a plain scan.</p>
<p><strong>Tiny example:</strong> With only a few dozen items, scanning an array for the minimum is often as fast as or faster than a heap.</p>
<p><strong>Fix:</strong> When speed really matters, measure on realistic data before choosing.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 14 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Kth Largest in Array</td><td>Min-heap of size k</td></tr>
    <tr><td>Kth Largest in Stream (numbers keep arriving)</td><td>The same min-heap, kept between calls</td></tr>
    <tr><td>Top K Frequent Elements</td><td>Count with a Map, then a min-heap by count</td></tr>
    <tr><td>K Closest Points to Origin</td><td>Max-heap by distance, size k</td></tr>
    <tr><td>Merge K Sorted Lists</td><td>Min-heap of the k front nodes</td></tr>
    <tr><td>Find Median from Data Stream</td><td>Two heaps (max + min)</td></tr>
    <tr><td>Last Stone Weight</td><td>Max-heap; pop two, push the difference</td></tr>
    <tr><td>Reorganize String</td><td>Max-heap by count; hold back the last letter placed</td></tr>
    <tr><td>Task Scheduler</td><td>Max-heap by count; rounds of cooldown + 1</td></tr>
    <tr><td>Connect Sticks at Min Cost</td><td>Min-heap; pop two, push the sum, repeat</td></tr>
    <tr><td>Sliding Window Median (median of every window of k)</td><td>Two heaps, with lazy deletion for numbers that slide out</td></tr>
    <tr><td>Min Meeting Rooms</td><td>Sort by start; min-heap of end times</td></tr>
    <tr><td>K Smallest Pairs</td><td>Min-heap of (sum, i, j); push (i, j + 1) after each pop</td></tr>
    <tr><td>Dijkstra / Prim</td><td>Min-heap by distance so far / by edge cost</td></tr>
  </tbody>
</table>

<h3>Pattern selection cheatsheet</h3>
<table>
  <thead><tr><th>Problem signal</th><th>Reach for</th></tr></thead>
  <tbody>
    <tr><td>"k largest / smallest"</td><td>A heap of size k, in the opposite direction</td></tr>
    <tr><td>"median in a stream"</td><td>Two heaps</td></tr>
    <tr><td>"schedule with priorities"</td><td>A heap by priority</td></tr>
    <tr><td>"merge k sorted things"</td><td>A heap of the k front items</td></tr>
    <tr><td>"repeatedly take the biggest / smallest"</td><td>A heap</td></tr>
    <tr><td>Greedy + "always the smallest first"</td><td>A heap</td></tr>
    <tr><td>"window of size k, biggest / smallest in it"</td><td>A heap with lazy deletion, or a monotonic deque (faster)</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Write a min-heap with <code>push</code>, <code>pop</code>, <code>peek</code>, <code>size</code> (Q5 below).</li>
  <li>The same with a comparator, used as a max-heap and as a heap of [priority, value] pairs.</li>
  <li>Top K frequent elements.</li>
  <li>Find Median from Data Stream.</li>
  <li>Merge K sorted lists.</li>
  <li>Heap sort.</li>
  <li>Build a heap from an array in O(n) (heapify).</li>
</ol>
<p>All seven are written out in <a href="#/topic/dsa-heaps#mechanics">Mechanics</a>.</p>

<h3>Spot the issue</h3>
<ul>
  <li>The comparator returns true/false: the heap order breaks silently.</li>
  <li>Top-k with a max-heap when you want the k largest: it should be a min-heap of size k.</li>
  <li>A two-heap median that forgets to rebalance: the median is wrong.</li>
  <li>Building a heap with n pushes: O(n log n) when heapify is O(n).</li>
  <li>Stale entries in Dijkstra not skipped: neighbours are updated from out-of-date distances.</li>
  <li>Changing items after pushing them, without re-sifting: the heap is silently broken.</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Writing it fluently</td><td>You write a heap in about 40 lines without bugs.</td></tr>
    <tr><td>Picking the pattern</td><td>Top-k, median and merge-k all say "heap" to you straight away.</td></tr>
    <tr><td>Direction discipline</td><td>You choose min vs max correctly for the k-largest pattern.</td></tr>
    <tr><td>Heapify awareness</td><td>You mention the O(n) build instead of O(n log n).</td></tr>
    <tr><td>Lazy deletion</td><td>You skip stale entries in heap-based Dijkstra and sliding-window median.</td></tr>
    <tr><td>Tie-breaking</td><td>You ask how equal priorities should be ordered.</td></tr>
    <tr><td>JavaScript awareness</td><td>You say JS has no built-in heap, and you write one.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li><strong>Network request priority:</strong> a custom networking layer can keep a priority queue so that, say, the visible screen's image loads before prefetches.</li>
  <li><strong>Animation and UI work:</strong> schedulers that decide "what runs next" can use priority queues. React's own scheduler keeps tasks in a min-heap ordered by deadline.</li>
  <li><strong>Event systems:</strong> a task runner or event bus with priority levels uses a heap to pick the next task.</li>
  <li><strong>Cache eviction:</strong> an LFU cache (evict the Least Frequently Used item) can use a min-heap by use count. LRU (Least Recently Used, see <a href="#/topic/dsa-words#w-lru-cache">LRU cache</a>) is more common and uses a Map plus a doubly linked list instead.</li>
  <li><strong>Background sync:</strong> a saved task queue that survives app restarts, ordered by priority and next-retry time.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why is heapify O(n) and not O(n log n)?"</em> Most nodes are near the bottom: half are leaves and never move, a quarter move at most 1 level, an eighth at most 2. Only a few nodes near the top can move far. Added up, the moves stay below n (for 1,023 items: at most 1,013).</li>
  <li><em>"Why not always use a heap instead of sorting?"</em> If you need all n items in order once, a sort is the same O(n log n) with less code and smaller constant costs. A heap shines when you need only a few extremes, or when items arrive over time.</li>
  <li><em>"What's the difference between a binary heap and a Fibonacci heap?"</em> A Fibonacci heap is a more complex design with better Big-O on paper, notably decrease-key in O(1) <a href="#/topic/dsa-words#w-amortized">amortized</a> (averaged over many operations). In practice the binary heap is faster: less bookkeeping, and one array that the CPU reads quickly. The Fibonacci heap is mostly of theoretical interest.</li>
  <li><em>"How does Dijkstra use a heap?"</em> A min-heap of (distance so far, place). Pop the closest place not yet finished, try to improve each neighbour's distance through it, and push (new distance, neighbour) whenever it improves. Old entries stay in the heap; skip them on pop (Bug 6).</li>
  <li><em>"Why two heaps for the median?"</em> Each top is the edge of one half of the data, read in O(1). Inserting and rebalancing is O(log n). A sorted array gives the median in O(1) but costs O(n) per insert. A plain balanced BST inserts in O(log n) but needs extra size counts in every node to find the middle quickly.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd write an indexed heap with decrease-key, so Dijkstra has no stale entries."</li>
  <li>"I'd benchmark the binary heap against a pairing heap (another simple heap design that is often fast in practice) on our real workload."</li>
  <li>"I'd add an arrival-order tie-break to the comparator, so equal priorities come out first-come, first-served."</li>
  <li>"I'd move the heap into a small shared module. JavaScript's missing built-in means we otherwise rewrite it in every project."</li>
  <li>"I'd measure memory and time with millions of pushes, since the way the array grows starts to matter at that scale."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. What do push, pop and peek cost on a binary heap, and why?</div>
  <div class="qa-answer">
    <p><strong>Peek is O(1):</strong> the top item is always at index 0, so it is one array read.</p>
    <p><strong>Push and pop are O(log n):</strong> push appends to the end of the array and sifts up; pop moves the last item to the root and sifts down. Each swap moves one level, and a complete binary tree of n items has only about log₂ n levels (20 levels for a million items).</p>
    <p>Two more to mention: building a heap from an existing array with heapify is O(n), not O(n log n). Searching for an arbitrary item is O(n), because a heap is not sorted.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Write a heap-based solution for the K largest elements.</div>
  <div class="qa-answer">
    <p>Keep a <em>min</em>-heap of size k. Its top is the smallest of the current top k, so any bigger number replaces it. JavaScript has no built-in heap, so a bare copy of the Heap class sits between the function and the calls.</p>
<pre><code class="language-js">function topK(nums, k) {
  const heap = new Heap((a, b) =&gt; a - b); // MIN-heap: its top is the weakest of our k
  for (const value of nums) {
    if (heap.size() &lt; k) {
      heap.push(value); // still room
    } else if (value &gt; heap.peek()) {
      heap.pop(); // kick out the weakest...
      heap.push(value); // ...and keep the new one
    }
  }
  return heap.items; // the k largest, not sorted
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(JSON.stringify(topK([5, 1, 9, 3, 7, 6, 2], 3))); // [6,9,7]
console.log(JSON.stringify(topK([4, 2], 0))); // []</code></pre>
    <p>O(n log k) time and O(k) space. That beats a full O(n log n) sort when k is much smaller than n. Handle k = 0 (empty result) and k &gt; n (return everything): this code does both. Trace: <a href="#/topic/dsa-heaps#mental-model">Mental Model, Top-K pattern</a>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. Explain the two-heap trick for the median of a stream.</div>
  <div class="qa-answer">
    <p>Keep a max-heap for the lower half and a min-heap for the upper half. Put each number on the correct side, then rebalance so the lower half has the same size or one more. The median is the lower half's top (odd count) or the average of both tops (even count). Insert is O(log n); reading the median is O(1). The classic bug is forgetting to rebalance, which gives a wrong median.</p>
<pre><code class="language-js">class MedianFinder {
  constructor() {
    this.lowerHalf = new Heap((a, b) =&gt; b - a); // MAX-heap of the smaller half
    this.upperHalf = new Heap((a, b) =&gt; a - b); // MIN-heap of the bigger half
  }
  addNum(num) {
    if (this.lowerHalf.size() === 0 || num &lt;= this.lowerHalf.peek()) {
      this.lowerHalf.push(num);
    } else {
      this.upperHalf.push(num);
    }
    if (this.lowerHalf.size() &gt; this.upperHalf.size() + 1) {
      this.upperHalf.push(this.lowerHalf.pop()); // rebalance: lower too big
    } else if (this.upperHalf.size() &gt; this.lowerHalf.size()) {
      this.lowerHalf.push(this.upperHalf.pop()); // rebalance: upper too big
    }
  }
  findMedian() {
    if (this.lowerHalf.size() === 0) {
      return null; // no numbers yet
    }
    if (this.lowerHalf.size() &gt; this.upperHalf.size()) {
      return this.lowerHalf.peek();
    }
    return (this.lowerHalf.peek() + this.upperHalf.peek()) / 2;
  }
}

class Heap {
  constructor(compare = (a, b) =&gt; a - b) {
    this.items = [];
    this.compare = compare;
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0];
  }
  push(value) {
    this.items.push(value);
    this.siftUp(this.items.length - 1);
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }
  siftUp(index) {
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[parent], this.items[index]) &lt;= 0) {
        break;
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  siftDown(index) {
    const count = this.items.length;
    while (true) {
      const leftChild = 2 * index + 1;
      const rightChild = 2 * index + 2;
      let best = index;
      if (leftChild &lt; count &amp;&amp; this.compare(this.items[leftChild], this.items[best]) &lt; 0) {
        best = leftChild;
      }
      if (rightChild &lt; count &amp;&amp; this.compare(this.items[rightChild], this.items[best]) &lt; 0) {
        best = rightChild;
      }
      if (best === index) {
        break;
      }
      this.swap(index, best);
      index = best;
    }
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

const finder = new MedianFinder();
finder.addNum(5);
finder.addNum(15);
finder.addNum(1);
console.log(finder.findMedian()); // 5
finder.addNum(3);
console.log(finder.findMedian()); // 4</code></pre>
    <p>Space O(n). Trace: <a href="#/topic/dsa-heaps#ex-5">Example 5</a>.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How do you decide between a min-heap and a max-heap?</div>
  <div class="qa-answer">
    <p>If you keep taking the extreme, use the heap for that extreme. A min-heap for "always the smallest first": merge k sorted lists, Dijkstra, meeting rooms by end time, connect sticks. A max-heap for "always the largest first": Last Stone Weight, Task Scheduler by count, Reorganize String.</p>
    <p>For a <em>bounded</em> top-k it flips. The k <em>largest</em> use a <em>min</em>-heap of size k, and the k <em>smallest</em> (or k closest points) use a max-heap, because the top must be the item you throw out when the heap is full.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q5. Implement a min-heap from scratch.</div>
  <div class="qa-answer">
    <p>Store it in an array. Children of i are at 2i + 1 and 2i + 2, the parent at <code>Math.floor((i - 1) / 2)</code>. Push: append, then sift up. Pop: save the root, move the last item to the root, sift down by swapping with the smaller child.</p>
<pre><code class="language-js">class MinHeap {
  constructor() {
    this.items = []; // the tree, level by level
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // undefined when empty
  }
  push(value) {
    this.items.push(value);
    let index = this.items.length - 1;
    while (index &gt; 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.items[parent] &lt;= this.items[index]) {
        break; // the parent is smaller: the rule holds
      }
      this.swap(parent, index);
      index = parent;
    }
  }
  pop() {
    if (this.items.length === 0) {
      return undefined;
    }
    const smallest = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // fill the hole at the top with the last item
      let index = 0;
      const count = this.items.length;
      while (true) {
        const leftChild = 2 * index + 1;
        const rightChild = 2 * index + 2;
        let target = index; // the smallest of this item and its children
        if (leftChild &lt; count &amp;&amp; this.items[leftChild] &lt; this.items[target]) {
          target = leftChild;
        }
        if (rightChild &lt; count &amp;&amp; this.items[rightChild] &lt; this.items[target]) {
          target = rightChild;
        }
        if (target === index) {
          break; // both children are bigger: the rule holds
        }
        this.swap(index, target);
        index = target;
      }
    }
    return smallest;
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}
const heap = new MinHeap();
for (const value of [5, 3, 8, 1, 9, 2]) {
  heap.push(value);
}
const order = [];
while (heap.size() &gt; 0) {
  order.push(heap.pop());
}
console.log(order.join(", ")); // 1, 2, 3, 5, 8, 9</code></pre>
    <p>Push and pop O(log n), peek and size O(1), space O(n). Say the edge cases out loud: pop on empty returns <code>undefined</code>; a one-item pop skips the sift. For a max-heap or objects, swap the two <code>&lt;</code> checks for a comparator (see <a href="#/topic/dsa-heaps#mechanics">Mechanics</a>).</p>
  </div>
</div>
` },

  ]
});
