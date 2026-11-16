// Trees, rewritten in plain English (Nov 2026). Main picture: a company org chart.
// A manager asks each of their two direct reports for their team's answer, then combines.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-trees",
  module: "dsa",
  title: "Trees",
  estimatedReadTime: "70 min",
  tags: ["trees","binary-tree","bst","traversal","dfs","bfs","recursion","lca","serialize"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A tree is a set of nodes joined parent to child, with one <strong>root</strong> at the top and no loops. A company org chart is the picture to hold. Because every child is the top of a smaller tree, most solutions are <strong>recursive</strong>: handle an empty node, ask the left side, ask the right side, then combine the answers.</p>
  <p class="interview-say-why"><span>Why it matters</span> Trees show up everywhere, like folders, the DOM, JSON and React's component tree, and they are a staple of coding interviews.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into depth-first versus breadth-first traversal if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><strong>Almost every tree solution is one shape: if the node is empty, return a starting value; ask the left side; ask the right side; combine the two answers with this node.</strong> Like a manager who asks each of their two direct reports for their team's answer, then adds their own. You only decide what each call returns and how you combine.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>What a tree is:</strong> a <a href="#/topic/dsa-words#w-tree">tree</a> is a set of <a href="#/topic/dsa-words#w-node">nodes</a> (boxes holding a value) joined parent-to-child, with one <a href="#/topic/dsa-words#w-root-leaf">root</a> at the top, no loops, and exactly one parent for every node except the root. A <a href="#/topic/dsa-words#w-binary-tree">binary tree</a> has at most two children per node: <code>left</code> and <code>right</code>. That is the interview default. Real examples: an org chart, folders on disk, the DOM, JSON, React's component tree.</li>
    <li><strong>Every child is the top of a smaller tree</strong> (its <a href="#/topic/dsa-words#w-subtree">subtree</a>). So a function that solves "a tree" can call itself on each subtree. A function calling itself is <a href="#/topic/dsa-words#w-recursion">recursion</a>; the "stop here" case (an empty node) is the <a href="#/topic/dsa-words#w-base-case">base case</a>.</li>
    <li><strong>The subtree-solver shape:</strong> <code>null</code> → base value; <code>leftAnswer = solve(node.left)</code>; <code>rightAnswer = solve(node.right)</code>; <code>return combine(node.val, leftAnswer, rightAnswer)</code>. The whole problem is choosing the base value, what each call returns, and the combine.</li>
    <li><strong>Two ways to walk a tree</strong> (a <a href="#/topic/dsa-words#w-traversal">traversal</a> visits every node once). <a href="#/topic/dsa-words#w-dfs">DFS</a> (depth-first) goes all the way down one branch before the next: <em>preorder</em> = node, left, right; <em>inorder</em> = left, node, right; <em>postorder</em> = left, right, node. <a href="#/topic/dsa-words#w-bfs">BFS</a> (breadth-first) goes level by level, using a <a href="#/topic/dsa-words#w-queue">queue</a> (first in, first out).</li>
    <li><strong>The order picks the job:</strong> preorder → copy or save a tree; inorder → sorted output from a BST; postorder → totals that need the children first (height, sums, checks, deleting).</li>
    <li><strong>Carry down vs carry up:</strong> pass a value <em>into</em> the call for "path from the root" problems (path sum, validate a BST). Let children <em>return</em> answers that you combine for "whole subtree" problems (max depth, diameter).</li>
    <li><strong>BST rule:</strong> in a <a href="#/topic/dsa-words#w-bst">binary search tree (BST)</a>, <em>everything</em> in a node's left subtree is smaller and <em>everything</em> in its right subtree is bigger. Search, insert and delete walk one path down, so they cost O(h), where h is the tree's <a href="#/topic/dsa-words#w-depth-height">height</a> (how many levels it has). That is <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a> when the tree is <a href="#/topic/dsa-words#w-balanced">balanced</a>, but <a href="#/topic/dsa-words#w-o-n">O(n)</a> when it is a long one-sided chain. <strong>Inorder on a BST gives the values in sorted order.</strong></li>
    <li><strong>Balanced trees</strong> (AVL, red-black, B-tree) re-shape themselves to stay about log n levels tall. They live inside databases and standard libraries. You rarely write one in an interview, but know they exist and why.</li>
    <li><strong>Validate a BST by passing an allowed range (min, max) down,</strong> not by comparing a node only with its own children. The rule covers <em>all</em> descendants. Start the range at <code>-Infinity</code> / <code>Infinity</code>, never 0, because values can be negative.</li>
    <li><strong>Diameter goes THROUGH a node:</strong> it is <code>leftHeight + rightHeight</code>, not <code>Math.max(leftHeight, rightHeight)</code> (that is just depth).</li>
    <li><strong>The empty-node case must return the right value:</strong> 0 for depth or sums, <code>true</code> for checks, <code>[]</code> for lists. Returning <code>undefined</code> turns <code>Math.max</code> into <code>NaN</code>.</li>
    <li><strong>BFS level trick:</strong> handle the tree one level at a time (keep this level's nodes in one array and collect the next level into another). That is how you do level averages, zig-zag order and the right-side view.</li>
    <li><strong>Don't use <code>queue.shift()</code> on big BFS queues.</strong> It moves every remaining item, so it can cost O(n) each time and make BFS <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a>. Use the two-array level loop, or a head index.</li>
    <li><strong>Recursion uses memory:</strong> each call waiting for its children sits on the <a href="#/topic/dsa-words#w-call-stack">call stack</a>. At most h calls wait at once, so the extra space is O(h). <strong>h can be as big as n</strong> on a one-sided ("skewed") tree. In Node a simple recursive function hits a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a> (RangeError) a few thousand to about ten thousand (about 7,000–8,000 for maxDepth on Node 22) levels deep, so switch to an <a href="#/topic/dsa-words#w-iterative">iterative</a> version (a loop with your own stack) for very deep trees.</li>
    <li><strong>Nodes don't know their parent.</strong> If you need to go upward, build a parent Map, pass the parent down as an argument, or keep the current path in an array.</li>
    <li><strong>Iterative postorder is the tricky one:</strong> do node, right, left with a stack, then reverse the result.</li>
    <li><strong>Always test the empty tree (<code>null</code>) and a single node first.</strong> Ask how a BST handles duplicate values before you code.</li>
  </ul>
  <h4>Complexity &amp; when to reach for it</h4>
  <ul>
    <li><strong>Time:</strong> any full traversal (DFS or BFS) touches each node once → O(n). BST search, insert and delete walk one path → O(h): O(log n) balanced, O(n) on a skewed tree.</li>
    <li><strong>Space:</strong> recursive DFS needs O(h) for the call stack (O(log n) balanced, O(n) skewed). BFS holds about one level at a time: O(w), where w is the widest level, which can be about n / 2 (still O(n)).</li>
    <li><strong>The signal:</strong> "hierarchy / nested / parent-child" → tree · "a value about each whole subtree" → postorder (carry up) · "path from the root" → carry down · "sorted / ordered set" → BST + inorder · "level by level / shallowest / what you see from the side" → BFS · "lowest common ancestor" → recursion that reports which side found what.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Checking a BST by comparing each node only with its two children is wrong.</strong> The rule covers every node below, so pass an allowed <code>(min, max)</code> range down, starting at <code>-Infinity</code> / <code>Infinity</code> (never 0: values can be negative). Two close cousins: an empty node that returns <code>undefined</code> instead of 0 / <code>true</code> / <code>[]</code> turns <code>Math.max</code> into <code>NaN</code>, and <code>queue.shift()</code> on a big BFS queue can turn O(n) into O(n²).</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Every tree solution is the same skeleton: return a base value for null, recurse on left and right, then combine. I just decide what each call returns and how I merge the two answers."</div>
  <div class="revision-say">"To validate a BST I pass min and max bounds down, because the rule is about all descendants, not just the direct children."</div>
  <div class="revision-say">"It's O(n) time, and O(h) extra space for the recursion, where h is the height: log n if balanced, but n if the tree is a skewed chain. If it can be that deep I'd switch to an explicit stack."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The picture: a company org chart</h3>
<p>Picture your company's org chart. The CEO is at the top. Under the CEO are two managers. Under each manager are up to two more people, and so on, down to people who manage nobody.</p>
<div class="diagram"><pre>                 Asha (CEO)
                /          \\
          Bilal              Chen
         /     \\                 \\
     Divya    Eshan              Farah</pre></div>
<p>That chart is a <strong><a href="#/topic/dsa-words#w-tree">tree</a></strong>. Here is how the chart maps onto the words you will meet:</p>
<ul>
  <li>Each person is a <strong><a href="#/topic/dsa-words#w-node">node</a></strong>: a small box that holds a value (here a name) and links to the people directly under them.</li>
  <li>The person at the top (Asha) is the <strong><a href="#/topic/dsa-words#w-root-leaf">root</a></strong>. People with nobody under them (Divya, Eshan, Farah) are <strong>leaves</strong>.</li>
  <li>Bilal is Divya's <strong>parent</strong>; Divya is Bilal's <strong>child</strong>. Every person except the CEO has exactly one parent (one boss).</li>
  <li>Bilal plus everyone under him (Divya, Eshan) is itself a small org chart. That smaller tree is Bilal's <strong><a href="#/topic/dsa-words#w-subtree">subtree</a></strong>. Everyone above you is an <em>ancestor</em>; everyone below you is a <em>descendant</em>.</li>
  <li>When every person has <strong>at most two</strong> direct reports, it is a <strong><a href="#/topic/dsa-words#w-binary-tree">binary tree</a></strong>. The two slots are called <code>left</code> and <code>right</code>. Almost every interview tree question uses binary trees.</li>
</ul>
<p>In JavaScript, a node is a tiny object. The links are just properties that hold another node, or <code>null</code> when nobody is there:</p>
<pre><code class="language-js">class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val; // the value stored in this node
    this.left = left; // left child (another TreeNode), or null
    this.right = right; // right child, or null
  }
}
// The org chart above, built by hand from the bottom up
const divya = new TreeNode("Divya");
const eshan = new TreeNode("Eshan");
const farah = new TreeNode("Farah");
const bilal = new TreeNode("Bilal", divya, eshan);
const chen = new TreeNode("Chen", null, farah); // Chen has only a right child
const asha = new TreeNode("Asha", bilal, chen); // the root
console.log(asha.left.right.val); // Eshan
console.log(asha.right.left); // null</code></pre>
<p>Building trees by hand gets long, so every later code block on this page includes the same small helpers (after its main code): the <code>TreeNode</code> class plus a helper <code>treeFromArray</code>. It reads an array level by level, left to right, where <code>null</code> means "no node here". This is the same format LeetCode uses. For example <code>[1, 2, 3, null, 4]</code> means:</p>
<div class="diagram"><pre>[1, 2, 3, null, 4]

       1          level 1: 1
      / \\
     2   3        level 2: 2, 3
      \\
       4          level 3: (2 has no left child: null), 4 is 2's right child</pre></div>

<h3>What is a tree?</h3>
<p>A tree is a way of storing things in a <strong>hierarchy</strong>: one thing at the top, and each thing can have things below it. In DSA words it is a <a href="#/topic/dsa-words#w-graph">graph</a> (dots joined by lines) that is connected, has <strong>no loops</strong> (<a href="#/topic/dsa-words#w-cycle">cycles</a>), and has one chosen top node, the root. Each node holds a value and links to its <strong>children</strong>.</p>
<p>The key fact: <strong>each child is the root of its own smaller tree.</strong> Bilal's part of the org chart is a complete org chart on its own. So any question about a tree can be answered by asking the same question about the two smaller trees, then combining. That is why trees and <a href="#/topic/dsa-words#w-recursion">recursion</a> (a function that calls itself on a smaller piece) fit together so well.</p>

<h3>Anatomy</h3>
<table>
  <thead><tr><th>Word</th><th>Plain meaning</th><th>In the org chart</th></tr></thead>
  <tbody>
    <tr><td>Root</td><td>The one top node; it has no parent</td><td>Asha</td></tr>
    <tr><td>Leaf</td><td>A node with no children</td><td>Divya, Eshan, Farah</td></tr>
    <tr><td>Internal node</td><td>Any node that is not a leaf</td><td>Asha, Bilal, Chen</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-edge">Edge</a></td><td>One parent-to-child link</td><td>Asha → Bilal</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-depth-height">Depth</a> (of a node)</td><td>How many links you go <em>down</em> from the root to reach it (root depth = 0)</td><td>Eshan's depth is 2</td></tr>
    <tr><td>Height (of a node or tree)</td><td>The longest number of links from that node <em>down</em> to a leaf</td><td>Tree height is 2 (Asha → Bilal → Eshan)</td></tr>
    <tr><td>Subtree</td><td>A node plus everything under it</td><td>Bilal, Divya, Eshan</td></tr>
    <tr><td>Ancestor / descendant</td><td>Anyone above you on your path to the root / anyone below you</td><td>Asha is Eshan's ancestor</td></tr>
  </tbody>
</table>
<p>A note on counting: the table counts <em>links</em>. Many problems (LeetCode's "maximum depth") count <em>levels</em> (nodes) instead, so the same chart has "max depth 3". The two differ by exactly 1. Big-O doesn't care, but your answer to a specific problem does, so check which one is asked. On this page, <strong>h</strong> means the height counted in levels: the number of nodes on the longest root-to-leaf path.</p>

<h3>A real problem: the longest chain of command</h3>
<p>HR asks: <em>"What is the longest chain of command in the company? How many levels from the CEO down to the most junior person?"</em> For the chart above the answer is <strong>3</strong> (Asha → Bilal → Divya, or Asha → Chen → Farah).</p>

<h3>The slow way, counted in steps</h3>
<p>A first idea that ignores the tree shape: for every person, walk <em>up</em> to the CEO, counting the levels. Keep the biggest count. Nodes don't link upward, so you first need a Map from each person to their boss.</p>
<pre><code class="language-js">// Each person -&gt; their boss (null for the CEO)
const bossOf = new Map([
  ["Asha", null],
  ["Bilal", "Asha"],
  ["Chen", "Asha"],
  ["Divya", "Bilal"],
  ["Eshan", "Bilal"],
  ["Farah", "Chen"],
]);
function longestChainSlow(bossOf) {
  let longest = 0;
  let steps = 0; // counts the work, to show the cost
  for (const person of bossOf.keys()) {
    let levels = 0;
    let current = person;
    while (current !== null) {
      levels++; // count this person's level
      steps++;
      current = bossOf.get(current); // climb one level up
    }
    longest = Math.max(longest, levels);
  }
  return { longest, steps };
}
console.log(longestChainSlow(bossOf)); // { longest: 3, steps: 14 }</code></pre>
<p>It works, but count the climbing. Every person climbs their whole path to the top, and people deep down repeat the same climb as people above them. Divya and Eshan both climb through Bilal and Asha again.</p>
<ul>
  <li>6 people: 14 climbing steps. Fine.</li>
  <li>The bad case is a company shaped like one long chain (each boss has one report), with 5,000 people. Person number k climbs k levels, so the total is 1 + 2 + … + 5,000 ≈ <strong>12.5 million steps</strong>.</li>
</ul>
<p>That is <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a>: <a href="#/topic/dsa-words#w-big-o">Big-O</a> describes how the work grows with the input size n. O(n²) means twice the people, four times the work.</p>

<h3>What the tree pattern fixes</h3>
<p>Do it the way a real company would: <strong>ask downward, answer upward.</strong> The CEO asks each direct report: "how many levels is your team?" Each of them asks their own reports the same question, and so on. A person with no reports answers "1, just me". Every manager answers <em>1 + the bigger of their two reports' answers</em>.</p>
<pre><code class="language-js">class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val; // the value stored in this node
    this.left = left; // left child, or null
    this.right = right; // right child, or null
  }
}
const asha = new TreeNode("Asha",
  new TreeNode("Bilal", new TreeNode("Divya"), new TreeNode("Eshan")),
  new TreeNode("Chen", null, new TreeNode("Farah")));

function levels(person) {
  if (person === null) {
    return 0; // nobody here: an empty team has 0 levels
  }
  const leftLevels = levels(person.left); // ask the left report
  const rightLevels = levels(person.right); // ask the right report
  return 1 + Math.max(leftLevels, rightLevels); // me, plus my deeper team
}
console.log(levels(asha)); // 3</code></pre>
<p>Each person is asked exactly once and answers once. 6 people → 6 answers (plus a quick "0" for each empty slot). The 5,000-person chain → about 5,000 answers instead of 12.5 million. (A chain much deeper than that would also hit Node's recursion limit; see Mental Model, "Recursion stack ≈ tree depth".) That is <a href="#/topic/dsa-words#w-o-n">O(n)</a>: the work grows in step with the number of people. Twice the people, twice the work.</p>
<p>That shape (handle the empty case, ask the left, ask the right, combine) solves most tree questions. The rest of this page is about choosing what to return and how to combine.</p>

<h3>A second payoff: searching a sorted tree</h3>
<p>Suppose you store 1,000,000 employee IDs and want to know if ID 734,201 exists. In an unsorted array you check one by one: up to 1,000,000 checks. A <strong><a href="#/topic/dsa-words#w-bst">binary search tree (BST)</a></strong> keeps a simple rule at every node: <em>everything on the left is smaller, everything on the right is bigger</em>. At each node you compare once and go left or right, throwing away a whole side. If the tree is <a href="#/topic/dsa-words#w-balanced">balanced</a> (both sides of every node about the same size), each step halves what is left, so you need about 20 checks (2<sup>20</sup> ≈ 1,000,000). That is <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a>: doubling the data adds just one more step.</p>
<p>The catch: if you insert the IDs in sorted order into a plain BST, every new ID goes to the right of the last one, and the "tree" becomes one long chain. Then search is back to up to 1,000,000 checks. Real systems use self-balancing trees to stop that.</p>

<h3>Common tree variants</h3>
<table>
  <thead><tr><th>Variant</th><th>Its rule, in plain words</th><th>Used for</th></tr></thead>
  <tbody>
    <tr><td>Binary tree</td><td>At most 2 children per node</td><td>Most interview problems; expression trees like <code>(2 + 3) * 4</code></td></tr>
    <tr><td>Binary search tree (BST)</td><td>For every node: everything left is smaller, everything right is bigger (<code>left &lt; root &lt; right</code>)</td><td>Ordered sets and maps (when balanced)</td></tr>
    <tr><td>Balanced BST (AVL, red-black)</td><td>A BST that rotates nodes after changes so its height stays about log n</td><td>Built-in ordered maps (Java <code>TreeMap</code>, C++ <code>std::map</code>)</td></tr>
    <tr><td>B-tree / B+ tree</td><td>Many children per node, kept balanced, so few levels</td><td>Database and disk indexes (SQLite, PostgreSQL, MongoDB)</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-trie">Trie</a> (prefix tree)</td><td>Each step down adds one letter, so a path from the root spells a word</td><td>Autocomplete, dictionaries, IP routing</td></tr>
    <tr><td>Segment tree / Fenwick tree</td><td>Each node stores a total for a range of positions</td><td>Fast "sum or minimum of positions i to j" questions (mostly competitive programming)</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-heap">Heap</a></td><td>A binary tree filled level by level, where every parent is ≤ (or ≥) its children</td><td>Priority queues: "always give me the smallest next" (separate topic)</td></tr>
    <tr><td>N-ary tree</td><td>Any number of children per node</td><td>The DOM, JSON, folders on disk</td></tr>
  </tbody>
</table>

<h3>Why trees show up everywhere</h3>
<ol>
  <li><strong>Hierarchy</strong> is the natural shape of a lot of real data: org charts, file paths, categories, comment threads with replies.</li>
  <li><strong>Fast sorted operations</strong> when balanced: sets, ordered maps and "everything between A and B" queries in O(log n) steps each.</li>
  <li><strong>Recursive work matches recursive data:</strong> parsers, compilers and layout engines all walk trees.</li>
  <li><strong>UI frameworks</strong> (React, Vue, React Native, SwiftUI) keep a tree of components and views. Working out what changed between two renders is a comparison of two trees.</li>
</ol>

<h3>What "good" looks like in an interview</h3>
<ul>
  <li>You draw a small example tree before coding.</li>
  <li>You name the walk you will use: DFS preorder, inorder or postorder, or BFS.</li>
  <li>You say what each recursive call <em>returns</em> (a depth, a sum, true/false, a list of paths).</li>
  <li>You handle the base cases first: an empty tree (<code>null</code>) and a single node.</li>
  <li>You state the cost: usually O(n) time, and O(h) extra space for the recursion.</li>
  <li>You can switch from recursion to a loop with your own stack if the tree may be very deep.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>All the traces on this page use one small tree, built from <code>[1, 2, 3, 4, 5]</code>:</p>
<div class="diagram"><pre>        1
       / \\
      2   3
     / \\
    4   5</pre></div>

<h3>The "subtree solver" pattern</h3>
<p>Back to the org chart: a manager asks each of their two reports for an answer about their team, waits, then combines the two answers with their own. In code every recursive tree solution has this shape:</p>
<pre><code class="language-text">function solve(node):
  if node is null: return BASE            the empty-team answer
  leftAnswer  = solve(node.left)           ask the left report
  rightAnswer = solve(node.right)          ask the right report
  return COMBINE(node.val, leftAnswer, rightAnswer)</code></pre>
<p>Three choices define the problem:</p>
<ol>
  <li><strong>BASE</strong>: what does an empty spot (<code>null</code>) contribute? 0 for depths and sums, <code>true</code> for checks, <code>[]</code> for lists. This is the <a href="#/topic/dsa-words#w-base-case">base case</a>: the case that answers without calling itself again, so the recursion stops.</li>
  <li><strong>What do the two calls return?</strong> A depth, a sum, a true/false, a list.</li>
  <li><strong>COMBINE</strong>: how do you merge the two answers with this node? <code>1 + Math.max(...)</code>, a <code>+</code>, an <code>&amp;&amp;</code>, joining lists.</li>
</ol>
<p><strong>Trace: max depth of the sample tree.</strong> BASE is 0, COMBINE is <code>1 + Math.max(leftAnswer, rightAnswer)</code>. A call can only answer after both its children have answered, so the answers arrive bottom-up. Rows are in the order the calls finish:</p>
<div class="diagram"><pre>returns  node  leftAnswer  rightAnswer  why
1        4     0           0            leaf: 1 + max(0, 0)
1        5     0           0            leaf: 1 + max(0, 0)
2        2     1           1            1 + max(1, 1)
1        3     0           0            leaf: 1 + max(0, 0)
3        1     2           1            1 + max(2, 1)   &lt;- final answer</pre></div>
<pre><code class="language-js">function maxDepth(node) {
  if (node === null) {
    return 0; // BASE: an empty tree has 0 levels
  }
  const leftAnswer = maxDepth(node.left);
  const rightAnswer = maxDepth(node.right);
  return 1 + Math.max(leftAnswer, rightAnswer); // COMBINE
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(maxDepth(treeFromArray([1, 2, 3, 4, 5]))); // 3
console.log(maxDepth(treeFromArray([]))); // 0</code></pre>

<h3>Recursion stack ≈ tree depth</h3>
<p>While <code>maxDepth(1)</code> waits for <code>maxDepth(2)</code>, JavaScript has to remember where it was in <code>maxDepth(1)</code>. It keeps that note on the <a href="#/topic/dsa-words#w-call-stack">call stack</a>: a pile of "unfinished calls", newest on top. A call is removed from the pile when it returns. At the deepest moment of the trace above, the pile looks like this:</p>
<div class="diagram"><pre>call stack (top = running now)
maxDepth(null)   left child of 4: returns 0 at once
maxDepth(4)      waiting for its children
maxDepth(2)      waiting for 4
maxDepth(1)      waiting for 2</pre></div>
<p>The pile is only as tall as the longest root-to-leaf path, plus one for the <code>null</code> call at the bottom. So the extra memory is <strong>O(h)</strong>, where h is the height in levels, not O(n). In this case h = 3 and the pile peaks at 4.</p>
<ul>
  <li>In a <strong><a href="#/topic/dsa-words#w-balanced">balanced</a></strong> tree, h is about log₂ n. A million nodes is only about 20 levels, so the pile stays tiny.</li>
  <li>In a <strong>skewed</strong> tree (every node has only one child, so the "tree" is really one long chain), <strong>h = n</strong>. Then the pile grows to n calls, and O(h) means O(n).</li>
</ul>
<div class="diagram"><pre>skewed tree [1, null, 2, null, 3, null, 4]:   n = 4 nodes, h = 4 levels

1
 \\
  2
   \\
    3
     \\
      4</pre></div>
<p>The call stack has a fixed size. In Node, a simple recursive function like <code>maxDepth</code> runs out a few thousand to about ten thousand (about 7,000–8,000 for maxDepth on Node 22) levels deep. Then it throws <code>RangeError: Maximum call stack size exceeded</code>, called a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a>. Balanced trees never get near that. Skewed ones with many thousands of nodes do, so for those you write an <a href="#/topic/dsa-words#w-iterative">iterative</a> version: a loop with your own array as the stack (see Mechanics).</p>

<h3>The three DFS orders</h3>
<p><a href="#/topic/dsa-words#w-dfs">DFS (depth-first search)</a> means: go all the way down one branch before trying the next. With recursion it happens naturally. The only question is <em>when</em> you "visit" (do your work on) the node: before the two calls, between them, or after them.</p>
<table>
  <thead><tr><th>Order</th><th>Code shape</th><th>Sample tree gives</th><th>Use for</th></tr></thead>
  <tbody>
    <tr><td>Preorder</td><td>visit → left → right</td><td>1, 2, 4, 5, 3</td><td>Copying or saving a tree; "do something at each node before going down"</td></tr>
    <tr><td>Inorder</td><td>left → visit → right</td><td>4, 2, 5, 1, 3</td><td>A BST in sorted order; writing <code>2 + 3</code> from an expression tree</td></tr>
    <tr><td>Postorder</td><td>left → right → visit</td><td>4, 5, 2, 3, 1</td><td>Building answers from the leaves up: heights, sums, checks, deleting</td></tr>
  </tbody>
</table>
<p>Trace of all three on the sample tree. The walk itself is the same; only the moment you write the value down changes:</p>
<div class="diagram"><pre>pre so far  in so far   post so far  what just happened
1                                    arrive at 1
1 2                                  arrive at 2
1 2 4       4           4            arrive at 4: no children, so all three
1 2 4       4 2         4            back at 2, left side done
1 2 4 5     4 2 5       4 5          arrive at 5: no children, all three
1 2 4 5     4 2 5       4 5 2        back at 2, right side done
1 2 4 5     4 2 5 1     4 5 2        back at 1, left side done
1 2 4 5 3   4 2 5 1 3   4 5 2 3      arrive at 3: no children, all three
1 2 4 5 3   4 2 5 1 3   4 5 2 3 1    back at 1, right side done</pre></div>
<p>Read the "in" column carefully: 2 is written after its left side (4) is done, and 1 after its whole left subtree (4, 2, 5) is done.</p>

<h3>BFS = level-order = queue</h3>
<p><a href="#/topic/dsa-words#w-bfs">BFS (breadth-first search)</a> reads the tree level by level, like reading the org chart one row at a time: first the CEO, then everyone one level down, then the next row. The classic tool is a <a href="#/topic/dsa-words#w-queue">queue</a>: a line where the first one in is the first one out (a ticket counter). Here is the simplest version: keep this level's nodes in one array, collect their children into a second array, then swap.</p>
<div class="diagram"><pre>level values  currentLevel  nextLevel (children, left to right)
[1]           [1]           [2, 3]
[2, 3]        [2, 3]        [4, 5]
[4, 5]        [4, 5]        []          empty: stop</pre></div>
<pre><code class="language-js">function levelOrder(root) {
  const levels = [];
  if (root === null) {
    return levels; // empty tree: no levels
  }
  let currentLevel = [root];
  while (currentLevel.length &gt; 0) {
    const values = []; // this level's values, left to right
    const nextLevel = []; // children found while reading this level
    for (const node of currentLevel) {
      values.push(node.val);
      if (node.left !== null) {
        nextLevel.push(node.left);
      }
      if (node.right !== null) {
        nextLevel.push(node.right);
      }
    }
    levels.push(values);
    currentLevel = nextLevel; // move down one level
  }
  return levels;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(levelOrder(treeFromArray([1, 2, 3, 4, 5]))); // [[1], [2, 3], [4, 5]]</code></pre>
<p>Knowing where one level ends and the next begins is the whole trick. You need it for level averages, zig-zag order and the right-side view. The classic one-queue version gets the same effect by writing down <code>levelSize = queue.length</code> at the start of each level and taking exactly that many items out. Time O(n). Extra space: two levels at a time, O(w) where w is the widest level (up to about n / 2 at the bottom of a full tree, so O(n) in the worst case), plus the O(n) output.</p>

<h3>The "carry down vs carry up" decision</h3>
<table>
  <thead><tr><th>Carry down (preorder-like)</th><th>Carry up (postorder-like)</th></tr></thead>
  <tbody>
    <tr><td>The parent passes information <em>into</em> the call (depth so far, path so far, sum still needed)</td><td>The children compute and <em>return</em> answers; the parent combines them</td></tr>
    <tr><td><code>solve(node, remaining)</code></td><td><code>const leftAnswer = solve(node.left)</code></td></tr>
    <tr><td>"Path from the root" problems</td><td>"Whole subtree" problems</td></tr>
    <tr><td>Path Sum, Sum Root to Leaf, Validate BST</td><td>Max Depth, Diameter</td></tr>
  </tbody>
</table>
<p>In the org chart: carry down is the CEO's budget being split as it goes down the chain; carry up is headcounts being added up as they come back.</p>
<p><strong>Trace of carry down:</strong> does any root-to-leaf path in <code>[5, 4, 8, 11, null, 13, 4]</code> add up to 20? Each call receives "how much is still needed" and subtracts its own value before passing it on.</p>
<div class="diagram"><pre>        5
       / \\
      4   8
     /   / \\
   11   13  4

found?  node  still needed on arrival  passes down
no      5     20                       15
no      4     15                       11
yes     11    11                       leaf and 11 - 11 = 0  -&gt; true</pre></div>
<p>The search stops at the first <code>true</code>, so the right side (8, 13, 4) is never visited. The code is in Mechanics (Path Sum).</p>

<h3>BST mental model</h3>
<p>A <a href="#/topic/dsa-words#w-bst">BST</a> is a binary tree with one rule that holds at <em>every</em> node: <em>all</em> values in the left subtree are <strong>smaller</strong> than the node, and <em>all</em> values in the right subtree are <strong>bigger</strong>. A rule that must stay true the whole time like this is called an <a href="#/topic/dsa-words#w-invariant">invariant</a>. Two things follow from it:</p>
<ol>
  <li><strong>Inorder gives sorted output.</strong> Left (all smaller) comes out first, then the node, then right (all bigger), at every level.</li>
  <li><strong>Search takes O(h) steps.</strong> Compare with the node, then go left or right, ignoring the other side completely. It is the tree form of <a href="#/topic/dsa-words#w-binary-search">binary search</a>.</li>
</ol>
<p><strong>Trace: search for 7.</strong></p>
<div class="diagram"><pre>          8
        /   \\
       3     10
      / \\      \\
     1   6      14
        / \\
       4   7

found?  at node  compare   go
no      8        7 &lt; 8     left
no      3        7 &gt; 3     right
no      6        7 &gt; 6     right
yes     7        7 = 7     stop: 4 checks for 9 nodes</pre></div>
<p>The important word in the rule is <em>all</em>: the whole subtree, not just the direct children. A checker that only compares each node with its two children misses this tree:</p>
<div class="diagram"><pre>         10
        /  \\
       5    15
           /  \\
          6    20      6 is a left child of 15 (fine: 6 &lt; 15)
                       but it sits in 10's RIGHT subtree, and 6 &lt; 10: broken</pre></div>
<pre><code class="language-js">// WRONG: only checks each node against its direct children
function isBSTChildrenOnly(node) {
  if (node === null) {
    return true;
  }
  if (node.left !== null &amp;&amp; node.left.val &gt;= node.val) {
    return false;
  }
  if (node.right !== null &amp;&amp; node.right.val &lt;= node.val) {
    return false;
  }
  return isBSTChildrenOnly(node.left) &amp;&amp; isBSTChildrenOnly(node.right);
}

// RIGHT: every node must sit inside an allowed range (min, max) passed down
function isBST(node, min = -Infinity, max = Infinity) {
  if (node === null) {
    return true;
  }
  if (node.val &lt;= min || node.val &gt;= max) {
    return false; // outside the range its ancestors allow
  }
  // going left: everything must stay below this node's value
  // going right: everything must stay above it
  return isBST(node.left, min, node.val) &amp;&amp; isBST(node.right, node.val, max);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const broken = treeFromArray([10, 5, 15, null, null, 6, 20]);
console.log(isBSTChildrenOnly(broken)); // true  (wrong!)
console.log(isBST(broken)); // false (right)</code></pre>
<div class="diagram"><pre>ok?   node  allowed range (min, max)   why
yes   10    (-Infinity, Infinity)
yes   5     (-Infinity, 10)             going left from 10: must be &lt; 10
yes   15    (10, Infinity)              going right from 10: must be &gt; 10
no    6     (10, 15)                    6 is not &gt; 10  -&gt; whole answer false</pre></div>

<h3>Common base cases</h3>
<table>
  <thead><tr><th>Problem type</th><th>An empty node (<code>null</code>) returns</th><th>Why</th></tr></thead>
  <tbody>
    <tr><td>Max depth</td><td>0</td><td>An empty tree has no levels</td></tr>
    <tr><td>Sum</td><td>0</td><td>Adding nothing changes nothing</td></tr>
    <tr><td>Path count</td><td>0</td><td>No paths through an empty spot</td></tr>
    <tr><td>Validate (true/false)</td><td><code>true</code></td><td>An empty tree breaks no rules, and <code>true &amp;&amp; x</code> is just <code>x</code></td></tr>
    <tr><td>Find a node</td><td><code>null</code></td><td>Not found here</td></tr>
    <tr><td>Build a list</td><td><code>[]</code></td><td>Nothing to add</td></tr>
    <tr><td>LCA</td><td><code>null</code></td><td>Neither target is in an empty tree</td></tr>
  </tbody>
</table>

<h3>How to recognise a tree question</h3>
<ul>
  <li><strong>The input is a <code>root</code> node</strong>, or the data is nested (parent/child, folders, comments with replies, JSON, the DOM) → it is a tree. Reach for the subtree-solver shape first.</li>
  <li><strong>"For every subtree…", "height", "balanced", "diameter", "count nodes that…"</strong> → carry up (postorder).</li>
  <li><strong>"Root-to-leaf path", "path sum", "all paths"</strong> → carry down (preorder), often with a path array you add to and remove from.</li>
  <li><strong>"Sorted", "kth smallest", "valid BST", "closest value"</strong> in a BST → use the left-smaller / right-bigger rule; inorder gives sorted order.</li>
  <li><strong>"Level", "row", "minimum depth", "what you see from the right side", "zig-zag"</strong> → BFS, one level at a time.</li>
  <li><strong>"Lowest common ancestor"</strong> (the lowest shared boss of two people) → recursion that reports what each side found.</li>
  <li><strong>"Could be very deep / 100,000 nodes in a line"</strong> → plan an iterative version with your own stack.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>The core code, one piece at a time. Every block is complete: the main code comes first, then the same small helpers (the node class and <code>treeFromArray</code>), then the lines that build a tree and print the result. Paste any block into a browser console or Node to run it.</p>

<h3>Node definition</h3>
<pre><code class="language-js">class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val; // the value stored in this node
    this.left = left; // the left child: another TreeNode, or null
    this.right = right; // the right child: another TreeNode, or null
  }
}
const root = new TreeNode(1, new TreeNode(2), new TreeNode(3));
console.log(root.val); // 1
console.log(root.left.val); // 2
console.log(root.left.left); // null</code></pre>
<p><strong>Walkthrough:</strong> a node is just a value plus two links. A missing child is <code>null</code>. There is no link back to the parent; if a problem needs one, you build it yourself (see Pitfalls, "Finding parent").</p>
<p><strong>The setup helpers.</strong> Every other block on this page includes the same helpers, right after its main function(s) and before the lines that run it: this class, plus <code>treeFromArray</code> (and sometimes <code>treeToArray</code> or <code>findNode</code>). Here they are in full, with comments. <code>treeFromArray</code> is itself a small level-by-level walk: it hands out the array's values two at a time, as the left and right child of each waiting node in turn. <code>treeToArray</code> does the reverse, writing <code>null</code> for every gap. In the other blocks the same code appears without comments, under the line <code>// Helpers (same in every block; …)</code>, so you can skip past it.</p>
<pre><code class="language-js">class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val; // the value stored in this node
    this.left = left; // left child, or null if there is none
    this.right = right; // right child, or null if there is none
  }
}
// Builds a tree from an array read level by level, left to right.
// null means "no node here". [1, 2, 3, null, 4] is 1 on top, 2 and 3 under it,
// and 4 as the right child of 2.
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null; // an empty tree
  }
  const root = new TreeNode(values[0]);
  const parents = [root]; // nodes still waiting for their children, in order
  let parentIndex = 0; // which node in "parents" gets the next two values
  let i = 1; // which value in "values" comes next
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]); // this value becomes the left child
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]); // the next one becomes the right child
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
// Turns a tree back into the same kind of array, so it can be printed.
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0; // position of the next node to read in "queue"
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null); // a gap: no node here
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop(); // drop the gaps at the very end
  }
  return values;
}
const tree = treeFromArray([1, 2, 3, null, 4]);
console.log(tree.left.right.val); // 4
console.log(treeToArray(tree)); // [1, 2, 3, null, 4]</code></pre>
<p><strong>Cost:</strong> both helpers are O(n) time and O(n) space (the queue array holds every node).</p>

<h3>The four traversals</h3>
<p>The three DFS orders differ only in the line that writes the value down. Each one passes the same <code>out</code> array down, so every call adds to one shared list.</p>
<pre><code class="language-js">// Preorder (node, then left, then right)
function preorder(node, out = []) {
  if (node === null) {
    return out; // nothing to add
  }
  out.push(node.val); // visit BEFORE the children
  preorder(node.left, out);
  preorder(node.right, out);
  return out;
}

// Inorder (left, then node, then right): a BST comes out sorted
function inorder(node, out = []) {
  if (node === null) {
    return out;
  }
  inorder(node.left, out);
  out.push(node.val); // visit BETWEEN the children
  inorder(node.right, out);
  return out;
}

// Postorder (left, then right, then node): children's work is done first
function postorder(node, out = []) {
  if (node === null) {
    return out;
  }
  postorder(node.left, out);
  postorder(node.right, out);
  out.push(node.val); // visit AFTER the children
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, 5]);
console.log(preorder(root)); // [1, 2, 4, 5, 3]
console.log(inorder(root)); // [4, 2, 5, 1, 3]
console.log(postorder(root)); // [4, 5, 2, 3, 1]</code></pre>
<p>The fourth traversal is level-order (BFS). Mental Model showed the two-array version. This is the classic one-queue version you will see in most solutions. Instead of <code>queue.shift()</code> (which can be slow, see Pitfalls), it reads the queue with a <code>head</code> index that moves forward.</p>
<pre><code class="language-js">// Level-order (BFS) with one queue
function levelOrder(root) {
  const levels = [];
  if (root === null) {
    return levels;
  }
  const queue = [root];
  let head = 0; // index of the next node to take out of the queue
  while (head &lt; queue.length) {
    const levelSize = queue.length - head; // how many nodes are on this level
    const values = [];
    for (let i = 0; i &lt; levelSize; i++) {
      const node = queue[head]; // take the front node
      head++;
      values.push(node.val);
      if (node.left !== null) {
        queue.push(node.left); // children join the back of the line
      }
      if (node.right !== null) {
        queue.push(node.right);
      }
    }
    levels.push(values);
  }
  return levels;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(levelOrder(treeFromArray([1, 2, 3, 4, 5]))); // [[1], [2, 3], [4, 5]]
console.log(levelOrder(null)); // []</code></pre>
<p><strong>Walkthrough:</strong> at the start of each level, the nodes between <code>head</code> and the end of the queue are exactly that level. Writing down <code>levelSize</code> first matters: the loop adds children to the back while it runs, and those belong to the next level.</p>
<p><strong>Cost:</strong> all four are O(n) time, since each node is visited once. Extra space: the recursive ones use the call stack, O(h) (up to O(n) on a skewed tree), plus the O(n) output. The one-queue BFS never removes anything from its array (the <code>head</code> index just moves past old nodes), so its array ends up holding all n nodes: O(n) extra memory. The two-array version in Mental Model holds only two levels at a time, O(w).</p>

<h3>Iterative DFS with a stack</h3>
<p>To avoid deep recursion, do the call stack's job yourself with an array used as a <a href="#/topic/dsa-words#w-stack">stack</a> (last in, first out: <code>push</code> adds to the top, <code>pop</code> takes from the top).</p>
<pre><code class="language-js">// Iterative preorder
function preorderIter(root) {
  const out = [];
  if (root === null) {
    return out;
  }
  const stack = [root];
  while (stack.length &gt; 0) {
    const node = stack.pop(); // take the most recently added node
    out.push(node.val);
    if (node.right !== null) {
      stack.push(node.right); // push right FIRST...
    }
    if (node.left !== null) {
      stack.push(node.left); // ...so left is on top and comes out first
    }
  }
  return out;
}

// Iterative inorder: go as far left as you can, then visit, then step right.
// (Morris traversal can do this in O(1) extra space; see Interview Q&amp;A.)
function inorderIter(root) {
  const out = [];
  const stack = []; // nodes we passed on the way down, still to be visited
  let current = root;
  while (current !== null || stack.length &gt; 0) {
    while (current !== null) {
      stack.push(current); // remember it; visit after its left side
      current = current.left;
    }
    current = stack.pop(); // the leftmost node not yet visited
    out.push(current.val);
    current = current.right; // now do its right side
  }
  return out;
}

// Iterative postorder: collect node, right, left, then reverse the list
function postorderIter(root) {
  const out = [];
  if (root === null) {
    return out;
  }
  const stack = [root];
  while (stack.length &gt; 0) {
    const node = stack.pop();
    out.push(node.val);
    if (node.left !== null) {
      stack.push(node.left); // left first, so right comes out first
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  out.reverse(); // node-right-left backwards is left-right-node
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, 5]);
console.log(preorderIter(root)); // [1, 2, 4, 5, 3]
console.log(inorderIter(root)); // [4, 2, 5, 1, 3]
console.log(postorderIter(root)); // [4, 5, 2, 3, 1]</code></pre>
<div class="diagram"><pre>inorderIter on [1, 2, 3, 4, 5]

out so far   stack (top at right)  step
             1 2 4                 go left from 1 as far as possible
4            1 2                   pop 4, no right child
4 2          1                     pop 2, step right to 5
4 2          1 5                   go left from 5 (it has no left)
4 2 5        1                     pop 5
4 2 5 1                            pop 1, step right to 3
4 2 5 1 3                          push 3, pop 3: done</pre></div>
<p><strong>Cost:</strong> O(n) time each. The stack holds at most about one node per level, so O(h) extra space, the same as recursion. But an array lives in the program's main memory (called "the heap", nothing to do with the heap data structure), which is far bigger than the call stack, so a deep tree can't overflow the call stack. The postorder version also reverses its O(n) output at the end (O(n) time, done in place).</p>

<h3>Maximum depth</h3>
<pre><code class="language-js">function maxDepth(root) {
  if (root === null) {
    return 0; // empty tree: 0 levels
  }
  const leftDepth = maxDepth(root.left);
  const rightDepth = maxDepth(root.right);
  return 1 + Math.max(leftDepth, rightDepth); // this node + the deeper side
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(maxDepth(treeFromArray([3, 9, 20, null, null, 15, 7]))); // 3
console.log(maxDepth(treeFromArray([1]))); // 1</code></pre>
<p><strong>Walkthrough:</strong> the carry-up shape exactly: base 0, combine with <code>1 + max</code>. Traced step by step in Mental Model. <strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3>Diameter (longest path between any two nodes)</h3>
<p>The diameter is the most links on any path between two nodes. The path doesn't have to pass through the root. Any path has one highest node, where it "bends"; there it uses the left height plus the right height. So: compute each node's height (as in max depth), and on the way, check <code>leftHeight + rightHeight</code> at every node.</p>
<pre><code class="language-js">function diameter(root) {
  let best = 0; // longest path seen so far, in links
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight); // path bending at this node
    return 1 + Math.max(leftHeight, rightHeight); // what the parent needs
  }
  height(root);
  return best;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(diameter(treeFromArray([1, 2, 3, 4, 5]))); // 3  (4 -&gt; 2 -&gt; 1 -&gt; 3)
console.log(diameter(treeFromArray([1]))); // 0  (no links)</code></pre>
<div class="diagram"><pre>best after  node  leftHeight  rightHeight  path bending here
0           4     0           0            0 links
0           5     0           0            0 links
2           2     1           1            4 -&gt; 2 -&gt; 5: 2 links
2           3     0           0            0 links
3           1     2           1            4 -&gt; 2 -&gt; 1 -&gt; 3: 3 links</pre></div>
<p><strong>Walkthrough:</strong> each call does two jobs. It <em>updates</em> <code>best</code> with the path bending here, and it <em>returns</em> its height, because a parent can only extend one arm upward, not both. <strong>Cost:</strong> O(n) time (each node once), O(h) stack space.</p>

<h3>Validate BST (using bounds)</h3>
<pre><code class="language-js">function isValidBST(root, min = -Infinity, max = Infinity) {
  if (root === null) {
    return true; // an empty tree breaks no rules
  }
  if (root.val &lt;= min || root.val &gt;= max) {
    return false; // outside the range its ancestors allow
  }
  const leftOk = isValidBST(root.left, min, root.val); // left: below this value
  if (!leftOk) {
    return false; // stop early
  }
  return isValidBST(root.right, root.val, max); // right: above this value
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(isValidBST(treeFromArray([2, 1, 3]))); // true
console.log(isValidBST(treeFromArray([5, 1, 4, null, null, 3, 6]))); // false
console.log(isValidBST(treeFromArray([10, 5, 15, null, null, 6, 20]))); // false
console.log(isValidBST(treeFromArray([-5, -10, 0]))); // true (negatives are fine)</code></pre>
<p><strong>Walkthrough:</strong> carry down. Each node gets the range its ancestors allow. Going left tightens the top of the range to this node's value; going right tightens the bottom. A node outside its range fails the whole tree. The <code>&lt;=</code> and <code>&gt;=</code> mean equal values fail, so this version allows no duplicates (see Pitfalls). Traced in Mental Model. <strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3>Lowest Common Ancestor — generic binary tree</h3>
<p>The <a href="#/topic/dsa-words#w-lca">lowest common ancestor (LCA)</a> of two nodes is the lowest node that has both of them below it (a node counts as below itself). In the org chart: the most junior boss that both people report up to.</p>
<p><strong>Idea:</strong> ask each side "did you find p or q?". A call returns the node it found (or the LCA, if it already found both), or <code>null</code>. If the left side found one and the right side found the other, they split here, so this node is the LCA.</p>
<pre><code class="language-js">function lca(root, p, q) {
  if (root === null || root === p || root === q) {
    return root; // empty, or found one of the targets
  }
  const fromLeft = lca(root.left, p, q);
  const fromRight = lca(root.right, p, q);
  if (fromLeft !== null &amp;&amp; fromRight !== null) {
    return root; // p and q are on different sides: they meet here
  }
  if (fromLeft !== null) {
    return fromLeft; // both are on the left (or only the left found anything)
  }
  return fromRight;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function findNode(node, value) {
  if (node === null) {
    return null;
  }
  if (node.val === value) {
    return node;
  }
  const inLeft = findNode(node.left, value);
  if (inLeft !== null) {
    return inLeft;
  }
  return findNode(node.right, value);
}

const root = treeFromArray([3, 5, 1, 6, 2, 0, 8, null, null, 7, 4]);
console.log(lca(root, findNode(root, 5), findNode(root, 1)).val); // 3
console.log(lca(root, findNode(root, 7), findNode(root, 4)).val); // 2
console.log(lca(root, findNode(root, 5), findNode(root, 4)).val); // 5 (5 is above 4)</code></pre>
<div class="diagram"><pre>          3
        /   \\
       5     1
      / \\   / \\
     6   2 0   8
        / \\
       7   4

LCA(7, 4):
returns  node  fromLeft  fromRight  why
7        7     -         -          found a target: stop here
4        4     -         -          found a target
2        2     7         4          both sides found one: 2 is the LCA
2        5     null      2          only the right side found something
2        3     2         null       passes the answer up</pre></div>
<p><strong>Note:</strong> the code compares nodes by <em>reference</em> (<code>root === p</code>, the same object), not by value. That stays correct even if two nodes hold the same number. It assumes both p and q are in the tree. <strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3>LCA in BST (faster — exploits ordering)</h3>
<p>In a BST you don't need to search both sides. If both values are smaller than the current node, the LCA is on the left; if both are bigger, it is on the right. Otherwise they split here (or one of them <em>is</em> this node), so this node is the LCA.</p>
<pre><code class="language-js">function lcaBST(root, p, q) {
  let current = root;
  while (current !== null) {
    if (p.val &lt; current.val &amp;&amp; q.val &lt; current.val) {
      current = current.left; // both smaller: go left
    } else if (p.val &gt; current.val &amp;&amp; q.val &gt; current.val) {
      current = current.right; // both bigger: go right
    } else {
      return current; // they split here (or one of them is this node)
    }
  }
  return null; // only reached for an empty tree
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function findNode(node, value) {
  if (node === null) {
    return null;
  }
  if (node.val === value) {
    return node;
  }
  const inLeft = findNode(node.left, value);
  if (inLeft !== null) {
    return inLeft;
  }
  return findNode(node.right, value);
}

const root = treeFromArray([6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]);
console.log(lcaBST(root, findNode(root, 2), findNode(root, 8)).val); // 6
console.log(lcaBST(root, findNode(root, 3), findNode(root, 5)).val); // 4
console.log(lcaBST(root, findNode(root, 2), findNode(root, 4)).val); // 2</code></pre>
<p><strong>Cost:</strong> O(h) time, because it walks one path down. O(1) extra space: it is a loop, not recursion. (The <code>findNode</code> calls are only there to get the node objects for the demo.)</p>

<h3>BST insert / search / delete</h3>
<pre><code class="language-js">function insert(root, val) {
  if (root === null) {
    return new TreeNode(val); // found the empty spot: the new node goes here
  }
  if (val &lt; root.val) {
    root.left = insert(root.left, val); // smaller: belongs on the left
  } else if (val &gt; root.val) {
    root.right = insert(root.right, val); // bigger: belongs on the right
  }
  // equal: already there, so do nothing (this BST allows no duplicates)
  return root;
}

function search(root, val) {
  let current = root;
  while (current !== null &amp;&amp; current.val !== val) {
    if (val &lt; current.val) {
      current = current.left;
    } else {
      current = current.right;
    }
  }
  return current; // the node, or null if not found
}

function deleteNode(root, val) {
  if (root === null) {
    return null; // not in the tree
  }
  if (val &lt; root.val) {
    root.left = deleteNode(root.left, val);
  } else if (val &gt; root.val) {
    root.right = deleteNode(root.right, val);
  } else {
    // found it
    if (root.left === null) {
      return root.right; // 0 or 1 child: the child takes its place
    }
    if (root.right === null) {
      return root.left;
    }
    // two children: copy in the next-bigger value (the smallest in the
    // right subtree, called the inorder successor), then delete that one
    let successor = root.right;
    while (successor.left !== null) {
      successor = successor.left;
    }
    root.val = successor.val;
    root.right = deleteNode(root.right, successor.val);
  }
  return root;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

let root = null;
for (const value of [5, 3, 8, 2, 4, 7, 9]) {
  root = insert(root, value);
}
console.log(treeToArray(root)); // [5, 3, 8, 2, 4, 7, 9]
console.log(search(root, 4).val); // 4
console.log(search(root, 6)); // null
root = deleteNode(root, 3); // two children: 4 (its successor) takes its place
console.log(treeToArray(root)); // [5, 4, 8, 2, null, 7, 9]
root = deleteNode(root, 5); // deleting the root works too
console.log(treeToArray(root)); // [7, 4, 8, 2, null, null, 9]</code></pre>
<div class="diagram"><pre>delete 3 (two children):             after

        5                                5
      /   \\                            /   \\
     3     8      successor of 3       4     8
    / \\   / \\     = smallest on       /     / \\
   2   4 7   9     its right = 4     2     7   9</pre></div>
<p><strong>Walkthrough:</strong> all three walk one path down, choosing left or right by comparing. Insert always adds a new leaf. Delete has three cases: a leaf just disappears; a node with one child is replaced by that child; a node with two children takes the value of its <em>inorder successor</em> (the next bigger value), which has no left child, so deleting that one is the easy case. <strong>Cost:</strong> O(h) time each: O(log n) balanced, O(n) skewed. Space: <code>search</code> is a loop, O(1); <code>insert</code> and <code>deleteNode</code> are recursive, so O(h) stack.</p>

<h3>Path Sum (root to leaf)</h3>
<pre><code class="language-js">function hasPathSum(root, target) {
  if (root === null) {
    return false; // an empty tree has no root-to-leaf path
  }
  const remaining = target - root.val; // what the rest of the path must add up to
  if (root.left === null &amp;&amp; root.right === null) {
    return remaining === 0; // a leaf: the path ends here
  }
  return hasPathSum(root.left, remaining) || hasPathSum(root.right, remaining);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([5, 4, 8, 11, null, 13, 4]);
console.log(hasPathSum(root, 20)); // true  (5 + 4 + 11)
console.log(hasPathSum(root, 26)); // true  (5 + 8 + 13)
console.log(hasPathSum(root, 9)); // false (5 + 4 stops at 4, which is not a leaf)</code></pre>
<p><strong>Walkthrough:</strong> carry down. Each call passes on "how much is still needed". The check happens only at a leaf, because the path must end at a leaf. <code>||</code> stops as soon as one side says <code>true</code>. Traced in Mental Model. <strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3>Serialize / Deserialize (preorder + null markers)</h3>
<p>To <a href="#/topic/dsa-words#w-serialize">serialize</a> means to turn a tree into a string, so you can save it or send it, and later rebuild exactly the same tree. Write the values in preorder and write <code>#</code> for every empty spot. The <code>#</code> marks are what make the shape unambiguous.</p>
<pre><code class="language-js">function serialize(root) {
  const out = [];
  function write(node) {
    if (node === null) {
      out.push("#"); // mark the empty spot
      return;
    }
    out.push(String(node.val));
    write(node.left);
    write(node.right);
  }
  write(root);
  return out.join(",");
}

function deserialize(text) {
  const tokens = text.split(",");
  let position = 0; // the next token to read
  function read() {
    const token = tokens[position];
    position++;
    if (token === "#") {
      return null;
    }
    const node = new TreeNode(Number(token));
    node.left = read(); // the tokens that follow describe the left subtree...
    node.right = read(); // ...and then the right subtree
    return node;
  }
  return read();
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

const text = serialize(treeFromArray([1, 2, 3, null, null, 4, 5]));
console.log(text); // 1,2,#,#,3,4,#,#,5,#,#
console.log(treeToArray(deserialize(text))); // [1, 2, 3, null, null, 4, 5]</code></pre>
<p><strong>Walkthrough:</strong> reading works because preorder always gives the node first, then everything for its left side, then everything for its right side. Each <code>#</code> tells the reader "this side is finished". <strong>Cost:</strong> O(n) time each way. Space: O(n) for the string and token list, plus O(h) stack.</p>

<h3>Right-side view (last node at each level)</h3>
<p>Stand to the right of the tree: what do you see? The last node of each level. Use the BFS level loop and keep each level's last node.</p>
<pre><code class="language-js">function rightView(root) {
  const seen = [];
  if (root === null) {
    return seen;
  }
  let currentLevel = [root];
  while (currentLevel.length &gt; 0) {
    const lastNode = currentLevel[currentLevel.length - 1];
    seen.push(lastNode.val); // the rightmost node of this level
    const nextLevel = [];
    for (const node of currentLevel) {
      if (node.left !== null) {
        nextLevel.push(node.left);
      }
      if (node.right !== null) {
        nextLevel.push(node.right);
      }
    }
    currentLevel = nextLevel;
  }
  return seen;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(rightView(treeFromArray([1, 2, 3, null, 5, null, 4]))); // [1, 3, 4]
console.log(rightView(treeFromArray([1, 2, 3, 4]))); // [1, 3, 4]</code></pre>
<p><strong>Walkthrough:</strong> the second example is the trap. Level 3 has only the node 4, and it hangs on the <em>left</em> side, under 2. You still see it from the right, because nothing is in front of it. <strong>Cost:</strong> O(n) time, O(w) space for two levels.</p>

<h3>Convert sorted array to balanced BST</h3>
<p>Pick the middle value as the root. Everything left of it in the array is smaller (goes in the left subtree), everything right of it is bigger. Repeat on each half. Splitting the problem in halves and solving each half the same way is called <a href="#/topic/dsa-words#w-divide-and-conquer">divide and conquer</a>.</p>
<pre><code class="language-js">function sortedArrayToBST(nums, low = 0, high = nums.length - 1) {
  if (low &gt; high) {
    return null; // empty range: no node
  }
  const mid = Math.floor((low + high) / 2); // middle position of this range
  const node = new TreeNode(nums[mid]);
  node.left = sortedArrayToBST(nums, low, mid - 1); // smaller half
  node.right = sortedArrayToBST(nums, mid + 1, high); // bigger half
  return node;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

console.log(treeToArray(sortedArrayToBST([-10, -3, 0, 5, 9]))); // [0, -10, 5, null, -3, null, 9]</code></pre>
<p><strong>Cost:</strong> O(n) time (one node per value). Space: O(n) for the new nodes, plus O(log n) stack, because each call halves the range, so the recursion is only about log₂ n deep.</p>

<h3>Build tree from preorder + inorder</h3>
<p>Preorder's first value is the root. Find that value in the inorder list: everything before it is the left subtree, everything after it is the right subtree. Repeat. A Map from value to inorder position makes "find it" one step instead of a search. This needs all values to be different.</p>
<pre><code class="language-js">function buildTree(preorder, inorder) {
  const inorderIndex = new Map(); // value -&gt; its position in inorder
  for (let i = 0; i &lt; inorder.length; i++) {
    inorderIndex.set(inorder[i], i);
  }
  let preorderPosition = 0; // next value in preorder = next root to place
  function build(low, high) {
    if (low &gt; high) {
      return null; // no values in this inorder range
    }
    const rootValue = preorder[preorderPosition];
    preorderPosition++;
    const node = new TreeNode(rootValue);
    const mid = inorderIndex.get(rootValue); // splits inorder into left | right
    node.left = build(low, mid - 1); // must come first: preorder lists left before right
    node.right = build(mid + 1, high);
    return node;
  }
  return build(0, inorder.length - 1);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

const root = buildTree([3, 9, 20, 15, 7], [9, 3, 15, 20, 7]);
console.log(treeToArray(root)); // [3, 9, 20, null, null, 15, 7]</code></pre>
<div class="diagram"><pre>preorder [3, 9, 20, 15, 7]     inorder [9, 3, 15, 20, 7]

node made  inorder range   left part | right part
3          9 3 15 20 7     9         | 15 20 7
9          9               -         | -
20         15 20 7         15        | 7
15         15              -         | -
7          7               -         | -</pre></div>
<p><strong>Cost:</strong> O(n) time (each value once, with an O(1) average Map lookup). Space: O(n) for the Map and nodes, plus O(h) stack.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea, a short trace, code you can paste and run, and its cost in words.</p>

<h3 id="ex-1">Example 1: Maximum Path Sum (any node to any node)</h3>
<p><strong>The problem:</strong> every node holds a number, which may be negative. A "path" is any chain of linked nodes, going up and then down, using each node at most once. It doesn't have to touch the root or a leaf. Find the biggest total any path can have. For <code>[-10, 9, 20, null, null, 15, 7]</code> the answer is 42 (15 → 20 → 7).</p>
<p><strong>The idea:</strong> the same two-job trick as diameter. At each node, the best path that <em>bends</em> here is <code>node.val + leftGain + rightGain</code>; update a running best with it. But a parent can only continue <em>one</em> arm through this node, so return <code>node.val + the bigger gain</code>. If a side's gain is negative, use 0 instead: it is better to not go that way at all.</p>
<div class="diagram"><pre>       -10
       /  \\
      9    20
          /  \\
         15   7

returns  node  leftGain  rightGain  path bending here    best so far
9        9     0         0          9                    9
15       15    0         0          15                   15
7        7     0         0          7                    15
35       20    15        7          15 + 20 + 7 = 42     42
25       -10   9         35         9 - 10 + 35 = 34     42</pre></div>
<pre><code class="language-js">function maxPathSum(root) {
  let best = -Infinity; // any real path beats this, even an all-negative one
  function gain(node) {
    if (node === null) {
      return 0;
    }
    const leftGain = Math.max(0, gain(node.left)); // a negative side is worth skipping
    const rightGain = Math.max(0, gain(node.right));
    best = Math.max(best, node.val + leftGain + rightGain); // path bending here
    return node.val + Math.max(leftGain, rightGain); // parent can extend only one arm
  }
  gain(root);
  return best;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(maxPathSum(treeFromArray([-10, 9, 20, null, null, 15, 7]))); // 42
console.log(maxPathSum(treeFromArray([1, 2, 3]))); // 6
console.log(maxPathSum(treeFromArray([-3]))); // -3</code></pre>
<p>Each call <em>updates</em> the global best and <em>returns</em> the best one-armed extension to its parent. "Two jobs per call" is the postorder pattern to remember. Starting <code>best</code> at <code>-Infinity</code> (not 0) matters: in <code>[-3]</code> the only path is -3.</p>
<p><strong>Cost:</strong> O(n) time, each node once. O(h) stack space.</p>

<h3 id="ex-2">Example 2: Symmetric Tree</h3>
<p><strong>The problem:</strong> is the tree a mirror image of itself, down the middle? <code>[1, 2, 2, 3, 4, 4, 3]</code> is; <code>[1, 2, 2, null, 3, null, 3]</code> is not.</p>
<p><strong>The idea:</strong> compare two subtrees at once, as a pair. Two trees are mirrors if their roots are equal, the first one's left mirrors the second one's right, and the first one's right mirrors the second one's left. Then check whether the root's left and right subtrees are mirrors.</p>
<div class="diagram"><pre>        1
      /   \\
     2     2
    / \\   / \\
   3   4 4   3

result  pair compared   why
true    (3, 3)          equal, both have no children
true    (4, 4)          equal, both have no children
true    (2, 2)          equal; outer pair (3, 3) and inner pair (4, 4) match</pre></div>
<pre><code class="language-js">function isSymmetric(root) {
  function isMirror(a, b) {
    if (a === null &amp;&amp; b === null) {
      return true; // both empty: mirrors
    }
    if (a === null || b === null) {
      return false; // only one is empty
    }
    return a.val === b.val
      &amp;&amp; isMirror(a.left, b.right) // outside pair
      &amp;&amp; isMirror(a.right, b.left); // inside pair
  }
  if (root === null) {
    return true; // an empty tree is symmetric
  }
  return isMirror(root.left, root.right);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(isSymmetric(treeFromArray([1, 2, 2, 3, 4, 4, 3]))); // true
console.log(isSymmetric(treeFromArray([1, 2, 2, null, 3, null, 3]))); // false</code></pre>
<p><strong>Cost:</strong> O(n) time, each node compared once. O(h) stack space.</p>

<h3 id="ex-3">Example 3: Zig-zag level order</h3>
<p><strong>The problem:</strong> list the values level by level, but alternate direction: the first level left to right, the next right to left, and so on. For <code>[3, 9, 20, null, null, 15, 7]</code>: <code>[[3], [20, 9], [15, 7]]</code>.</p>
<p><strong>The idea:</strong> do normal BFS one level at a time. Read each level left to right, and on every second level reverse that level's list before saving it.</p>
<div class="diagram"><pre>level saved  read left to right  direction
[3]          [3]                 left to right
[20, 9]      [9, 20]             right to left: reversed
[15, 7]      [15, 7]             left to right</pre></div>
<pre><code class="language-js">function zigzag(root) {
  const out = [];
  if (root === null) {
    return out;
  }
  let currentLevel = [root];
  let leftToRight = true;
  while (currentLevel.length &gt; 0) {
    const values = [];
    const nextLevel = [];
    for (const node of currentLevel) {
      values.push(node.val); // always read left to right
      if (node.left !== null) {
        nextLevel.push(node.left);
      }
      if (node.right !== null) {
        nextLevel.push(node.right);
      }
    }
    if (!leftToRight) {
      values.reverse(); // flip this level: one pass, in place
    }
    out.push(values);
    leftToRight = !leftToRight; // switch direction for the next level
    currentLevel = nextLevel;
  }
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(zigzag(treeFromArray([3, 9, 20, null, null, 15, 7]))); // [[3], [20, 9], [15, 7]]
console.log(zigzag(treeFromArray([1, 2, 3, 4, 5, 6, 7]))); // [[1], [3, 2], [4, 5, 6, 7]]</code></pre>
<p>A common version adds right-to-left values with <code>values.unshift(...)</code> (add at the front). That works, but each <code>unshift</code> shifts every value already in the list, so a level of w values costs about w² / 2 moves. Reversing once at the end costs w moves.</p>
<p><strong>Cost:</strong> O(n) time. Space: two levels at a time, O(w), plus the O(n) output.</p>

<h3 id="ex-4">Example 4: Count Univalue Subtrees</h3>
<p><strong>The problem:</strong> a "univalue" subtree is one where every node holds the same value. Count how many subtrees are univalue (every leaf counts as one). For <code>[5, 1, 5, 5, 5, null, 5]</code> the answer is 4.</p>
<p><strong>The idea:</strong> carry up a true/false: "is my subtree univalue?". A node's subtree is univalue if both children's subtrees are, and each existing child has the same value as the node. Each time the answer is true, add 1 to a counter. Ask <em>both</em> children before deciding, so that every subtree below gets counted.</p>
<div class="diagram"><pre>         5
       /   \\
      1     5
     / \\     \\
    5   5     5

univalue?  node (position)    why                       count
yes        5 (under 1, left)  leaf                      1
yes        5 (under 1, right) leaf                      2
no         1                  children are 5, not 1     2
yes        5 (bottom right)   leaf                      3
yes        5 (right of root)  child 5 matches           4
no         5 (root)           left side is not          4</pre></div>
<pre><code class="language-js">function countUnivalSubtrees(root) {
  let count = 0;
  function isUnival(node) {
    if (node === null) {
      return true; // an empty spot doesn't break anything
    }
    const leftIsUnival = isUnival(node.left); // ask BOTH sides first,
    const rightIsUnival = isUnival(node.right); // so every subtree gets counted
    if (!leftIsUnival || !rightIsUnival) {
      return false;
    }
    if (node.left !== null &amp;&amp; node.left.val !== node.val) {
      return false;
    }
    if (node.right !== null &amp;&amp; node.right.val !== node.val) {
      return false;
    }
    count++; // this whole subtree has one value
    return true;
  }
  isUnival(root);
  return count;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(countUnivalSubtrees(treeFromArray([5, 1, 5, 5, 5, null, 5]))); // 4
console.log(countUnivalSubtrees(treeFromArray([5, 5, 5, 5, 5, null, 5]))); // 6</code></pre>
<p><strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3 id="ex-5">Example 5: Flatten BT to linked list (preorder)</h3>
<p><strong>The problem:</strong> rearrange the tree, <a href="#/topic/dsa-words#w-in-place">in place</a> (reusing the same nodes, no new ones), into a single chain that goes only right, in preorder order. Every <code>left</code> becomes <code>null</code>. <code>[1, 2, 5, 3, 4, null, 6]</code> becomes 1 → 2 → 3 → 4 → 5 → 6.</p>
<p><strong>The idea:</strong> build the chain backwards. Visit nodes in the exact reverse of preorder (right, then left, then the node). Keep <code>prev</code> = the start of the chain built so far. Each node points its <code>right</code> at <code>prev</code>, clears its <code>left</code>, and becomes the new <code>prev</code>. Because both children are finished before the node is rewired, nothing is lost.</p>
<div class="diagram"><pre>        1
       / \\
      2   5
     / \\   \\
    3   4   6

chain after (prev first)   node rewired
6                          6
5 6                        5
4 5 6                      4
3 4 5 6                    3
2 3 4 5 6                  2
1 2 3 4 5 6                1</pre></div>
<pre><code class="language-js">function flatten(root) {
  let prev = null; // the front of the chain built so far
  function visit(node) {
    if (node === null) {
      return;
    }
    visit(node.right); // reverse preorder: right first...
    visit(node.left); // ...then left...
    node.right = prev; // ...then this node joins the front of the chain
    node.left = null;
    prev = node;
  }
  visit(root);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

const root = treeFromArray([1, 2, 5, 3, 4, null, 6]);
flatten(root);
console.log(treeToArray(root)); // [1, null, 2, null, 3, null, 4, null, 5, null, 6]</code></pre>
<p><strong>Cost:</strong> O(n) time. O(h) stack space; no new nodes.</p>

<h3 id="ex-6">Example 6: Kth smallest in BST</h3>
<p><strong>The problem:</strong> given a BST and a number k, return the k-th smallest value (k = 1 is the smallest).</p>
<p><strong>The idea:</strong> inorder on a BST gives values in sorted order. So walk inorder and stop at the k-th value you visit. The iterative inorder lets you stop the moment you reach it, without visiting the rest.</p>
<div class="diagram"><pre>          5
         / \\
        3   6
       / \\
      2   4
     /
    1

answer  visited in order   count
-       1                  1
-       2                  2
3       3                  3 = k: stop</pre></div>
<pre><code class="language-js">function kthSmallest(root, k) {
  const stack = [];
  let current = root;
  let visitedCount = 0;
  while (current !== null || stack.length &gt; 0) {
    while (current !== null) {
      stack.push(current); // go as far left (smaller) as possible
      current = current.left;
    }
    current = stack.pop(); // the next value in sorted order
    visitedCount++;
    if (visitedCount === k) {
      return current.val;
    }
    current = current.right;
  }
  return null; // k is bigger than the number of nodes
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([5, 3, 6, 2, 4, null, null, 1]);
console.log(kthSmallest(root, 3)); // 3
console.log(kthSmallest(root, 1)); // 1
console.log(kthSmallest(root, 10)); // null</code></pre>
<p><strong>Cost:</strong> O(h + k) time: about h steps to reach the smallest value, then k more visits. O(h) space for the stack. If k is bigger than the tree, it visits everything and returns <code>null</code>.</p>

<h3 id="ex-7">Example 7: All Root-to-Leaf paths</h3>
<p><strong>The problem:</strong> list every path from the root down to a leaf, as strings like <code>"1-&gt;2-&gt;5"</code>.</p>
<p><strong>The idea:</strong> carry the current path down in one array. Add the node on the way in; at a leaf, save a copy of the path as a string; remove the node on the way out so the array is ready for the next branch. "Add, explore, remove" is called <a href="#/topic/dsa-words#w-backtracking">backtracking</a>.</p>
<div class="diagram"><pre>     1
    / \\
   2   3
    \\
     5

saved           path array  step
                [1]         arrive 1
                [1, 2]      arrive 2
"1-&gt;2-&gt;5"       [1, 2, 5]   arrive 5: a leaf, save it
                [1, 2]      leave 5 (pop)
                [1]         leave 2 (pop)
"1-&gt;3"          [1, 3]      arrive 3: a leaf, save it</pre></div>
<pre><code class="language-js">function binaryTreePaths(root) {
  const out = [];
  const path = []; // the nodes from the root down to where we are now
  function visit(node) {
    if (node === null) {
      return;
    }
    path.push(node.val); // step in
    if (node.left === null &amp;&amp; node.right === null) {
      out.push(path.join("-&gt;")); // a leaf: save this path
    } else {
      visit(node.left);
      visit(node.right);
    }
    path.pop(); // step back out (backtrack)
  }
  visit(root);
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(binaryTreePaths(treeFromArray([1, 2, 3, null, 5]))); // ["1-&gt;2-&gt;5", "1-&gt;3"]</code></pre>
<p><strong>Cost:</strong> visiting is O(n), but each saved path is a new string up to h values long, so building the output costs O(L × h) in total for L leaves (up to O(n × h); on a balanced tree that is O(n log n)). Space: O(h) for the path and the stack, plus the output itself.</p>

<h3 id="ex-8">Example 8: Lowest Common Ancestor in BST</h3>
<p><strong>The problem:</strong> in a BST, find the lowest node that has both p and q in its subtree (a node counts as in its own subtree).</p>
<p><strong>The idea:</strong> start at the root. If both values are smaller, the answer is on the left. If both are bigger, it is on the right. Otherwise this is the split point: one goes left and one goes right (or one of them is this node), so this is the LCA.</p>
<div class="diagram"><pre>            6
          /   \\
         2     8
        / \\   / \\
       0   4 7   9
          / \\
         3   5

LCA(3, 5):
answer  at node  compare with 3 and 5     go
-       6        both smaller             left
-       2        both bigger              right
4       4        3 smaller, 5 bigger      split: answer</pre></div>
<pre><code class="language-js">function lowestCommonAncestor(root, p, q) {
  let current = root;
  while (current !== null) {
    if (p.val &lt; current.val &amp;&amp; q.val &lt; current.val) {
      current = current.left; // both smaller
    } else if (p.val &gt; current.val &amp;&amp; q.val &gt; current.val) {
      current = current.right; // both bigger
    } else {
      return current; // split point
    }
  }
  return null; // empty tree
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function findNode(node, value) {
  if (node === null) {
    return null;
  }
  if (node.val === value) {
    return node;
  }
  const inLeft = findNode(node.left, value);
  if (inLeft !== null) {
    return inLeft;
  }
  return findNode(node.right, value);
}

const root = treeFromArray([6, 2, 8, 0, 4, 7, 9, null, null, 3, 5]);
console.log(lowestCommonAncestor(root, findNode(root, 3), findNode(root, 5)).val); // 4
console.log(lowestCommonAncestor(root, findNode(root, 0), findNode(root, 9)).val); // 6</code></pre>
<p><strong>Cost:</strong> O(h) time, one path down. O(1) extra space, because it is a loop. Compare the generic-tree LCA in Mechanics, which must search both sides: O(n).</p>

<h3 id="ex-9">Example 9: Diameter via height memoization</h3>
<p><strong>The problem:</strong> the diameter is the number of links on the longest path between any two nodes. It may not pass through the root.</p>
<p><strong>The idea:</strong> the slow way calls a separate <code>height()</code> function at every node, recomputing the same heights again and again (see Pitfalls, Anti-pattern 2). Instead, compute each height once, bottom-up, and check <code>leftHeight + rightHeight</code> while you have them. The title says "memoization": strictly, <a href="#/topic/dsa-words#w-memoization">memoization</a> means saving answers in a cache to reuse them. Nothing is cached here; each height is simply computed once and handed straight up to the parent, which gives the same saving.</p>
<div class="diagram"><pre>          1
         /
        2
       / \\
      4   5
     /     \\
    6       7

best after  node  leftHeight  rightHeight
0           6     0           0
1           4     1           0
1           7     0           0
1           5     0           1
4           2     2           2     6-4-2-5-7: 4 links
4           1     3           0     the root's own best is only 3</pre></div>
<pre><code class="language-js">function diameterOfBinaryTree(root) {
  let best = 0;
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight); // longest path bending here
    return 1 + Math.max(leftHeight, rightHeight);
  }
  height(root);
  return best;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(diameterOfBinaryTree(treeFromArray([1, 2, null, 4, 5, 6, null, null, 7]))); // 4
console.log(diameterOfBinaryTree(treeFromArray([1, 2, 3, 4, 5]))); // 3</code></pre>
<p><strong>Cost:</strong> O(n) time, O(h) stack space.</p>

<h3 id="ex-10">Example 10: Sum-Root-to-Leaf Numbers</h3>
<p><strong>The problem:</strong> each node holds a digit 0–9. Each root-to-leaf path spells a number (1 → 2 → 3 spells 123). Return the sum of all those numbers. For <code>[4, 9, 0, 5, 1]</code>: 495 + 491 + 40 = 1026.</p>
<p><strong>The idea:</strong> carry the number-so-far down. Going one level down "appends a digit": <code>numberSoFar * 10 + node.val</code>. At a leaf, return the finished number. Each node returns the sum of its children's results.</p>
<div class="diagram"><pre>       4
      / \\
     9   0
    / \\
   5   1

returns  node  numberSoFar on arrival  becomes
495      5     49                      495 (leaf)
491      1     49                      491 (leaf)
986      9     4                       49, returns 495 + 491
40       0     4                       40 (leaf)
1026     4     0                       4, returns 986 + 40</pre></div>
<pre><code class="language-js">function sumNumbers(root) {
  function visit(node, numberSoFar) {
    if (node === null) {
      return 0; // no path here
    }
    const number = numberSoFar * 10 + node.val; // append this digit
    if (node.left === null &amp;&amp; node.right === null) {
      return number; // a leaf: the number is complete
    }
    return visit(node.left, number) + visit(node.right, number);
  }
  return visit(root, 0);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(sumNumbers(treeFromArray([1, 2, 3]))); // 25  (12 + 13)
console.log(sumNumbers(treeFromArray([4, 9, 0, 5, 1]))); // 1026</code></pre>
<p><strong>Cost:</strong> O(n) time, O(h) stack space. Watch out for very long paths: see Pitfalls, "Numerical overflow in path sums".</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: an empty tree, one node, a tree that is really a long chain, and so on. Each item says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Empty tree</h3>
<p><strong>What goes wrong:</strong> the most common thing people forget. An empty tree is just <code>root === null</code>. Code that reads <code>root.val</code> or <code>root.left</code> first throws a TypeError.</p>
<p><strong>Tiny example:</strong> <code>maxDepth(null)</code> should be 0, <code>levelOrder(null)</code> should be <code>[]</code>, and <code>isValidBST(null)</code> should be <code>true</code>.</p>
<pre><code class="language-js">function rootValueUnsafe(root) {
  return root.val; // throws when root is null
}
function maxDepth(root) {
  if (root === null) {
    return 0; // handle the empty tree first
  }
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right));
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

try {
  rootValueUnsafe(treeFromArray([]));
} catch (error) {
  console.log(error.name); // TypeError
}
console.log(maxDepth(treeFromArray([]))); // 0</code></pre>
<p><strong>Fix:</strong> decide what an empty tree returns, and check <code>null</code> at the very top of every function.</p>

<h3>Single-node tree</h3>
<p><strong>What goes wrong:</strong> with one node, the root is also a leaf. Code that assumes a child exists crashes, and "count the links" answers must be 0.</p>
<p><strong>Tiny example:</strong> for <code>[1]</code>, max depth is 1 (one level) but the diameter is 0 (no links). Path sum with target 1 is <code>true</code>.</p>
<pre><code class="language-js">function diameter(root) {
  let best = 0;
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight);
    return 1 + Math.max(leftHeight, rightHeight);
  }
  height(root);
  return best;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(diameter(treeFromArray([1]))); // 0</code></pre>
<p><strong>Fix:</strong> test every solution on <code>[]</code> and <code>[1]</code> before anything else.</p>

<h3>Skewed tree (every node has only one child)</h3>
<p><strong>What goes wrong:</strong> the tree is really a linked list, so its height h equals n. Recursion then goes n calls deep, and the O(h) stack space is O(n). With tens of thousands of nodes, Node throws a RangeError (stack overflow). (A <a href="#/topic/dsa-words#w-linked-list">linked list</a> is a chain of nodes where each points to the next.)</p>
<p><strong>Tiny example:</strong> a chain of 100,000 nodes.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// A skewed tree: each node has only a right child
let root = null;
for (let value = 100000; value &gt;= 1; value--) {
  root = new TreeNode(value, null, root); // put each new node on top of the chain
}

function maxDepthRecursive(node) {
  if (node === null) {
    return 0;
  }
  return 1 + Math.max(maxDepthRecursive(node.left), maxDepthRecursive(node.right));
}

// Iterative: walk the tree level by level, so there is no call-stack growth
function maxDepthIterative(root) {
  let depth = 0;
  let currentLevel = [];
  if (root !== null) {
    currentLevel.push(root);
  }
  while (currentLevel.length &gt; 0) {
    depth++; // one more level
    const nextLevel = [];
    for (const node of currentLevel) {
      if (node.left !== null) {
        nextLevel.push(node.left);
      }
      if (node.right !== null) {
        nextLevel.push(node.right);
      }
    }
    currentLevel = nextLevel;
  }
  return depth;
}

try {
  maxDepthRecursive(root);
} catch (error) {
  console.log(error.name); // RangeError
}
console.log(maxDepthIterative(root)); // 100000</code></pre>
<p><strong>Fix:</strong> for inputs that may be deep, use a loop with your own stack (DFS) or a level-by-level loop (BFS). Your own array lives in the program's main memory, which is much larger than the call stack. Two things people suggest that are not real fixes: <em>trampolining</em> (the function returns "what to do next" to a loop instead of calling itself, sometimes spread out with <code>setImmediate</code>) does avoid the deep stack, but it is a rewrite into a loop-driven form, not a bigger stack. And <code>node --stack-size=…</code> raises the limit, but setting it beyond what the operating system gives the thread can crash the whole process, so don't rely on it.</p>

<h3>Duplicates</h3>
<p><strong>What goes wrong:</strong> the BST rule <code>left &lt; root &lt; right</code> has no place for a value equal to the root. Different code bases choose differently: "duplicates go right", "duplicates go left", "store a count in the node", or "no duplicates at all". If you guess and the interviewer meant a different rule, your insert and validate disagree with their tests.</p>
<p><strong>Tiny example:</strong> inserting 5 into a BST that already has 5: the strict version in Mechanics ignores it; a "duplicates go right" version adds a second 5 in the right subtree.</p>
<p><strong>Fix:</strong> ask before coding. The strict <code>left &lt; root &lt; right</code> version (no duplicates) is the safe default.</p>

<h3>Inorder of BST is NOT strictly increasing if duplicates exist</h3>
<p><strong>What goes wrong:</strong> a popular way to validate a BST is "walk it inorder and check each value is bigger than the one before". With duplicates allowed, a valid tree gives equal neighbours, so the strict check says "invalid". Changing it to "bigger or equal" is not enough either: it can't tell which side a duplicate sits on.</p>
<p><strong>Tiny example:</strong> under the rule "duplicates go right", <code>[2, null, 2]</code> (second 2 on the right) is valid and <code>[2, 2]</code> (second 2 on the left) is not. Both give the inorder list <code>[2, 2]</code>.</p>
<pre><code class="language-js">function inorder(node, out = []) {
  if (node === null) {
    return out;
  }
  inorder(node.left, out);
  out.push(node.val);
  inorder(node.right, out);
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(inorder(treeFromArray([2, null, 2]))); // [2, 2]  valid if duplicates go right
console.log(inorder(treeFromArray([2, 2]))); // [2, 2]  invalid under that rule</code></pre>
<p><strong>Fix:</strong> pin down the duplicate rule, then validate with bounds that match it. For "duplicates go right": left must be <code>&lt; node</code>, right must be <code>&gt;= node</code>.</p>

<h3>BST validation with Number boundaries</h3>
<p><strong>What goes wrong:</strong> starting the allowed range at 0 (or any made-up number) rejects real values below it.</p>
<p><strong>Tiny example:</strong> <code>[-5, -10, 0]</code> is a valid BST, but a lower bound of 0 rejects the root at once.</p>
<pre><code class="language-js">function isValidBST(node, min, max) {
  if (node === null) {
    return true;
  }
  if (node.val &lt;= min || node.val &gt;= max) {
    return false;
  }
  return isValidBST(node.left, min, node.val) &amp;&amp; isValidBST(node.right, node.val, max);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([-5, -10, 0]);
console.log(isValidBST(root, 0, Infinity)); // false (wrong: 0 is a bad starting bound)
console.log(isValidBST(root, -Infinity, Infinity)); // true</code></pre>
<p><strong>Fix:</strong> start at <code>-Infinity</code> and <code>Infinity</code>, which work in JavaScript. In languages without them, use the type's own limits (Java's <code>Long.MIN_VALUE</code> / <code>Long.MAX_VALUE</code>) or pass <code>null</code> to mean "no limit".</p>

<h3>Level-order with <code>shift()</code></h3>
<p><strong>What goes wrong:</strong> <code>array.shift()</code> removes the first item, and the language rules say every remaining item moves down one place. That can cost O(n) per call. V8 is sometimes able to skip that work on small arrays, but you can't count on it. BFS calls <code>shift()</code> once per node, so it can become O(n²) overall.</p>
<p><strong>Tiny example:</strong> on Node 22, emptying a 100,000-item array with <code>shift()</code> took about 0.6 seconds, and a 1,000,000-item array about 60 seconds. Reading the same arrays with a moving index took under a millisecond.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

// O(n) BFS: read with a head index instead of shift()
const root = treeFromArray([1, 2, 3, 4, 5]);
const queue = [root];
let head = 0; // index of the next node to take
const order = [];
while (head &lt; queue.length) {
  const node = queue[head];
  head++;
  order.push(node.val);
  if (node.left !== null) {
    queue.push(node.left);
  }
  if (node.right !== null) {
    queue.push(node.right);
  }
}
console.log(order); // [1, 2, 3, 4, 5]</code></pre>
<p><strong>Fix:</strong> use a head index (as above), or the two-array level loop from Mental Model, or a real <a href="#/topic/dsa-words#w-deque">deque</a> (a double-ended queue class with O(1) removal from the front). One trade-off: the head-index array never shrinks, so it ends up holding all n nodes (O(n) memory). The two-array loop only holds two levels.</p>

<h3>Postorder iterative is tricky</h3>
<p><strong>What goes wrong:</strong> in postorder, a node must wait until <em>both</em> children are done. With a single stack, when you see a node again you can't tell whether you are coming back from its left side (go right next) or from its right side (visit it now).</p>
<p><strong>Tiny example:</strong> the easy approach (node, right, left, then reverse; see Mechanics) gives the right <em>list</em>, but it does not "visit" each node at the true postorder moment, so it can't be used when work must happen as each node finishes (like freeing it). For that, remember the last node you visited:</p>
<pre><code class="language-js">// True postorder: each node is visited only after both its children
function postorderTrue(root) {
  const out = [];
  const stack = [];
  let current = root;
  let lastVisited = null; // the node we visited most recently
  while (current !== null || stack.length &gt; 0) {
    while (current !== null) {
      stack.push(current); // go down the left side
      current = current.left;
    }
    const top = stack[stack.length - 1]; // look at it, don't remove yet
    const rightIsPending = top.right !== null &amp;&amp; top.right !== lastVisited;
    if (rightIsPending) {
      current = top.right; // the right side isn't done yet: do it first
    } else {
      out.push(top.val); // both sides done: visit now
      lastVisited = top;
      stack.pop();
    }
  }
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(postorderTrue(treeFromArray([1, 2, 3, 4, 5]))); // [4, 5, 2, 3, 1]</code></pre>
<p><strong>Fix:</strong> if you only need the list, use node-right-left and reverse. If you need the real visiting moment, use the "last visited" check above (or push each node with a "children done?" flag). Both are O(n) time and O(h) stack space.</p>

<h3>Mutating during traversal</h3>
<p><strong>What goes wrong:</strong> changing the tree while you walk it. BST delete may <em>copy</em> a later value into a node you have already visited, so that value is never checked.</p>
<p><strong>Tiny example:</strong> delete every even number from the BST <code>[2, 1, 4]</code> while walking it inorder. Deleting 2 copies 4 into the root (which was just visited), so 4 is never seen and survives.</p>
<pre><code class="language-js">function insert(root, val) {
  if (root === null) {
    return new TreeNode(val);
  }
  if (val &lt; root.val) {
    root.left = insert(root.left, val);
  } else if (val &gt; root.val) {
    root.right = insert(root.right, val);
  }
  return root;
}
function deleteNode(root, val) {
  if (root === null) {
    return null;
  }
  if (val &lt; root.val) {
    root.left = deleteNode(root.left, val);
  } else if (val &gt; root.val) {
    root.right = deleteNode(root.right, val);
  } else {
    if (root.left === null) {
      return root.right;
    }
    if (root.right === null) {
      return root.left;
    }
    let successor = root.right;
    while (successor.left !== null) {
      successor = successor.left;
    }
    root.val = successor.val; // copies a LATER value into this node
    root.right = deleteNode(root.right, successor.val);
  }
  return root;
}
function inorderVisit(node, visit) {
  if (node === null) {
    return;
  }
  inorderVisit(node.left, visit);
  visit(node);
  inorderVisit(node.right, visit);
}
function inorderValues(root) {
  const values = [];
  inorderVisit(root, function (node) {
    values.push(node.val);
  });
  return values;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

// BAD: delete while walking
let treeA = treeFromArray([2, 1, 4]);
inorderVisit(treeA, function (node) {
  if (node.val % 2 === 0) {
    treeA = deleteNode(treeA, node.val);
  }
});
console.log(inorderValues(treeA)); // [1, 4]  (4 was missed)

// GOOD: collect first, then delete
let treeB = treeFromArray([2, 1, 4]);
const toDelete = inorderValues(treeB).filter(function (value) {
  return value % 2 === 0;
});
for (const value of toDelete) {
  treeB = deleteNode(treeB, value);
}
console.log(inorderValues(treeB)); // [1]</code></pre>
<p><strong>Fix:</strong> collect what to change first, then change it in a second pass. Or use postorder when removing nodes, so a node's children are finished before the node itself is touched. The two-pass fix costs O(k) extra space for the k values to delete.</p>

<h3>Tree is a graph in disguise</h3>
<p><strong>What goes wrong:</strong> some problems give a tree as a list of <a href="#/topic/dsa-words#w-edge">edges</a> (pairs of connected nodes), with no root and no <code>left</code>/<code>right</code>. Edges go both ways, so a plain DFS walks back up to the node it came from and never ends.</p>
<p><strong>Tiny example:</strong> edges <code>[[0, 1], [0, 2], [1, 3], [1, 4]]</code>. Pick any node as the root (say 0), store each node's neighbours (an <a href="#/topic/dsa-words#w-adjacency-list">adjacency list</a>), and pass "where I came from" down so you never go back.</p>
<pre><code class="language-js">function heightFromEdges(nodeCount, edges, rootNode) {
  const neighbours = new Map(); // node -&gt; list of connected nodes
  for (let node = 0; node &lt; nodeCount; node++) {
    neighbours.set(node, []);
  }
  for (const [a, b] of edges) {
    neighbours.get(a).push(b); // edges go both ways
    neighbours.get(b).push(a);
  }
  function levels(node, cameFrom) {
    let deepestChild = 0;
    for (const next of neighbours.get(node)) {
      if (next === cameFrom) {
        continue; // don't walk back up to the parent
      }
      deepestChild = Math.max(deepestChild, levels(next, node));
    }
    return 1 + deepestChild;
  }
  return levels(rootNode, -1);
}
console.log(heightFromEdges(5, [[0, 1], [0, 2], [1, 3], [1, 4]], 0)); // 3</code></pre>
<p><strong>Fix:</strong> choose a root, build the neighbour lists (O(n) space), and pass the parent down (or keep a visited Set). This is how you handle "diameter of a general tree" too. See the graphs topic for more.</p>

<h3>Finding parent</h3>
<p><strong>What goes wrong:</strong> standard tree nodes have no <code>parent</code> link, so you can't walk up (for "distance between two nodes" or "all nodes k away from a target"). There are three standard ways around it:</p>
<ul>
  <li><strong>Maintain a parent map during initial traversal.</strong> One walk fills a Map from each node to its parent. O(n) extra space, then you can climb from any node.</li>
  <li><strong>Pass the parent down as a parameter.</strong> <code>visit(node, parent)</code>. Free, but you only know the direct parent while you are at the node.</li>
  <li><strong>Use a stack-based DFS keeping track of the path.</strong> The array of nodes from the root to here <em>is</em> the list of ancestors. O(h) space.</li>
</ul>
<p><strong>Tiny example:</strong> the ancestors of 4 in <code>[1, 2, 3, 4]</code>.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function findNode(node, value) {
  if (node === null) {
    return null;
  }
  if (node.val === value) {
    return node;
  }
  const inLeft = findNode(node.left, value);
  if (inLeft !== null) {
    return inLeft;
  }
  return findNode(node.right, value);
}

const root = treeFromArray([1, 2, 3, 4]);
const parentOf = new Map(); // node -&gt; its parent node
function fillParents(node, parent) {
  if (node === null) {
    return;
  }
  parentOf.set(node, parent);
  fillParents(node.left, node);
  fillParents(node.right, node);
}
fillParents(root, null);

const ancestors = [];
let current = parentOf.get(findNode(root, 4)); // start at 4's parent
while (current !== null) {
  ancestors.push(current.val);
  current = parentOf.get(current); // climb one level
}
console.log(ancestors); // [2, 1]</code></pre>
<p><strong>Fix:</strong> pick whichever of the three fits: a parent Map when you need to climb from many places, a parameter when you only need the direct parent, a path array when you need all ancestors of the current node.</p>

<h3>Serialization formats</h3>
<p><strong>What goes wrong:</strong> not every way of writing a tree down can be read back into the <em>same</em> tree. Many serialization schemes exist:</p>
<ul>
  <li><strong>Preorder + null markers (works for any tree).</strong> The <code>#</code> marks give the exact shape (see Mechanics).</li>
  <li><strong>Level-order + null markers (LeetCode's default).</strong> The same array format as <code>treeFromArray</code>.</li>
  <li><strong>Inorder alone (does NOT uniquely determine a tree).</strong> Different shapes can give the same list.</li>
  <li><strong>Two of (pre, in, post) (uniquely determine a binary tree if no duplicates).</strong> Careful: the pair must include inorder. Preorder + postorder is not enough (see Bug 10).</li>
</ul>
<p><strong>Tiny example:</strong> two different trees, one inorder list.</p>
<pre><code class="language-js">function inorder(node, out = []) {
  if (node === null) {
    return out;
  }
  inorder(node.left, out);
  out.push(node.val);
  inorder(node.right, out);
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(inorder(treeFromArray([1, null, 2]))); // [1, 2]  (1 on top, 2 on its right)
console.log(inorder(treeFromArray([2, 1]))); // [1, 2]  (2 on top, 1 on its left)</code></pre>
<p><strong>Fix:</strong> use preorder or level-order <em>with</em> null markers, or inorder plus one of preorder/postorder (with unique values).</p>

<h3>Cycle in a "tree"</h3>
<p><strong>What goes wrong:</strong> if the input is supposed to be a tree but some link points back up (a <a href="#/topic/dsa-words#w-cycle">cycle</a>), a plain DFS goes round forever (or until the stack overflows).</p>
<p><strong>Tiny example:</strong> node 3's left link points back to the root. A <a href="#/topic/dsa-words#w-visited">visited</a> Set stops the walk the second time it sees a node.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3]);
root.right.left = root; // broken input: 3 links back up to 1

function countNodesSafely(root) {
  const visited = new Set(); // every node we have already counted
  function visit(node) {
    if (node === null || visited.has(node)) {
      return; // empty, or seen before: stop
    }
    visited.add(node);
    visit(node.left);
    visit(node.right);
  }
  visit(root);
  return visited.size;
}
console.log(countNodesSafely(root)); // 3</code></pre>
<p><strong>Fix:</strong> only when you don't trust the input (user data, parsed files), keep a visited Set. It costs O(n) extra space, so skip it for normal interview trees.</p>

<h3>Memory: how much does a deep recursion cost?</h3>
<p><strong>What goes wrong:</strong> each waiting call keeps a "frame" on the call stack (its arguments, local variables and where to return). Node's default stack is a little under 1 MB. Frame size depends on the function; for the small tree functions on this page it works out to roughly 100–130 bytes per level, which is why they overflow a few thousand to about ten thousand (about 7,000–8,000 for maxDepth on Node 22) levels deep.</p>
<p><strong>Tiny example:</strong> what matters is the <em>depth</em> h, not the node count n. A balanced tree of 1,000,000 nodes is only about 20 levels deep, so recursion is completely fine. A skewed chain of 20,000 nodes overflows.</p>
<p><strong>Fix:</strong> estimate h, not n. If h can reach the thousands (skewed or unknown input), use an iterative version.</p>

<h3>Numerical overflow in path sums</h3>
<p><strong>What goes wrong:</strong> JavaScript numbers are 64-bit floating point. Whole numbers are exact only up to <code>Number.MAX_SAFE_INTEGER</code> = 2⁵³ − 1 ≈ 9 × 10¹⁵. Past that, sums quietly lose their last digits. This is a form of <a href="#/topic/dsa-words#w-overflow">overflow</a>: the number gets too big for the type to hold exactly.</p>
<p><strong>Tiny example:</strong> in "Sum Root to Leaf Numbers", a root-to-leaf path of 18 digits builds an 18-digit number.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// A chain of 18 nodes, each holding the digit 9
let root = null;
for (let i = 0; i &lt; 18; i++) {
  root = new TreeNode(9, root, null);
}
function pathNumber(node) {
  let number = 0;
  while (node !== null) {
    number = number * 10 + node.val; // regular Number: loses precision
    node = node.left;
  }
  return number;
}
function pathNumberBig(node) {
  let number = 0n; // BigInt: whole numbers of any size, exactly
  while (node !== null) {
    number = number * 10n + BigInt(node.val);
    node = node.left;
  }
  return number;
}
console.log(pathNumber(root)); // 1000000000000000100  (wrong, and not even round)
console.log(String(pathNumberBig(root))); // 999999999999999999</code></pre>
<p><strong>Fix:</strong> use <code>BigInt</code> when results can pass 2⁵³, or apply a modulo (keep only the remainder after dividing by, say, 10⁹ + 7) if the problem asks for one.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: Validating BST with only adjacent comparisons</h3>
<p><strong>What goes wrong:</strong> each node is compared only with its direct children, but the BST rule is about the whole subtree.</p>
<p><strong>Tiny example:</strong> <code>[10, 5, 15, null, null, 6, 20]</code>. 6 is fine as 15's left child, but it sits in 10's right subtree and 6 &lt; 10.</p>
<pre><code class="language-js">// BAD: passes for invalid trees
function isBSTBad(node) {
  if (node === null) {
    return true;
  }
  if (node.left !== null &amp;&amp; node.left.val &gt;= node.val) {
    return false;
  }
  if (node.right !== null &amp;&amp; node.right.val &lt;= node.val) {
    return false;
  }
  return isBSTBad(node.left) &amp;&amp; isBSTBad(node.right);
}
// FIX: pass min/max bounds down
function isBST(node, min = -Infinity, max = Infinity) {
  if (node === null) {
    return true;
  }
  if (node.val &lt;= min || node.val &gt;= max) {
    return false;
  }
  return isBST(node.left, min, node.val) &amp;&amp; isBST(node.right, node.val, max);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([10, 5, 15, null, null, 6, 20]);
console.log(isBSTBad(root)); // true  (wrong)
console.log(isBST(root)); // false</code></pre>
<p><strong>Fix:</strong> pass the allowed range down (see Mechanics), or check that an inorder walk is strictly increasing.</p>

<h3>Bug 2: Diameter as just max(L, R)</h3>
<p><strong>What goes wrong:</strong> <code>1 + max(left, right)</code> is the depth: the longest path going <em>down</em> from the root. The diameter can bend at a node and use both sides.</p>
<p><strong>Tiny example:</strong> in <code>[1, 2, 3, 4, null, null, 5]</code> the longest path is 4 → 2 → 1 → 3 → 5 (4 links), but the bad version returns 3.</p>
<pre><code class="language-js">// BAD: this is depth, not diameter
function diameterBad(node) {
  if (node === null) {
    return 0;
  }
  return 1 + Math.max(diameterBad(node.left), diameterBad(node.right));
}
// FIX: the path bends at a node, so add both sides
function diameter(root) {
  let best = 0;
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight); // through this node: add
    return 1 + Math.max(leftHeight, rightHeight); // upward: take the bigger
  }
  height(root);
  return best;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, null, null, 5]);
console.log(diameterBad(root)); // 3  (wrong)
console.log(diameter(root)); // 4</code></pre>
<p><strong>Fix:</strong> sum <code>leftHeight + rightHeight</code> for the path through a node; use <code>max</code> only for what you return upward.</p>

<h3>Bug 3: Forgetting null returns 0 (or appropriate base)</h3>
<p><strong>What goes wrong:</strong> a bare <code>return;</code> gives <code>undefined</code>. <code>Math.max(undefined, undefined)</code> is <code>NaN</code>, and <code>1 + NaN</code> is <code>NaN</code>, so the whole answer becomes NaN. Nothing crashes, so it is easy to miss.</p>
<pre><code class="language-js">function maxDepthBad(node) {
  if (node === null) {
    return; // BUG: returns undefined
  }
  return 1 + Math.max(maxDepthBad(node.left), maxDepthBad(node.right));
}
function maxDepth(node) {
  if (node === null) {
    return 0; // FIX: an empty tree has depth 0
  }
  return 1 + Math.max(maxDepth(node.left), maxDepth(node.right));
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3]);
console.log(maxDepthBad(root)); // NaN
console.log(maxDepth(root)); // 2</code></pre>
<p><strong>Fix:</strong> decide the base value before writing the combine step: 0 for depth or sums, <code>true</code> for checks, <code>[]</code> for lists.</p>

<h3>Bug 4: Mutation order in flatten</h3>
<p><strong>What goes wrong:</strong> when you rewire a node, overwriting a link before you have saved what it pointed to loses that whole subtree.</p>
<pre><code class="language-js">// BAD: clears left first, then copies the (now null) left to the right
function flattenBad(node) {
  if (node === null) {
    return;
  }
  node.left = null; // BUG: the left subtree is lost here
  node.right = node.left; // now null: the right subtree is lost too
}
// FIX: build the chain backwards (right, then left, then the node)
function flatten(root) {
  let prev = null;
  function visit(node) {
    if (node === null) {
      return;
    }
    visit(node.right); // finish both children BEFORE rewiring this node
    visit(node.left);
    node.right = prev;
    node.left = null;
    prev = node;
  }
  visit(root);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

const treeA = treeFromArray([1, 2, 5, 3, 4, null, 6]);
flattenBad(treeA);
console.log(treeToArray(treeA)); // [1]  (everything else lost)
const treeB = treeFromArray([1, 2, 5, 3, 4, null, 6]);
flatten(treeB);
console.log(treeToArray(treeB)); // [1, null, 2, null, 3, null, 4, null, 5, null, 6]</code></pre>
<p><strong>Fix:</strong> save the original <code>left</code> and <code>right</code> in variables first, or use the right → left → node order so the children are done before the node is changed.</p>

<h3>Bug 5: Using global state without reset</h3>
<p><strong>What goes wrong:</strong> a running "best" kept outside the function survives between calls. The second call starts with the first call's answer.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

let best = 0; // BAD: lives outside the function
function diameterBad(root) {
  // forgot: best = 0;
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight);
    return 1 + Math.max(leftHeight, rightHeight);
  }
  height(root);
  return best;
}
console.log(diameterBad(treeFromArray([1, 2, 3, 4, 5]))); // 3
console.log(diameterBad(treeFromArray([1]))); // 3  (wrong: should be 0)

// FIX: declare the running best inside, so each call starts fresh
function diameter(root) {
  let bestHere = 0;
  function height(node) {
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    bestHere = Math.max(bestHere, leftHeight + rightHeight);
    return 1 + Math.max(leftHeight, rightHeight);
  }
  height(root);
  return bestHere;
}
console.log(diameter(treeFromArray([1]))); // 0</code></pre>
<p><strong>Fix:</strong> declare the accumulator inside the outer function and let the inner helper use it (a closure: the inner function can see the outer function's variables). LeetCode runs many tests in one process, so this bug often passes the first test and fails later.</p>

<h3>Bug 6: BFS using <code>shift</code> in tight loops</h3>
<p><strong>What goes wrong:</strong> the same issue as "Level-order with <code>shift()</code>" above: each <code>shift()</code> can move every remaining item, so BFS on a big tree can become O(n²).</p>
<p><strong>Tiny example:</strong> fine at 1,000 nodes, painfully slow at 1,000,000 (measured above: about 60 seconds just for the shifts).</p>
<p><strong>Fix:</strong> a head index, the two-array level loop, or a real Deque class.</p>

<h3>Bug 7: Modifying tree while iterating</h3>
<p><strong>What goes wrong:</strong> deleting nodes from inside a traversal. The walk is still following links (and values) that the delete is changing, so some nodes get skipped. The "Mutating during traversal" demo above shows the result: deleting the even numbers from <code>[2, 1, 4]</code> while walking leaves 4 behind.</p>
<pre><code class="language-js">// BAD (shape): deleteEvens walks the tree and deletes as it goes
//   inorderVisit(root, node =&gt; { if (node.val % 2 === 0) root = deleteNode(root, node.val); });
// FIX: collect the targets first, then delete them
function inorder(node, out = []) {
  if (node === null) {
    return out;
  }
  inorder(node.left, out);
  out.push(node.val);
  inorder(node.right, out);
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([4, 2, 6, 1, 3, 5, 7]);
const targets = [];
for (const value of inorder(root)) {
  if (value % 2 === 0) {
    targets.push(value); // first pass: only read
  }
}
console.log(targets); // [2, 4, 6]
// second pass: now it is safe to change the tree
function deleteNode(root, val) {
  if (root === null) {
    return null;
  }
  if (val &lt; root.val) {
    root.left = deleteNode(root.left, val);
  } else if (val &gt; root.val) {
    root.right = deleteNode(root.right, val);
  } else {
    if (root.left === null) {
      return root.right;
    }
    if (root.right === null) {
      return root.left;
    }
    let successor = root.right; // two children: copy in the next-bigger value
    while (successor.left !== null) {
      successor = successor.left;
    }
    root.val = successor.val;
    root.right = deleteNode(root.right, successor.val);
  }
  return root;
}
let tree = root;
for (const value of targets) {
  tree = deleteNode(tree, value);
}
console.log(inorder(tree)); // [1, 3, 5, 7]</code></pre>
<p><strong>Fix:</strong> two passes, read then change. The extra list costs O(k) space for k targets.</p>

<h3>Bug 8: BST insert with === instead of &lt;/&gt;</h3>
<p><strong>What goes wrong:</strong> mixing up the comparison sends values to the wrong side (or nowhere), and the tree silently stops being a BST.</p>
<pre><code class="language-js">// BAD: bigger values go LEFT, and smaller values are never inserted at all
function insertBad(root, val) {
  if (root === null) {
    return new TreeNode(val);
  }
  if (val === root.val) {
    return root; // fine: ignore duplicates
  }
  if (val &gt; root.val) {
    root.left = insertBad(root.left, val); // BUG: swapped side
  }
  return root; // BUG: nothing handles val &lt; root.val
}
// FIX: smaller goes left, bigger goes right
function insert(root, val) {
  if (root === null) {
    return new TreeNode(val);
  }
  if (val &lt; root.val) {
    root.left = insert(root.left, val);
  } else if (val &gt; root.val) {
    root.right = insert(root.right, val);
  }
  return root;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

let bad = null;
let good = null;
for (const value of [5, 3, 8]) {
  bad = insertBad(bad, value);
  good = insert(good, value);
}
console.log(treeToArray(bad)); // [5, 8]  (3 lost, 8 on the wrong side)
console.log(treeToArray(good)); // [5, 3, 8]</code></pre>
<p><strong>Fix:</strong> <code>&lt;</code> goes left, <code>&gt;</code> goes right, and decide on purpose what equal does. Run the validator on the result in your tests.</p>

<h3>Bug 9: LCA on a graph that contains the same value twice</h3>
<p><strong>What goes wrong:</strong> comparing nodes by <em>value</em> (<code>root.val === p.val</code>) instead of by <em>reference</em> (<code>root === p</code>, the very same object). If two different nodes hold the same value, the search can stop at the wrong one.</p>
<p><strong>Tiny example:</strong> <code>[1, 2, 3, 4, null, null, 4]</code> has two 4s. We want the LCA of 3 and the 4 <em>under 3</em>, which is 3.</p>
<pre><code class="language-js">// BAD: matches by value
function lcaByValue(root, p, q) {
  if (root === null || root.val === p.val || root.val === q.val) {
    return root;
  }
  const fromLeft = lcaByValue(root.left, p, q);
  const fromRight = lcaByValue(root.right, p, q);
  if (fromLeft !== null &amp;&amp; fromRight !== null) {
    return root;
  }
  if (fromLeft !== null) {
    return fromLeft;
  }
  return fromRight;
}
// FIX: matches the exact node objects
function lca(root, p, q) {
  if (root === null || root === p || root === q) {
    return root;
  }
  const fromLeft = lca(root.left, p, q);
  const fromRight = lca(root.right, p, q);
  if (fromLeft !== null &amp;&amp; fromRight !== null) {
    return root;
  }
  if (fromLeft !== null) {
    return fromLeft;
  }
  return fromRight;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, null, null, 4]);
const three = root.right;
const fourUnderThree = root.right.right; // the second 4
console.log(lcaByValue(root, three, fourUnderThree).val); // 1  (wrong: found the other 4)
console.log(lca(root, three, fourUnderThree).val); // 3</code></pre>
<p><strong>Fix:</strong> compare node objects with <code>===</code>, not their values.</p>

<h3>Bug 10: Building tree from preorder+postorder without uniqueness check</h3>
<p><strong>What goes wrong:</strong> preorder + postorder does <em>not</em> pin down one binary tree. When a node has a single child, neither list says whether it is the left or the right child. (It is unique only for <em>full</em> binary trees, where every node has 0 or 2 children.) Preorder + inorder, or postorder + inorder, are unique when all values differ.</p>
<p><strong>Tiny example:</strong> "1 with 2 on the left" and "1 with 2 on the right" give the same two lists.</p>
<pre><code class="language-js">function preorder(node, out = []) {
  if (node === null) {
    return out;
  }
  out.push(node.val);
  preorder(node.left, out);
  preorder(node.right, out);
  return out;
}
function postorder(node, out = []) {
  if (node === null) {
    return out;
  }
  postorder(node.left, out);
  postorder(node.right, out);
  out.push(node.val);
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const leftChild = treeFromArray([1, 2]);
const rightChild = treeFromArray([1, null, 2]);
console.log(preorder(leftChild), postorder(leftChild)); // [1, 2] [2, 1]
console.log(preorder(rightChild), postorder(rightChild)); // [1, 2] [2, 1]</code></pre>
<p><strong>Fix:</strong> ask what the input guarantees. Prefer preorder + inorder. If you must use preorder + postorder, say the answer is one valid tree (or that the tree must be full).</p>

<h3>Anti-pattern 1: Not drawing the tree</h3>
<p><strong>What goes wrong:</strong> "I'll just code it" leads to off-by-one depths and wrong left/right choices that take a long time to find.</p>
<p><strong>Tiny example:</strong> "Is depth counted in links or in levels?" is obvious on a three-node drawing and easy to get wrong in your head.</p>
<p><strong>Fix:</strong> spend 30 seconds drawing a 5–7 node example, and run your plan on it by hand before coding. It usually saves several minutes of debugging, and interviewers like seeing it.</p>

<h3>Anti-pattern 2: Recomputing depth in nested calls</h3>
<p><strong>What goes wrong:</strong> calling a separate <code>depth()</code> from every node of another recursive function. Each node's depth is recomputed once for every ancestor above it.</p>
<p><strong>Tiny example:</strong> on a skewed chain of 1,000 nodes, the slow diameter makes about a million <code>depth</code> calls (counting the quick calls on empty children); the one-pass version makes about two thousand.</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

let depthCalls = 0; // counts the work
function depth(node) {
  depthCalls++;
  if (node === null) {
    return 0;
  }
  return 1 + Math.max(depth(node.left), depth(node.right));
}
// BAD: depth() is re-run at every node
function diameterSlow(node) {
  if (node === null) {
    return 0;
  }
  const throughHere = depth(node.left) + depth(node.right);
  const leftBest = diameterSlow(node.left);
  const rightBest = diameterSlow(node.right);
  return Math.max(throughHere, leftBest, rightBest);
}
// FIX: compute each height once, update the best inline
let heightCalls = 0;
function diameterFast(root) {
  let best = 0;
  function height(node) {
    heightCalls++;
    if (node === null) {
      return 0;
    }
    const leftHeight = height(node.left);
    const rightHeight = height(node.right);
    best = Math.max(best, leftHeight + rightHeight);
    return 1 + Math.max(leftHeight, rightHeight);
  }
  height(root);
  return best;
}
let chain = null;
for (let i = 0; i &lt; 1000; i++) {
  chain = new TreeNode(i, chain, null); // a skewed chain, 1,000 deep
}
console.log(diameterSlow(chain), depthCalls); // 999 1001000
console.log(diameterFast(chain), heightCalls); // 999 2001</code></pre>
<p><strong>Cost of the slow version:</strong> the work is the sum, over every node, of the size of its subtree. That is O(n × h): O(n²) on a skewed tree, O(n log n) on a balanced one. The fix is O(n).</p>

<h3>Anti-pattern 3: Using arrays as trees with index math</h3>
<p><strong>What goes wrong:</strong> you can store a tree in an array, with the children of position i at 2i + 1 and 2i + 2 (that is how a <a href="#/topic/dsa-words#w-heap">heap</a> is stored). That only works well when the tree is complete (every level full, from the left). A sparse tree wastes huge amounts of space.</p>
<p><strong>Tiny example:</strong> a chain of 30 nodes that each go right puts the last node at position 2³⁰ − 2, so the array needs over a billion slots for 30 values.</p>
<p><strong>Fix:</strong> use node objects with <code>left</code>/<code>right</code> unless the problem is heap-shaped (or a segment/Fenwick tree, which are sized carefully on purpose).</p>

<h3>Anti-pattern 4: Printing as debugging strategy</h3>
<p><strong>What goes wrong:</strong> printing the preorder, inorder or postorder list does not show the shape. Two different trees can print the same list (see "Serialization formats").</p>
<p><strong>Tiny example:</strong> a small helper that draws the tree sideways (turn your head left to read it) shows the shape at a glance.</p>
<pre><code class="language-js">// Draws the tree sideways: right side on top, each level indented 4 more
function drawTree(node, indent = "", lines = []) {
  if (node === null) {
    return lines;
  }
  drawTree(node.right, indent + "    ", lines);
  lines.push(indent + node.val);
  drawTree(node.left, indent + "    ", lines);
  return lines;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const lines = drawTree(treeFromArray([1, 2, 3, 4, 5]));
console.log(lines); // ["    3", "1", "        5", "    2", "        4"]</code></pre>
<div class="diagram"><pre>printed one line per entry:
    3
1
        5
    2
        4</pre></div>
<p><strong>Fix:</strong> keep a draw helper like this ready, or check <code>treeToArray</code> output. Seeing the shape answers most "why is this wrong" questions quickly.</p>

<h3>Anti-pattern 5: Returning multiple values via array hacks</h3>
<p><strong>What goes wrong:</strong> returning <code>[height, isBalanced]</code> and reading <code>result[0]</code>, <code>result[1]</code>. It is easy to mix up the positions, and the code doesn't say what each one means.</p>
<p><strong>Tiny example:</strong> "is this tree balanced?" (every node's two sides differ in height by at most 1) needs both a height and a true/false from each child.</p>
<pre><code class="language-js">// BAD shape: return [height, isBalanced] and use result[0] / result[1]
// FIX: return an object with named keys
function check(node) {
  if (node === null) {
    return { height: 0, balanced: true };
  }
  const left = check(node.left);
  const right = check(node.right);
  const heightGap = Math.abs(left.height - right.height);
  const balanced = left.balanced &amp;&amp; right.balanced &amp;&amp; heightGap &lt;= 1;
  return { height: 1 + Math.max(left.height, right.height), balanced: balanced };
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(check(treeFromArray([3, 9, 20, null, null, 15, 7])).balanced); // true
console.log(check(treeFromArray([1, 2, null, 3])).balanced); // false</code></pre>
<p><strong>Fix:</strong> return an object with named keys. Readability wins, and the cost is the same.</p>

<h3>Anti-pattern 6: Forgetting iterative version exists</h3>
<p><strong>What goes wrong:</strong> the interviewer asks "what if the tree is a million nodes in a line?" and you have only the recursive answer, which overflows.</p>
<p><strong>Tiny example:</strong> max depth with your own stack. Each stack entry remembers a node and its depth, as an object with named keys.</p>
<pre><code class="language-js">function maxDepthIterative(root) {
  if (root === null) {
    return 0;
  }
  let deepest = 0;
  const stack = [{ node: root, depth: 1 }];
  while (stack.length &gt; 0) {
    const item = stack.pop();
    deepest = Math.max(deepest, item.depth);
    if (item.node.left !== null) {
      stack.push({ node: item.node.left, depth: item.depth + 1 });
    }
    if (item.node.right !== null) {
      stack.push({ node: item.node.right, depth: item.depth + 1 });
    }
  }
  return deepest;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(maxDepthIterative(treeFromArray([3, 9, 20, null, null, 15, 7]))); // 3</code></pre>
<p><strong>Fix:</strong> know the iterative form of each traversal (a stack for DFS, a queue or level loop for BFS). This version is O(n) time and O(h) space, kept in an ordinary array instead of on the call stack. (Strictly, a DFS stack can hold the waiting siblings too, up to about one extra node per level, still O(h) here.)</p>

<h3>Anti-pattern 7: Confusing height with depth</h3>
<table>
  <thead><tr><th>Term</th><th>Direction</th><th>For node 2 in <code>[1, 2, 3, 4]</code></th></tr></thead>
  <tbody>
    <tr><td>Depth</td><td>Distance from the root, going down to this node</td><td>1 (one link below the root)</td></tr>
    <tr><td>Height</td><td>Distance from this node down to its deepest leaf</td><td>1 (one link down to 4)</td></tr>
  </tbody>
</table>
<p><strong>What goes wrong:</strong> they are measured in opposite directions, so for most nodes they differ. "Max depth of the tree" is the same thing as "height of the root", which is why the two words get mixed up.</p>
<p><strong>Tiny example:</strong> in <code>[1, 2, 3, 4]</code>, node 3 has depth 1 but height 0 (it is a leaf), and the root has depth 0 but height 2.</p>
<p><strong>Fix:</strong> say the direction out loud: "depth = from the top down to me, height = from me down to the bottom", and say whether you count links or levels.</p>

<h3>Anti-pattern 8: Hand-rolling balanced BST</h3>
<p><strong>What goes wrong:</strong> AVL and red-black trees keep themselves balanced with "rotations" (re-hanging a few nodes after each insert or delete). A full version is 100+ lines with many cases. It is almost never asked in interviews, and never expected from scratch on a whiteboard.</p>
<p><strong>Tiny example:</strong> "I need an ordered map" → Java has <code>TreeMap</code>, C++ has <code>std::map</code>. JavaScript has no built-in sorted map.</p>
<p><strong>Fix:</strong> name the right structure and its costs, and use the language's built-in. In JavaScript, a <a href="#/topic/dsa-words#w-sorted">sorted</a> array with binary search gives O(log n) lookups, but each insert or delete is O(n) because items have to shift. Say that trade-off out loud.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 14 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern, in plain words</th><th>Where on this page</th></tr></thead>
  <tbody>
    <tr><td>Maximum Depth</td><td>Carry up (postorder): <code>1 + max(left, right)</code></td><td>Mechanics</td></tr>
    <tr><td>Diameter</td><td>Carry up + a running best updated with <code>left + right</code></td><td>Mechanics, Example 9</td></tr>
    <tr><td>Symmetric Tree</td><td>Compare a pair: outside pair and inside pair must mirror</td><td>Example 2</td></tr>
    <tr><td>Validate BST</td><td>Carry down an allowed (min, max) range</td><td>Mechanics</td></tr>
    <tr><td>LCA generic</td><td>Each side reports what it found; the first node where both sides found something is the answer</td><td>Mechanics</td></tr>
    <tr><td>LCA in BST</td><td>Walk down: both smaller → left, both bigger → right, else here</td><td>Mechanics, Example 8</td></tr>
    <tr><td>Path Sum (root → leaf)</td><td>Carry down "how much is still needed"; check at leaves</td><td>Mechanics</td></tr>
    <tr><td>All root-to-leaf paths</td><td>Carry down a path array; add, explore, remove (backtrack)</td><td>Example 7</td></tr>
    <tr><td>Max Path Sum (any → any)</td><td>Carry up: update best with the bend, return one arm</td><td>Example 1</td></tr>
    <tr><td>Level Order / Zigzag / Right View</td><td>BFS one level at a time</td><td>Mechanics, Example 3</td></tr>
    <tr><td>Serialize / Deserialize</td><td>Preorder with <code>#</code> for empty spots</td><td>Mechanics</td></tr>
    <tr><td>Build Tree (pre+in / in+post)</td><td>Root from pre (or post), split inorder at it; Map for positions</td><td>Mechanics</td></tr>
    <tr><td>Kth Smallest in BST</td><td>Iterative inorder; stop at the k-th visit</td><td>Example 6</td></tr>
    <tr><td>Flatten BT</td><td>Reverse preorder (right, left, node) with a <code>prev</code> pointer</td><td>Example 5</td></tr>
  </tbody>
</table>

<h3>The "what to return" worksheet</h3>
<p>Before coding, fill this in out loud. It turns the subtree-solver shape into your exact code.</p>
<table>
  <thead><tr><th>Question</th><th>Typical answers</th></tr></thead>
  <tbody>
    <tr><td>What does an empty subtree (<code>null</code>) contribute?</td><td>0 / <code>true</code> / <code>[]</code> / <code>Infinity</code> / <code>null</code></td></tr>
    <tr><td>What must each subtree return to its parent?</td><td>a depth / a sum / true or false / a list / an object with two named values</td></tr>
    <tr><td>Do I need a running best outside the recursion?</td><td>Yes when the answer can bend at any node (diameter, max path sum); no otherwise</td></tr>
    <tr><td>Pre, in, or post order?</td><td>Does the node need its parent's info (pre) or its children's answers (post)? Sorted BST order (in)?</td></tr>
    <tr><td>Do I need the iterative version for stack safety?</td><td>Only if the tree can be thousands of levels deep</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Write all four traversals, recursive and iterative (Mechanics).</li>
  <li>Validate a BST with bounds.</li>
  <li>Compute the diameter.</li>
  <li>Right-side view with BFS.</li>
  <li>LCA in a BST and in a generic binary tree.</li>
  <li>Serialize and deserialize.</li>
  <li>Sorted array → balanced BST.</li>
</ol>

<h3>Spot the issue</h3>
<ul>
  <li>A BST check that only compares each node with its direct children → pass (min, max) bounds down instead (Bug 1).</li>
  <li>A diameter that returns the max depth → use <code>left + right</code> at each node, not <code>max(left, right)</code> (Bug 2).</li>
  <li>BFS using <code>shift()</code> on huge trees → a head index or the two-array level loop (Bug 6).</li>
  <li>Recursion blowing the stack on a 1,000,000-node skewed tree → an iterative version with your own stack (Skewed tree).</li>
  <li>Saving a tree as its inorder list alone → not unique; use preorder with null markers, or two orders including inorder (Serialization formats).</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want to see</th></tr></thead>
  <tbody>
    <tr><td>Recursion fluency</td><td>You write the base case and the two calls cleanly, without hesitating.</td></tr>
    <tr><td>Pattern recognition</td><td>You name the walk (pre / in / post / BFS) before you code.</td></tr>
    <tr><td>Edge cases</td><td>You bring up empty, single-node and skewed trees yourself.</td></tr>
    <tr><td>Two jobs per call</td><td>You can "update the running best, return the useful piece" without mixing them up.</td></tr>
    <tr><td>BFS vs DFS</td><td>You choose BFS only when the question is really about levels.</td></tr>
    <tr><td>Iterative fallback</td><td>You can turn the recursion into a loop with a stack when asked.</td></tr>
    <tr><td>Complexity in words</td><td>You say O(n) time and O(h) space, and explain h = log n balanced vs h = n skewed.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li><strong>React's fiber tree:</strong> React keeps your components as a tree of "fiber" objects. Each fiber links to its first child, its next sibling and its parent (<code>return</code>). Rendering walks that tree with a loop rather than deep recursion, which is what lets React pause and resume the work.</li>
  <li><strong>Native view hierarchy:</strong> <code>UIView</code> on iOS and <code>View</code> on Android form a tree. Measuring is often bottom-up: a parent that wraps its content can only know its size after its children are measured, which is the carry-up (postorder) idea.</li>
  <li><strong>Navigation:</strong> a single stack of screens is a straight line, but tabs containing their own stacks, inside a drawer, form a real tree of navigators.</li>
  <li><strong>JSON and nested config</strong> in your app are trees. "Find every key named X", "deep-merge two configs" and "count nested comments" are the same recursion as on this page.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why is BST validation easy with bounds but not with adjacent comparisons?"</em> The rule is about <em>all descendants</em>, not just the direct children. A node deep in the right subtree must still be bigger than the root. Bounds carry every ancestor's limit down the path, so each node is checked against all of them at once.</li>
  <li><em>"When would you choose iterative over recursive?"</em> When the tree may be skewed or thousands of levels deep (in Node the call stack overflows a few thousand to about ten thousand (about 7,000–8,000 for maxDepth on Node 22) levels deep), in environments with small stacks (some mobile JS engines), or when you must pause and resume the walk (like React's fiber loop). Otherwise recursion is shorter and clearer.</li>
  <li><em>"How do you detect if two trees are structurally identical?"</em> Both empty → same. One empty → different. Otherwise the values must match and the left subtrees and right subtrees must each be the same. O(n) time, O(h) stack.
<pre><code class="language-js">function isSameTree(a, b) {
  if (a === null &amp;&amp; b === null) {
    return true; // both empty
  }
  if (a === null || b === null) {
    return false; // only one is empty
  }
  return a.val === b.val &amp;&amp; isSameTree(a.left, b.left) &amp;&amp; isSameTree(a.right, b.right);
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(isSameTree(treeFromArray([1, 2, 3]), treeFromArray([1, 2, 3]))); // true
console.log(isSameTree(treeFromArray([1, 2]), treeFromArray([1, null, 2]))); // false</code></pre>
  </li>
  <li><em>"How does Morris traversal achieve O(1) space inorder?"</em> Instead of a stack, it borrows unused <code>right</code> links. Before going into a node's left subtree, it finds that subtree's rightmost node (the node visited just before the current one) and temporarily points its <code>right</code> link back to the current node, a "thread". That thread is how the walk climbs back up later. On the way back, it removes the thread, so the tree ends up unchanged. O(n) time (each link is followed a small, fixed number of times), O(1) extra space, but it temporarily modifies the tree, so it isn't safe if another piece of code reads the tree at the same time.
<pre><code class="language-js">function morrisInorder(root) {
  const out = [];
  let current = root;
  while (current !== null) {
    if (current.left === null) {
      out.push(current.val); // nothing on the left: visit, then go right
      current = current.right; // (this may follow a thread back up)
    } else {
      let before = current.left; // find the node visited just before current
      while (before.right !== null &amp;&amp; before.right !== current) {
        before = before.right;
      }
      if (before.right === null) {
        before.right = current; // add a thread back to current
        current = current.left; // now go and do the left side
      } else {
        before.right = null; // thread already there: left side is done, remove it
        out.push(current.val);
        current = current.right;
      }
    }
  }
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}
function treeToArray(root) {
  const values = [];
  const queue = [root];
  let head = 0;
  while (head &lt; queue.length) {
    const node = queue[head];
    head++;
    if (node === null) {
      values.push(null);
    } else {
      values.push(node.val);
      queue.push(node.left);
      queue.push(node.right);
    }
  }
  while (values.length &gt; 0 &amp;&amp; values[values.length - 1] === null) {
    values.pop();
  }
  return values;
}

const root = treeFromArray([4, 2, 6, 1, 3, 5, 7]);
console.log(morrisInorder(root)); // [1, 2, 3, 4, 5, 6, 7]
console.log(treeToArray(root)); // [4, 2, 6, 1, 3, 5, 7]  (tree restored)</code></pre>
  </li>
  <li><em>"What's the practical cost of an unbalanced BST?"</em> Search, insert and delete become O(n), because the tree turns into a chain (inserting sorted data into a plain BST does exactly this). In production use a self-balancing tree (red-black, AVL, B-tree) or, if you don't need order, a hash map.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd add Morris traversal to get inorder in O(1) extra space."</li>
  <li>"I'd test on a 100,000-node skewed tree to prove the iterative version doesn't overflow the stack."</li>
  <li>"I'd handle duplicate values with an explicit rule, for example: equal values always go right."</li>
  <li>"I'd store each node's height so repeated diameter or balance queries don't recompute it." (Today's one-pass solutions are already O(n) for a single query; caching helps when the same tree is asked many times.)</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. Write the three DFS traversals of a binary tree.</div>
  <div class="qa-answer">
    <p>They differ only in when you "visit" (write down) the node compared with the two recursive calls: <strong>preorder</strong> visits before them (node, left, right), <strong>inorder</strong> between them (left, node, right), <strong>postorder</strong> after them (left, right, node). Each is O(n) time and O(h) stack space.</p>
<pre><code class="language-js">function preorder(node, out = []) {
  if (node === null) {
    return out;
  }
  out.push(node.val); // before the children
  preorder(node.left, out);
  preorder(node.right, out);
  return out;
}
function inorder(node, out = []) {
  if (node === null) {
    return out;
  }
  inorder(node.left, out);
  out.push(node.val); // between the children
  inorder(node.right, out);
  return out;
}
function postorder(node, out = []) {
  if (node === null) {
    return out;
  }
  postorder(node.left, out);
  postorder(node.right, out);
  out.push(node.val); // after the children
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, 5]);
console.log(preorder(root)); // [1, 2, 4, 5, 3]
console.log(inorder(root)); // [4, 2, 5, 1, 3]
console.log(postorder(root)); // [4, 5, 2, 3, 1]</code></pre>
    <p>Without recursion: for preorder, pop a node from your own stack, write it, then push its right child and then its left child, so the left one comes out first. Postorder is easiest as "node, right, left" with a stack, then reverse the list.</p>
<pre><code class="language-js">function preorderIter(root) {
  const out = [];
  if (root === null) {
    return out;
  }
  const stack = [root];
  while (stack.length &gt; 0) {
    const node = stack.pop();
    out.push(node.val);
    if (node.right !== null) {
      stack.push(node.right); // pushed first, comes out last
    }
    if (node.left !== null) {
      stack.push(node.left);
    }
  }
  return out;
}
function postorderIter(root) {
  const out = [];
  if (root === null) {
    return out;
  }
  const stack = [root];
  while (stack.length &gt; 0) {
    const node = stack.pop();
    out.push(node.val); // builds node, right, left
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  out.reverse(); // node-right-left backwards = left-right-node
  return out;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3, 4, 5]);
console.log(preorderIter(root)); // [1, 2, 4, 5, 3]
console.log(postorderIter(root)); // [4, 5, 2, 3, 1]</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. Write level-order BFS that processes the tree one level at a time.</div>
  <div class="qa-answer">
    <p>Use a queue. At the start of each level, write down <code>levelSize</code> (how many nodes are waiting right now): exactly those nodes are this level, and any children added while you work belong to the next level. Read the queue with a <code>head</code> index instead of <code>shift()</code>, because <code>shift()</code> can cost O(n) per call and make BFS O(n²).</p>
<pre><code class="language-js">function levelOrder(root) {
  const levels = [];
  if (root === null) {
    return levels;
  }
  const queue = [root];
  let head = 0; // index of the next node to take out
  while (head &lt; queue.length) {
    const levelSize = queue.length - head; // nodes on this level
    const level = [];
    for (let i = 0; i &lt; levelSize; i++) {
      const node = queue[head];
      head++;
      level.push(node.val);
      if (node.left !== null) {
        queue.push(node.left); // next level
      }
      if (node.right !== null) {
        queue.push(node.right);
      }
    }
    levels.push(level);
  }
  return levels;
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

console.log(levelOrder(treeFromArray([3, 9, 20, null, null, 15, 7]))); // [[3], [9, 20], [15, 7]]</code></pre>
    <p>Cost: O(n) time. The queue array ends up holding all n nodes because the head index never frees the front, so this is O(n) extra space. If memory matters, keep only the current and next level in two arrays (Mental Model), which is O(w) for the widest level.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. When do you use preorder versus postorder?</div>
  <div class="qa-answer">
    <p><strong>Preorder</strong> handles the node <em>before</em> its children, so it fits "carry down" problems where the parent's information flows into the call: saving or copying a tree, path sum from the root, validating a BST with a (min, max) range passed down. <strong>Postorder</strong> needs the children's answers <em>first</em>, so it fits "carry up" problems: height, subtree sums, diameter, "is it balanced", and deleting a tree (children before parent). <strong>Inorder</strong> is the special one for BSTs, where it gives sorted order.</p>
    <p>Example of each on one tree: path sum carries the remaining amount down (preorder); max depth combines the children's answers (postorder).</p>
<pre><code class="language-js">// Preorder / carry down: the parent passes "still needed" into each call
function hasPathSum(node, target) {
  if (node === null) {
    return false;
  }
  const remaining = target - node.val; // use this node BEFORE the children
  if (node.left === null &amp;&amp; node.right === null) {
    return remaining === 0;
  }
  return hasPathSum(node.left, remaining) || hasPathSum(node.right, remaining);
}
// Postorder / carry up: the node waits for its children's answers
function maxDepth(node) {
  if (node === null) {
    return 0;
  }
  const leftDepth = maxDepth(node.left);
  const rightDepth = maxDepth(node.right);
  return 1 + Math.max(leftDepth, rightDepth); // use this node AFTER the children
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([5, 4, 8, 11, null, 13, 4]);
console.log(hasPathSum(root, 20)); // true
console.log(maxDepth(root)); // 3</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. What is the time and space complexity of a tree traversal?</div>
  <div class="qa-answer">
    <p><strong>Time is O(n):</strong> every node is visited once, and each visit does a fixed amount of work.</p>
    <p><strong>Space for recursive DFS is O(h)</strong>, where h is the height: at most one waiting call per level sits on the call stack. On a balanced tree h is about log₂ n, so O(log n). On a skewed tree (one long chain), <strong>h = n, so it is O(n)</strong>, and in Node a simple recursive function overflows the stack a few thousand to about ten thousand (about 7,000–8,000 for maxDepth on Node 22) levels deep; use an iterative version for trees that deep. An iterative DFS with your own stack is also O(h), but it is an ordinary array in main memory, so it cannot overflow the call stack.</p>
    <p><strong>Space for BFS</strong> is the widest level held at once, O(w). In a full tree the bottom level holds about n / 2 nodes, so that is O(n) in the worst case. (The one-queue version with a head index keeps all n nodes in its array, so it is O(n).)</p>
<pre><code class="language-js">// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

// The deepest the call stack gets = the tree's height in levels (+1 for the null call)
let currentDepth = 0;
let deepestStack = 0;
function countNodes(node) {
  currentDepth++; // one more call waiting on the stack
  deepestStack = Math.max(deepestStack, currentDepth);
  let total = 0;
  if (node !== null) {
    total = 1 + countNodes(node.left) + countNodes(node.right);
  }
  currentDepth--; // this call is finished
  return total;
}
console.log(countNodes(treeFromArray([1, 2, 3, 4, 5, 6, 7])), deepestStack); // 7 4  (balanced: h = 3)
deepestStack = 0;
console.log(countNodes(treeFromArray([1, null, 2, null, 3, null, 4, null, 5, null, 6, null, 7])), deepestStack); // 7 8  (skewed: h = 7 = n)</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q5. What is the null-node base-case trap in tree recursion?</div>
  <div class="qa-answer">
    <p>Every recursive call eventually reaches an empty child (<code>null</code>), and it must return the value that "adds nothing" for this problem: 0 for depth or sums, <code>true</code> for checks, <code>[]</code> for lists. If you forget the check, reading <code>node.left</code> on <code>null</code> throws a TypeError. If you write a bare <code>return;</code>, you get <code>undefined</code>, and <code>Math.max(undefined, 1)</code> is <code>NaN</code>, so the whole answer silently becomes NaN. Decide the base value before writing the combine, and test the empty tree and a single node first.</p>
<pre><code class="language-js">function maxDepthNoCheck(node) {
  return 1 + Math.max(maxDepthNoCheck(node.left), maxDepthNoCheck(node.right)); // no null check
}
function maxDepthUndefined(node) {
  if (node === null) {
    return; // undefined
  }
  return 1 + Math.max(maxDepthUndefined(node.left), maxDepthUndefined(node.right));
}
function maxDepth(node) {
  if (node === null) {
    return 0; // the right base value
  }
  return 1 + Math.max(maxDepth(node.left), maxDepth(node.right));
}

// Helpers (same in every block; explained in Mechanics › Node definition)
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}
function treeFromArray(values) {
  if (values.length === 0 || values[0] === null) {
    return null;
  }
  const root = new TreeNode(values[0]);
  const parents = [root];
  let parentIndex = 0;
  let i = 1;
  while (i &lt; values.length) {
    const parent = parents[parentIndex];
    parentIndex++;
    if (values[i] !== null) {
      parent.left = new TreeNode(values[i]);
      parents.push(parent.left);
    }
    i++;
    if (i &lt; values.length &amp;&amp; values[i] !== null) {
      parent.right = new TreeNode(values[i]);
      parents.push(parent.right);
    }
    i++;
  }
  return root;
}

const root = treeFromArray([1, 2, 3]);
try {
  maxDepthNoCheck(root);
} catch (error) {
  console.log(error.name); // TypeError
}
console.log(maxDepthUndefined(root)); // NaN
console.log(maxDepth(root)); // 2</code></pre>
  </div>
</div>
` },

  ]
});
