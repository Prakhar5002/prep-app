// Backtracking, rewritten in plain English (Nov 2026). Main picture: solving a maze with a
// pencil. The pencil line is the array "path": push draws one more step, pop rubs it out.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-backtracking",
  module: "dsa",
  title: "Backtracking",
  estimatedReadTime: "70 min",
  tags: ["backtracking","recursion","dfs","pruning","permutations","combinations","subsets","n-queens","sudoku"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Backtracking builds an answer <strong>one choice at a time</strong>, and undoes the choice when it leads nowhere. It's like drawing a route through a maze in pencil: you choose a step, explore from there, then erase the step and try the next. You cut off branches early the moment they can't work.</p>
  <p class="interview-say-why"><span>Why it matters</span> It's the standard approach for listing all subsets, permutations or combinations, and for puzzles like N-queens and Sudoku.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go through the subsets or permutations template if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><a href="#/topic/dsa-words#w-backtracking">Backtracking</a> builds an answer <strong>one choice at a time</strong>, like drawing a route through a maze in pencil: <strong>choose</strong> (draw a step: <code>path.push(x)</code>), <strong>explore</strong> (call yourself to make the next choice), <strong>un-choose</strong> (rub the step out: <code>path.pop()</code>). Stop a route the moment it can't work (<a href="#/topic/dsa-words#w-pruning">pruning</a>). It is the tool for "list ALL the <a href="#/topic/dsa-words#w-subset">subsets</a> / <a href="#/topic/dsa-words#w-permutation">orderings</a> / <a href="#/topic/dsa-words#w-combination">combinations</a> / splits" and for puzzles like N-queens and Sudoku.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Three steps: choose → explore → un-choose.</strong> Change one shared <code>path</code> array and undo the change before you return. Copy only when you <em>record</em> an answer: <code>results.push([...path])</code>. In grids: mark the cell as visited, try the 4 neighbours, then put the cell back (mark with a value that can't appear in the input, or use a visited Set).</li>
    <li><strong>The signal:</strong> "generate / list ALL …" subsets, orderings, combinations, ways to split a string, or "place N things so that a rule holds" (N-queens, Sudoku, word search in a grid).</li>
    <li><strong>Three shapes:</strong> subsets = each item in or out, with a <code>start</code> index; permutations = pick any item not <code>used</code> yet; combinations = only pick items <em>after</em> the last one (the <code>start</code> index moves forward).</li>
    <li><strong>Pruning is what makes it fast.</strong> Cut a branch the moment it is invalid or over the limit (sorted prices + <code>break</code> when <code>price &gt; remaining</code>). The worst case stays <a href="#/topic/dsa-words#w-o-2-n">exponential</a>, but real inputs shrink a lot: 8-queens tries 15,720 squares instead of about 19 million. <code>continue</code> skips one bad candidate; <code>break</code>/<code>return</code> abandons the rest of the loop, so use it only when the list is sorted and every later candidate is too big as well.</li>
    <li><strong>Duplicates in the input:</strong> sort, then skip an equal value at the same level. Combinations: <code>if (i &gt; start &amp;&amp; nums[i] === nums[i - 1]) continue;</code>. Permutations: <code>if (i &gt; 0 &amp;&amp; nums[i] === nums[i - 1] &amp;&amp; !used[i - 1]) continue;</code>. The two are NOT interchangeable.</li>
    <li><strong>Cost:</strong> subsets O(N·2ᴺ), permutations O(N·N!), combinations O(K·C(N, K)), where C(N, K) is the number of ways to pick K of N items. These include copying each answer (N or K items) into the results. Extra space: the recursion depth (O(N) for the stack and <code>path</code>), plus the output itself.</li>
    <li><strong>When to switch away:</strong> "how many ways" or "the best way" with repeated sub-questions → <a href="#/topic/dsa-words#w-dp">DP</a>. Only the K-th answer → compute it with factorials; don't list them all.</li>
    <li><strong>Mantra:</strong> "Choose, explore, un-choose. Prune early. Sort to skip duplicates. Undo instead of copying."</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Saving the path itself instead of a copy.</strong> <code>results.push(path)</code> stores the same array every time, and the later <code>push</code>/<code>pop</code> calls change every saved answer: <code>subsets([1, 2])</code> comes back as <code>[[], [], [], []]</code>. Always <code>results.push([...path])</code>. The twin trap is forgetting to <em>undo</em> (the <code>path.pop()</code>, or putting a marked grid cell back), which leaks one branch's choices into the next.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"This is backtracking: a depth-first walk over a tree of choices. At each step I choose, explore, then un-choose, and I prune a branch as soon as it can't lead to an answer."</div>
  <div class="revision-say">"I copy the path only when I record an answer. During the search I change one array and undo the change, so I'm not copying on every call."</div>
  <div class="revision-say">"For duplicate inputs I sort and skip equal values at the same level. The permutation version also needs <code>!used[i - 1]</code>; it's a different condition from the combination one."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The pattern: drawing a route through a maze in pencil</h3>
<p>You are solving a maze in a puzzle book, with a pencil and an eraser. At every fork you pick a turn and draw a line down it. If you hit a dead end, you rub the line out back to the last fork and try the next turn. When you reach the exit, you have a full route.</p>
<p>That is <a href="#/topic/dsa-words#w-backtracking">backtracking</a>. Three moves, over and over:</p>
<ul>
  <li><strong>Choose:</strong> pick one turn and draw it.</li>
  <li><strong>Explore:</strong> keep going from there, making the next choice the same way.</li>
  <li><strong>Un-choose:</strong> walk back and rub that turn out, so you can try the next one.</li>
</ul>
<p>In code, the pencil line is a plain array called <code>path</code>. It holds the choices made so far, in order.</p>
<ul>
  <li><code>path.push(choice)</code> draws one more step.</li>
  <li><code>path.pop()</code> rubs out the last step.</li>
  <li>When the route is finished, you take a <strong>photo</strong> of it: <code>results.push([...path])</code>. <code>[...path]</code> makes a copy. You need the copy because the pencil line itself will be rubbed out a moment later.</li>
</ul>
<p>"Keep going from there" is done by <a href="#/topic/dsa-words#w-recursion">recursion</a>: the function calls itself to make the next choice. Each call handles one fork. When a call returns, you are back at the fork before it. That is where you rub out and try the next turn.</p>

<h3>A real problem: spending a voucher exactly</h3>
<p>Your café sells five add-ons, priced <strong>2, 3, 4, 5 and 6</strong> coins. A customer has a <strong>7-coin voucher</strong>. It must be spent exactly, and each add-on can be picked at most once. <em>Which sets of add-ons cost exactly 7?</em></p>
<p>The answer is two sets: <strong>[2, 5]</strong> and <strong>[3, 4]</strong>.</p>
<p>The order of picking doesn't matter ("2 then 5" is the same set as "5 then 2"). A pick where order doesn't matter is called a <a href="#/topic/dsa-words#w-subset">subset</a>.</p>

<h3>The slow way, counted in steps</h3>
<p>The first idea most people have: make every possible set of add-ons, add up each one, and keep the ones that total 7. You can't write one <code>for</code> loop per add-on, because the number of add-ons changes from café to café. So the code grows the list one add-on at a time: every set so far appears twice, once without the new add-on and once with it.</p>
<pre><code class="language-js">function voucherSetsSlow(prices, voucher) {
  let allSets = [[]]; // start with one set: the empty set
  for (const price of prices) {
    const grown = [];
    for (const set of allSets) {
      grown.push(set); // the set without this add-on
      grown.push([...set, price]); // the same set with this add-on
    }
    allSets = grown; // twice as many sets as before
  }
  const matches = [];
  for (const set of allSets) {
    let total = 0;
    for (const price of set) {
      total += price; // add up this set from scratch
    }
    if (total === voucher) {
      matches.push(set);
    }
  }
  return matches;
}
console.log(JSON.stringify(voucherSetsSlow([2, 3, 4, 5, 6], 7))); // [[3,4],[2,5]]</code></pre>
<p>It is correct. Now count the work. Each add-on is either in or out, so n add-ons make 2 × 2 × … × 2 = 2ⁿ sets.</p>
<ul>
  <li>5 add-ons: 32 sets, each added up. Fine.</li>
  <li>30 add-ons: 1,073,741,824 sets (over a billion), each with up to 30 additions, and the list of sets alone would not fit in a laptop's memory.</li>
</ul>
<p>Work that doubles with every extra item is called exponential, written <a href="#/topic/dsa-words#w-o-2-n">O(2ⁿ)</a>. (<a href="#/topic/dsa-words#w-big-o">Big-O</a> is the shorthand for how work grows as the input grows.) Trying every possibility like this is called <a href="#/topic/dsa-words#w-brute-force">brute force</a>.</p>
<p>The waste is easy to see. The moment a set contains 2 and 6, it already costs 8, which is over 7. Yet the slow way still builds [2, 3, 6], [2, 4, 6], [2, 3, 4, 5, 6] and every other set that contains both, and adds each one up.</p>

<h3>What backtracking fixes</h3>
<p>Build <strong>one</strong> set at a time, one add-on at a time, and keep a running "coins left" number. Sort the prices smallest first. Then, at each fork:</p>
<ul>
  <li>If coins left is exactly 0, the set is finished: take a photo (record a copy).</li>
  <li>If the next price is bigger than the coins left, every later price is bigger too (the list is sorted). Stop this branch right there. This early stop is called <a href="#/topic/dsa-words#w-pruning">pruning</a>, like cutting a dead branch off a tree.</li>
  <li>Otherwise, choose the add-on, explore, then un-choose it and try the next one.</li>
</ul>
<p>Here is every call the backtracking code makes for prices <code>[2, 3, 4, 5, 6]</code> and a 7-coin voucher. Each line is one fork; the lines under it are the forks it leads to. Read the left column first: it says what was recorded.</p>
<div class="diagram"><pre>record  path     coins left  what happens next
-       []       7           try 2, 3, 4, 5, 6 in turn
-       [2]      5           try 3, 4, 5; 6 &gt; 5, stop
-       [2,3]    2           4 &gt; 2: stop (pruned)
-       [2,4]    1           5 &gt; 1: stop (pruned)
[2,5]   [2,5]    0           exact: photo taken
-       [3]      4           try 4; 5 &gt; 4, stop
[3,4]   [3,4]    0           exact: photo taken
-       [4]      3           5 &gt; 3: stop (pruned)
-       [5]      2           6 &gt; 2: stop (pruned)
-       [6]      1           no add-ons left after 6

10 calls instead of 32 sets. Nothing over 7 was ever built.</pre></div>
<p>The code is in <a href="#/topic/dsa-backtracking#mechanics">Mechanics</a> as "Combination Sum II". The saving grows fast. With 30 add-ons priced 1 to 30 and a 20-coin voucher, backtracking makes <strong>371 calls</strong>. Brute force builds over a billion sets.</p>
<p>Backtracking gives you two things at once:</p>
<ol>
  <li><strong>It works for any number of items.</strong> Recursion makes one nested level per choice, so you never have to write one loop per add-on.</li>
  <li><strong>It shares and cuts work.</strong> Every set that starts with [2, 3] shares the same pencil line up to that point, so it is built once. And the moment the line can't work, all the sets that would continue it are skipped together.</li>
</ol>
<p>Pruning doesn't always save this much. If every set is a valid answer (as in "list all subsets"), there is nothing to cut, and the work is still O(2ⁿ). Backtracking can't beat the size of the output. But it never wastes work on answers it will throw away.</p>

<h3>What is backtracking?</h3>
<p>Backtracking is brute force made smarter. Picture every possible sequence of choices as a tree. The empty answer is at the top. Each branch is one choice. A half-built answer (some choices made, some still to make) is called a <em>partial solution</em>. The tree of all partial solutions is called the <em>state-space tree</em> or <em>decision tree</em>: "state" just means "where you are so far" (<a href="#/topic/dsa-words#w-state">state</a>).</p>
<p>The tree is never built in memory. The code walks it, one branch at a time, going as deep as it can before coming back. At each node (each partial solution):</p>
<ol>
  <li>If the partial solution already breaks the rules, <strong>prune</strong>: don't go any deeper.</li>
  <li>If it is complete, <strong>record</strong> a copy and return.</li>
  <li>Otherwise, try every legal next choice. Before trying the next one, <strong>undo</strong> the last.</li>
</ol>

<h3>The relation to DFS</h3>
<p><a href="#/topic/dsa-words#w-dfs">DFS</a> (depth-first search) means "go as deep as you can down one path, then back up to the last fork and try the next path". Backtracking IS a DFS, over the tree of choices, with two extras:</p>
<ul>
  <li>The tree is usually <em>implicit</em>: nobody gives it to you. Your code creates each branch on the fly, from the rules of the problem.</li>
  <li>You actively <em>prune</em> branches that can't work, and you <em>undo</em> each choice before trying the next one.</li>
</ul>
<p>How to tell them apart in practice: plain DFS walks a fixed <a href="#/topic/dsa-words#w-graph">graph</a> (a map of places and the roads between them). It marks each place as <a href="#/topic/dsa-words#w-visited">visited</a> and never un-marks it, because one visit is enough. Backtracking explores every configuration, so it un-marks on the way back: the same cell may be needed again by a different route.</p>

<h3>Where backtracking shines</h3>
<table>
  <thead><tr><th>Problem class</th><th>Why backtrack?</th></tr></thead>
  <tbody>
    <tr><td>All permutations / combinations / subsets</td><td>You must list every configuration. A tree of choices fits naturally. (A <a href="#/topic/dsa-words#w-permutation">permutation</a> is an ordering; a <a href="#/topic/dsa-words#w-combination">combination</a> is a pick of a fixed size where order doesn't matter.)</td></tr>
    <tr><td>Constraint puzzles (N-queens, Sudoku)</td><td>The rules cut huge branches early. Brute force is hopeless. (N-queens: place N chess queens on an N × N board so no two attack each other.)</td></tr>
    <tr><td>Path / word search in grids</td><td>You mark a cell as used, go on, then un-mark it on the way back.</td></tr>
    <tr><td>Partitioning (palindrome partitioning, integer partitioning)</td><td>Pick where to cut, solve the rest, undo the cut. (A <a href="#/topic/dsa-words#w-palindrome">palindrome</a> reads the same both ways, like "level".)</td></tr>
    <tr><td>Decision problems with rollback</td><td>"Try this; if it fails, undo it and try that."</td></tr>
  </tbody>
</table>

<h3>When to NOT backtrack</h3>
<ul>
  <li><strong>"Best answer" problems where the same sub-question comes up again and again.</strong> That is <a href="#/topic/dsa-words#w-dp">dynamic programming (DP)</a>: work out each sub-question once and store the answer (<a href="#/topic/dsa-words#w-memoization">memoization</a>), instead of exploring it again.</li>
  <li><strong>Single-answer problems where the locally best step is always safe.</strong> That is <a href="#/topic/dsa-words#w-greedy">greedy</a>: just take the best-looking step each time; no need to list everything.</li>
  <li><strong>Counting problems where DP can compute the count directly.</strong> Don't list a million answers just to count them.</li>
  <li><strong>Inputs so big that even a pruned exponential search is too slow.</strong> Switch to DP, maths, or an approximate answer.</li>
</ul>

<h3>Why interviewers test it</h3>
<ol>
  <li><strong>Recursion under pressure:</strong> can you write a function that calls itself, with a correct stopping point (<a href="#/topic/dsa-words#w-base-case">base case</a>)?</li>
  <li><strong>Pruning awareness:</strong> it separates "can write code" from "can write fast code".</li>
  <li><strong>Tidy state:</strong> do you undo every change, so one branch never sees another branch's choices?</li>
  <li><strong>Pattern recognition:</strong> can you tell subsets from permutations from combinations from partitioning?</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You name the problem shape (subset / permutation / combination / partition) before coding.</li>
  <li>You write the three steps visibly: choose, explore, un-choose.</li>
  <li>You add pruning conditions on purpose, each with a comment saying why it is safe.</li>
  <li>You handle duplicate inputs with sort + skip.</li>
  <li>You don't copy the whole path on every call when undoing is cheaper.</li>
  <li>You state the cost in terms of the input size, for example O(N · N!) for all orderings of N items, and say that it includes copying each answer.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>This section draws the tree of choices, then walks the code through it step by step. A <strong>trace</strong> is a table of what the variables hold after each step. In every trace, the first column is the answer: what got recorded at that step.</p>

<h3>The state-space tree</h3>
<p>Picture the search as an upside-down tree:</p>
<ul>
  <li><strong>The top</strong> (the <a href="#/topic/dsa-words#w-root-leaf">root</a>) is the empty answer: no choices made yet.</li>
  <li><strong>Each level down</strong> is "the next decision to make".</li>
  <li><strong>Each branch</strong> is one option for that decision.</li>
  <li><strong>The bottom ends</strong> (the leaves) are finished answers, or dead ends that were pruned.</li>
</ul>
<p>Here is the tree for "all subsets of <code>[1, 2, 3]</code>", drawn as one yes/no question per item: "take it, or skip it?" Left branch = take, right branch = skip.</p>
<div class="diagram"><pre>                 []                    decide about 1
           take /    \\ skip
              [1]          []          decide about 2
             /   \\        /   \\
         [1,2]   [1]    [2]     []     decide about 3
         /  \\    /  \\   /  \\   /  \\
   [1,2,3][1,2][1,3][1][2,3][2][3] []  the 8 subsets</pre></div>
<p>Three yes/no questions give 2 × 2 × 2 = 8 leaves. That is why n items have 2ⁿ subsets.</p>
<p>The code on this page draws the same 8 subsets a slightly different way, which is shorter to write. Instead of "take or skip item i", each call asks <strong>"which item comes next?"</strong>, and may only pick items <em>after</em> the last one picked. A number called <code>start</code> remembers where the next pick may begin. Every node is an answer, so every node is recorded:</p>
<div class="diagram"><pre>[]                          start = 0: next pick may be 1, 2 or 3
├─ choose 1 → [1]           start = 1: next may be 2 or 3
│  ├─ choose 2 → [1,2]      start = 2: next may be 3
│  │  └─ choose 3 → [1,2,3] start = 3: nothing left
│  └─ choose 3 → [1,3]
├─ choose 2 → [2]           start = 2: next may be 3
│  └─ choose 3 → [2,3]
└─ choose 3 → [3]

8 nodes = 8 subsets. Going down a line = choose. Coming back up = un-choose.</pre></div>

<h3>Trace 1: choose, explore, un-choose on [1, 2, 3]</h3>
<p>This is exactly what the subsets code below does, one event per line. Watch the last column: <code>path</code> is <strong>one</strong> array that grows (choose) and shrinks (un-choose). It is the pencil line.</p>
<div class="diagram"><pre>recorded  step  what the code does            path after
[]        1     enter backtrack(0): record    []
-         2     choose 1                      [1]
[1]       3     enter backtrack(1): record    [1]
-         4     choose 2                      [1,2]
[1,2]     5     enter backtrack(2): record    [1,2]
-         6     choose 3                      [1,2,3]
[1,2,3]   7     enter backtrack(3): record    [1,2,3]
-         8     un-choose 3 (back up)         [1,2]
-         9     un-choose 2 (back up)         [1]
-         10    choose 3                      [1,3]
[1,3]     11    enter backtrack(3): record    [1,3]
-         12    un-choose 3                   [1]
-         13    un-choose 1                   []
-         14    choose 2                      [2]
[2]       15    enter backtrack(2): record    [2]
-         16    choose 3                      [2,3]
[2,3]     17    enter backtrack(3): record    [2,3]
-         18    un-choose 3                   [2]
-         19    un-choose 2                   []
-         20    choose 3                      [3]
[3]       21    enter backtrack(3): record    [3]
-         22    un-choose 3                   []

8 answers recorded, 7 pushes, 7 pops. path ends empty, as it started.</pre></div>
<p>The deepest moment is step 7: four calls are waiting on each other (<code>backtrack(0)</code> → 1 → 2 → 3). The list of calls that are waiting to finish is the <a href="#/topic/dsa-words#w-call-stack">call stack</a>. Its height is the extra memory backtracking needs: about one call per item.</p>

<h3>Three problem shapes</h3>
<p>Almost every backtracking question is one of these. They differ only in <strong>which choices a call may make</strong>.</p>
<table>
  <thead><tr><th>Shape</th><th>Choice at each step</th><th>State to track</th></tr></thead>
  <tbody>
    <tr><td>Subsets</td><td>Include or skip the next item</td><td>The index to start from, the current subset</td></tr>
    <tr><td>Permutations</td><td>Pick any item not used yet</td><td>A <code>used</code> array of true/false (or a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>), the current ordering</td></tr>
    <tr><td>Combinations (size K)</td><td>Pick any item at or after <code>start</code></td><td>The start index, the current combination</td></tr>
    <tr><td>Partitions</td><td>Pick where to cut next</td><td>The index where the uncut part begins, the pieces so far</td></tr>
  </tbody>
</table>
<p>The table says "partitions" (cutting a string into pieces) as a fourth shape; it works like combinations, with "where to cut" as the choice. Here are permutations and combinations side by side for <code>[1, 2, 3]</code>:</p>
<div class="diagram"><pre>PERMUTATIONS: any unused item, every level      COMBINATIONS, K = 2:
[]                                              only items after
├─ 1 → [1] ─┬─ 2 → [1,2] ─ 3 → [1,2,3] ✓        the last one
│           └─ 3 → [1,3] ─ 2 → [1,3,2] ✓        []
├─ 2 → [2] ─┬─ 1 → [2,1] ─ 3 → [2,1,3] ✓        ├─ 1 → [1] ─┬─ 2 ✓
│           └─ 3 → [2,3] ─ 1 → [2,3,1] ✓        │           └─ 3 ✓
└─ 3 → [3] ─┬─ 1 → [3,1] ─ 2 → [3,1,2] ✓        └─ 2 → [2] ── 3 ✓
            └─ 2 → [3,2] ─ 1 → [3,2,1] ✓
6 orderings = 3 × 2 × 1 = 3!                    3 picks: [1,2] [1,3] [2,3]</pre></div>
<p>Permutations go back to the start of the list at every level, so <code>[2, 1]</code> and <code>[1, 2]</code> both appear. Order matters there. Combinations only look forward, so <code>[2, 1]</code> can never be built. Order doesn't matter there. (A combination tree also stops at 3 for K = 2: after choosing 3 there is nothing left to pick, so <code>[3]</code> can't reach size 2. The code below cuts that branch before entering it.)</p>

<h3>The "choose / explore / unchoose" template</h3>
<p>Here is the template as real code: all subsets of an array. It is the code behind Trace 1.</p>
<pre><code class="language-js">function subsets(items) {
  const results = [];
  const path = []; // the pencil line: the choices made so far
  function backtrack(start) {
    results.push([...path]); // every node is an answer: take a photo (a copy)
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]); // 1. choose
      backtrack(i + 1); // 2. explore: next picks come after i
      path.pop(); // 3. un-choose: rub it out before trying the next item
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsets([1, 2, 3]))); // [[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]</code></pre>
<p>In general words, every backtracking function has this shape. Only the parts in the brackets change from problem to problem:</p>
<div class="diagram"><pre>function backtrack(where I am):
  if the path is complete (or every node counts):
    record a COPY of the path            (photo)
    return, if nothing can be added
  for each choice that is still legal:  (prune the illegal ones)
    apply the choice                     choose
    backtrack(the next position)         explore
    undo the choice                      un-choose</pre></div>

<h3>Pruning categories</h3>
<p><a href="#/topic/dsa-words#w-pruning">Pruning</a> means skipping a branch you can prove is useless. There are five common kinds:</p>
<table>
  <thead><tr><th>Type</th><th>Example</th></tr></thead>
  <tbody>
    <tr><td>Constraint check</td><td>N-queens: this column is already attacked, so skip it.</td></tr>
    <tr><td>Bound check</td><td>The running sum is already over the target, so return.</td></tr>
    <tr><td>Duplicate skip</td><td><code>if (i &gt; start &amp;&amp; nums[i] === nums[i - 1]) continue;</code></td></tr>
    <tr><td>Dead-end propagation</td><td>The recursive call reported "no solution down there", so drop this choice and try the next.</td></tr>
    <tr><td>Symmetry breaking</td><td>N-queens: only put the first queen in the left half of the top row, then mirror each answer to get the right-half ones. (With an odd N, the middle column needs its own pass.)</td></tr>
  </tbody>
</table>

<h3>Trace 2: pruning, counted (4 queens)</h3>
<p>Place 4 queens on a 4 × 4 chess board so no two share a row, a column or a diagonal. The code places one queen per row, top to bottom. Before placing, it checks the square against the queens already placed (a constraint check). Rows and columns are numbered from 0. "(1, 2)" means row 1, column 2.</p>
<div class="diagram"><pre>found  row  columns tried   what happens
-      0    0               free: queen at (0,0)
-      1    0, 1            ✗ same column / diagonal as (0,0)
-      1    2               free: queen at (1,2)
-      2    0, 1, 2, 3      ✗ all attacked: dead end, back to row 1
-      1    3               free: move the row-1 queen to (1,3)
-      2    0               ✗ attacked
-      2    1               free: queen at (2,1)
-      3    0, 1, 2, 3      ✗ all attacked: dead end, back to row 2
-      2    2, 3            ✗ attacked: back to row 1
-      1    (none left)     back to row 0: (0,0) can't work
-      0    1               free: queen at (0,1)
-      1    0, 1, 2         ✗ attacked
-      1    3               free: queen at (1,3)
-      2    0               free: queen at (2,0)
-      3    0, 1            ✗ attacked
yes    3    2               free: queen at (3,2). Board full!

   . Q . .      Solution 1, columns [1, 3, 0, 2].
   . . . Q      The search goes on and finds one more:
   Q . . .      columns [2, 0, 3, 1] (the mirror image).
   . . Q .</pre></div>
<p>Count the work. The full search, finding both answers, tests <strong>60 squares</strong>. Without pruning, the code would place a queen in every column of every row and only check at the end: 4 + 16 + 64 + 256 = <strong>340 placements</strong>. For 8 queens the gap is huge: <strong>15,720</strong> squares tested, against <strong>19,173,960</strong> placements without pruning. Both find the same 92 answers.</p>

<h3>The duplicate-input trick</h3>
<p>If the input has equal values, plain subsets produces the same subset twice. For <code>[1, 2, 2]</code>, <code>[1, 2]</code> can be built with the first 2 or with the second 2. The fix: sort the input so equal values sit side by side, then, <strong>at one level of the tree</strong>, only let the first copy of a value start a branch.</p>
<pre><code class="language-js">function subsetsNoDuplicates(nums) {
  const sorted = [...nums].sort((a, b) =&gt; a - b); // equal values now sit side by side
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; sorted.length; i++) {
      const sameAsLeftNeighbour = i &gt; start &amp;&amp; sorted[i] === sorted[i - 1];
      if (sameAsLeftNeighbour) {
        continue; // this value already started a branch at this level
      }
      path.push(sorted[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsetsNoDuplicates([1, 2, 2]))); // [[],[1],[1,2],[1,2,2],[2],[2,2]]</code></pre>
<div class="diagram"><pre>recorded  path       loop in this call         skipped?
[]        []         i = 0 (1), 1 (2), 2 (2)   i = 2: same as i = 1, skip
[1]       [1]        i = 1 (2), 2 (2)          i = 2: same as i = 1, skip
[1,2]     [1,2]      i = 2 (2)                 i = 2 = start: allowed
[1,2,2]   [1,2,2]    nothing left              -
[2]       [2]        i = 2 (2)                 i = 2 = start: allowed
[2,2]     [2,2]      nothing left              -

6 subsets, no repeats. Without the skip you get 8, with [1,2] and [2] twice.</pre></div>
<p>The condition <code>i &gt; start</code> is the key. When <code>i === start</code>, this is the <em>first</em> item the loop looks at in this call, so it may always be used. That lets <code>[2, 2]</code> exist: the second 2 is picked one level <em>deeper</em>. The skip only blocks equal values that are <em>siblings</em>: two branches of the same node.</p>

<h3>Path mutation vs immutable accumulator</h3>
<p>There are two ways to carry the path down the tree. <strong>Mutate-and-undo</strong> changes one shared array and undoes each change. <strong>Immutable accumulator</strong> ("immutable" = never changed) makes a fresh array on every call. Both give the same answers. This block counts how many items each one copies, for all orderings of 6 items:</p>
<pre><code class="language-js">function permutationsMutate(items, counter) {
  const results = [];
  const path = [];
  const used = new Array(items.length).fill(false);
  function backtrack() {
    if (path.length === items.length) {
      results.push([...path]); // the only copy: at the moment of recording
      counter.copied += path.length;
      return;
    }
    for (let i = 0; i &lt; items.length; i++) {
      if (used[i]) {
        continue;
      }
      used[i] = true;
      path.push(items[i]); // choose
      backtrack(); // explore
      path.pop(); // un-choose
      used[i] = false;
    }
  }
  backtrack();
  return results;
}

function permutationsFreshArrays(items, counter) {
  const results = [];
  function backtrack(path) {
    if (path.length === items.length) {
      results.push(path); // safe without a copy: nobody else holds this array
      return;
    }
    for (let i = 0; i &lt; items.length; i++) {
      if (path.includes(items[i])) {
        continue; // already in this ordering (assumes distinct items)
      }
      const longer = [...path, items[i]]; // a brand-new array on every call
      counter.copied += longer.length;
      backtrack(longer);
    }
  }
  backtrack([]);
  return results;
}

const mutateCounter = { copied: 0 };
const freshCounter = { copied: 0 };
const six = [1, 2, 3, 4, 5, 6];
console.log(permutationsMutate(six, mutateCounter).length); // 720
console.log(permutationsFreshArrays(six, freshCounter).length); // 720
console.log(mutateCounter.copied); // 4320
console.log(freshCounter.copied); // 9786</code></pre>
<p>Mutate-and-undo copies only at the recording moment: 720 answers × 6 items = 4,320. The fresh-array version copies at every node of the tree, recorded or not: 9,786. Here that is a bit over twice the work, with the same Big-O. The gap grows when most branches are pruned before they reach an answer: in 8-queens, the fresh-array version makes a new array every time a square passes the check: 2,056 arrays (10,948 items copied), against 92 answers copied (736 items) with mutate-and-undo.</p>
<p>The fresh-array version is sometimes clearer, and it can't suffer from the "saved the same array" bug. Whichever you use, the rule is the same: <strong>never save a reference to an array that will change later.</strong> Copy at the recording moment.</p>

<h3>The complexity rule of thumb</h3>
<p>Backtracking's cost is mostly "how many answers are there, times how long it takes to copy each one". That is why these numbers include the copy: the <code>N ·</code> or <code>K ·</code> part is the cost of writing each answer into the results.</p>
<table>
  <thead><tr><th>Problem</th><th>Worst case</th><th>Where the number comes from</th></tr></thead>
  <tbody>
    <tr><td>Subsets of N items</td><td>O(N · 2ᴺ)</td><td>2ᴺ subsets, each copied (up to N items).</td></tr>
    <tr><td>Permutations of N items</td><td>O(N · N!)</td><td>N! orderings (<a href="#/topic/dsa-words#w-o-n-factorial">N factorial</a> = N × (N−1) × … × 1), each copied (N items). The tree has about 2.7 × N! nodes, each with a loop of N, which is the same order.</td></tr>
    <tr><td>Combinations C(N, K)</td><td>O(K · C(N, K))</td><td>C(N, K) is "how many ways to pick K of N items", = N! ÷ (K! × (N−K)!). C(4, 2) = 6. Each pick is copied (K items). This holds when the code prunes branches that can't reach size K (see Combinations in Mechanics).</td></tr>
    <tr><td>N-queens</td><td>About O(N!)</td><td>Row 0 has N columns to try, row 1 at most N − 1 free columns, and so on: at most N! full placements. With the O(N) loop in each call, a safe bound is O(N · N!). The diagonal checks cut far more in practice (15,720 tests for N = 8).</td></tr>
    <tr><td>Sudoku</td><td>Exponential worst case</td><td>Up to 9 options for each empty cell. A well-pruned solver still finishes typical puzzles in milliseconds (about 2 ms for the puzzle in Mechanics on a laptop).</td></tr>
  </tbody>
</table>
<p>Extra space, on top of the results: the call stack and <code>path</code>, both as deep as the tree (O(N) for subsets and permutations). The results themselves take as much space as the time figures above, because every answer is stored.</p>

<h3>How to recognise a backtracking question</h3>
<ol>
  <li><strong>"All" or "every":</strong> "return all subsets", "list every permutation", "all possible ways", "all valid …". The output is a list of answers, not one number.</li>
  <li><strong>Building something one piece at a time under rules:</strong> place queens, fill a Sudoku, cut a string into palindromes, spell a word through a grid.</li>
  <li><strong>Small input limits:</strong> n ≤ 10 to 20 (the <a href="#/topic/dsa-words#w-constraints">constraints</a> line in the question). That is a hint that 2ⁿ or n! work is expected.</li>
</ol>
<table>
  <thead><tr><th>The question says…</th><th>Shape</th></tr></thead>
  <tbody>
    <tr><td>"all subsets", "power set"</td><td>Subsets: start index, record every node</td></tr>
    <tr><td>"all permutations", "all orderings"</td><td>Permutations: <code>used</code> array, record at full length</td></tr>
    <tr><td>"all combinations of k numbers", "sum to target"</td><td>Combinations: start index, record at size k or sum 0</td></tr>
    <tr><td>"all ways to split / partition a string"</td><td>Partition: choose the next cut</td></tr>
    <tr><td>"place N items so that…", "solve the puzzle"</td><td>Constraint search: check before placing</td></tr>
    <tr><td>"does the word exist in the grid", "all paths"</td><td>Grid / graph search: mark, recurse, un-mark</td></tr>
  </tbody>
</table>
<p><strong>Red flags that it is NOT backtracking:</strong> the question asks "how many ways" or "the minimum / maximum" and the input is large (n in the thousands). That is usually DP or greedy.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Pruning makes backtracking fast, so it is no longer exponential." Not quite. Pruning changes how many branches you <em>actually</em> visit on real inputs (60 instead of 340 for 4 queens). It does not change the worst case, and it can't make the output smaller: if there are 2ⁿ answers, you must write 2ⁿ answers.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Thirteen templates, each as real code you can run. They all use the same three steps (choose, explore, un-choose). Each one changes only three things: <strong>which choices a call may make</strong>, <strong>when the path is complete</strong>, and <strong>what gets pruned</strong>. Each template ends with its cost in plain words: time, extra space (the call stack and <code>path</code>), and the space taken by the answers themselves.</p>

<h3 id="m-subsets">Subsets — the canonical pattern</h3>
<p><strong>Problem:</strong> list every subset of <code>[1, 2, 3]</code> (all 8, including the empty one). <strong>Idea:</strong> every node of the tree is an answer; each call may only pick items after the last one picked. Trace 1 in the Mental Model walks this exact code.</p>
<pre><code class="language-js">function subsets(items) {
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]); // every node is an answer: record a copy
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]); // choose
      backtrack(i + 1); // explore: only items after i from here on
      path.pop(); // un-choose
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsets([1, 2, 3]))); // [[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]
console.log(JSON.stringify(subsets([]))); // [[]]</code></pre>
<ul>
  <li>There is no "is it complete?" check. Every call records first, because every partial pick is itself a subset.</li>
  <li><code>backtrack(i + 1)</code> is what stops repeats: after picking item i, deeper calls never look at items 0..i again.</li>
  <li>The loop ends by itself when <code>start</code> reaches the end. That is the base case.</li>
</ul>
<p><strong>Cost:</strong> time O(N · 2ᴺ): 2ᴺ subsets, each copied (up to N items). Extra space O(N): the call stack and <code>path</code> are at most N deep. The answers take O(N · 2ᴺ) on top.</p>

<h3 id="m-subsets-ii">Subsets II — handle duplicates</h3>
<p><strong>Problem:</strong> the same, but the input may contain equal values, and each different subset should appear once. <code>[1, 2, 2]</code> has 6 different subsets, not 8. <strong>Idea:</strong> sort, then skip a value equal to its left neighbour at the same level (the trace is in the Mental Model, "The duplicate-input trick").</p>
<pre><code class="language-js">function subsetsWithDup(nums) {
  const sorted = [...nums].sort((a, b) =&gt; a - b); // copy, so the caller's array is untouched
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; sorted.length; i++) {
      if (i &gt; start &amp;&amp; sorted[i] === sorted[i - 1]) {
        continue; // an equal value already started a branch at this level
      }
      path.push(sorted[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsetsWithDup([2, 1, 2]))); // [[],[1],[1,2],[1,2,2],[2],[2,2]]
console.log(subsetsWithDup([1, 2, 2, 3]).length); // 12</code></pre>
<p><strong>Cost:</strong> the worst case (no duplicates) is the same as Subsets, O(N · 2ᴺ) time, plus O(N log N) for the sort. Extra space O(N) for the stack and <code>path</code>, plus the sorted copy.</p>

<h3 id="m-permutations">Permutations — unique elements</h3>
<p><strong>Problem:</strong> list every ordering of <code>[1, 2, 3]</code> (6 of them). <strong>Idea:</strong> at every level, loop over <em>all</em> items, and skip the ones already in the path. A <code>used</code> array of true/false remembers which ones those are. Record only when the path is full length.</p>
<p>Short trace: [] → choose 1 → [1] → choose 2 → [1, 2] → choose 3 → [1, 2, 3] recorded → un-choose 3 → un-choose 2 → choose 3 → [1, 3] → choose 2 → [1, 3, 2] recorded → … (the full tree is in the Mental Model, "Three problem shapes").</p>
<pre><code class="language-js">function permute(nums) {
  const results = [];
  const path = [];
  const used = new Array(nums.length).fill(false); // used[i] is true while nums[i] is in path
  function backtrack() {
    if (path.length === nums.length) {
      results.push([...path]); // a full ordering: record a copy
      return;
    }
    for (let i = 0; i &lt; nums.length; i++) {
      if (used[i]) {
        continue; // already placed earlier in this ordering
      }
      used[i] = true; // choose
      path.push(nums[i]);
      backtrack(); // explore
      path.pop(); // un-choose: undo BOTH changes
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(permute([1, 2, 3]))); // [[1,2,3],[1,3,2],[2,1,3],[2,3,1],[3,1,2],[3,2,1]]</code></pre>
<p><strong>Cost:</strong> time O(N · N!): N! orderings, each copied (N items); the tree has about 2.7 × N! nodes, each running a loop of N, which is the same order. Extra space O(N) for the stack, <code>path</code> and <code>used</code>. The answers take O(N · N!).</p>

<h3 id="m-permutations-ii">Permutations II — duplicates</h3>
<p><strong>Problem:</strong> every <em>different</em> ordering of <code>[1, 1, 2]</code>. There are 3, not 6, because swapping the two 1s changes nothing. <strong>Idea:</strong> sort, then allow equal values to be used only in left-to-right order. Call the two 1s "1a" (index 0) and "1b" (index 1). The rule: <strong>1b may be picked only if 1a is already in the path.</strong> That way "1a then 1b" is built and "1b then 1a" (the same ordering) never is.</p>
<div class="diagram"><pre>level 1 (path empty)
  i = 0: 1a         allowed: first 1
  i = 1: 1b         nums[1] === nums[0] and 1a is NOT used: skip
  i = 2: 2          allowed
inside [1a]
  i = 1: 1b         nums[1] === nums[0] and 1a IS used: allowed

recorded: [1,1,2]  [1,2,1]  [2,1,1]   (3 orderings, no repeats)</pre></div>
<pre><code class="language-js">function permuteUnique(nums) {
  const sorted = [...nums].sort((a, b) =&gt; a - b); // equal values side by side
  const results = [];
  const path = [];
  const used = new Array(sorted.length).fill(false);
  function backtrack() {
    if (path.length === sorted.length) {
      results.push([...path]);
      return;
    }
    for (let i = 0; i &lt; sorted.length; i++) {
      if (used[i]) {
        continue;
      }
      // Equal values only in left-to-right order:
      // skip this copy if the equal copy to its left is not in the path yet.
      if (i &gt; 0 &amp;&amp; sorted[i] === sorted[i - 1] &amp;&amp; !used[i - 1]) {
        continue;
      }
      used[i] = true;
      path.push(sorted[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(permuteUnique([1, 1, 2]))); // [[1,1,2],[1,2,1],[2,1,1]]</code></pre>
<p><strong>Cost:</strong> worst case (all values different) is the same as Permutations: O(N · N!) time, O(N) extra space, plus the answers.</p>

<h3 id="m-combinations">Combinations C(n, k)</h3>
<p><strong>Problem:</strong> every way to pick k numbers from 1..n, order not mattering. <code>combine(4, 2)</code> gives 6 pairs. <strong>Idea:</strong> like Subsets, but record only at size k. Plus one prune: if there aren't enough numbers left to fill the remaining slots, don't start that branch.</p>
<p>Short trace for n = 4, k = 2: with an empty path, 2 slots are free, so the first pick can be at most 4 − 2 + 1 = 3 (picking 4 first would leave no number for the second slot). Picks: [1,2] [1,3] [1,4] [2,3] [2,4] [3,4].</p>
<pre><code class="language-js">function combine(n, k) {
  const results = [];
  const path = [];
  function backtrack(start) {
    if (path.length === k) {
      results.push([...path]); // k numbers picked: record
      return;
    }
    const slotsLeft = k - path.length; // how many numbers we still need
    const lastUsefulStart = n - slotsLeft + 1; // starting later leaves too few numbers
    for (let i = start; i &lt;= lastUsefulStart; i++) {
      path.push(i);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(1);
  return results;
}
console.log(JSON.stringify(combine(4, 2))); // [[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]]
console.log(JSON.stringify(combine(3, 0))); // [[]]</code></pre>
<p><strong>Cost:</strong> time O(K · C(N, K)). C(N, K) is the number of ways to pick K of N (here C(4, 2) = 6), and each pick is copied (K items). Because of the prune, every branch reaches at least one answer, so there are no wasted dead ends. Extra space O(K) for the stack and <code>path</code>; the answers take O(K · C(N, K)).</p>

<h3 id="m-combination-sum">Combination Sum (unlimited reuse)</h3>
<p><strong>Problem:</strong> coins of value <code>[2, 3, 6, 7]</code>, as many of each as you like. List every way to make 7. Answer: [2, 2, 3] and [7]. <strong>Idea:</strong> track "amount remaining". Recurse with <code>i</code> (not <code>i + 1</code>), so the same coin may be picked again. Sort first, so you can <code>break</code> as soon as a coin is bigger than what is left.</p>
<div class="diagram"><pre>recorded  path     remaining  next
-         []       7          try 2, 3, 6, 7
-         [2]      5          try 2, 3; 6 &gt; 5: break
-         [2,2]    3          try 2, 3; 6 &gt; 3: break
-         [2,2,2]  1          2 &gt; 1: break (pruned)
[2,2,3]   [2,2,3]  0          exact
-         [2,3]    2          3 &gt; 2: break (pruned)
-         [3]      4          try 3; 6 &gt; 4: break
-         [3,3]    1          3 &gt; 1: break (pruned)
-         [6]      1          6 &gt; 1: break (pruned)
[7]       [7]      0          exact

10 calls. Without the break (stopping only when remaining goes below 0): 28.</pre></div>
<pre><code class="language-js">function combinationSum(candidates, target) {
  const sorted = [...candidates].sort((a, b) =&gt; a - b); // smallest first, so we can break
  const results = [];
  const path = [];
  function backtrack(start, remaining) {
    if (remaining === 0) {
      results.push([...path]); // spent exactly: record
      return;
    }
    for (let i = start; i &lt; sorted.length; i++) {
      if (sorted[i] &gt; remaining) {
        break; // pruning: this coin and every bigger one is too much
      }
      path.push(sorted[i]);
      backtrack(i, remaining - sorted[i]); // i, not i + 1: the same coin may be reused
      path.pop();
    }
  }
  backtrack(0, target);
  return results;
}
console.log(JSON.stringify(combinationSum([2, 3, 6, 7], 7))); // [[2,2,3],[7]]</code></pre>
<p><strong>Cost:</strong> exponential. With target T and smallest coin M, a path can be up to T ÷ M coins long (here 7 ÷ 2 = 3), and each node branches up to N ways, so a loose bound is O(N^(T/M)) calls, plus copying each answer (up to T ÷ M items). Extra space O(T ÷ M) for the stack and <code>path</code>, plus the answers.</p>

<h3 id="m-combination-sum-ii">Combination Sum II (each used once, with duplicates)</h3>
<p><strong>Problem:</strong> numbers <code>[10, 1, 2, 7, 6, 1, 5]</code>, each used at most once, summing to 8, with no repeated answers. Answer: [1, 1, 6], [1, 2, 5], [1, 7], [2, 6]. (The voucher in What &amp; Why is this same code.) <strong>Idea:</strong> three rules together: <code>i + 1</code> (each number once), <code>break</code> when too big (sorted), and the same-level duplicate skip (the two 1s).</p>
<pre><code class="language-js">function combinationSum2(candidates, target) {
  const sorted = [...candidates].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  function backtrack(start, remaining) {
    if (remaining === 0) {
      results.push([...path]);
      return;
    }
    for (let i = start; i &lt; sorted.length; i++) {
      if (sorted[i] &gt; remaining) {
        break; // sorted: every later number is too big as well
      }
      if (i &gt; start &amp;&amp; sorted[i] === sorted[i - 1]) {
        continue; // same value as the sibling before: same answers again
      }
      path.push(sorted[i]);
      backtrack(i + 1, remaining - sorted[i]); // i + 1: each number at most once
      path.pop();
    }
  }
  backtrack(0, target);
  return results;
}
console.log(JSON.stringify(combinationSum2([10, 1, 2, 7, 6, 1, 5], 8))); // [[1,1,6],[1,2,5],[1,7],[2,6]]
console.log(JSON.stringify(combinationSum2([2, 3, 4, 5, 6], 7))); // [[2,5],[3,4]]</code></pre>
<p><strong>Cost:</strong> worst case O(N · 2ᴺ) time, like Subsets (each number in or out, each answer copied), plus O(N log N) for the sort. Extra space O(N), plus the answers. The <code>break</code> usually cuts most of the tree (10 calls instead of 32 sets for the voucher).</p>

<h3 id="m-n-queens">N-queens</h3>
<p><strong>Problem:</strong> place n queens on an n × n board so that no two share a row, a column or a diagonal. Return every board. <strong>Idea:</strong> one queen per row, top to bottom (so rows never clash). For each row, try each column; skip it if a queen above already covers that column or diagonal. Trace 2 in the Mental Model walks n = 4.</p>
<p>How to check a diagonal in one step: along a "\\" diagonal, <code>row - col</code> is the same number; along a "/" diagonal, <code>row + col</code> is the same number. So three Sets are enough: used columns, used <code>row - col</code> values, used <code>row + col</code> values.</p>
<div class="diagram"><pre>row - col on a 4 x 4 board      row + col on a 4 x 4 board
   0  -1  -2  -3                   0   1   2   3
   1   0  -1  -2                   1   2   3   4
   2   1   0  -1                   2   3   4   5
   3   2   1   0                   3   4   5   6
equal numbers = same "\\"         equal numbers = same "/"</pre></div>
<pre><code class="language-js">function solveNQueens(n) {
  const results = [];
  const usedCols = new Set();
  const usedDownDiagonals = new Set(); // "\\" diagonals: row - col is constant
  const usedUpDiagonals = new Set(); // "/" diagonals: row + col is constant
  const queenColInRow = new Array(n).fill(-1); // queenColInRow[r] = column of the queen in row r

  function drawBoard() {
    const board = [];
    for (const col of queenColInRow) {
      board.push(".".repeat(col) + "Q" + ".".repeat(n - col - 1));
    }
    return board;
  }

  function backtrack(row) {
    if (row === n) {
      results.push(drawBoard()); // every row has a queen: record a picture
      return;
    }
    for (let col = 0; col &lt; n; col++) {
      const attacked = usedCols.has(col) || usedDownDiagonals.has(row - col) || usedUpDiagonals.has(row + col);
      if (attacked) {
        continue; // pruning: a queen above already covers this square
      }
      queenColInRow[row] = col; // choose
      usedCols.add(col);
      usedDownDiagonals.add(row - col);
      usedUpDiagonals.add(row + col);
      backtrack(row + 1); // explore the next row
      usedCols.delete(col); // un-choose
      usedDownDiagonals.delete(row - col);
      usedUpDiagonals.delete(row + col);
    }
  }

  backtrack(0);
  return results;
}
console.log(JSON.stringify(solveNQueens(4))); // [[".Q..","...Q","Q...","..Q."],["..Q.","Q...","...Q",".Q.."]]
console.log(solveNQueens(8).length); // 92</code></pre>
<p><code>queenColInRow[row]</code> doesn't need un-choosing: the next column simply overwrites it, and rows below are never read before they are set again.</p>
<p><strong>Cost:</strong> about O(N!) time: at most N, then N − 1, then N − 2 … free columns per row; with the loop of N in each call, a safe bound is O(N · N!). The diagonal checks cut much more in practice (8 queens: 15,720 squares tested). Extra space O(N) for the three Sets, the row array and the stack. The answers take O(N²) per board.</p>

<h3 id="m-word-search">Word Search (grid)</h3>
<p><strong>Problem:</strong> can the word be spelled by walking through the grid, moving up, down, left or right, without using any cell twice? <strong>Idea:</strong> try every cell as the start. From a cell that matches the current letter, mark it as used, try the 4 neighbours for the next letter, then put the cell back. Stop as soon as one route works.</p>
<div class="diagram"><pre>A B C E      word "ABCCED":
S F C S      A(0,0) → B(0,1) → C(0,2) → C(1,2) → E(2,2) → D(2,1)  found
A D E E      word "ABCB": A → B → C → B? the only B next to that C is
             (0,1), which is still marked as used. No route: false.</pre></div>
<pre><code class="language-js">function exist(board, word) {
  const rowCount = board.length;
  const colCount = board[0].length;
  function search(row, col, index) {
    if (index === word.length) {
      return true; // every letter matched
    }
    if (row &lt; 0 || col &lt; 0 || row &gt;= rowCount || col &gt;= colCount) {
      return false; // walked off the grid
    }
    if (board[row][col] !== word[index]) {
      return false; // wrong letter (or a cell already used: it holds "#")
    }
    const letter = board[row][col];
    board[row][col] = "#"; // choose: mark as used on this route
    const found =
      search(row + 1, col, index + 1) || // down
      search(row - 1, col, index + 1) || // up
      search(row, col + 1, index + 1) || // right
      search(row, col - 1, index + 1); // left
    board[row][col] = letter; // un-choose: give the cell back
    return found;
  }
  for (let row = 0; row &lt; rowCount; row++) {
    for (let col = 0; col &lt; colCount; col++) {
      if (search(row, col, 0)) {
        return true; // one route is enough
      }
    }
  }
  return false;
}
const grid = [
  ["A", "B", "C", "E"],
  ["S", "F", "C", "S"],
  ["A", "D", "E", "E"],
];
console.log(exist(grid, "ABCCED")); // true
console.log(exist(grid, "SEE")); // true
console.log(exist(grid, "ABCB")); // false</code></pre>
<p>The <code>||</code> chain stops at the first direction that returns <code>true</code>, so the search ends early once the word is found. The grid is changed during the search but always put back, so the caller gets it back unchanged.</p>
<p><strong>Cost:</strong> time O(R · C · 3ᴸ) for an R × C grid and a word of length L: each of the R · C cells can be a start, and after the first step each cell has at most 3 new directions (the 4th is where you came from, which is marked). Extra space O(L) for the stack. This assumes <code>"#"</code> never appears in the grid (see Pitfalls).</p>

<h3 id="m-palindrome-partitioning">Palindrome Partitioning</h3>
<p><strong>Problem:</strong> cut a string into pieces so that every piece is a <a href="#/topic/dsa-words#w-palindrome">palindrome</a> (reads the same both ways). List every way. For <code>"aab"</code>: <code>["a","a","b"]</code> and <code>["aa","b"]</code>. <strong>Idea:</strong> the choice is "where does the next piece end?" Only cut if that piece is a palindrome; then solve the rest of the string.</p>
<div class="diagram"><pre>recorded        path         start  next piece options
-               []           0      "a" ✓   "aa" ✓   "aab" ✗
-               ["a"]        1      "a" ✓   "ab" ✗
-               ["a","a"]    2      "b" ✓
["a","a","b"]   ["a","a","b"] 3     end of string: record
-               ["aa"]       2      "b" ✓
["aa","b"]      ["aa","b"]   3      end of string: record</pre></div>
<pre><code class="language-js">function partition(text) {
  const results = [];
  const path = [];
  function isPalindrome(left, right) {
    while (left &lt; right) {
      if (text[left] !== text[right]) {
        return false;
      }
      left++; // walk both ends towards the middle
      right--;
    }
    return true;
  }
  function backtrack(start) {
    if (start === text.length) {
      results.push([...path]); // the whole string is cut up: record
      return;
    }
    for (let end = start; end &lt; text.length; end++) {
      if (!isPalindrome(start, end)) {
        continue; // pruning: this piece is not a palindrome
      }
      path.push(text.slice(start, end + 1)); // choose the piece start..end
      backtrack(end + 1); // explore: cut up the rest
      path.pop(); // un-choose
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(partition("aab"))); // [["a","a","b"],["aa","b"]]</code></pre>
<p><strong>Cost:</strong> time O(N · 2ᴺ): a string of N letters has 2ᴺ⁻¹ ways to cut it, and each piece check or copy is up to N steps. Extra space O(N) for the stack and <code>path</code>, plus the answers. (A DP table of "is i..j a palindrome?" removes the repeated checks, but not the exponential number of answers.)</p>

<h3 id="m-sudoku">Sudoku Solver</h3>
<p><strong>Problem:</strong> fill a 9 × 9 Sudoku so every row, column and 3 × 3 box holds 1–9 once. Empty cells are <code>"."</code>. <strong>Idea:</strong> find the first empty cell, try 1–9 there, keep only digits that don't clash, and recurse. If no digit fits, return <code>false</code> so the caller rubs out its digit and tries the next one.</p>
<pre><code class="language-js">function solveSudoku(board) {
  function canPlace(row, col, digit) {
    const boxTop = 3 * Math.floor(row / 3); // top-left corner of this cell's 3 x 3 box
    const boxLeft = 3 * Math.floor(col / 3);
    for (let i = 0; i &lt; 9; i++) {
      if (board[row][i] === digit) {
        return false; // already in this row
      }
      if (board[i][col] === digit) {
        return false; // already in this column
      }
      const boxRow = boxTop + Math.floor(i / 3); // i = 0..8 walks the 9 box cells
      const boxCol = boxLeft + (i % 3);
      if (board[boxRow][boxCol] === digit) {
        return false; // already in this box
      }
    }
    return true;
  }
  function fill() {
    for (let row = 0; row &lt; 9; row++) {
      for (let col = 0; col &lt; 9; col++) {
        if (board[row][col] !== ".") {
          continue; // already filled
        }
        for (let number = 1; number &lt;= 9; number++) {
          const digit = String(number);
          if (!canPlace(row, col, digit)) {
            continue; // pruning: clashes with a row, column or box
          }
          board[row][col] = digit; // choose
          if (fill()) {
            return true; // explore: the rest worked out, stop here
          }
          board[row][col] = "."; // un-choose: that digit led to a dead end
        }
        return false; // no digit fits this empty cell: tell the caller to undo
      }
    }
    return true; // no empty cell left: solved
  }
  return fill();
}
const puzzle = [
  "53..7....", "6..195...", ".98....6.",
  "8...6...3", "4..8.3..1", "7...2...6",
  ".6....28.", "...419..5", "....8..79",
].map((line) =&gt; line.split(""));
console.log(solveSudoku(puzzle)); // true
console.log(puzzle[0].join("")); // 534678912</code></pre>
<p>The <code>return false</code> after the digit loop is the "dead-end propagation" prune: this empty cell can't be filled, so the choice made one level up must be wrong. And <code>if (fill()) return true;</code> stops the whole search once the board is full, instead of undoing a finished answer.</p>
<p><strong>Cost:</strong> worst case exponential: up to 9 options for each of the E empty cells, O(9ᴱ), with an O(81) scan in each call. In practice the clash checks cut almost everything: this puzzle takes about 2 ms on a laptop. Extra space: the stack is at most E deep (E ≤ 81). The board is changed in place.</p>

<h3 id="m-generate-parentheses">Generate Parentheses</h3>
<p><strong>Problem:</strong> list every balanced string of n pairs of brackets. n = 3 gives 5 strings. <strong>Idea:</strong> build the string left to right. You may add <code>"("</code> while fewer than n are open. You may add <code>")"</code> only when it would close an open one (<code>close &lt; open</code>). These two rules prune every unbalanced string before it is built.</p>
<div class="diagram"><pre>recorded  text so far  open  close  allowed next
-         ""           0     0      "(" only (nothing to close)
-         "("          1     0      "(" or ")"
-         "(("         2     0      "(" or ")"
-         "((("        3     0      ")" only (3 open already)
...
((()))    "((()))"     3     3      length 6: record</pre></div>
<pre><code class="language-js">function generateParenthesis(n) {
  const results = [];
  function backtrack(text, open, close) {
    if (text.length === 2 * n) {
      results.push(text); // strings can't be changed, so no copy is needed
      return;
    }
    if (open &lt; n) {
      backtrack(text + "(", open + 1, close); // room for another opening bracket
    }
    if (close &lt; open) {
      backtrack(text + ")", open, close + 1); // something is open, so we may close it
    }
  }
  backtrack("", 0, 0);
  return results;
}
console.log(JSON.stringify(generateParenthesis(3))); // ["((()))","(()())","(())()","()(())","()()()"]</code></pre>
<p>There is no visible un-choose: <code>text + "("</code> makes a new string for the call, and the caller's <code>text</code> is untouched. That is the "fresh array" style from the Mental Model, using strings.</p>
<p><strong>Cost:</strong> the number of answers is the Catalan number, a known counting sequence: 1, 2, 5, 14, 42, … (5 for n = 3, 16,796 for n = 10), which grows like 4ⁿ ÷ (n·√n). Each answer is 2n characters, so the time is O(4ⁿ ÷ √n). Extra space O(n) for the stack, plus the answers.</p>

<h3 id="m-letter-combinations">Letter Combinations of a Phone Number</h3>
<p><strong>Problem:</strong> on an old phone keypad, 2 = "abc", 3 = "def", and so on. List every word a digit string could spell. <code>"23"</code> gives 9: ad, ae, af, bd, be, bf, cd, ce, cf. <strong>Idea:</strong> one level per digit; each level tries every letter on that key.</p>
<pre><code class="language-js">function letterCombinations(digits) {
  if (digits.length === 0) {
    return []; // no digits: no words (not [""])
  }
  const lettersOnKey = { 2: "abc", 3: "def", 4: "ghi", 5: "jkl", 6: "mno", 7: "pqrs", 8: "tuv", 9: "wxyz" };
  const results = [];
  function backtrack(index, word) {
    if (index === digits.length) {
      results.push(word); // one letter per digit: record
      return;
    }
    const letters = lettersOnKey[digits[index]]; // "2" finds key 2: object keys are strings
    for (const letter of letters) {
      backtrack(index + 1, word + letter); // fresh string per call: nothing to undo
    }
  }
  backtrack(0, "");
  return results;
}
console.log(JSON.stringify(letterCombinations("23"))); // ["ad","ae","af","bd","be","bf","cd","ce","cf"]
console.log(JSON.stringify(letterCombinations(""))); // []</code></pre>
<p><strong>Cost:</strong> time O(4ⁿ · n) for n digits: up to 4 letters per key (7 and 9 have four), and each word of n letters is built and stored. Extra space O(n) for the stack, plus the answers.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one: the problem in plain words → the idea → a short trace → the code → the cost in words.</p>

<h3 id="ex-1">Example 1: Restore IP Addresses</h3>
<p><strong>The problem:</strong> someone typed an IP address but lost the dots: <code>"25525511135"</code>. List every valid address it could have been. An IP address is 4 numbers from 0 to 255, joined by dots. A number may not have a leading zero ("01" is invalid, "0" is fine).</p>
<p><strong>The idea:</strong> the choice at each step is "how long is the next number: 1, 2 or 3 digits?" Skip a choice if the number is invalid. Record when you have 4 numbers <em>and</em> used every digit.</p>
<div class="diagram"><pre>recorded            parts so far       digits left     next
-                   []                 25525511135     try "2", "25", "255"
-                   [255]              25511135        try "2", "25", "255"
-                   [255,255]          11135           try "1", "11", "111"
-                   [255,255,11]       135             "135" uses all: ok
255.255.11.135      4 parts, 0 left    -               record
-                   [255,255,111]      35              "35" uses all: ok
255.255.111.35      4 parts, 0 left    -               record
(other branches end with 4 parts but digits left over, or a part &gt; 255)</pre></div>
<pre><code class="language-js">function restoreIpAddresses(digits) {
  const results = [];
  const parts = [];
  function isValidPart(part) {
    if (part.length &gt; 1 &amp;&amp; part[0] === "0") {
      return false; // leading zero, like "01"
    }
    return Number(part) &lt;= 255;
  }
  function backtrack(index) {
    if (parts.length === 4) {
      if (index === digits.length) {
        results.push(parts.join(".")); // 4 parts and no digits left over
      }
      return; // 4 parts is the limit either way
    }
    for (let length = 1; length &lt;= 3; length++) {
      if (index + length &gt; digits.length) {
        break; // not enough digits left for a part this long
      }
      const part = digits.slice(index, index + length);
      if (!isValidPart(part)) {
        continue; // pruning: "256" or "01" can't be a part
      }
      parts.push(part); // choose
      backtrack(index + length); // explore
      parts.pop(); // un-choose
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(restoreIpAddresses("25525511135"))); // ["255.255.11.135","255.255.111.35"]
console.log(JSON.stringify(restoreIpAddresses("0000"))); // ["0.0.0.0"]</code></pre>
<p><strong>Cost:</strong> at most 3 choices for each of 4 parts: 3⁴ = 81 paths, whatever the input. So time and space are O(1) (a fixed limit). The answers are at most a handful of short strings. (An extra prune, "if more digits are left than 3 per missing part, stop", makes it faster still, but the bound doesn't change.)</p>

<h3 id="ex-2">Example 2: Word Break II (recover all sentences)</h3>
<p><strong>The problem:</strong> a sentence lost its spaces: <code>"catsanddog"</code>. With the dictionary [cat, cats, and, sand, dog], list every way to put the spaces back. Answer: "cat sand dog" and "cats and dog".</p>
<p><strong>The idea:</strong> the choice is "where does the first word end?" If that word is in the dictionary, solve the rest of the string and put the word in front of each of its sentences. The same "rest of the string" can be reached by different first words, so store each start position's answer the first time (<a href="#/topic/dsa-words#w-memoization">memoization</a>: a notebook of answers you have already worked out).</p>
<div class="diagram"><pre>answers for start  start  rest of text   first words that fit
[""]               10     ""             end of text: one empty sentence
["dog"]            7      "dog"          "dog"
["sand dog"]       3      "sanddog"      "sand" then sentences(7)
["and dog"]        4      "anddog"       "and" then sentences(7) (notebook)
["cat sand dog",   0      "catsanddog"   "cat" then sentences(3),
 "cats and dog"]                         "cats" then sentences(4)</pre></div>
<pre><code class="language-js">function wordBreak(text, wordList) {
  const dictionary = new Set(wordList);
  const notebook = new Map(); // start index -&gt; list of sentences for text from there
  function sentencesFrom(start) {
    if (notebook.has(start)) {
      return notebook.get(start); // worked out before: reuse it
    }
    if (start === text.length) {
      return [""]; // one way to say nothing: the empty sentence
    }
    const sentences = [];
    for (let end = start + 1; end &lt;= text.length; end++) {
      const word = text.slice(start, end);
      if (!dictionary.has(word)) {
        continue; // pruning: not a word, so no sentence can start this way
      }
      for (const tail of sentencesFrom(end)) {
        if (tail === "") {
          sentences.push(word); // the word ends the text
        } else {
          sentences.push(word + " " + tail);
        }
      }
    }
    notebook.set(start, sentences);
    return sentences;
  }
  return sentencesFrom(0);
}
console.log(JSON.stringify(wordBreak("catsanddog", ["cat", "cats", "and", "sand", "dog"]))); // ["cat sand dog","cats and dog"]
console.log(JSON.stringify(wordBreak("catsandog", ["cat", "cats", "and", "sand", "dog"]))); // []</code></pre>
<p>This one has no explicit un-choose: each call returns a <em>new</em> list instead of changing a shared path. It is backtracking plus a notebook, a bridge to <a href="#/topic/dsa-words#w-dp">DP</a>.</p>
<p><strong>Cost:</strong> each start index is solved once, and checking the possible first words costs O(n²) letters of slicing per start, so O(n³) before counting the answers. But the answers themselves can be exponential: for <code>"aaaa…"</code> with the words a, aa, aaa, there are exponentially many sentences, and building and storing them dominates both time and space. The call stack is O(n) deep.</p>

<h3 id="ex-3">Example 3: Combinations Sum III (k numbers, distinct, summing to n)</h3>
<p><strong>The problem:</strong> pick exactly k different numbers from 1 to 9 that add up to n. For k = 3, n = 9: [1, 2, 6], [1, 3, 5], [2, 3, 4].</p>
<p><strong>The idea:</strong> Combinations with a running sum. Record at size k if the sum is right. Numbers are tried in increasing order, so once <code>sum + i</code> is over n, every bigger i is too: <code>break</code>.</p>
<div class="diagram"><pre>recorded  path     sum  next
-         []       0    try 1, 2, 3, ...
-         [1]      1    try 2, 3, ...
-         [1,2]    3    try 3, 4, 5, 6; 7 makes 10 &gt; 9: break
-         [1,2,3]  6    size 3 but sum 6: not recorded
[1,2,6]   [1,2,6]  9    size 3, sum 9: record
-         [1,3]    4    try 4, 5; 6 makes 10 &gt; 9: break
[1,3,5]   [1,3,5]  9    record
...       [2,3,4]  9    record</pre></div>
<pre><code class="language-js">function combinationSum3(k, n) {
  const results = [];
  const path = [];
  function backtrack(start, sum) {
    if (path.length === k) {
      if (sum === n) {
        results.push([...path]); // k numbers with the right total
      }
      return; // k numbers is the limit either way
    }
    for (let i = start; i &lt;= 9; i++) {
      if (sum + i &gt; n) {
        break; // pruning: i and every bigger number overshoot
      }
      path.push(i);
      backtrack(i + 1, sum + i); // i + 1: each number at most once
      path.pop();
    }
  }
  backtrack(1, 0);
  return results;
}
console.log(JSON.stringify(combinationSum3(3, 9))); // [[1,2,6],[1,3,5],[2,3,4]]
console.log(JSON.stringify(combinationSum3(3, 7))); // [[1,2,4]]</code></pre>
<p><strong>Cost:</strong> only the numbers 1 to 9 exist, so there are at most C(9, k) picks (126 at most), each copied in O(k): a fixed limit, O(k · C(9, k)). Extra space O(k).</p>

<h3 id="ex-4">Example 4: Expression Add Operators</h3>
<p><strong>The problem:</strong> put <code>+</code>, <code>-</code> or <code>*</code> between the digits of a string (or nothing, to join digits into a bigger number) so the result equals the target. <code>"123"</code> with target 6: "1+2+3" and "1*2*3".</p>
<p><strong>The idea:</strong> the choice at each step is "how many digits form the next number, and which sign goes before it?" Keep the value so far. The tricky part is <code>*</code>, because it binds tighter than <code>+</code>: in "1+2*3", the 2 must be multiplied by 3 <em>before</em> adding it to 1. So also keep <code>last</code>, the last number that was added (or subtracted). For <code>*</code>, take it back out and put back <code>last × new number</code>.</p>
<div class="diagram"><pre>expression so far   value   last   what happens
"1"                 1       1      first number, no sign
"1+2"               3       2      value + 2, last = 2
"1+2*3"             7       6      undo last: 3 - 2 = 1, then
                                   add last × 3 = 6: 1 + 6 = 7
"1+2+3"             6       3      value + 3 = 6 = target: record</pre></div>
<pre><code class="language-js">function addOperators(digits, target) {
  const results = [];
  function backtrack(index, expression, value, last) {
    if (index === digits.length) {
      if (value === target) {
        results.push(expression);
      }
      return;
    }
    for (let end = index; end &lt; digits.length; end++) {
      if (end &gt; index &amp;&amp; digits[index] === "0") {
        break; // "05" is not a number: a 0 can only stand alone
      }
      const piece = digits.slice(index, end + 1);
      const number = Number(piece);
      if (index === 0) {
        backtrack(end + 1, piece, number, number); // the first number has no sign
        continue;
      }
      backtrack(end + 1, expression + "+" + piece, value + number, number);
      backtrack(end + 1, expression + "-" + piece, value - number, -number);
      const product = last * number; // * binds tighter: take back 'last', add last × number
      backtrack(end + 1, expression + "*" + piece, value - last + product, product);
    }
  }
  backtrack(0, "", 0, 0);
  return results;
}
console.log(JSON.stringify(addOperators("123", 6))); // ["1+2+3","1*2*3"]
console.log(JSON.stringify(addOperators("232", 8))); // ["2+3*2","2*3+2"]
console.log(JSON.stringify(addOperators("105", 5))); // ["1*0+5","10-5"]</code></pre>
<p><strong>Cost:</strong> each of the n − 1 gaps between digits gets one of 4 options (+, −, ×, or "join"), so about 4ⁿ expressions, each up to 2n characters to build: O(n · 4ⁿ) time. Extra space O(n) for the stack and the strings on it, plus the answers.</p>

<h3 id="ex-5">Example 5: All Paths in DAG</h3>
<p><strong>The problem:</strong> a <a href="#/topic/dsa-words#w-dag">DAG</a> (directed acyclic graph) is a map of one-way roads with no loops: you can never come back to a place once you leave it. Places are numbered 0 to n − 1, and <code>graph[i]</code> lists where you can go from place i. List every route from 0 to the last place.</p>
<p><strong>The idea:</strong> start with the path [0]. At each place, try each road out: push the next place, explore, pop. Because there are no loops, no <a href="#/topic/dsa-words#w-visited">visited</a> marks are needed.</p>
<div class="diagram"><pre>graph = [[1, 2], [3], [3], []]       0 → 1 → 3
                                      0 → 2 → 3
recorded   path      at   roads out
-          [0]       0    1, 2
-          [0,1]     1    3
[0,1,3]    [0,1,3]   3    target: record
-          [0,2]     2    3
[0,2,3]    [0,2,3]   3    target: record</pre></div>
<pre><code class="language-js">function allPathsSourceTarget(graph) {
  const results = [];
  const target = graph.length - 1;
  const path = [0]; // every route starts at place 0
  function backtrack(place) {
    if (place === target) {
      results.push([...path]); // reached the last place: record a copy
      return;
    }
    for (const next of graph[place]) {
      path.push(next); // choose the road
      backtrack(next); // explore
      path.pop(); // un-choose
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(allPathsSourceTarget([[1, 2], [3], [3], []]))); // [[0,1,3],[0,2,3]]
console.log(JSON.stringify(allPathsSourceTarget([[4, 3, 1], [3, 2, 4], [3], [4], []]))); // [[0,4],[0,3,4],[0,1,3,4],[0,1,2,3,4],[0,1,4]]</code></pre>
<p><strong>Cost:</strong> a DAG with n places can have up to 2ⁿ⁻² routes from start to end, each up to n long, so O(n · 2ⁿ) time in the worst case, including copying each route. Extra space O(n) for the stack and <code>path</code>, plus the answers.</p>

<h3 id="ex-6">Example 6: Unique Permutations of a string</h3>
<p><strong>The problem:</strong> every different rearrangement of the letters of <code>"aab"</code>: "aab", "aba", "baa".</p>
<p><strong>The idea:</strong> Permutations II on letters. Sort the letters, then use equal letters only in left-to-right order (the <code>!used[i - 1]</code> rule). Collect letters in an array and <code>join</code> once at the end, instead of building a new string at every step.</p>
<pre><code class="language-js">function uniquePerms(text) {
  const letters = text.split("").sort(); // equal letters side by side
  const results = [];
  const path = [];
  const used = new Array(letters.length).fill(false);
  function backtrack() {
    if (path.length === letters.length) {
      results.push(path.join("")); // join makes a new string: that is the copy
      return;
    }
    for (let i = 0; i &lt; letters.length; i++) {
      if (used[i]) {
        continue;
      }
      if (i &gt; 0 &amp;&amp; letters[i] === letters[i - 1] &amp;&amp; !used[i - 1]) {
        continue; // the equal letter to the left must be placed first
      }
      used[i] = true;
      path.push(letters[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(uniquePerms("aab"))); // ["aab","aba","baa"]
console.log(uniquePerms("abcd").length); // 24</code></pre>
<p><strong>Cost:</strong> O(n · n!) time in the worst case (all letters different), O(n) extra space, plus the answers.</p>

<h3 id="ex-7">Example 7: Robot Path (with obstacles)</h3>
<p><strong>The problem:</strong> a robot starts at the top-left of a grid and must reach the bottom-right, moving only <strong>down</strong> or <strong>right</strong>. Cells holding 1 are obstacles. List every route, as a list of [row, col] cells.</p>
<p><strong>The idea:</strong> from each cell, try down, then right. Skip cells that are off the grid or blocked. Because the robot only moves down or right, it can never come back to a cell it already used, so no visited marking is needed.</p>
<div class="diagram"><pre>grid:  . . .       recorded routes (cells as row,col):
       . # .       [0,0] [1,0] [2,0] [2,1] [2,2]   down, down, right, right
       . . .       [0,0] [0,1] [0,2] [1,2] [2,2]   right, right, down, down
                   every other route would pass the # at (1,1)</pre></div>
<pre><code class="language-js">function robotPaths(grid) {
  const rowCount = grid.length;
  const colCount = grid[0].length;
  const results = [];
  const path = [];
  function backtrack(row, col) {
    if (row &gt;= rowCount || col &gt;= colCount) {
      return; // walked off the bottom or the right edge
    }
    if (grid[row][col] === 1) {
      return; // obstacle
    }
    path.push([row, col]); // choose this cell
    if (row === rowCount - 1 &amp;&amp; col === colCount - 1) {
      results.push([...path]); // reached the bottom-right: record a copy
    } else {
      backtrack(row + 1, col); // explore down
      backtrack(row, col + 1); // explore right
    }
    path.pop(); // un-choose
  }
  backtrack(0, 0);
  return results; // always an array, even if the start is blocked
}
const blockedMiddle = [[0, 0, 0], [0, 1, 0], [0, 0, 0]];
console.log(robotPaths(blockedMiddle).length); // 2
console.log(JSON.stringify(robotPaths(blockedMiddle)[0])); // [[0,0],[1,0],[2,0],[2,1],[2,2]]
console.log(JSON.stringify(robotPaths([[1, 0], [0, 0]]))); // []</code></pre>
<p>Notes on this version. The results list is created inside the function, so every call gets a fresh one. And it always returns that list, so a blocked start gives <code>[]</code>, not <code>undefined</code>. (A version that keeps the list in a default parameter and returns it only from the bottom of the function returns <code>undefined</code> when the very first cell is blocked.) The "up" and "left" edge checks are gone, because the robot never moves up or left.</p>
<p><strong>Cost:</strong> an R × C grid with no obstacles has C(R + C − 2, R − 1) routes (choose which of the R + C − 2 moves go down), each R + C − 1 cells long, so time O((R + C) · C(R + C − 2, R − 1)) including the copies. Extra space O(R + C) for the stack and <code>path</code>, plus the answers. (Just <em>counting</em> routes is a DP problem: O(R · C).)</p>

<h3 id="ex-8">Example 8: K-th Permutation Sequence (math + skip)</h3>
<p><strong>The problem:</strong> list all orderings of 1..n in dictionary order (<a href="#/topic/dsa-words#w-lexicographic">lexicographic</a> order). Which one is k-th? For n = 3: 123, 132, 213, 231, 312, 321, so k = 3 gives "213".</p>
<p><strong>The idea:</strong> don't list them. The orderings come in blocks. For n = 4, the first 3! = 6 start with 1, the next 6 start with 2, and so on. So the block number tells you the first digit. Then repeat with the digits that are left.</p>
<div class="diagram"><pre>n = 4, k = 9   →  rank = k - 1 = 8 (counting from 0)
digit  left        block size  rank  block = rank ÷ size   rank after
2      [1,2,3,4]   3! = 6      8     8 ÷ 6 = 1 → take "2"  8 % 6 = 2
3      [1,3,4]     2! = 2      2     2 ÷ 2 = 1 → take "3"  2 % 2 = 0
1      [1,4]       1! = 1      0     0 → take "1"          0
4      [4]         0! = 1      0     0 → take "4"          0
Answer: "2314"</pre></div>
<pre><code class="language-js">function getPermutation(n, k) {
  const factorial = [1]; // factorial[i] = i! (0! = 1)
  for (let i = 1; i &lt;= n; i++) {
    factorial[i] = factorial[i - 1] * i;
  }
  const digitsLeft = [];
  for (let digit = 1; digit &lt;= n; digit++) {
    digitsLeft.push(digit);
  }
  let rank = k - 1; // count from 0, so the maths is a plain division
  let answer = "";
  for (let remaining = n; remaining &gt;= 1; remaining--) {
    const blockSize = factorial[remaining - 1]; // orderings that share the same next digit
    const blockNumber = Math.floor(rank / blockSize);
    const chosen = digitsLeft[blockNumber];
    digitsLeft.splice(blockNumber, 1); // this digit is used up
    answer += chosen;
    rank = rank % blockSize; // position inside that block
  }
  return answer;
}
console.log(getPermutation(3, 3)); // 213
console.log(getPermutation(4, 9)); // 2314</code></pre>
<p>This isn't backtracking: it computes the answer directly. Mention it as a follow-up: "if you only need the k-th one, don't list them all."</p>
<p><strong>Cost:</strong> O(n²) time, because each <code>splice</code> shifts up to n items. O(n) space. Listing all orderings would be O(n · n!).</p>

<h3 id="ex-9">Example 9: Beautiful Arrangement</h3>
<p><strong>The problem:</strong> arrange the numbers 1..n in positions 1..n. An arrangement is "beautiful" if, at every position, the number divides the position or the position divides the number. How many beautiful arrangements are there? n = 2 → 2 ([1, 2] and [2, 1]); n = 3 → 3.</p>
<p><strong>The idea:</strong> fill position 1, then 2, then 3 … At each position, only try unused numbers that pass the divide rule. Count instead of recording.</p>
<div class="diagram"><pre>count  position  numbers tried for n = 3
-      1         1 ✓ (everything divides by 1)
-      2         2 ✓ (2 % 2 = 0)    3 ✗ (3 and 2 don't divide)
1      3         3 ✓   → [1,2,3]
-      1         2 ✓
-      2         1 ✓ (2 % 1 = 0)    3 ✗
2      3         3 ✓   → [2,1,3]
-      1         3 ✓
-      2         1 ✓    2 ✓
-      3         (after 1) 2 ✗ (2 and 3 don't divide): dead end
3      3         (after 2) 1 ✓  → [3,2,1]</pre></div>
<pre><code class="language-js">function countArrangement(n) {
  let count = 0;
  const used = new Array(n + 1).fill(false); // used[v] is true while v is placed
  function backtrack(position) {
    if (position &gt; n) {
      count++; // every position filled: one more beautiful arrangement
      return;
    }
    for (let value = 1; value &lt;= n; value++) {
      if (used[value]) {
        continue;
      }
      const fits = value % position === 0 || position % value === 0;
      if (!fits) {
        continue; // pruning: breaks the divide rule here
      }
      used[value] = true; // choose
      backtrack(position + 1); // explore
      used[value] = false; // un-choose
    }
  }
  backtrack(1);
  return count;
}
console.log(countArrangement(2)); // 2
console.log(countArrangement(3)); // 3
console.log(countArrangement(4)); // 8</code></pre>
<p><strong>Cost:</strong> worst case O(n!) arrangements, each call looping over n values: O(n · n!). The divide rule prunes heavily, so in practice it handles n = 15 quickly. Extra space O(n) for <code>used</code> and the stack. Nothing is stored per answer: just a counter.</p>

<h3 id="ex-10">Example 10: Find paths summing to target in tree</h3>
<p><strong>The problem:</strong> a <a href="#/topic/dsa-words#w-binary-tree">binary tree</a> holds a number in every node (each node has up to two children, left and right). List every route from the top (<a href="#/topic/dsa-words#w-root-leaf">root</a>) down to a leaf (a node with no children) whose numbers add up to the target.</p>
<p><strong>The idea:</strong> walk down the tree with a <code>path</code> array. Push the node when you arrive, pop it when you leave. At a leaf, check whether the remaining amount equals the leaf's number.</p>
<div class="diagram"><pre>          5             target 22
        /   \\
       4     8          5 + 4 + 11 + 2 = 22  ✓
      /     / \\         5 + 8 + 4 + 5 = 22   ✓
     11    13  4        5 + 4 + 11 + 7 = 27  ✗
    /  \\      / \\       5 + 8 + 13 = 26      ✗
   7    2    5   1      5 + 8 + 4 + 1 = 18   ✗</pre></div>
<pre><code class="language-js">function pathSum(root, targetSum) {
  const results = [];
  const path = [];
  function backtrack(node, remaining) {
    if (node === null) {
      return; // no child here
    }
    path.push(node.val); // choose: walk into this node
    const isLeaf = node.left === null &amp;&amp; node.right === null;
    if (isLeaf &amp;&amp; remaining === node.val) {
      results.push([...path]); // a full root-to-leaf route with the right sum
    }
    backtrack(node.left, remaining - node.val); // explore left
    backtrack(node.right, remaining - node.val); // explore right
    path.pop(); // un-choose: walk back up
  }
  backtrack(root, targetSum);
  return results;
}

function makeNode(val, left, right) {
  return { val: val, left: left, right: right };
}
function leaf(val) {
  return makeNode(val, null, null);
}

const tree = makeNode(5,
  makeNode(4, makeNode(11, leaf(7), leaf(2)), null),
  makeNode(8, leaf(13), makeNode(4, leaf(5), leaf(1))));
console.log(JSON.stringify(pathSum(tree, 22))); // [[5,4,11,2],[5,8,4,5]]
console.log(JSON.stringify(pathSum(null, 0))); // []</code></pre>
<p><strong>Cost:</strong> every node is visited once: O(n) for the walk. Each recorded route is copied, up to h items (h = the tree's <a href="#/topic/dsa-words#w-depth-height">height</a>), so O(n · h) in the worst case including the copies. Extra space O(h) for the stack and <code>path</code>, plus the answers.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `
<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, size 0, all the same, and so on. Each item below says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Empty input</h3>
<p><strong>What goes wrong:</strong> people guess the answer for an empty input instead of thinking it through. The empty set has exactly one subset (itself) and exactly one ordering (do nothing). So the answer is a list holding one empty answer, <code>[[]]</code>, not <code>[]</code>.</p>
<p><strong>Tiny example:</strong> the templates already get this right, because the stopping check fires straight away:</p>
<pre><code class="language-js">function subsets(items) {
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
function permute(nums) {
  const results = [];
  const path = [];
  const used = new Array(nums.length).fill(false);
  function backtrack() {
    if (path.length === nums.length) {
      results.push([...path]); // with 0 items, this fires at once with an empty path
      return;
    }
    for (let i = 0; i &lt; nums.length; i++) {
      if (used[i]) {
        continue;
      }
      used[i] = true;
      path.push(nums[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(subsets([]))); // [[]]
console.log(JSON.stringify(permute([]))); // [[]]</code></pre>
<p><strong>Fix:</strong> always test the empty input. If the problem says otherwise (Letter Combinations wants <code>[]</code> for an empty digit string), add an explicit check at the top, as that template does.</p>

<h3>Duplicates in input</h3>
<p><strong>What goes wrong:</strong> with equal values in the input, the plain templates produce the same answer more than once.</p>
<p><strong>Tiny example:</strong> plain subsets of <code>[2, 2]</code> gives <code>[[], [2], [2, 2], [2]]</code>: the subset <code>[2]</code> twice, once with each 2.</p>
<p><strong>Fix:</strong> ask first: "can the input have duplicates, and should the output repeat answers?" If not, sort and use the skip rule (Subsets II, Permutations II, Combination Sum II in Mechanics).</p>

<h3>Recording vs reference</h3>
<p><strong>What goes wrong:</strong> <code>results.push(path)</code> doesn't save the current answer. It saves a <em>reference</em>: a pointer to the one shared <code>path</code> array. Every later <code>push</code>/<code>pop</code> changes that same array, so every saved "answer" changes with it. In maze terms, you saved the pencil line itself instead of a photo of it.</p>
<p><strong>Tiny example:</strong></p>
<pre><code class="language-js">function subsetsBroken(items) {
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push(path); // BUG: saves the shared array, not a copy
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsetsBroken([1, 2]))); // [[],[],[],[]]</code></pre>
<p>Four entries, all the same array. At the end the path is empty again, so they all print as <code>[]</code>.</p>
<p><strong>Fix:</strong> <code>results.push([...path])</code>: copy at the moment of recording.</p>

<h3>Mutating shared state without undo</h3>
<p><strong>What goes wrong:</strong> in Word Search, a cell is marked <code>"#"</code> while a route uses it. If the code never puts the letter back, a failed route leaves its marks behind, and a later route that needs those cells can't use them.</p>
<p><strong>Tiny example:</strong> the grid is one row, <code>C A A</code>, and the word is "AAC". The first try starts at the middle A, marks both As, and fails (no C next to the right-hand A). Without undo, the right-hand A stays <code>"#"</code>, so the try that would work (right A → middle A → C) can never start.</p>
<pre><code class="language-js">function existWithoutUndo(board, word) {
  function search(row, col, index) {
    if (index === word.length) {
      return true;
    }
    if (row &lt; 0 || col &lt; 0 || row &gt;= board.length || col &gt;= board[0].length) {
      return false;
    }
    if (board[row][col] !== word[index]) {
      return false;
    }
    board[row][col] = "#"; // BUG: marked, but never put back
    return search(row + 1, col, index + 1) || search(row - 1, col, index + 1) ||
      search(row, col + 1, index + 1) || search(row, col - 1, index + 1);
  }
  for (let row = 0; row &lt; board.length; row++) {
    for (let col = 0; col &lt; board[0].length; col++) {
      if (search(row, col, 0)) {
        return true;
      }
    }
  }
  return false;
}
function existWithUndo(board, word) {
  function search(row, col, index) {
    if (index === word.length) {
      return true;
    }
    if (row &lt; 0 || col &lt; 0 || row &gt;= board.length || col &gt;= board[0].length) {
      return false;
    }
    if (board[row][col] !== word[index]) {
      return false;
    }
    const letter = board[row][col];
    board[row][col] = "#"; // mark as used on this route
    const found = search(row + 1, col, index + 1) || search(row - 1, col, index + 1) ||
      search(row, col + 1, index + 1) || search(row, col - 1, index + 1);
    board[row][col] = letter; // FIX: give the cell back on the way out
    return found;
  }
  for (let row = 0; row &lt; board.length; row++) {
    for (let col = 0; col &lt; board[0].length; col++) {
      if (search(row, col, 0)) {
        return true;
      }
    }
  }
  return false;
}
console.log(existWithoutUndo([["C", "A", "A"]], "AAC")); // false
console.log(existWithUndo([["C", "A", "A"]], "AAC")); // true</code></pre>
<p><strong>Fix:</strong> save the old value, mark, recurse, and restore the old value <em>before</em> returning, whatever the result.</p>

<h3>Infinite recursion from missing base case</h3>
<p><strong>What goes wrong:</strong> the stopping check (the <a href="#/topic/dsa-words#w-base-case">base case</a>) is written for "normal" sizes and misses the smallest input. The function never stops calling itself, until JavaScript runs out of room for waiting calls and throws a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a> error.</p>
<pre><code class="language-js">function countdown(n) {
  if (n === 1) {
    return "done"; // only stops at exactly 1
  }
  return countdown(n - 1);
}
console.log(countdown(3)); // done
let errorMessage = "none";
try {
  countdown(0); // 0, -1, -2, ... never reaches 1
} catch (error) {
  errorMessage = error.message;
}
console.log(errorMessage); // Maximum call stack size exceeded</code></pre>
<p><strong>Fix:</strong> always test n = 0 and n = 1. Write the base case as a range when you can (<code>n &lt;= 1</code>), or as "the path is full" (<code>path.length === k</code>), which every input reaches.</p>

<h3>Pruning at the wrong level</h3>
<p><strong>What goes wrong:</strong> the check that should stop a branch runs too late: after the recursion has already explored it. The answers may still come out right (if you filter at the end), but you paid for the whole tree.</p>
<p><strong>Tiny example:</strong> subsets of <code>[1, 2, 3, 4]</code> with at most 2 items.</p>
<pre><code class="language-js">function smallSubsetsLate(items, maxSize, counter) {
  const results = [];
  const path = [];
  function backtrack(start) {
    counter.calls++;
    if (path.length &lt;= maxSize) {
      results.push([...path]); // filters only when recording...
    }
    for (let i = start; i &lt; items.length; i++) { // ...but still explores every deeper level
      path.push(items[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
function smallSubsetsEarly(items, maxSize, counter) {
  const results = [];
  const path = [];
  function backtrack(start) {
    counter.calls++;
    results.push([...path]);
    if (path.length === maxSize) {
      return; // prune BEFORE recursing: no deeper level can be valid
    }
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
const lateCounter = { calls: 0 };
const earlyCounter = { calls: 0 };
console.log(smallSubsetsLate([1, 2, 3, 4], 2, lateCounter).length); // 11
console.log(smallSubsetsEarly([1, 2, 3, 4], 2, earlyCounter).length); // 11
console.log(lateCounter.calls); // 16
console.log(earlyCounter.calls); // 11</code></pre>
<p><strong>Fix:</strong> check before you go deeper: at the top of the call, or before the recursive call. Same 11 answers, 11 calls instead of 16. With 20 items it is 211 calls instead of 1,048,576.</p>

<h3>Sorting before deduplication</h3>
<p><strong>What goes wrong:</strong> the skip rule (<code>i &gt; start &amp;&amp; nums[i] === nums[i - 1]</code>) compares each value only with its left neighbour. If equal values are not side by side, it misses them.</p>
<pre><code class="language-js">function subsetsSkipOnly(nums) {
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; nums.length; i++) {
      if (i &gt; start &amp;&amp; nums[i] === nums[i - 1]) {
        continue;
      }
      path.push(nums[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
console.log(subsetsSkipOnly([2, 1, 2]).length); // 8
console.log(subsetsSkipOnly([1, 2, 2]).length); // 6</code></pre>
<p><strong>Tiny example:</strong> unsorted <code>[2, 1, 2]</code> gives 8 results, with <code>[2]</code> twice, and <code>[2, 1]</code> and <code>[1, 2]</code> (the same subset). Sorted <code>[1, 2, 2]</code> gives the correct 6.</p>
<p><strong>Fix:</strong> sort first. Sort a copy (<code>[...nums].sort(…)</code>) if the caller's array must not change.</p>

<h3>Permutation duplicate-skip needs a different condition</h3>
<p><strong>What goes wrong:</strong> people copy the combinations rule into permutations. In combinations, "skip an equal left neighbour" is safe because the neighbour was a sibling. In permutations every level loops from 0, so the equal left neighbour may be <em>already in the path</em>, and then skipping is wrong.</p>
<pre><code class="language-js">// Combinations: skip if equal to the previous value AT THE SAME LEVEL
//   if (i &gt; start &amp;&amp; nums[i] === nums[i - 1]) continue;
// Permutations: skip if equal to the previous value AND that one is not in the path
//   if (i &gt; 0 &amp;&amp; nums[i] === nums[i - 1] &amp;&amp; !used[i - 1]) continue;
function uniqueOrderings(nums, useUsedCheck) {
  const sorted = [...nums].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  const used = new Array(sorted.length).fill(false);
  function backtrack() {
    if (path.length === sorted.length) {
      results.push([...path]);
      return;
    }
    for (let i = 0; i &lt; sorted.length; i++) {
      if (used[i]) {
        continue;
      }
      const equalToLeft = i &gt; 0 &amp;&amp; sorted[i] === sorted[i - 1];
      if (useUsedCheck &amp;&amp; equalToLeft &amp;&amp; !used[i - 1]) {
        continue; // correct: the left copy must be placed first
      }
      if (!useUsedCheck &amp;&amp; equalToLeft) {
        continue; // wrong: the second copy can now NEVER be placed
      }
      used[i] = true;
      path.push(sorted[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(uniqueOrderings([1, 1, 2], true))); // [[1,1,2],[1,2,1],[2,1,1]]
console.log(JSON.stringify(uniqueOrderings([1, 1, 2], false))); // []</code></pre>
<p><strong>Tiny example:</strong> above, the combination-style rule returns <em>nothing</em> for <code>[1, 1, 2]</code>: the second 1 always has an equal left neighbour, so it is always skipped, and no ordering ever reaches full length.</p>
<p><strong>Fix:</strong> learn them as two separate rules. The conditions are NOT interchangeable.</p>

<h3>String concatenation cost</h3>
<p><strong>What goes wrong:</strong> <code>backtrack(text + ch)</code> makes a brand-new string for every call. In many languages that copies every letter, so each call costs O(length). JavaScript engines such as V8 often delay the copy with a trick (a "rope": the new string just points at the two old pieces), so the real cost varies. For short strings like Generate Parentheses it doesn't matter.</p>
<p><strong>Tiny example and fix:</strong> when the strings get long, keep the letters in an array, push and pop them, and <code>join</code> only when recording:</p>
<pre><code class="language-js">function generateParenthesisWithArray(n) {
  const results = [];
  const letters = []; // the path, as an array of single characters
  function backtrack(open, close) {
    if (letters.length === 2 * n) {
      results.push(letters.join("")); // build the string once, at recording time
      return;
    }
    if (open &lt; n) {
      letters.push("(");
      backtrack(open + 1, close);
      letters.pop();
    }
    if (close &lt; open) {
      letters.push(")");
      backtrack(open, close + 1);
      letters.pop();
    }
  }
  backtrack(0, 0);
  return results;
}
console.log(JSON.stringify(generateParenthesisWithArray(2))); // ["(())","()()"]</code></pre>

<h3>Recording with shared buffer</h3>
<p><strong>What goes wrong:</strong> the same bug as "Recording vs reference", in disguise. Any shared array can be the culprit, not just one named <code>path</code>: a <code>queenColInRow</code> array, a board, a <code>used</code> array.</p>
<p><strong>Tiny example:</strong> 4-queens saving the shared row array instead of a copy. There are 2 different answers, but both saved entries are the same array, so they show the same columns: whatever the search last wrote, long after both answers were found. That isn't even a valid board:</p>
<pre><code class="language-js">function queensColumnsBroken(n) {
  const results = [];
  const queenColInRow = new Array(n).fill(-1); // shared buffer
  function isSafe(row, col) {
    for (let earlierRow = 0; earlierRow &lt; row; earlierRow++) {
      const earlierCol = queenColInRow[earlierRow];
      if (earlierCol === col || Math.abs(earlierCol - col) === row - earlierRow) {
        return false; // same column, or same diagonal
      }
    }
    return true;
  }
  function backtrack(row) {
    if (row === n) {
      results.push(queenColInRow); // BUG: should be [...queenColInRow]
      return;
    }
    for (let col = 0; col &lt; n; col++) {
      if (isSafe(row, col)) {
        queenColInRow[row] = col;
        backtrack(row + 1);
      }
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(queensColumnsBroken(4))); // [[3,1,2,1],[3,1,2,1]]</code></pre>
<p>The real answers are <code>[1, 3, 0, 2]</code> and <code>[2, 0, 3, 1]</code>. Neither was kept.</p>
<p><strong>Fix:</strong> always copy at the moment of recording: <code>results.push([...queenColInRow])</code>.</p>

<h3>Missing constraints in pruning</h3>
<p><strong>What goes wrong:</strong> a prune that is not actually safe throws away branches that contained valid answers. Before you prune, ask: "Can I <em>prove</em> that nothing below this point could be valid?"</p>
<p><strong>Tiny example:</strong> in Palindrome Partitioning, it is tempting to <code>break</code> as soon as a piece is not a palindrome ("longer pieces will be worse"). It isn't true: "ab" is not a palindrome, but "aba" is.</p>
<pre><code class="language-js">function partitionWithBadPrune(text) {
  const results = [];
  const path = [];
  function isPalindrome(piece) {
    return piece === piece.split("").reverse().join("");
  }
  function backtrack(start) {
    if (start === text.length) {
      results.push([...path]);
      return;
    }
    for (let end = start; end &lt; text.length; end++) {
      const piece = text.slice(start, end + 1);
      if (!isPalindrome(piece)) {
        break; // BUG: unsafe prune. "continue" is correct
      }
      path.push(piece);
      backtrack(end + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(partitionWithBadPrune("aba"))); // [["a","b","a"]]</code></pre>
<p>The correct answer also has <code>["aba"]</code>. <strong>Fix:</strong> use <code>continue</code> here. A prune must be <em>sound</em>: it may only skip branches you can prove are empty.</p>

<h3>Recursion depth</h3>
<p><strong>What goes wrong:</strong> people worry that deep recursion will crash. The depth of a backtracking search is the length of <em>one</em> answer (N for subsets of N items), not the number of answers. Node's default call stack holds roughly 9,000 simple calls (measured on Node 22; bigger functions fit fewer). An exponential search runs out of <em>time</em> long before N reaches that. The real risk is a long single route: Word Search with a word thousands of letters long, or a path search on a long chain.</p>
<p><strong>Tiny example:</strong> subsets of 50 items needs a stack only 51 calls deep, but 2⁵⁰ ≈ 10¹⁵ answers: the time is the problem, not the depth.</p>
<p><strong>Fix:</strong> if one route really can be thousands of steps long, rewrite the search with your own <a href="#/topic/dsa-words#w-stack">stack</a> array (an <a href="#/topic/dsa-words#w-iterative">iterative</a> version). It is rarely needed in interviews.</p>

<h3>Combination Sum with negatives</h3>
<p><strong>What goes wrong:</strong> the <code>break</code> when <code>sorted[i] &gt; remaining</code> assumes "adding more only makes the total bigger". With negative numbers, adding can make it smaller, so the break throws away valid answers. If numbers can also be <em>reused</em>, it gets worse: −1 and +1 can be added forever, and the search never ends.</p>
<pre><code class="language-js">function combinationSum2(candidates, target) {
  const sorted = [...candidates].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  function backtrack(start, remaining) {
    if (remaining === 0 &amp;&amp; path.length &gt; 0) {
      results.push([...path]);
    }
    for (let i = start; i &lt; sorted.length; i++) {
      if (sorted[i] &gt; remaining) {
        break; // only safe when every number is positive
      }
      path.push(sorted[i]);
      backtrack(i + 1, remaining - sorted[i]);
      path.pop();
    }
  }
  backtrack(0, target);
  return results;
}
console.log(JSON.stringify(combinationSum2([-2, -1, 1], -3))); // []</code></pre>
<p><strong>Tiny example:</strong> above, <code>[-2, -1]</code> sums to −3, but the very first check sees −2 &gt; −3 and breaks. <strong>Fix:</strong> remove the early break (and the "remaining is 0, stop" return, because a negative number could follow), cap the path length if reuse is allowed, or turn the problem into one without negatives first.</p>

<h3>Word Search marking with same character</h3>
<p><strong>What goes wrong:</strong> marking a used cell with <code>"#"</code> only works if <code>"#"</code> can never be a real letter. If it can, a marked cell matches the letter "#" again, and the search reuses it.</p>
<pre><code class="language-js">function existMarker(board, word, marker) {
  function search(row, col, index) {
    if (index === word.length) {
      return true;
    }
    if (row &lt; 0 || col &lt; 0 || row &gt;= board.length || col &gt;= board[0].length) {
      return false;
    }
    if (board[row][col] !== word[index]) {
      return false;
    }
    const letter = board[row][col];
    board[row][col] = marker; // mark as used
    const found = search(row + 1, col, index + 1) || search(row - 1, col, index + 1) ||
      search(row, col + 1, index + 1) || search(row, col - 1, index + 1);
    board[row][col] = letter;
    return found;
  }
  for (let row = 0; row &lt; board.length; row++) {
    for (let col = 0; col &lt; board[0].length; col++) {
      if (search(row, col, 0)) {
        return true;
      }
    }
  }
  return false;
}
console.log(existMarker([["#", "A"]], "#A#", "#")); // true
console.log(existMarker([["#", "A"]], "#A#", null)); // false</code></pre>
<p><strong>Tiny example:</strong> the grid has one "#" cell, so "#A#" needs it twice and should be <code>false</code>. Marking with "#" says <code>true</code>. <strong>Fix:</strong> mark with a value that can't be a letter, like <code>null</code>, or keep a Set of used <code>"row,col"</code> keys. (A <a href="#/topic/dsa-words#w-sentinel">sentinel</a> is a stand-in value like this; it must be one that can't appear in the input.)</p>

<h3>Empty target / k = 0</h3>
<p><strong>What goes wrong:</strong> "combinations of size 0" and "combinations summing to 0" each have exactly one answer: pick nothing. People return <code>[]</code> (no answers) instead of <code>[[]]</code> (one empty answer), or the base case never fires.</p>
<pre><code class="language-js">function combine(n, k) {
  const results = [];
  const path = [];
  function backtrack(start) {
    if (path.length === k) {
      results.push([...path]); // k = 0: fires at once with the empty pick
      return;
    }
    for (let i = start; i &lt;= n; i++) {
      path.push(i);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(1);
  return results;
}
console.log(JSON.stringify(combine(3, 0))); // [[]]</code></pre>
<p><strong>Fix:</strong> test k = 0 and target = 0, and check what the problem wants. Some judges want <code>[[]]</code>, some want <code>[]</code>.</p>

<h3>Output ordering</h3>
<p><strong>What goes wrong:</strong> most "list all" problems accept any order, but some judges compare exactly. Then an unsorted input or a different loop order fails even with the right answers.</p>
<p><strong>Tiny example:</strong> subsets of <code>[3, 1, 2]</code> starts <code>[[], [3], [3, 1], …]</code>; subsets of the sorted <code>[1, 2, 3]</code> starts <code>[[], [1], [1, 2], …]</code>.</p>
<p><strong>Fix:</strong> if sorted output is required, sort the input and loop from small to large. The templates then produce answers in dictionary (<a href="#/topic/dsa-words#w-lexicographic">lexicographic</a>) order by themselves.</p>

<h3>Memoization confusion</h3>
<p><strong>What goes wrong:</strong> <a href="#/topic/dsa-words#w-memoization">memoization</a> (saving each sub-question's answer) only works when the answer depends <em>only</em> on what you store as the key. In many backtracking problems it also depends on the path so far.</p>
<p><strong>Tiny example:</strong> Word Break II can memoize "all sentences from index i", because those sentences don't depend on how you reached i. Word Search can't memoize "can I finish the word from (row, col, index)?", because the answer depends on which cells the current route has already used.</p>
<p><strong>Fix:</strong> before adding a notebook, ask "would two different paths reaching this key always get the same answer?" If yes, memoize (and it is really <a href="#/topic/dsa-words#w-dp">DP</a>). If no, plain backtracking.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<p>An "anti-pattern" is a common way of writing it that looks fine but is wrong or slow.</p>

<h3>Bug 1: pushing path reference</h3>
<p><strong>What goes wrong:</strong> <code>results.push(path)</code> saves the shared array; every saved answer ends up as the same final value. <strong>Tiny example:</strong> <code>subsetsBroken([1, 2])</code> above returns four empty arrays. <strong>Fix:</strong></p>
<pre><code class="language-js">const path = [1, 2];
const results = [];
results.push(path); // BUG: a reference to the same array
results.push([...path]); // FIX: a copy, frozen at this moment
path.pop();
console.log(JSON.stringify(results)); // [[1],[1,2]]</code></pre>
<p>The first entry changed when <code>path</code> changed. The copy did not.</p>

<h3>Bug 2: forgetting to undo</h3>
<p><strong>What goes wrong:</strong> without <code>path.pop()</code>, every choice stays in the path, and the siblings that come later see a polluted path.</p>
<pre><code class="language-js">function subsetsNoPop(items) {
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]);
      backtrack(i + 1);
      // BUG: forgot path.pop()
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsetsNoPop([1, 2, 3]))); // [[],[1],[1,2],[1,2,3],[1,2,3,3],[1,2,3,3,2],[1,2,3,3,2,3],[1,2,3,3,2,3,3]]</code></pre>
<p><strong>Fix:</strong> every change in "choose" gets a matching undo right after the recursive call. If you change two things (<code>used[i]</code> and <code>path</code>), undo both.</p>

<h3>Bug 3: using <code>start = 0</code> in combinations</h3>
<p><strong>What goes wrong:</strong> if the loop starts at 0 instead of <code>start</code>, every level can pick earlier items again: you get both [1, 2] and [2, 1] (the same combination), and even [1, 1].</p>
<pre><code class="language-js">function combineBroken(n, k) {
  const results = [];
  const path = [];
  function backtrack(start) {
    if (path.length === k) {
      results.push([...path]);
      return;
    }
    for (let i = 1; i &lt;= n; i++) { // BUG: ignores start
      path.push(i);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(1);
  return results;
}
console.log(combineBroken(3, 2).length); // 9</code></pre>
<p>C(3, 2) is 3 ([1,2], [1,3], [2,3]), but this returns all 9 ordered pairs. <strong>Fix:</strong> <code>for (let i = start; …)</code> with <code>backtrack(i + 1)</code>, as in the Combinations template.</p>

<h3>Bug 4: pruning condition that's too aggressive</h3>
<p><strong>What goes wrong:</strong> <code>return</code> (or <code>break</code>) on one bad candidate also skips every candidate after it in the loop. That is only safe when the list is sorted, so the later ones are bad too.</p>
<pre><code class="language-js">function pairsSummingTo(nums, target, stopEarly) {
  const results = [];
  const path = [];
  function backtrack(start, sum) {
    if (sum === target) {
      results.push([...path]);
      return;
    }
    for (let i = start; i &lt; nums.length; i++) {
      if (sum + nums[i] &gt; target) {
        if (stopEarly) {
          return; // BUG on unsorted input: later, smaller numbers are never tried
        }
        continue; // safe: skip only this one
      }
      path.push(nums[i]);
      backtrack(i + 1, sum + nums[i]);
      path.pop();
    }
  }
  backtrack(0, 0);
  return results;
}
console.log(JSON.stringify(pairsSummingTo([5, 1, 2], 3, true))); // []
console.log(JSON.stringify(pairsSummingTo([5, 1, 2], 3, false))); // [[1,2]]</code></pre>
<p><strong>Fix:</strong> use <code>continue</code> for a single bad candidate. Use <code>return</code>/<code>break</code> only when you can prove the rest of the loop is dead too (sorted input with positive numbers, as in Combination Sum).</p>

<h3>Bug 5: duplicate condition wrong for permutations</h3>
<p><strong>What goes wrong:</strong> using the combinations rule (<code>i &gt; start &amp;&amp; nums[i] === nums[i - 1]</code>) in permutations. As the "Permutation duplicate-skip" demo above shows, it returns <code>[]</code> for <code>[1, 1, 2]</code>. <strong>Fix:</strong></p>
<pre><code class="language-js">// Wrong condition (the combinations version):
//   if (i &gt; start &amp;&amp; nums[i] === nums[i - 1]) continue;
// Correct for permutations:
//   if (i &gt; 0 &amp;&amp; nums[i] === nums[i - 1] &amp;&amp; !used[i - 1]) continue;
const nums = [1, 1, 2];
const used = [false, false, false]; // nothing placed yet
const i = 1; // looking at the second 1
const skip = i &gt; 0 &amp;&amp; nums[i] === nums[i - 1] &amp;&amp; !used[i - 1];
console.log(skip); // true</code></pre>
<p>With nothing placed, the second 1 is skipped (the first 1 must go first). Once <code>used[0]</code> is true, the same check lets it through.</p>

<h3>Bug 6: missing base case</h3>
<p><strong>What goes wrong:</strong> without a "the path is complete: record and return" check, one of two things happens. If nothing else limits the depth, the calls never stop (stack overflow, as in "Infinite recursion" above). If other rules do limit it, the search ends but records nothing.</p>
<pre><code class="language-js">function parenthesesNoBaseCase(n) {
  const results = [];
  function backtrack(text, open, close) {
    // BUG: no "if (text.length === 2 * n) record and return"
    if (open &lt; n) {
      backtrack(text + "(", open + 1, close);
    }
    if (close &lt; open) {
      backtrack(text + ")", open, close + 1);
    }
  }
  backtrack("", 0, 0);
  return results;
}
console.log(JSON.stringify(parenthesesNoBaseCase(2))); // []</code></pre>
<p><strong>Fix:</strong> write the base case first, before the loop: <code>if (isComplete) { record a copy; return; }</code>.</p>

<h3>Bug 7: pushing before validity check</h3>
<p><strong>What goes wrong:</strong> the code pushes a choice, then checks it, and returns without popping when the check fails. The bad choice stays in the path for everything after.</p>
<pre><code class="language-js">function combinationSumPushFirst(candidates, target) {
  const sorted = [...candidates].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  function backtrack(start, remaining) {
    if (remaining === 0) {
      results.push([...path]);
      return;
    }
    for (let i = start; i &lt; sorted.length; i++) {
      path.push(sorted[i]);
      if (sorted[i] &gt; remaining) {
        return; // BUG: returns without the pop
      }
      backtrack(i, remaining - sorted[i]);
      path.pop();
    }
  }
  backtrack(0, target);
  return results;
}
console.log(JSON.stringify(combinationSumPushFirst([2, 3, 6, 7], 7))); // [[2,2,2,3],[2,2,2,3,3,3,6,7]]</code></pre>
<p>The correct answer is <code>[[2, 2, 3], [7]]</code>. <strong>Fix:</strong> check first, then push, recurse and pop: <code>if (sorted[i] &gt; remaining) break; path.push(…); backtrack(…); path.pop();</code></p>

<h3>Bug 8: copying state every call (slow)</h3>
<p><strong>What goes wrong:</strong> passing <code>[...path, x]</code> into every call copies the path at every node of the tree, not just at the answers. <strong>Tiny example:</strong> the counter in the Mental Model ("Path mutation vs immutable accumulator"): all orderings of 6 items copy 9,786 items this way, against 4,320 with mutate-and-undo. With heavy pruning the gap is far bigger (8-queens: 2,056 array copies of 10,948 items, against 92 answers copied, 736 items). <strong>Fix:</strong> one shared path, push / recurse / pop, and copy only when recording. Same Big-O for subsets and permutations, less work in practice.</p>

<h3>Bug 9: forgetting the return from recursive search</h3>
<p><strong>What goes wrong:</strong> in "find ONE answer" searches (Sudoku, "does a route exist?"), the recursive call returns <code>true</code> when it succeeds. If the caller ignores that, it carries on: it undoes the winning choice and keeps searching.</p>
<pre><code class="language-js">function firstSubsetWithSum(nums, target, passResultUp) {
  const path = [];
  function search(start, sum) {
    if (sum === target) {
      return true; // found one
    }
    for (let i = start; i &lt; nums.length; i++) {
      path.push(nums[i]);
      if (passResultUp) {
        if (search(i + 1, sum + nums[i])) {
          return true; // FIX: stop here and keep the path as it is
        }
      } else {
        search(i + 1, sum + nums[i]); // BUG: the result is thrown away
      }
      path.pop();
    }
    return false;
  }
  search(0, 0);
  return path;
}
console.log(JSON.stringify(firstSubsetWithSum([1, 2, 4], 3, false))); // []
console.log(JSON.stringify(firstSubsetWithSum([1, 2, 4], 3, true))); // [1,2]</code></pre>
<p><strong>Fix:</strong> <code>if (search(…)) return true;</code>, so success travels all the way back up and nothing gets undone.</p>

<h3>Bug 10: word search not undoing the mark</h3>
<p><strong>What goes wrong:</strong> besides missing answers ("Mutating shared state without undo" above), a search that never restores its marks hands the caller a damaged grid. The next search on the same grid sees "#" where letters used to be.</p>
<pre><code class="language-js">const board = [["C", "A", "A"]];
function markOnly(row, col, word, index) {
  if (index === word.length) {
    return true;
  }
  if (col &lt; 0 || col &gt;= board[0].length || board[row][col] !== word[index]) {
    return false;
  }
  board[row][col] = "#"; // BUG: never restored
  return markOnly(row, col + 1, word, index + 1) || markOnly(row, col - 1, word, index + 1);
}
console.log(markOnly(0, 1, "AAC", 0)); // false
console.log(JSON.stringify(board)); // [["C","#","#"]]</code></pre>
<p><strong>Fix:</strong> save the letter, mark, recurse into a variable (<code>const found = …</code>), restore the letter, then <code>return found</code>. Never <code>return</code> straight out of the recursive call while a mark is in place.</p>

<h3>Anti-pattern 1: enumerating then filtering</h3>
<p><strong>What goes wrong:</strong> generating every configuration and then keeping the ones that pass the rule. <strong>Tiny example:</strong> the voucher in What &amp; Why: 32 sets built and summed, against 10 calls with pruning; with 30 add-ons, over a billion sets against 371 calls. <strong>Fix:</strong> move the rule <em>into</em> the recursion, so a branch stops the moment it breaks the rule.</p>

<h3>Anti-pattern 2: backtracking when DP would memoize</h3>
<p><strong>What goes wrong:</strong> using backtracking to <em>count</em> answers when the same sub-question repeats. <strong>Tiny example:</strong> "how many routes cross a 10 × 10 grid, moving right or down?" Backtracking walks all 48,620 routes one by one. DP fills one number per cell: 100 cells. <strong>Fix:</strong> if you only need a count or a best value, think DP. Backtracking costs about (choices per step) to the power (number of steps); DP costs (number of different sub-questions) × (work per sub-question).</p>

<h3>Anti-pattern 3: deep copying state</h3>
<p><strong>What goes wrong:</strong> cloning the whole state (a board, a Set, a path) on every call instead of changing it and undoing the change. It is correct, but costs extra memory and time at every node. <strong>Tiny example:</strong> copying a 9 × 9 Sudoku board (81 cells) at every call, instead of writing one digit and rubbing it out. <strong>Fix:</strong> mutate-and-undo; copy only when recording an answer.</p>

<h3>Anti-pattern 4: missing pruning on obviously bad branches</h3>
<p><strong>What goes wrong:</strong> the code only checks answers when they are complete. <strong>Tiny example:</strong> if all numbers are positive and the running sum is already over the target, every deeper branch is over too. 8 queens without early checks makes 19,173,960 placements instead of testing 15,720 squares. <strong>Fix:</strong> check each choice as you make it, and stop the branch the moment it can't succeed.</p>

<h3>Anti-pattern 5: hand-rolling factorial enumeration when math suffices</h3>
<p><strong>What goes wrong:</strong> listing all n! orderings to answer a question about just one, or about the count. <strong>Tiny example:</strong> "the k-th ordering of 1..9" lists up to 362,880 orderings; Example 8 computes it in 9 steps. "How many orderings of 10 items?" is just 10! = 3,628,800. <strong>Fix:</strong> backtracking is for when you need ALL the configurations, not the count or a single one.</p>

<h3>Anti-pattern 6: using set for path when array suffices</h3>
<p><strong>What goes wrong:</strong> storing the path in a Set "for fast lookups". A Set has more overhead than an array for a handful of items, and it loses order and can't hold repeats. <strong>Tiny example:</strong> a permutation path of 8 numbers: checking an 8-slot <code>used</code> array is as fast as a Set lookup, and the path array keeps the order you need for the answer. <strong>Fix:</strong> use an array for the path. If you also need fast "is it in the path?", keep a <code>used</code> array or a Set <em>alongside</em> the path array.</p>

<h3>Anti-pattern 7: recursing on string slices</h3>
<p><strong>What goes wrong:</strong> <code>backtrack(text.slice(1))</code> copies the rest of the string on every call: O(n) extra work per call. <strong>Tiny example:</strong> for a 20-letter string, each call copies up to 19 letters before doing anything useful. <strong>Fix:</strong> pass an index instead, and read the string at that index:</p>
<pre><code class="language-js">function countVowelsFrom(text, index) {
  if (index === text.length) {
    return 0;
  }
  const isVowel = "aeiou".includes(text[index]);
  let rest = countVowelsFrom(text, index + 1); // pass a number, not a new string
  if (isVowel) {
    rest += 1;
  }
  return rest;
}
console.log(countVowelsFrom("backtracking", 0)); // 3</code></pre>

<h3>Anti-pattern 8: backtracking when constraints determine a single answer</h3>
<p><strong>What goes wrong:</strong> writing a custom backtracking search for a big puzzle with a single answer, when the rules have a well-known structure. <strong>Tiny example:</strong> large scheduling or planning puzzles. Backtracking works, but tools built for this, such as linear programming solvers (for "best value under linear limits") or SAT solvers (for "can these true/false rules all hold at once?"), can be orders of magnitude faster. <strong>Fix:</strong> in an interview, write the backtracking. In production, mention that dedicated solvers exist.</p>

<h3>Anti-pattern 9: building output string with concatenation in tight loop</h3>
<p><strong>What goes wrong:</strong> adding one character at a time with <code>+</code> in a hot loop may copy the string again and again (O(n) per step in many languages). <strong>Tiny example:</strong> see "String concatenation cost" above. <strong>Fix:</strong> push characters into an array and <code>join("")</code> once, at recording time.</p>

<h3>Anti-pattern 10: not testing the duplicate trick</h3>
<p><strong>What goes wrong:</strong> trusting that sort + skip works without checking a count. <strong>Tiny example:</strong> Subsets II on <code>[1, 2, 2, 3]</code> must give exactly 12 subsets: 2 choices for the 1 (in/out) × 3 for the 2s (none, one, two) × 2 for the 3 = 12. More than 12 means duplicates slipped through.</p>
<pre><code class="language-js">function subsetsWithDup(nums) {
  const sorted = [...nums].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  function backtrack(start) {
    results.push([...path]);
    for (let i = start; i &lt; sorted.length; i++) {
      if (i &gt; start &amp;&amp; sorted[i] === sorted[i - 1]) {
        continue;
      }
      path.push(sorted[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
const answers = subsetsWithDup([1, 2, 2, 3]);
const asText = answers.map((subset) =&gt; subset.join(","));
console.log(answers.length); // 12
console.log(new Set(asText).size); // 12  (no two answers are the same)</code></pre>
<p><strong>Fix:</strong> test with a small input where you can count the answers by hand, and check there are no repeats.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 14 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Subsets / Subsets II</td><td>Start index, record every node; sort + skip equal siblings</td></tr>
    <tr><td>Permutations / Permutations II</td><td><code>used</code> array; duplicate skip with <code>!used[i - 1]</code></td></tr>
    <tr><td>Combinations / Combination Sum / Sum II / Sum III</td><td>Start index; sort so you can <code>break</code> once a number is too big</td></tr>
    <tr><td>N-queens / Queens variants</td><td>Sets for columns and both diagonals; one queen per row</td></tr>
    <tr><td>Sudoku</td><td>Find an empty cell; try 1–9; check row, column and box; undo on failure</td></tr>
    <tr><td>Word Search / Word Search II</td><td>Grid DFS; mark the cell, try 4 neighbours, restore (Word Search II, many words at once, adds a <a href="#/topic/dsa-words#w-trie">trie</a>: a letter tree of all the words)</td></tr>
    <tr><td>Palindrome Partitioning</td><td>Choose where the next piece ends; only cut palindromes; recurse on the rest</td></tr>
    <tr><td>Generate Parentheses</td><td>Count open and close; add "(" while open &lt; n, ")" while close &lt; open</td></tr>
    <tr><td>Letter Combinations of Phone Number</td><td>Map digit → letters; one level per digit</td></tr>
    <tr><td>Restore IP Addresses</td><td>4 parts; each part 1–3 digits, no leading zero, ≤ 255</td></tr>
    <tr><td>Expression Add Operators</td><td>+ / − / × between digits; keep <code>last</code> to handle × binding tighter</td></tr>
    <tr><td>Beautiful Arrangement</td><td>Fill positions in order; divide rule as the prune</td></tr>
    <tr><td>All Paths in DAG</td><td>DFS with a path; no visited marks needed (no loops)</td></tr>
    <tr><td>Word Break II</td><td>Backtracking with a notebook (memoized), returning lists of sentences</td></tr>
  </tbody>
</table>

<h3>Pattern selection cheatsheet</h3>
<table>
  <thead><tr><th>Problem signal</th><th>Reach for</th></tr></thead>
  <tbody>
    <tr><td>"All subsets / power set"</td><td>Include-or-skip pattern (start index)</td></tr>
    <tr><td>"All permutations"</td><td><code>used</code>-array pattern</td></tr>
    <tr><td>"All combinations of size K"</td><td>Start index + size check</td></tr>
    <tr><td>"All ways to partition"</td><td>Choose the next cut; recurse on the rest</td></tr>
    <tr><td>"Place N items satisfying X"</td><td>Backtrack with a check before each placement (N-queens / Sudoku)</td></tr>
    <tr><td>"Path in grid satisfying a rule"</td><td>DFS + mark / un-mark</td></tr>
    <tr><td>"Generate all valid X (brackets, IPs, expressions)"</td><td>Recurse while tracking counts or parts</td></tr>
    <tr><td>"COUNT of ways" (you don't need the configurations)</td><td>DP, not backtracking</td></tr>
    <tr><td>"Best of all configurations"</td><td>DP often beats backtracking, unless there are few states</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<p>Write each from memory, then check the count. Each of these is a template in <a href="#/topic/dsa-backtracking#mechanics">Mechanics</a>.</p>
<ol>
  <li>Subsets: <code>[1, 2, 3]</code> gives 8 answers.</li>
  <li>Subsets II: <code>[1, 2, 2]</code> gives 6 answers (no repeats).</li>
  <li>Permutations: <code>[1, 2, 3]</code> gives 6 answers.</li>
  <li>Combinations: <code>combine(4, 2)</code> gives 6 answers.</li>
  <li>Combination Sum: coins <code>[2, 3, 6, 7]</code>, target 7, reuse allowed: [2, 2, 3] and [7].</li>
  <li>N-queens: n = 4 gives 2 boards, n = 8 gives 92.</li>
  <li>Generate Parentheses: n = 3 gives <code>['((()))', '(()())', '(())()', '()(())', '()()()']</code>.</li>
</ol>

<h3>Spot the issue</h3>
<ul>
  <li><code>results.push(path)</code> instead of <code>results.push([...path])</code>: every saved answer is the same array.</li>
  <li>Permutation duplicate-skip using the combination condition: <code>[1, 1, 2]</code> returns nothing.</li>
  <li>Word search marks a cell but doesn't restore it: later routes can't use that cell, and the caller's grid is damaged.</li>
  <li>Combination Sum without the <code>break</code> on <code>candidate &gt; remaining</code>: correct, but slow on big candidate lists (28 calls instead of 10 even for <code>[2, 3, 6, 7]</code>).</li>
  <li>Subsets II without sorting first: duplicate subsets come out.</li>
  <li>A search that returns <code>true</code>/<code>false</code> but the caller ignores it: the search carries on past the answer and undoes it.</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Pattern recognition</td><td>You name "subsets / permutations / combinations / N-queens" before coding.</td></tr>
    <tr><td>Three-step structure</td><td>Choose / explore / un-choose is visible in your code.</td></tr>
    <tr><td>Pruning</td><td>At least one prune, with a comment saying why it is safe.</td></tr>
    <tr><td>Duplicate handling</td><td>Sort + skip, and you know the permutation and combination conditions differ.</td></tr>
    <tr><td>State management</td><td>Mutate-and-undo, not a fresh copy of the state on every call.</td></tr>
    <tr><td>Recording discipline</td><td>You copy <code>[...path]</code> at the moment of recording.</td></tr>
    <tr><td>Complexity articulation</td><td>O(N · 2ᴺ) for subsets, O(N · N!) for permutations, and you say the N is the copy of each answer.</td></tr>
    <tr><td>Knowing when to use DP</td><td>You can tell "list them all" (backtracking) from "count them / find the best" (often DP).</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li><strong>Form path validators / autocompleters:</strong> backtracking can list every valid completion of a partly typed input (for example, every way a pasted string splits into valid fields).</li>
  <li><strong>Dependency resolvers in build tools:</strong> pick a version of a package; if it conflicts with another, undo and try the next version. CocoaPods' resolver (Molinillo, also used by Ruby's Bundler) is a backtracking search.</li>
  <li><strong>UI navigation graph search:</strong> list every screen reachable from the current one, or every route between two screens, for deep-link testing.</li>
  <li><strong>Deep-link route parsing:</strong> when a URL matches several route patterns, try one parse; if a later segment doesn't fit, back up and try the next pattern.</li>
  <li><strong>Accessibility (a11y) traversal:</strong> list every valid screen-reader focus order that respects grouping rules.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why does sorting + the <code>i &gt; start &amp;&amp; nums[i] === nums[i - 1]</code> trick work?"</em> Two equal values that are siblings (two branches of the same node) would grow identical sub-trees, so every answer below the second one is a repeat. Sorting puts equal values side by side so one comparison with the left neighbour finds them. <code>i &gt; start</code> still lets the first copy at each level be used, so the value can appear again one level deeper ([2, 2] is still produced).</li>
  <li><em>"Why does the permutation duplicate condition include <code>!used[i - 1]</code>?"</em> Equal values are interchangeable, so you only want to place them in one fixed order: left copy first. The condition skips copy i when the equal copy i − 1 is <em>not</em> in the path yet. So copy i is only ever placed when copy i − 1 already is. For [1a, 1b, 2], that allows "1a then 1b" and blocks "1b then 1a", which would be the same ordering. (Flipping it to <code>used[i - 1]</code> also gives correct answers, with the right copy always placed first, but it prunes later and visits more nodes, and the gap grows fast. Calls with <code>!used[i - 1]</code> vs <code>used[i - 1]</code>: [1, 1, 2] 9 vs 12; [1, 1, 1, 2] 14 vs 32; [1, 1, 1, 1, 2, 2] 55 vs 331; eight 1s 9 vs 2,781.)</li>
  <li><em>"How does pruning improve runtime if worst-case is still exponential?"</em> The worst case stays exponential, but on real inputs most branches die after one or two steps. Counted: 8 queens tests 15,720 squares instead of 19 million placements. Be careful with the limits, though: finding <em>one</em> 20-queens board takes about 0.1 s with pruning, but listing <em>all</em> 20-queens boards is out of reach even with pruning: there are about 39 billion of them. Even 14 queens (365,596 boards) takes about 10 seconds in Node.</li>
  <li><em>"When is backtracking better than DP?"</em> When the sub-questions don't repeat (every partial path leads to a different situation, as in N-queens or Word Search), or when you must list every answer rather than count them or pick the best.</li>
  <li><em>"How do you parallelize backtracking?"</em> Give each top-level branch to a different worker. For N-queens, worker c explores "first queen in column c". The branches share nothing, so each worker keeps its own path. Production constraint solvers split the work this way.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd add memoization where the same sub-question repeats, like Word Break, or counting palindrome partitions."</li>
  <li>"I'd measure the pruning: count the calls for growing input sizes to check the prune is really cutting branches."</li>
  <li>"For very long single routes, I'd turn the recursion into a loop with my own stack array, so the call stack can't overflow."</li>
  <li>"I'd add a final de-duplication check at the boundary, as a safety net even with sort + skip."</li>
  <li>"For N-queens and similar puzzles, I'd use symmetry: solve only half of the first row and mirror each answer."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. What is the general backtracking template?</div>
  <div class="qa-answer">
    <p>Every backtracking solution is three steps inside a function that calls itself:</p>
    <ol>
      <li><strong>Choose:</strong> make one decision, like <code>path.push(x)</code> or marking a grid cell.</li>
      <li><strong>Explore:</strong> call yourself to solve the smaller problem that is left.</li>
      <li><strong>Un-choose:</strong> undo that decision, like <code>path.pop()</code> or restoring the cell, so the next option starts clean.</li>
    </ol>
    <p>At the top of the function, check whether the path is complete. If it is, record a <em>copy</em> with <code>results.push([...path])</code>. Changing one shared array and undoing each change keeps the search cheap; copying happens only when an answer is recorded. Here is the template, as all subsets of an array:</p>
<pre><code class="language-js">function subsets(items) {
  const results = [];
  const path = []; // the choices made so far
  function backtrack(start) {
    results.push([...path]); // record a copy (here every node is an answer)
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]); // 1. choose
      backtrack(i + 1); // 2. explore what's left
      path.pop(); // 3. un-choose
    }
  }
  backtrack(0);
  return results;
}
console.log(JSON.stringify(subsets([1, 2, 3]))); // [[],[1],[1,2],[1,2,3],[1,3],[2],[2,3],[3]]</code></pre>
    <p>For problems where only full paths count (permutations, N-queens), the record step sits inside an <code>if (path is complete) { record; return; }</code> check before the loop.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. How do you recognize that a problem needs backtracking?</div>
  <div class="qa-answer">
    <p>Look for these signals:</p>
    <ul>
      <li>"Generate" or "list ALL …": all subsets, all orderings, all combinations of size K, all ways to split a string.</li>
      <li>"Place N items so that a rule holds": N-queens, Sudoku.</li>
      <li>"Find a route through a grid": Word Search.</li>
      <li>Small input limits (n up to about 10–20), which allow 2ⁿ or n! work.</li>
    </ul>
    <p>The opposite signal: the question asks only for a COUNT of ways, or the best configuration, and the same sub-questions repeat. Then reach for DP. Backtracking is for listing; DP is for counting and optimizing.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. What is the time complexity of generating all subsets and all permutations?</div>
  <div class="qa-answer">
    <p><strong>Subsets: O(N · 2ᴺ).</strong> There are 2ᴺ subsets, and copying each one into the results costs up to N steps.</p>
    <p><strong>Permutations: O(N · N!).</strong> There are N! orderings, each copied in N steps. (The tree also has about 2.7 × N! nodes, each running a loop of N, which is the same order.)</p>
    <p><strong>Combinations of size K: O(K · C(N, K))</strong>, where C(N, K) is the number of ways to pick K of N items.</p>
    <p>The <code>N ·</code> part is the copy of each answer. That is why these are called output-sensitive: you can't do better, because the output itself is that big. Extra space: the call stack and <code>path</code>, as deep as the tree, O(N), not counting the output. The stored results take as much space as the time figure. Pruning cuts real-world runtime a lot, but the worst case stays exponential or factorial.</p>
    <p>This code counts both parts, so you can watch them grow:</p>
<pre><code class="language-js">function subsetCost(items) {
  const cost = { answers: 0, itemsCopied: 0 };
  const path = [];
  function backtrack(start) {
    cost.answers++; // every node is a subset
    cost.itemsCopied += path.length; // what results.push([...path]) would copy
    for (let i = start; i &lt; items.length; i++) {
      path.push(items[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return cost;
}
function permutationCost(items) {
  const cost = { answers: 0, itemsCopied: 0 };
  const path = [];
  const used = new Array(items.length).fill(false);
  function backtrack() {
    if (path.length === items.length) {
      cost.answers++;
      cost.itemsCopied += path.length; // N items per ordering
      return;
    }
    for (let i = 0; i &lt; items.length; i++) {
      if (used[i]) {
        continue;
      }
      used[i] = true;
      path.push(items[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return cost;
}
console.log(JSON.stringify(subsetCost([1, 2, 3, 4]))); // {"answers":16,"itemsCopied":32}
console.log(JSON.stringify(permutationCost([1, 2, 3, 4]))); // {"answers":24,"itemsCopied":96}</code></pre>
    <p>For 4 items: 16 subsets with 32 items copied (on average N ÷ 2 per subset, still O(N · 2ᴺ)), and 24 orderings with 4 × 24 = 96 items copied.</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. How does the <code>used[]</code> check in permutations differ from how combinations avoid repeats?</div>
  <div class="qa-answer">
    <p><strong>Combinations (and subsets)</strong> pass a <strong>start index</strong> forward. Each level only looks at items <em>after</em> the last one chosen, so earlier items are never revisited and [2, 1] can never be built once [1, 2] has been. Order doesn't matter, so that is exactly right.</p>
    <p><strong>Permutations</strong> care about order, so every level loops over <em>all</em> items, from index 0. A <code>used[]</code> array skips the ones already in the current path: set <code>used[i] = true</code> before recursing and <code>false</code> after.</p>
    <p>The duplicate-skip rules differ too. Combinations use <code>i &gt; start &amp;&amp; nums[i] === nums[i - 1]</code>. Permutations need <code>i &gt; 0 &amp;&amp; nums[i] === nums[i - 1] &amp;&amp; !used[i - 1]</code>. Swapping them gives wrong output on inputs with duplicates. Both versions, with duplicates handled:</p>
<pre><code class="language-js">function combinationsNoDuplicates(nums, k) {
  const sorted = [...nums].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  function backtrack(start) {
    if (path.length === k) {
      results.push([...path]);
      return;
    }
    for (let i = start; i &lt; sorted.length; i++) { // only items after the last pick
      if (i &gt; start &amp;&amp; sorted[i] === sorted[i - 1]) {
        continue; // equal sibling at this level: same picks again
      }
      path.push(sorted[i]);
      backtrack(i + 1);
      path.pop();
    }
  }
  backtrack(0);
  return results;
}
function permutationsNoDuplicates(nums) {
  const sorted = [...nums].sort((a, b) =&gt; a - b);
  const results = [];
  const path = [];
  const used = new Array(sorted.length).fill(false);
  function backtrack() {
    if (path.length === sorted.length) {
      results.push([...path]);
      return;
    }
    for (let i = 0; i &lt; sorted.length; i++) { // every item, every level
      if (used[i]) {
        continue; // already in this ordering
      }
      if (i &gt; 0 &amp;&amp; sorted[i] === sorted[i - 1] &amp;&amp; !used[i - 1]) {
        continue; // equal copies only in left-to-right order
      }
      used[i] = true;
      path.push(sorted[i]);
      backtrack();
      path.pop();
      used[i] = false;
    }
  }
  backtrack();
  return results;
}
console.log(JSON.stringify(combinationsNoDuplicates([1, 2, 2], 2))); // [[1,2],[2,2]]
console.log(JSON.stringify(permutationsNoDuplicates([1, 2, 2]))); // [[1,2,2],[2,1,2],[2,2,1]]</code></pre>
  </div>
</div>
` },

  ]
});
