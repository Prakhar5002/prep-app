// Trie, rewritten in plain English (Nov 2026). Main picture: a printed dictionary's thumb tabs,
// grown into a tree of letters. Real product: the autocomplete box that suggests words as you type.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-trie",
  module: "dsa",
  title: "Trie",
  estimatedReadTime: "60 min",
  tags: ["trie","prefix-tree","autocomplete","string-search","suffix-trie","word-search","wildcard"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A trie is a <strong>tree of letters</strong> used to store words. Every path from the top spells the start of some stored word, so words that share a beginning share the same branch. Checking a word or a prefix takes one step per letter, so it depends on the word length, not on how many words are stored. Think of autocomplete suggestions as you type.</p>
  <p class="interview-say-why"><span>Why it matters</span> Whenever a question says prefix, starts with, or autocomplete, a trie is the usual answer.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into how insert, search and startsWith work if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">A <a href="#/topic/dsa-words#w-trie">trie</a> (said "try") is a <a href="#/topic/dsa-words#w-tree">tree</a> of letters: every path down from the top spells the start of some stored word. To check a word or a <a href="#/topic/dsa-words#w-prefix-suffix">prefix</a> (the first few letters) you take one step per letter, so the work is <strong><a href="#/topic/dsa-words#w-big-o">O(L)</a></strong> (it grows only with the word's length L), <strong>no matter how many words are stored</strong>. That makes it the standard answer whenever a question is about prefixes.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>A <a href="#/topic/dsa-words#w-node">node</a> is just two things:</strong> its <code>children</code> (a Map from letter to the next node, or a 26-slot array for a–z) and an <code>isEnd</code> flag. The flag is what tells a stored word apart from a word that is only the start of one ("app" inside "apple").</li>
    <li><strong>All three basic operations walk letter by letter.</strong> <code>insert</code> creates missing nodes and marks the last one as a word end. <code>search</code> walks, then checks <code>isEnd</code>. <code>startsWith</code> walks and returns true whatever <code>isEnd</code> says. Each one is O(L): L steps for L letters.</li>
    <li><strong>When to reach for it:</strong> the question says "prefix", "starts with", "autocomplete / search suggestions", "dictionary of words", or "find many words in a letter grid".</li>
    <li><strong>Grid word search (Word Search II):</strong> put all the words in one trie, then <a href="#/topic/dsa-words#w-dfs">DFS</a> (explore one path as deep as it goes, then back up) through the grid. Keep going only while the letters so far are still a path in the trie. A path no word starts with is dropped at once, which is a big win when words share starts.</li>
    <li><strong>Wildcard search ('.' matches any letter):</strong> when you meet a dot, try every child, one after another. That turns the straight walk into a DFS.</li>
    <li><strong>Space:</strong> at most one node per stored letter, plus the root. Words that share a start share those nodes. But each node is a whole object: about 230 bytes for a Map-based node in Node.js. In JavaScript a trie usually takes <strong>far more memory than a Set</strong> of the same words (we measured about 14 times more; one Node.js 22 run on one machine; numbers vary by engine and machine). A compressed (radix) trie cuts the node count for long dictionaries.</li>
    <li><strong>Trie vs <a href="#/topic/dsa-words#w-hash-set">hash set</a>:</strong> for "is this exact word stored?", a Set is simpler, smaller and just as fast. A trie earns its place only when you ask about prefixes: listing words that start with P letters costs O(P + M) (M = nodes below the prefix) with a trie, but O(N × P) with a Set, because the Set must check all N words.</li>
    <li><strong>Where tries are used:</strong> autocomplete, search-as-you-type, spell check, internet routing tables, word games, Word Search II, "longest word built one letter at a time". Shapes you should be able to name: the <em>compressed trie</em>, also called radix tree or Patricia trie (chains of one-child nodes merged into one); the <em>suffix trie</em> (a trie of every ending of one string); the <em>ternary search tree</em> (each node holds one letter and three links); and the <em>double-array trie</em> (the whole trie packed into two arrays of numbers).</li>
    <li><strong>Three variants worth knowing:</strong> a bit trie for "maximum <a href="#/topic/dsa-words#w-xor">XOR</a>" (XOR compares two numbers digit by digit in binary and gives 1 where they differ; the trie stores numbers as <a href="#/topic/dsa-words#w-bit">bits</a>, the 0/1 digits of binary, and you walk from the highest bit, preferring the opposite bit), a trie of reversed words for matching endings in a stream, and a counting trie that answers "how many words start with this?".</li>
    <li>Loop over a string with <code>for...of</code>, not by index, so emoji are not split in half. And tries are case-sensitive: lowercase the words before you store or search them.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Forgetting the <code>isEnd</code> check in search, and deleting too much.</strong> Without the flag, <code>search("app")</code> returns true just because "apple" is stored: the walk itself succeeds. Always check <code>node.isEnd</code> at the end. When deleting, never remove a node that still has children or that ends another word. Deleting "car" must not break "card". Only remove nodes with no children and no <code>isEnd</code>, working back up from the end of the word.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"A trie gives me O(L) operations no matter how many words are stored, so it beats a hash set as soon as I need prefix queries like autocomplete. For exact lookups only, I'd just use a Set."</div>
  <div class="revision-say">"Each node is just a map of children plus an end-of-word flag. That flag is what separates a stored word from a prefix of one."</div>
  <div class="revision-say">"For word search on a grid, I'd build one trie of all the words and run a DFS that only continues while the current path is still a node in the trie, instead of searching for each word separately."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What is a Trie?</h3>
<p>Think of a big printed dictionary with <strong>thumb tabs</strong> cut into the side. To find "card", you don't read from page 1. You open the <strong>c</strong> tab. Inside it, you jump to the pages for <strong>ca</strong>. Inside those, to <strong>car</strong>. Each letter you know narrows the book further, and every word on those pages starts with the letters you have used so far.</p>
<p>A <a href="#/topic/dsa-words#w-trie">trie</a> (said "try", from re<em>trie</em>val) is that thumb-tab system grown into a <a href="#/topic/dsa-words#w-tree">tree</a>:</p>
<ul>
  <li>Each <a href="#/topic/dsa-words#w-node">node</a> is one "tab". It stands for the letters on the path that leads to it: the node you reach by c, then a, then r, stands for "car".</li>
  <li>From each node, there is one branch per possible next letter. These are the node's <strong>children</strong>.</li>
  <li>The top node is the <strong>root</strong>, the closed book: no letters chosen yet. (In a tree, the root is the top and the nodes with no children are the <a href="#/topic/dsa-words#w-root-leaf">leaves</a>.)</li>
  <li>Some nodes carry a small star meaning "a real word ends here". In code that star is a true/false flag called <code>isEnd</code>.</li>
</ul>
<p>Here is a trie holding five words. Follow any path from the root down to a star, and you have spelled a stored word.</p>
<div class="diagram"><pre>Stored words: cat, car, card, care, dog      * = a word ends here

              (root)
              /    \\
             c      d
             |      |
             a      o
            / \\     |
          t*   r*   g*
              /  \\
            d*    e*

"car", "card" and "care" all share the path c, a, r.
"card" adds d below r. "care" adds e below r, next to d.</pre></div>
<p>The letters c, a and r are stored <strong>once</strong>, even though three words use them. Another name for a trie is a <strong>prefix tree</strong>, because each node stands for a <a href="#/topic/dsa-words#w-prefix-suffix">prefix</a>: the first few letters of a word ("ca" is a prefix of "card").</p>
<p>Why the star? The path c, a, r exists because of "card", but "car" is only a word if someone stored it. In this trie they did, so the r node has a star. The a node has no star: "ca" is a prefix, not a stored word.</p>

<h3>A real problem: the autocomplete box</h3>
<p>You are building the search box of a shopping app. It has a list of 100,000 product names. As the user types, the box should show every name that starts with what they have typed so far. Type "car" and it should offer "car", "card" and "care".</p>
<p>This is <strong>autocomplete</strong>, and it is the classic real-world job of a trie. Your phone keyboard, the address bar in your browser, the contact search on your phone and the code suggestions in your editor all answer the same question, on every key press: <em>which stored words start with these letters?</em></p>

<h3>The slow way, counted in steps</h3>
<p>The first idea most people write: go through every word and ask "does it start with what was typed?"</p>
<pre><code class="language-js">function suggestSlow(words, typed) {
  const matches = [];
  for (const word of words) {
    if (word.startsWith(typed)) { // compares up to typed.length letters
      matches.push(word);
    }
  }
  return matches;
}

const products = ["cat", "car", "card", "care", "dog"];
console.log(suggestSlow(products, "car")); // ["car","card","care"]
console.log(suggestSlow(products, "x")); // []</code></pre>
<p>It is correct. Now count the work. Call the number of words N and the number of letters typed P. Every key press checks all N words, and each check compares up to P letters. That is up to <strong>N × P letter comparisons per key press</strong>.</p>
<ul>
  <li>5 words, "car" typed: at most 5 × 3 = 15 comparisons. No problem.</li>
  <li>100,000 products, and the user types a 10-letter name: about 100,000 checks on each of the 10 key presses, which is <strong>1,000,000 checks</strong>. Each check compares up to 10 letters.</li>
</ul>
<p>Most of that work is wasted. When the user has typed "car", the app still checks "dog", "apple" and every other name that cannot possibly match. It also starts from zero on every key press, even though "car" is just "ca" plus one letter.</p>

<h3>What the trie fixes</h3>
<p>Store the products in a trie once. Then, for each key press, take <strong>one step</strong> down the tree: "c", then "a", then "r". After P letters you are standing on the node for the prefix. Everything below that node starts with the prefix, and nothing else does. So you collect the words under that node and never look at "dog".</p>
<ul>
  <li><strong>Finding the prefix node:</strong> P steps. It does not matter whether you stored 5 words or 5 million.</li>
  <li><strong>Collecting the suggestions:</strong> you visit only the nodes under the prefix node. Call that number M. A real app stops after the first few suggestions, so M stays small.</li>
</ul>
<p>That is the whole trick: <strong>share the common starts of words, so that a prefix is a place you can walk to.</strong></p>
<p>Two words for the cost. <a href="#/topic/dsa-words#w-big-o">Big-O</a> describes how the work grows as the input grows. <a href="#/topic/dsa-words#w-o-n">O(n)</a> means the work grows in step with n: twice the items, twice the work. In this topic, the letters we count are:</p>
<ul>
  <li><strong>L</strong>: the number of letters in the word you insert or search.</li>
  <li><strong>P</strong>: the number of letters in a prefix.</li>
  <li><strong>N</strong>: the number of stored words.</li>
  <li><strong>M</strong>: the number of nodes below the prefix node.</li>
  <li><strong>S</strong>: the total letters of all stored words added together.</li>
</ul>
<p>So "insert is O(L)" means a 10-letter word takes about 10 steps, however full the trie is.</p>

<h3>Why a trie</h3>
<p>How the trie compares with the two other ways of storing a word list. A hash set is a JavaScript <code>Set</code>: it can answer "is this exact word in here?" in about one step after reading the word. A <a href="#/topic/dsa-words#w-sorted">sorted</a> array can be searched with <a href="#/topic/dsa-words#w-binary-search">binary search</a> (open the middle, throw away the half that can't hold the word, repeat).</p>
<table>
  <thead><tr><th>Operation</th><th>Trie</th><th>Hash set</th><th>Sorted array</th></tr></thead>
  <tbody>
    <tr><td>Insert a word</td><td>O(L)</td><td>O(L): reading the word to work out where it goes</td><td>O(L × log N) to find the spot, plus O(N) to shift later words along</td></tr>
    <tr><td>Exact lookup ("is 'card' stored?")</td><td>O(L)</td><td>O(L) on average</td><td>O(L × log N): about log₂ N comparisons, each reading up to L letters</td></tr>
    <tr><td>List the words that start with a prefix</td><td>O(P + M), plus writing out the matches</td><td>O(N × P): check every word</td><td>O(P × log N) to find the first match, plus reading out the matches, which sit next to each other</td></tr>
    <tr><td>"Does any word start with this prefix?"</td><td>O(P)</td><td>O(N × P)</td><td>O(P × log N)</td></tr>
    <tr><td>Memory, measured in Node.js 22 for 100,000 random 8-letter words</td><td>about 119 MB (about 507,000 nodes)</td><td>about 8 MB</td><td>about 6.5 MB</td></tr>
  </tbody>
</table>
<p>(log₂ N is "how many times you can halve N": about 17 for 100,000.)</p>
<p>The table says: a trie is the fastest for prefix questions, and the only one whose prefix cost does not grow with N. It is not faster for exact lookups, and in JavaScript it uses much more memory. <strong>Tries win when prefix queries are frequent and N is large.</strong> For a word list that never changes, a sorted array with binary search is also a strong, small option.</p>

<h3>Real-world tries</h3>
<ul>
  <li><strong>Autocomplete:</strong> search boxes, phone keyboards, code suggestions in an editor, address fields.</li>
  <li><strong>Spell check:</strong> find stored words that are within a few typing mistakes of what was typed (see "Edit-distance autocomplete" in Pitfalls).</li>
  <li><strong>Internet routing:</strong> a router picks where to send a packet by the <em>longest matching prefix</em> of its address, written in bits. Routers store their tables in bit tries.</li>
  <li><strong>Word games:</strong> Scrabble, Wordle and crossword solvers check thousands of letter combinations against a dictionary.</li>
  <li><strong>Word filters:</strong> spotting banned or sensitive words in chat messages.</li>
  <li><strong>Compilers:</strong> recognising keywords like <code>for</code>, <code>function</code> and <code>finally</code> while reading code.</li>
  <li><strong>Search engines:</strong> expanding a half-typed query and looking up terms.</li>
</ul>

<h3>Why interviewers love tries</h3>
<ol>
  <li>They are easy to spot from the wording: "starts with", "prefix", "dictionary words", "autocomplete".</li>
  <li>They test whether you can design a data structure: what goes in a node, and why you need an end-of-word flag.</li>
  <li>They combine with <a href="#/topic/dsa-words#w-dfs">DFS</a> and <a href="#/topic/dsa-words#w-backtracking">backtracking</a> (try a choice, explore, undo it): Word Search II is the classic combination.</li>
  <li>They are less common than arrays and hash maps, so candidates who know them stand out.</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You recognise a trie question from the wording.</li>
  <li>You write insert, search and startsWith cleanly, with the <code>isEnd</code> check.</li>
  <li>You talk about memory: a Map of children or a fixed array of 26, depending on the alphabet, and how a trie compares with a Set.</li>
  <li>You combine the trie with DFS for grid word problems.</li>
  <li>You mention compressed tries when memory matters.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>This section shows the trie working, step by step. A <strong>trace</strong> is a table of what happens at each step. In every trace below, the first column is the answer (or the running result), so you can read the outcome first and then see how it was reached.</p>

<h3>Anatomy of a Trie node</h3>
<p>A node is one thumb tab of the dictionary. It holds only two things you always need, plus two optional extras:</p>
<pre><code class="language-text">TrieNode {
  children: Map { 'a' -&gt; TrieNode, 'b' -&gt; TrieNode, ... }  // next letters
  isEnd:    true or false                                  // word ends here?

  // optional extras, added only when a problem needs them:
  word:  the whole word that ends here (saves rebuilding it)
  count: how many stored words pass through this node
}</code></pre>
<p>Notice what is <em>not</em> in a node: its own letter. The letter lives on the branch that leads to the node (the key in the parent's Map). The root has no letter at all. It is the empty start, the closed book.</p>

<h3>Trace 1: inserting words</h3>
<p>Insert "cat", then "car", then "card" into an empty trie. For each letter, ask: does the current node already have a child for this letter? If yes, step into it. If no, make one first. After the last letter, mark the node as a word end.</p>
<div class="diagram"><pre>nodes  word  letter  child there?  what happens
1      -     -       -             start: just the root
2      cat   c       no            make c, step in
3      cat   a       no            make ca, step in
4      cat   t       no            make cat, step in, mark: word end
4      car   c       yes           step into c
4      car   a       yes           step into ca
5      car   r       no            make car, step in, mark: word end
5      card  c       yes           step into c
5      card  a       yes           step into ca
5      card  r       yes           step into car
6      card  d       no            make card, step in, mark: word end

Answer: 6 nodes (the root + 5) for 11 letters inserted.
"car" cost one new node, because "ca" was already there.</pre></div>

<h3>The 3 core operations</h3>
<p>All three follow the same walk: start at the root and step down one letter at a time. They differ in what they do when a letter is missing, and what they check at the end.</p>
<table>
  <thead><tr><th>Operation</th><th>Walk</th></tr></thead>
  <tbody>
    <tr><td><code>insert(word)</code></td><td>Walk letter by letter. Create any missing node. Mark the last node as a word end.</td></tr>
    <tr><td><code>search(word)</code></td><td>Walk. If a letter is missing, return false. At the end, return true only if that node is marked as a word end.</td></tr>
    <tr><td><code>startsWith(prefix)</code></td><td>Walk. If a letter is missing, return false. Otherwise return true, whether or not a word ends there.</td></tr>
  </tbody>
</table>

<h3>Trace 2: search vs startsWith</h3>
<p>The trie now holds "cat", "car" and "card" (from Trace 1).</p>
<div class="diagram"><pre>answer  call               letters walked  stopped at   isEnd there?
true    search("car")      c a r           node car     yes
false   search("ca")       c a             node ca      no
true    startsWith("ca")   c a             node ca      not checked
false   search("cart")     c a r, no t     path breaks  -
false   startsWith("dog")  no d            path breaks  -

Each call took at most 4 steps, and it would still take at most
4 steps with a million words stored.</pre></div>

<h3>Why isEnd matters</h3>
<p>Store "apple" and nothing else. The path a, p, p exists, because "apple" passes through it. So:</p>
<ul>
  <li><code>search("apple")</code> walks to the e node and finds <code>isEnd = true</code>: true.</li>
  <li><code>search("app")</code> walks to the second p node. The walk succeeds, but <code>isEnd</code> there is false: so the answer is false. "app" was never stored.</li>
</ul>
<p>Now also store "app". The second p node gets <code>isEnd = true</code>, and <code>search("app")</code> becomes true. Nothing else changes: no new node is made. Without the flag you could not tell "a stored word" from "the start of a stored word".</p>

<h3>Two storage choices for children</h3>
<table>
  <thead><tr><th>Choice</th><th>Good</th><th>Bad</th></tr></thead>
  <tbody>
    <tr><td>Map (or a plain object)</td><td>Works with any characters: capitals, digits, emoji. A node only pays for the children it really has.</td><td>Each lookup costs a little more than reading an array slot.</td></tr>
    <tr><td>Fixed array of 26 slots for a–z</td><td>The fastest lookup: the slot number is the letter's position in the alphabet ('a' is 0, 'b' is 1, ...).</td><td>Every node pays for 26 slots, even if it has one child. Only works when you know the alphabet is small.</td></tr>
  </tbody>
</table>
<p>Count it for the five-word trie in What &amp; Why (cat, car, card, care, dog). It has 10 nodes, and 9 links between them. With arrays, that is 10 × 26 = <strong>260 slots</strong>, of which 9 hold a child. With Maps, it is <strong>9 entries</strong> in total.</p>
<p><strong>Default: a Map.</strong> Use an array only when the alphabet is small and fixed (DNA has 4 letters, lowercase English has 26) and you need the last bit of speed.</p>

<h3>Memory analysis</h3>
<p><strong>Counting nodes.</strong> A trie has one node for each <em>different</em> prefix of the stored words, plus the root. So:</p>
<ul>
  <li><strong>Worst case, no shared starts:</strong> N words of L letters each make N × L nodes. That is one node per stored letter, S in total. The <a href="#/topic/dsa-words#w-space-complexity">space</a> is O(S).</li>
  <li><strong>Best case, heavy sharing:</strong> if N words share a start of L − 1 letters and differ only in the last letter, the shared part is stored once: about L + N nodes.</li>
  <li><strong>The five words above:</strong> 3 + 3 + 4 + 4 + 3 = 17 letters, but only 9 different prefixes (c, ca, cat, car, card, care, d, do, dog). So 9 nodes + the root = 10.</li>
</ul>
<p><strong>Counting bytes.</strong> Fewer nodes does not mean less memory, because a node is much bigger than a letter. Measured in Node.js 22, with 100,000 random 8-letter words:</p>
<table>
  <thead><tr><th>How the words are stored</th><th>Nodes</th><th>Memory</th></tr></thead>
  <tbody>
    <tr><td>A <code>Set</code> of the words</td><td>-</td><td>about 8 MB</td></tr>
    <tr><td>A sorted array of the words</td><td>-</td><td>about 6.5 MB</td></tr>
    <tr><td>Trie, plain objects (the END-key style, or {children: {}, isEnd})</td><td>about 507,000</td><td>about 40 to 60 MB</td></tr>
    <tr><td>Trie, Map children</td><td>about 507,000</td><td>about 119 MB (about 230 bytes per node)</td></tr>
    <tr><td>Trie, 26-slot array children</td><td>about 507,000</td><td>about 154 MB</td></tr>
  </tbody>
</table>
<p>Random words share very little. With words that share a lot (100,000 names like "pre0", "pre1", ... "pre255r"), the Map trie needed about 100,000 nodes and 30 MB: still more than three times the Set. These are one Node.js 22 run on one machine; your numbers will differ on other engines, versions and machines. The size of the gap is the point.</p>
<p><strong>So when does a trie beat a hash set?</strong></p>
<ul>
  <li><strong>It beats it on time, for prefix questions.</strong> "Which words start with 'car'?" costs O(P + M) in a trie and O(N × P) in a Set. "Does any word start with 'xq'?" costs O(P) in a trie and O(N × P) in a Set.</li>
  <li><strong>It does not beat it for exact lookups.</strong> Both are O(L), and the Set is simpler and smaller.</li>
  <li><strong>It rarely beats it on memory in JavaScript.</strong> The saving from shared prefixes is real when you count nodes, but each JavaScript node costs hundreds of bytes. In languages with compact nodes (C, Rust) a heavily shared dictionary can be smaller than the plain list of words. Compressed tries (below) close part of the gap.</li>
</ul>

<h3>The "all words with prefix" walk</h3>
<p>This is the autocomplete operation. Walk to the prefix node, as in <code>startsWith</code>. Then visit every node below it and collect each one that has <code>isEnd</code>. Visiting "everything below" is a <a href="#/topic/dsa-words#w-dfs">DFS</a>: go as deep as possible down one branch, then back up and take the next. In code, DFS is usually written with <a href="#/topic/dsa-words#w-recursion">recursion</a>: a function that calls itself for each child.</p>
<p><strong>Trace 3:</strong> the trie holds cat, car, card, care. The user typed "car".</p>
<div class="diagram"><pre>found so far           visiting  word so far  isEnd?
[]                     (walk c, a, r to the prefix node)
[car]                  car       car          yes: add it
[car, card]            d         card         yes: add it
[car, card, care]      e         care         yes: add it

Answer: car, card, care. The cat node was never visited.
Cost: 3 steps to reach the prefix node + 3 nodes visited below it.</pre></div>
<p>The order follows the order in which the children were added. If you need alphabetical order, sort each node's letters before visiting them.</p>

<h3>The "wildcard" extension</h3>
<p>A common twist: the search word can contain <code>'.'</code>, which matches <em>any</em> single letter. "c.r" should match "car" and "cur". A plain walk can't do it, because at a dot there is no single child to step into. So at a dot, <strong>try every child</strong>, one after another, and see whether any of them leads to a match. If one branch fails, back up and try the next. That trying-and-backing-up is <a href="#/topic/dsa-words#w-backtracking">backtracking</a>, and the whole thing is a DFS.</p>
<pre><code class="language-js">function matchesPattern(root, pattern) {
  const letters = Array.from(pattern); // one entry per real character, even emoji
  return searchWithDot(root, letters, 0);
}

function searchWithDot(node, letters, i) {
  if (i === letters.length) {
    return node.isEnd; // used up the pattern: is a word stored exactly here?
  }
  const letter = letters[i];
  if (letter === ".") {
    for (const child of node.children.values()) {
      if (searchWithDot(child, letters, i + 1)) {
        return true; // one branch matched: done
      }
    }
    return false; // every branch failed
  }
  if (!node.children.has(letter)) {
    return false;
  }
  return searchWithDot(node.children.get(letter), letters, i + 1);
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false;
  }
}

function insert(root, word) {
  let node = root;
  for (const letter of word) {
    if (!node.children.has(letter)) {
      node.children.set(letter, new TrieNode());
    }
    node = node.children.get(letter);
  }
  node.isEnd = true;
}

const root = new TrieNode();
for (const word of ["cat", "car", "dog"]) {
  insert(root, word);
}
console.log(matchesPattern(root, "c.r")); // true
console.log(matchesPattern(root, "..g")); // true
console.log(matchesPattern(root, "c..t")); // false</code></pre>
<p><strong>Trace 4:</strong> pattern "..g" with cat, car and dog stored. Watch the search go down the c branch, fail, back up, and try d.</p>
<div class="diagram"><pre>result  depth  node  pattern letter  what happens
-       0      root  .               try each child; c first
-       1      c     .               try each child; only a
-       2      ca    g               ca has no child g: dead end
-       1      c     .               c has no more children: back up
-       0      root  .               next child: d
-       1      d     .               try each child; only o
-       2      do    g               follow g
true    3      dog   (end)           isEnd = yes: found "dog"</pre></div>
<p>Cost: a pattern with no dots is still O(L). Each dot can multiply the branches to try, so a pattern of all dots may visit every node at that depth. The worst case is visiting the whole trie, O(S).</p>
<p><code>Array.from(pattern)</code> makes an array of the pattern's characters. That costs O(L) extra space, the same order as the recursion itself. It is there so that an emoji (which JavaScript stores as two halves) is treated as one character, exactly as <code>for...of</code> treats it during insert.</p>

<h3>The "delete" operation</h3>
<p>To delete a word: walk to its last node and clear <code>isEnd</code>. That alone makes <code>search</code> return false. Optionally, also remove nodes that are no longer needed, to free memory. Work back up from the end and remove a node only if it has no children and no <code>isEnd</code>. Stop at the first node that is still needed. Delete is more fiddly than insert, and many problems never need it.</p>
<p><strong>Trace 5:</strong> the trie holds "car" and "card". Delete "card", then "car". (The code is in Mechanics, "Delete word from trie".)</p>
<div class="diagram"><pre>delete "card"   (after walking down c, a, r, d, work back up)
removed?  node  isEnd now  children  why
yes       card  no         0         unmarked, nothing below it
no        car   yes        0         still the end of "car": stop here
Result: car is still stored. Nodes c, ca and car stay.

delete "car"
removed?  node  isEnd now  children  why
yes       car   no         0         unmarked, nothing below it
yes       ca    no         0         not a word, nothing below it
yes       c     no         0         not a word, nothing below it
Result: the trie is empty again; only the root is left.</pre></div>

<h3>Pairing trie with DFS — Word Search II</h3>
<p>The problem: you get a grid of letters and a list of words. Find every word you can spell by moving between neighbouring cells (up, down, left, right), using each cell at most once per word.</p>
<p><strong>The slow way:</strong> for each word, search the whole grid with a DFS. With 1,000 words, you search the grid 1,000 times, and words that start the same way ("car", "card", "care") redo the same work.</p>
<p><strong>The trie way:</strong> put all the words in one trie. Run one DFS from each cell, and carry the trie node along. Step into a neighbouring cell only if its letter is a child of the current trie node. Whenever you reach a node with <code>isEnd</code>, you have found a word. One DFS hunts for every word at once, and a path no word starts with is dropped at its first letter. Cutting off a path early like this is called <a href="#/topic/dsa-words#w-pruning">pruning</a>.</p>
<p><strong>Trace 6:</strong> words car, cat, dog. The grid is a 2 × 2 square:</p>
<div class="diagram"><pre>grid:   c a        words: car, cat, dog
        t r        moves: up, down, left, right (no diagonals)

found  start  path  in the trie?  what happens
-      c      c     yes           go on: neighbours t (below), a (right)
-      c      ct    no            stop: no word starts with "ct"
-      c      ca    yes           go on: neighbour r (c is in use)
car    c      car   yes           isEnd: found "car"; try neighbour t
-      c      cart  no            stop: no word starts with "cart"
-      a      a     no            stop at once: no word starts with "a"
-      t      t     no            stop at once
-      r      r     no            stop at once

Answer: car. "cat" is not in the grid: a and t do not touch.
"dog" cost nothing at all: no cell holds d, the root's other child.</pre></div>
<p>The full code is in Mechanics ("Word Search II (grid + trie)") and Example 3.</p>

<h3>Compressed Trie / Radix Tree</h3>
<p>Long words often end in a "tail" that no other word shares. In a normal trie, every letter of that tail is its own node with a single child. A <strong>compressed trie</strong> (also called a <strong>radix tree</strong> or <strong>Patricia trie</strong>) merges each chain of single-child nodes into one node whose edge holds several letters.</p>
<div class="diagram"><pre>Words: interview, internet, internal

Normal trie: one letter per node (14 nodes below the root)
root - i - n - t - e - r - v - i - e - w*
                       |
                       +-- n - e - t*
                           |
                           +-- a - l*

Radix tree: one-child chains merged into one edge (5 nodes)
root - "inter" - "view"*
          |
          +-- "n" - "et"*
               |
               +-- "al"*</pre></div>
<p>It saves memory in big dictionaries, and it is common where long keys share starts: internet routing tables (on the bits of addresses), the Linux kernel, and database indexes (PostgreSQL offers a radix-tree index for text through its SP-GiST index type). The price is more complex code: an insert may have to split an edge in two, for example "inter" into "int" + "er" when "into" arrives.</p>

<h3>Suffix Trie / Suffix Tree</h3>
<p>A <a href="#/topic/dsa-words#w-prefix-suffix">suffix</a> is an ending of a string: "ana" is a suffix of "banana". A <strong>suffix trie</strong> is a trie of <em>all</em> the suffixes of one string: banana, anana, nana, ana, na and a. Every <a href="#/topic/dsa-words#w-substring">substring</a> (a run of side-by-side letters) of "banana" is the start of some suffix. So "is 'nan' anywhere in this text?" becomes a simple <code>startsWith("nan")</code> walk of P steps.</p>
<p>Uses: substring search, the longest repeated substring, and similar text problems. A suffix trie can be huge (up to n × (n + 1) / 2 nodes for a string of n letters, see Pitfalls). A <strong>suffix tree</strong> is its compressed form. It can be built in O(n) with Ukkonen's algorithm (for a fixed-size alphabet), but that algorithm is hard to write in an interview. In interviews, a <strong>suffix array</strong> is the usual alternative: the start positions of all suffixes, sorted alphabetically, together with an "LCP" array that stores how many letters each pair of neighbouring suffixes have in common (LCP = longest common prefix).</p>

<h3>How to recognise a trie question</h3>
<table>
  <thead><tr><th>The question says...</th><th>Think</th></tr></thead>
  <tbody>
    <tr><td>"prefix", "starts with", "begins with"</td><td>Trie, walk to the prefix node</td></tr>
    <tr><td>"autocomplete", "search suggestions", "type-ahead"</td><td>Trie, then collect the words below the prefix node</td></tr>
    <tr><td>"dictionary of words" plus many lookups</td><td>Trie, often with DFS</td></tr>
    <tr><td>"find all these words in a grid"</td><td>One trie of the words + DFS over the grid</td></tr>
    <tr><td>"'.' matches any letter"</td><td>Trie + DFS that tries every child at a dot</td></tr>
    <tr><td>"maximum XOR of two numbers"</td><td>Bit trie</td></tr>
    <tr><td>"stream of characters", "does the text so far end with a word?"</td><td>Trie of reversed words</td></tr>
    <tr><td>Only "is this exact word in the list?"</td><td>Not a trie: use a Set</td></tr>
  </tbody>
</table>
<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"A trie saves memory because words share prefixes." It saves <em>nodes</em>, not necessarily bytes. In JavaScript, every node is an object with a Map inside, so a trie is usually many times bigger than a Set of the same words. Choose a trie for prefix <em>speed</em>, and say the memory cost out loud.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Real, runnable code for every trie operation you are likely to be asked about. Each block runs on its own: paste it into a browser console or Node and it prints the values shown in its comments. Blocks that need a trie repeat the small <code>Trie</code> class at the bottom, after the function the block is about.</p>

<h3>Basic Trie implementation (JS)</h3>
<p>The node holds a Map of children and the <code>isEnd</code> flag. The trie holds the root. <code>walk</code> is a shared helper: it follows the letters and returns the node where they end, or <code>null</code> if the path breaks. <code>search</code> and <code>startsWith</code> are both one line on top of it.</p>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; the child node for that letter
    this.isEnd = false; // true if a whole stored word ends at this node
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start: no letters chosen yet
  }

  insert(word) {
    let node = this.root;
    for (const letter of word) { // for...of gives whole characters, even emoji
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode()); // first word with this prefix: make the node
      }
      node = node.children.get(letter); // step down one level
    }
    node.isEnd = true; // mark: a whole word ends here
  }

  // Follow the letters of text from the root.
  // Return the node where they end, or null if some letter is missing.
  walk(text) {
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null; // no stored word starts with text
      }
      node = node.children.get(letter);
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd; // the path exists AND a word ends there
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null; // the path exists; isEnd does not matter
  }
}

const trie = new Trie();
trie.insert("apple");
console.log(trie.search("apple")); // true
console.log(trie.search("app")); // false  (only a prefix so far)
console.log(trie.startsWith("app")); // true
trie.insert("app");
console.log(trie.search("app")); // true</code></pre>
<p><strong>Cost:</strong> each operation is O(L) time for a word of L letters. <code>insert</code> adds at most L new nodes, so the whole trie takes O(S) space for S stored letters in total. <code>search</code> and <code>startsWith</code> use O(1) extra space: a single <code>node</code> variable.</p>

<h3>Object-based variant</h3>
<p>The same trie with plain objects instead of a node class. Each node <em>is</em> its children: <code>node["c"]</code> is the child for "c". A special key marks a word end. This style is short, so people like it in interviews.</p>
<pre><code class="language-js">const END = "END"; // 3 characters long, so it can never equal a single letter

class ObjectTrie {
  constructor() {
    this.root = {}; // keys are letters; the END key marks a word end
  }

  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node[letter]) {
        node[letter] = {}; // make the child node
      }
      node = node[letter];
    }
    node[END] = true;
  }

  search(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node[letter]) {
        return false;
      }
      node = node[letter];
    }
    return node[END] === true;
  }
}

const trie = new ObjectTrie();
trie.insert("car");
trie.insert("$");
console.log(trie.search("car")); // true
console.log(trie.search("ca")); // false
console.log(trie.search("$")); // true</code></pre>
<p>The end key must be something a letter can never be. A common version uses <code>"$"</code> as the key, but then a word that contains a "$" breaks the trie (see "The sentinel character trick" in Pitfalls). A key of three or more characters is safe: <code>for...of</code> never produces anything longer than 2 code units.</p>
<p><strong>Cost:</strong> the same as the Map version, O(L) time per operation and O(S) space. Plain objects measured 2 to 3 times smaller than Maps in our test: about 40 MB for this END-key style and about 60 MB for {children: {}, isEnd} nodes, against about 119 MB for Maps (100,000 random 8-letter words, Node.js 22).</p>

<h3>Array-based for lowercase a-z</h3>
<p>When the words use only the 26 lowercase letters, each node can hold a fixed array of 26 slots. The slot number is the letter's position in the alphabet. <code>"c".charCodeAt(0)</code> is 99 and <code>"a".charCodeAt(0)</code> is 97, so "c" goes to slot 99 − 97 = 2.</p>
<pre><code class="language-js">function letterSlot(letter) {
  const slot = letter.charCodeAt(0) - 97; // 'a' is code 97, so 'a' -&gt; 0, 'z' -&gt; 25
  if (slot &lt; 0 || slot &gt; 25) {
    throw new Error("only a to z allowed, got: " + letter);
  }
  return slot;
}

class ArrayTrieNode {
  constructor() {
    this.children = new Array(26).fill(null); // one slot per letter, empty to start
    this.isEnd = false;
  }
}

class ArrayTrie {
  constructor() {
    this.root = new ArrayTrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const letter of word) {
      const slot = letterSlot(letter);
      if (node.children[slot] === null) {
        node.children[slot] = new ArrayTrieNode();
      }
      node = node.children[slot];
    }
    node.isEnd = true;
  }

  search(word) {
    let node = this.root;
    for (const letter of word) {
      const slot = letterSlot(letter);
      if (node.children[slot] === null) {
        return false;
      }
      node = node.children[slot];
    }
    return node.isEnd;
  }
}

const trie = new ArrayTrie();
trie.insert("cat");
console.log(trie.search("cat")); // true
console.log(trie.search("cab")); // false
try {
  trie.insert("Cat");
} catch (error) {
  console.log(error.message); // only a to z allowed, got: C
}</code></pre>
<p>The range check in <code>letterSlot</code> matters. Without it, "C" gives slot 67 − 97 = −30. JavaScript does not complain: <code>children[-30]</code> quietly becomes an extra property on the array, outside the 26 slots. The trie seems to work, but it is no longer the structure you think it is.</p>
<p><strong>Cost:</strong> O(L) time per operation, like the Map version, with a slightly faster step. Space is 26 slots for <em>every</em> node, used or not: O(26 × number of nodes). That is why it measured the biggest (about 154 MB for 100,000 random words).</p>

<h3>Wildcard search — '.' matches any</h3>
<p>The LeetCode problem "Add and Search Word" (211). <code>addWord</code> is a normal insert. <code>search</code> treats <code>'.'</code> as "any one letter": at a dot it tries every child, as in Trace 4 of the Mental Model.</p>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false;
  }
}

class WordDictionary {
  constructor() {
    this.root = new TrieNode();
  }

  addWord(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }

  search(word) {
    const letters = Array.from(word); // whole characters, matching how addWord split the word
    return this.searchFrom(this.root, letters, 0);
  }

  // Can letters[i], letters[i + 1], ... be matched starting at node?
  searchFrom(node, letters, i) {
    if (i === letters.length) {
      return node.isEnd; // pattern used up: is a word stored exactly here?
    }
    const letter = letters[i];
    if (letter === ".") {
      for (const child of node.children.values()) {
        if (this.searchFrom(child, letters, i + 1)) {
          return true; // this branch matched
        }
      }
      return false; // no branch matched
    }
    if (!node.children.has(letter)) {
      return false;
    }
    return this.searchFrom(node.children.get(letter), letters, i + 1);
  }
}

const dictionary = new WordDictionary();
dictionary.addWord("bad");
dictionary.addWord("dad");
dictionary.addWord("mad");
console.log(dictionary.search("pad")); // false
console.log(dictionary.search("bad")); // true
console.log(dictionary.search(".ad")); // true
console.log(dictionary.search("b..")); // true</code></pre>
<p><strong>Cost:</strong> <code>addWord</code> is O(L). <code>search</code> without dots is O(L). With dots it can branch: in the worst case (a pattern of all dots) it visits every node down to depth L, which is at most all S nodes. Extra space is O(L): the <code>letters</code> array and up to L nested calls waiting on the <a href="#/topic/dsa-words#w-call-stack">call stack</a> (the list of function calls that have not finished yet).</p>

<h3>All words with given prefix (autocomplete)</h3>
<p>The autocomplete operation from Trace 3: walk to the prefix node, then DFS below it and collect every word end.</p>
<pre><code class="language-js">function wordsWithPrefix(trie, prefix) {
  const startNode = trie.walk(prefix);
  if (startNode === null) {
    return []; // no stored word starts with prefix
  }
  const results = [];
  collectWords(startNode, prefix, results);
  return results;
}

// Add every word at or below node to results. pathSoFar spells node.
function collectWords(node, pathSoFar, results) {
  if (node.isEnd) {
    results.push(pathSoFar);
  }
  for (const [letter, child] of node.children) {
    collectWords(child, pathSoFar + letter, results);
  }
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
for (const word of ["cat", "car", "card", "care", "dog"]) {
  trie.insert(word);
}
console.log(wordsWithPrefix(trie, "car")); // ["car","card","care"]
console.log(wordsWithPrefix(trie, "d")); // ["dog"]
console.log(wordsWithPrefix(trie, "x")); // []</code></pre>
<p><strong>Cost:</strong> O(P) to reach the prefix node, plus one visit per node below it (M), plus the time to build the result strings, which is about the total letters of the matches. Extra space: the results, plus the call stack, which is as deep as the longest match. A real autocomplete stops after the first few results, which keeps M small. (Example 10 shows that version.)</p>

<h3>Longest common prefix of all words</h3>
<p>The longest start that <em>every</em> word shares: for "flower", "flow", "flight" it is "fl". Put them all in a trie, then walk down from the root while the path does not branch: exactly one child, and no word ends here.</p>
<pre><code class="language-js">function longestCommonPrefix(words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  let prefix = "";
  let node = trie.root;
  // Keep going while all words still agree: one child, and no word stops here.
  while (node.children.size === 1 &amp;&amp; !node.isEnd) {
    const [letter, child] = node.children.entries().next().value; // the only child
    prefix += letter;
    node = child;
  }
  return prefix;
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

console.log(longestCommonPrefix(["flower", "flow", "flight"])); // "fl"
console.log(longestCommonPrefix(["dog", "racecar", "car"])); // ""
console.log(longestCommonPrefix(["ab", "abc"])); // "ab"  (stops: "ab" ends here)
console.log(longestCommonPrefix([])); // ""</code></pre>
<p><strong>Cost:</strong> O(S) time and space to build the trie, then at most the length of the shortest word to walk. Without a trie, you can compare the words letter by letter in O(S) time and O(1) extra space. Use that if this is the only question. The trie pays off when you need other prefix answers from the same words.</p>

<h3>Replace words (root replacement)</h3>
<p>LeetCode 648. You get a list of word "roots" like "cat" and "rat", and a sentence. Replace each word in the sentence with the shortest root it starts with: "cattle" becomes "cat". Words with no root stay as they are.</p>
<pre><code class="language-js">function replaceWords(roots, sentence) {
  const trie = new Trie();
  for (const root of roots) {
    trie.insert(root);
  }
  const replaced = [];
  for (const word of sentence.split(" ")) {
    replaced.push(shortestRootOf(trie, word));
  }
  return replaced.join(" ");
}

// Walk the word's letters; stop at the first node that ends a root.
function shortestRootOf(trie, word) {
  let node = trie.root;
  let prefix = "";
  for (const letter of word) {
    if (!node.children.has(letter)) {
      return word; // no root starts this way: keep the word
    }
    node = node.children.get(letter);
    prefix += letter;
    if (node.isEnd) {
      return prefix; // the shortest root found: stop here
    }
  }
  return word; // ran out of letters without finishing a root
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const roots = ["cat", "bat", "rat"];
console.log(replaceWords(roots, "the cattle was rattled by the battery")); // "the cat was rat by the bat"</code></pre>
<p><strong>Cost:</strong> O(R) to build the trie, where R is the total letters of the roots. Then each sentence word costs at most its own length, so O(T) for a sentence of T letters. Space: O(R) for the trie, plus O(T) for the output.</p>

<h3>Word Search II (grid + trie)</h3>
<p>LeetCode 212, explained in Trace 6 of the Mental Model. One trie of all the words; one DFS from each cell that carries the current trie node along. A cell being used is marked <code>"#"</code> so the path can't use it twice, then put back afterwards.</p>
<pre><code class="language-js">function findWords(board, words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  const rowCount = board.length;
  const columnCount = board[0].length;
  const found = new Set(); // a Set, so a word reachable twice is reported once

  function explore(row, column, node, pathSoFar) {
    if (row &lt; 0 || column &lt; 0 || row &gt;= rowCount || column &gt;= columnCount) {
      return; // off the grid
    }
    const letter = board[row][column];
    if (letter === "#" || !node.children.has(letter)) {
      return; // cell already in this path, or no word continues with this letter
    }
    const nextNode = node.children.get(letter);
    const path = pathSoFar + letter;
    if (nextNode.isEnd) {
      found.add(path);
    }
    board[row][column] = "#"; // mark: in use on this path
    explore(row + 1, column, nextNode, path); // down
    explore(row - 1, column, nextNode, path); // up
    explore(row, column + 1, nextNode, path); // right
    explore(row, column - 1, nextNode, path); // left
    board[row][column] = letter; // un-mark, so other paths can use it
  }

  for (let row = 0; row &lt; rowCount; row++) {
    for (let column = 0; column &lt; columnCount; column++) {
      explore(row, column, trie.root, "");
    }
  }
  return [...found];
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const board = [
  ["o", "a", "a", "n"],
  ["e", "t", "a", "e"],
  ["i", "h", "k", "r"],
  ["i", "f", "l", "v"],
];
console.log(findWords(board, ["oath", "pea", "eat", "rain"])); // ["oath","eat"]</code></pre>
<p><strong>Cost:</strong> building the trie is O(S). The search starts at each of the R × C cells. From a cell, a path can go 4 ways at the first step and at most 3 after that (it can't step back), and it is never longer than the longest word, L. So the worst case is O(R × C × 4 × 3<sup>L − 1</sup>). In practice the trie cuts almost every path within a letter or two. Space: O(S) for the trie, plus O(L) for the call stack.</p>
<p>A common speed-up: when a word is found, clear its <code>isEnd</code> (so it is not found again) and remove nodes that no longer lead to any word. Then later searches skip finished branches.</p>

<h3>Counting words with prefix</h3>
<p>Add a <code>count</code> to each node: how many stored words pass through it. Insert adds 1 to every node on the word's path. Then "how many words start with 'ca'?" is just the count at the "ca" node: no DFS needed.</p>
<pre><code class="language-js">function makeCountingNode() {
  return { children: new Map(), count: 0, isEnd: false };
}

class CountingTrie {
  constructor() {
    this.root = makeCountingNode();
  }

  insert(word) {
    let node = this.root;
    node.count += 1; // the root counts every word, so the prefix "" works too
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, makeCountingNode());
      }
      node = node.children.get(letter);
      node.count += 1; // one more word passes through this node
    }
    node.isEnd = true;
  }

  countWithPrefix(prefix) {
    let node = this.root;
    for (const letter of prefix) {
      if (!node.children.has(letter)) {
        return 0; // no stored word starts this way
      }
      node = node.children.get(letter);
    }
    return node.count;
  }
}

const trie = new CountingTrie();
for (const word of ["cat", "car", "card", "dog"]) {
  trie.insert(word);
}
console.log(trie.countWithPrefix("ca")); // 3
console.log(trie.countWithPrefix("car")); // 2
console.log(trie.countWithPrefix("x")); // 0
console.log(trie.countWithPrefix("")); // 4</code></pre>
<p><strong>Cost:</strong> insert is O(L); <code>countWithPrefix</code> is O(P), however many words match. Space: one extra number per node. Inserting the same word twice counts it twice: see "Duplicate inserts" in Pitfalls.</p>

<h3>Delete word from trie</h3>
<p>The code behind Trace 5. A recursive helper walks down to the last letter, clears <code>isEnd</code>, and on the way back up tells each parent whether the child below can be removed.</p>
<pre><code class="language-js">function deleteWord(trie, word) {
  const letters = Array.from(word); // whole characters, matching how insert split the word
  removeFrom(trie.root, letters, 0);
}

// Returns true if the caller may delete this node from its parent.
function removeFrom(node, letters, i) {
  if (i === letters.length) {
    if (!node.isEnd) {
      return false; // the word was never stored: change nothing
    }
    node.isEnd = false; // the word is no longer stored
    return node.children.size === 0; // removable only if no longer word goes through it
  }
  const letter = letters[i];
  const child = node.children.get(letter);
  if (child === undefined) {
    return false; // the path breaks: the word was never stored
  }
  const childCanGo = removeFrom(child, letters, i + 1);
  if (childCanGo) {
    node.children.delete(letter);
    return !node.isEnd &amp;&amp; node.children.size === 0; // keep me if I end a word or have children
  }
  return false;
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("car");
trie.insert("card");
deleteWord(trie, "card");
console.log(trie.search("card")); // false
console.log(trie.search("car")); // true  (the shared path was kept)
deleteWord(trie, "car");
console.log(trie.root.children.size); // 0  (every node was removed)</code></pre>
<p><strong>Cost:</strong> O(L) time. Space O(L): the <code>letters</code> array and L nested calls. The recursion is fine for normal words. For very long strings, see the loop version in Pitfalls ("Very long strings").</p>

<h3>Memory-efficient: ternary search tree</h3>
<p>A different shape that saves memory. Instead of a Map of children, each node holds <strong>one letter and three links</strong>:</p>
<ul>
  <li><strong>left:</strong> words whose letter at this position comes earlier in the alphabet;</li>
  <li><strong>middle:</strong> words that have this letter here, so go on to the next letter;</li>
  <li><strong>right:</strong> words whose letter here comes later.</li>
</ul>
<div class="diagram"><pre>Words inserted in this order: cat, cup, bat
(the shape depends on the order)  (| = middle link: next letter)

        c
      / |
     b  a ----- u          left of c: b.  right of a: u (a &lt; u)
     |  |       |
     a  t*      p*
     |
     t*</pre></div>
<p>A node no longer pays for a Map, so it uses less memory per node. The price is speed: at each position you may step left or right a few times before going down the middle, like a small <a href="#/topic/dsa-words#w-bst">binary search tree</a> per letter. Lookup is about O(L + log N) steps when the tree is balanced. Some search engines and spell checkers use it.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea, a short trace, code you can paste into a console, and its cost in words.</p>

<h3 id="ex-1">Example 1: Implement Trie (LeetCode 208)</h3>
<p><strong>The problem:</strong> Build a class with three methods: <code>insert(word)</code>, <code>search(word)</code> (is this exact word stored?) and <code>startsWith(prefix)</code> (does any stored word start with this?). This is the standard trie warm-up.</p>
<p><strong>The idea:</strong> Nodes with a Map of children and an <code>isEnd</code> flag. All three methods walk letter by letter. Only <code>search</code> checks the flag at the end.</p>
<div class="diagram"><pre>answer  call                what the walk finds
-       insert("apple")     makes a, ap, app, appl, apple; marks apple
true    search("apple")     reaches apple, isEnd = yes
false   search("app")       reaches app, isEnd = no
true    startsWith("app")   reaches app (isEnd not checked)
-       insert("app")       makes nothing new; marks app
true    search("app")       reaches app, isEnd = yes now</pre></div>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end here?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
  }

  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode()); // make the missing node
      }
      node = node.children.get(letter);
    }
    node.isEnd = true; // mark the word end
  }

  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd; // path exists AND a word ends here
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null; // path exists is enough
  }
}

const trie = new Trie();
trie.insert("apple");
console.log(trie.search("apple")); // true
console.log(trie.search("app")); // false
console.log(trie.startsWith("app")); // true
trie.insert("app");
console.log(trie.search("app")); // true</code></pre>
<p><strong>Cost:</strong> every method is O(L) time for a word of L letters, whatever the number of words stored. Space: the trie holds at most one node per inserted letter, O(S) in total. Each call uses O(1) extra space.</p>

<h3 id="ex-2">Example 2: Add and Search Word — wildcard support</h3>
<p><strong>The problem:</strong> LeetCode 211. Like Example 1, but <code>search</code> may contain <code>'.'</code>, which matches any one letter. <code>search(".ad")</code> is true if "bad", "dad" or any other "?ad" word was added.</p>
<p><strong>The idea:</strong> A normal letter is a normal step. At a dot, try every child in turn; return true as soon as one branch matches, and false only after all of them fail.</p>
<div class="diagram"><pre>words: bad, dad, mad        search(".ad")

result  depth  node  letter  what happens
-       0      root  .       try each child; b first
-       1      b     a       follow a
-       2      ba    d       follow d
true    3      bad   (end)   isEnd = yes: match, stop trying

search("b..") goes b, then a (the only child), then d: true.
search("pad"): the root has no child p: false at once.</pre></div>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false;
  }
}

class WordDictionary {
  constructor() {
    this.root = new TrieNode();
  }

  addWord(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }

  search(word) {
    const letters = Array.from(word); // whole characters, matching addWord's for...of
    return this.searchFrom(this.root, letters, 0);
  }

  searchFrom(node, letters, i) {
    if (i === letters.length) {
      return node.isEnd; // pattern used up: is a word stored exactly here?
    }
    const letter = letters[i];
    if (letter === ".") {
      for (const child of node.children.values()) {
        if (this.searchFrom(child, letters, i + 1)) {
          return true; // one branch matched
        }
      }
      return false; // every branch failed
    }
    if (!node.children.has(letter)) {
      return false;
    }
    return this.searchFrom(node.children.get(letter), letters, i + 1);
  }
}

const dictionary = new WordDictionary();
dictionary.addWord("bad");
dictionary.addWord("dad");
dictionary.addWord("mad");
console.log(dictionary.search("pad")); // false
console.log(dictionary.search("bad")); // true
console.log(dictionary.search(".ad")); // true
console.log(dictionary.search("b..")); // true</code></pre>
<p><strong>Cost:</strong> <code>addWord</code> is O(L). <code>search</code> is O(L) without dots. Each dot can multiply the branches, so the worst case (all dots) visits every node down to depth L: at most all S nodes. Extra space: O(L) for the <code>letters</code> array and the call stack.</p>

<h3 id="ex-3">Example 3: Word Search II</h3>
<p><strong>The problem:</strong> LeetCode 212. Given a grid of letters and a list of words, return every word that can be spelled by moving up, down, left or right, without using a cell twice in one word.</p>
<p><strong>The idea:</strong> Build one trie of all the words. From every cell, run a DFS that carries the current trie node. Step into a cell only if its letter is a child of that node. A node with <code>isEnd</code> means a word was found. Mark cells in use with <code>"#"</code> and restore them afterwards (backtracking).</p>
<div class="diagram"><pre>o a a n      words: oath, pea, eat, rain
e t a e
i h k r
i f l v

found  start  path  last cell  what happens
-      (0,0)  o     (0,0)      the root has child o: go on
-      (0,0)  oa    (0,1)      o has child a: go on
-      (0,0)  oat   (1,1)      a has child t: go on
oath   (0,0)  oath  (2,1)      isEnd: found "oath"
eat    (1,3)  eat   (1,1)      e(1,3), a(1,2), t(1,1): found "eat"</pre></div>
<p>Cells are written (row, column), counting from 0. "pea" is never found: the grid has no p, so the root's p branch is never used. "rain" is not found either: the only r, at (2,3), has no a next to it.</p>
<pre><code class="language-js">function findWords(board, words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  const rowCount = board.length;
  const columnCount = board[0].length;
  const found = new Set(); // each word reported once

  function explore(row, column, node, pathSoFar) {
    if (row &lt; 0 || column &lt; 0 || row &gt;= rowCount || column &gt;= columnCount) {
      return; // off the grid
    }
    const letter = board[row][column];
    if (letter === "#" || !node.children.has(letter)) {
      return; // cell in use, or no word continues with this letter
    }
    const nextNode = node.children.get(letter);
    const path = pathSoFar + letter;
    if (nextNode.isEnd) {
      found.add(path);
    }
    board[row][column] = "#"; // in use on this path
    explore(row + 1, column, nextNode, path);
    explore(row - 1, column, nextNode, path);
    explore(row, column + 1, nextNode, path);
    explore(row, column - 1, nextNode, path);
    board[row][column] = letter; // free it again
  }

  for (let row = 0; row &lt; rowCount; row++) {
    for (let column = 0; column &lt; columnCount; column++) {
      explore(row, column, trie.root, "");
    }
  }
  return [...found];
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const board = [
  ["o", "a", "a", "n"],
  ["e", "t", "a", "e"],
  ["i", "h", "k", "r"],
  ["i", "f", "l", "v"],
];
console.log(findWords(board, ["oath", "pea", "eat", "rain"])); // ["oath","eat"]</code></pre>
<p><strong>Cost:</strong> building the trie is O(S). The worst case for the search is O(R × C × 4 × 3<sup>L − 1</sup>) for an R × C grid and longest word L: every cell can start a path, the first step has 4 directions and later steps 3. The trie cuts most paths after a letter or two. Space: O(S) for the trie, O(L) for the call stack, plus the found words.</p>

<h3 id="ex-4">Example 4: Longest word in dictionary (LeetCode 720)</h3>
<p><strong>The problem:</strong> Find the longest word that can be built <em>one letter at a time</em>, where every step is itself a word in the list. "world" counts if "w", "wo", "wor" and "worl" are all in the list. If two words tie, return the one that comes first in <a href="#/topic/dsa-words#w-lexicographic">lexicographic</a> (dictionary) order.</p>
<p><strong>The idea:</strong> Put all words in a trie. DFS from the root, but only step into children whose <code>isEnd</code> is true: a child that is not a word breaks the chain, so nothing below it can count.</p>
<div class="diagram"><pre>words: a, banana, app, appl, ap, apply, apple

best    visit  isEnd?  what happens
a       a      yes     longer than "": new best
ap      ap     yes     longer: new best
app     app    yes     longer: new best
appl    appl   yes     longer: new best
apply   apply  yes     longer: new best
apple   apple  yes     same length, earlier alphabetically: new best
apple   b      no      "b" is not a word: skip the whole banana branch

Answer: apple</pre></div>
<pre><code class="language-js">function longestWord(words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  let best = "";

  function explore(node, pathSoFar) {
    for (const [letter, child] of node.children) {
      if (!child.isEnd) {
        continue; // this step is not a word, so the chain breaks here
      }
      const candidate = pathSoFar + letter;
      const isLonger = candidate.length &gt; best.length;
      const isTieButEarlier = candidate.length === best.length &amp;&amp; candidate &lt; best;
      if (isLonger || isTieButEarlier) {
        best = candidate;
      }
      explore(child, candidate);
    }
  }

  explore(trie.root, "");
  return best;
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

console.log(longestWord(["w", "wo", "wor", "worl", "world"])); // "world"
console.log(longestWord(["a", "banana", "app", "appl", "ap", "apply", "apple"])); // "apple"</code></pre>
<p><strong>Cost:</strong> O(S) time to build the trie and at most one visit per node in the DFS (plus building the candidate strings). Space: O(S) for the trie, O(L) for the call stack.</p>

<h3 id="ex-5">Example 5: Maximum XOR pair (bit trie)</h3>
<p><strong>The problem:</strong> LeetCode 421. Given a list of non-negative whole numbers, find the biggest value of <code>a XOR b</code> for any two of them.</p>
<p><strong>What XOR is:</strong> write both numbers in binary (base 2: each digit, called a <a href="#/topic/dsa-words#w-bit">bit</a>, is 0 or 1). <a href="#/topic/dsa-words#w-xor">XOR</a> compares them digit by digit and writes 1 where the digits <em>differ</em>, 0 where they match. 5 is 00101 and 25 is 11001 (16 + 8 + 1), so 5 XOR 25 = 11100, which is 16 + 8 + 4 = 28.</p>
<p><strong>The idea:</strong> A high binary digit is worth more than all the lower ones together (16 is more than 8 + 4 + 2 + 1). So to make the XOR big, win the highest digit first. Store every number in a <strong>bit trie</strong>: a trie whose "letters" are the number's bits, from the highest bit down, so each node has at most two children, 0 and 1. For each number, walk the trie and at each digit <em>prefer the opposite bit</em>, because opposite bits give a 1 in the XOR. If the opposite branch doesn't exist, take the same bit (that digit of the XOR is 0). This step-by-step "take the best choice now" is a <a href="#/topic/dsa-words#w-greedy">greedy</a> strategy, and here it is safe because a higher digit always outweighs all lower ones.</p>
<div class="diagram"><pre>numbers: 3, 10, 5, 25, 2, 8     best partner for 5, shown on 5 bits
binary:  3 = 00011   10 = 01010   5 = 00101
        25 = 11001    2 = 00010   8 = 01000
(every number here is below 32, so the higher bits 30 to 5 are all 0
 and the walk just follows the 0 branch there)

XOR so far  bit  5 has  want  branch there?  numbers still possible
1           4    0      1     yes            25
11          3    0      1     yes            25
111         2    1      0     yes            25
1110        1    0      1     no: take 0     25
11100       0    1      0     no: take 1     25

Answer for 5: 11100 = 28. Doing this for every number, 28 is the best.</pre></div>
<p>Getting a bit without bit operators: the digit at place p is <code>Math.floor(number / 2 ** p) % 2</code>. (Divide by 2<sup>p</sup> and drop the fraction to shift that digit to the end; <code>% 2</code> reads it.) Interview code often writes the same thing as <code>(number &gt;&gt; p) &amp; 1</code>; the <a href="#/topic/dsa-bit">Bit Manipulation</a> topic explains those operators.</p>
<pre><code class="language-js">function findMaximumXOR(numbers) {
  const trie = new BitTrie();
  for (const number of numbers) {
    trie.insert(number);
  }
  let best = 0; // also the answer for an empty or one-number list
  for (const number of numbers) {
    const candidate = trie.bestXorWith(number);
    if (candidate &gt; best) {
      best = candidate;
    }
  }
  return best;
}

const HIGHEST_BIT = 30; // numbers up to 2^31 - 1 use bit places 30 down to 0

function bitAt(number, place) {
  return Math.floor(number / 2 ** place) % 2; // 0 or 1: the binary digit at this place
}

class BitTrie {
  constructor() {
    this.root = { children: [null, null] }; // children[0] = bit 0, children[1] = bit 1
  }

  insert(number) {
    let node = this.root;
    for (let place = HIGHEST_BIT; place &gt;= 0; place--) {
      const bit = bitAt(number, place);
      if (node.children[bit] === null) {
        node.children[bit] = { children: [null, null] };
      }
      node = node.children[bit];
    }
  }

  bestXorWith(number) {
    let node = this.root;
    let xorValue = 0;
    for (let place = HIGHEST_BIT; place &gt;= 0; place--) {
      const bit = bitAt(number, place);
      const wanted = 1 - bit; // the opposite bit makes this XOR digit 1
      if (node.children[wanted] !== null) {
        xorValue += 2 ** place; // this digit of the XOR is 1
        node = node.children[wanted];
      } else {
        node = node.children[bit]; // no opposite: this digit of the XOR is 0
      }
    }
    return xorValue;
  }
}

console.log(findMaximumXOR([3, 10, 5, 25, 2, 8])); // 28
console.log(findMaximumXOR([14, 70, 53, 83, 49, 91, 36, 80, 92, 51, 66, 70])); // 127
console.log(findMaximumXOR([7])); // 0</code></pre>
<p>The loop at the end finds the biggest candidate without <code>Math.max(...list)</code>. Spreading a very long list into one call fails: with 200,000 numbers (LeetCode's limit) it throws "Maximum call stack size exceeded" in Node.</p>
<p><strong>Cost:</strong> each insert and each walk is 31 steps, so time is O(31 × n) = O(n) for n numbers. Space: up to 31 nodes per number, O(31 × n) = O(n). This code supports non-negative numbers below 2<sup>31</sup>, which is what the problem allows. Negative numbers would need their sign bit handled.</p>

<h3 id="ex-6">Example 6: Stream-of-characters (LeetCode 1032)</h3>
<p><strong>The problem:</strong> Letters arrive one at a time. After each letter, answer: does the text received so far <em>end with</em> one of the given words? With words "cd", "f" and "kl", after the stream a, b, c, d the answer is true (it ends in "cd").</p>
<p><strong>The idea:</strong> A normal trie answers "does a word <em>start</em> here?". We need "does a word <em>end</em> here?". So insert every word <strong>backwards</strong> ("cd" is stored as d, c), and after each new letter, read the recent letters backwards, newest first. If that walk reaches a word end, some word ends at the newest letter.</p>
<p>Only the last few letters can matter: no word is longer than the longest word. So we keep only that many recent letters.</p>
<div class="diagram"><pre>words: cd, f, kl   stored reversed: dc, f, lk   longest word: 2 letters

answer  new letter  recent letters  walk backwards
false   a           a               a: no reversed word starts with a
false   b           a b             b: none
false   c           b c             c: none
true    d           c d             d, then c: "dc" ends a word (cd)
false   e           d e             e: none
true    f           e f             f: a word end at once (f)
false   g .. k      ...             none
true    l           k l             l, then k: "lk" ends a word (kl)</pre></div>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false;
  }
}

class StreamChecker {
  constructor(words) {
    this.root = new TrieNode();
    this.longestWordLength = 0;
    for (const word of words) {
      const letters = Array.from(word);
      if (letters.length &gt; this.longestWordLength) {
        this.longestWordLength = letters.length;
      }
      let node = this.root;
      for (let i = letters.length - 1; i &gt;= 0; i--) { // insert the word backwards
        const letter = letters[i];
        if (!node.children.has(letter)) {
          node.children.set(letter, new TrieNode());
        }
        node = node.children.get(letter);
      }
      node.isEnd = true;
    }
    this.recent = []; // the newest letters of the stream, newest last
  }

  query(letter) {
    this.recent.push(letter);
    if (this.recent.length &gt; this.longestWordLength) {
      this.recent.shift(); // older letters can never be part of a match
    }
    let node = this.root;
    for (let i = this.recent.length - 1; i &gt;= 0; i--) { // newest letter first
      const current = this.recent[i];
      if (!node.children.has(current)) {
        return false; // no word ends with these letters
      }
      node = node.children.get(current);
      if (node.isEnd) {
        return true; // a whole (reversed) word matched
      }
    }
    return false;
  }
}

const checker = new StreamChecker(["cd", "f", "kl"]);
const answers = [];
for (const letter of "abcdefghijkl") {
  answers.push(checker.query(letter));
}
console.log(answers.join(" ")); // "false false false true false true false false false false false true"</code></pre>
<p><strong>Cost:</strong> building is O(S). Each query walks at most W letters, where W is the length of the longest word: O(W) time. Space: O(S) for the trie, plus O(W) for the recent letters. (Keeping the whole stream instead would grow by one letter per query forever, while only the last W letters can ever be read.)</p>

<h3 id="ex-7">Example 7: Map sum pairs (LeetCode 677)</h3>
<p><strong>The problem:</strong> Store key–value pairs like ("apple", 3). <code>sum(prefix)</code> returns the total of the values of all keys that start with the prefix. Inserting an existing key replaces its old value.</p>
<p><strong>The idea:</strong> Each node keeps the running total of every key that passes through it. When a key is inserted, add its value to every node on its path. When a key is replaced, add only the <em>difference</em> (new value − old value), which takes the old value back out. A plain Map remembers each key's current value, to work out the difference.</p>
<div class="diagram"><pre>sum("ap")  action              difference  totals on the path
3          insert apple = 3    +3          a 3, ap 3, app 3, appl 3, apple 3
5          insert app = 2      +2          a 5, ap 5, app 5
7          insert apple = 5    5 - 3 = +2  a 7, ap 7, app 7, appl 5, apple 5</pre></div>
<pre><code class="language-js">function makeSumNode() {
  return { children: new Map(), total: 0 };
}

class MapSum {
  constructor() {
    this.root = makeSumNode();
    this.values = new Map(); // key -&gt; its current value
  }

  insert(key, value) {
    let oldValue = 0;
    if (this.values.has(key)) {
      oldValue = this.values.get(key);
    }
    const difference = value - oldValue; // replacing a key only adds the change
    this.values.set(key, value);
    let node = this.root;
    for (const letter of key) {
      if (!node.children.has(letter)) {
        node.children.set(letter, makeSumNode());
      }
      node = node.children.get(letter);
      node.total += difference;
    }
  }

  sum(prefix) {
    let node = this.root;
    for (const letter of prefix) {
      if (!node.children.has(letter)) {
        return 0; // no key starts this way
      }
      node = node.children.get(letter);
    }
    return node.total;
  }
}

const mapSum = new MapSum();
mapSum.insert("apple", 3);
console.log(mapSum.sum("ap")); // 3
mapSum.insert("app", 2);
console.log(mapSum.sum("ap")); // 5
mapSum.insert("apple", 5);
console.log(mapSum.sum("ap")); // 7</code></pre>
<p><strong>Cost:</strong> <code>insert</code> is O(K) for a key of K letters; <code>sum</code> is O(P). Space: O(S) nodes for the trie plus the Map of keys, which holds each key once.</p>

<h3 id="ex-8">Example 8: Concatenated words</h3>
<p><strong>The problem:</strong> LeetCode 472. From a list of words, return those made entirely of two or more <em>shorter</em> words from the same list. "catsdogcats" = "cats" + "dog" + "cats".</p>
<p><strong>The idea:</strong> Put all words in a trie. For each word, walk the trie from the first letter. Every time you pass a word end, you could cut there: try to split the <em>rest</em> of the word the same way. If any cut leads to the end of the word, it is concatenated. One rule: the whole word on its own does not count, since it must be two or more pieces.</p>
<p>The same leftover piece can be reached by many different cuts. So remember every start position that already failed (a Set called <code>failedStarts</code>) and never try it twice. Remembering answers like this is called <a href="#/topic/dsa-words#w-memoization">memoization</a>.</p>
<div class="diagram"><pre>words: cat, cats, catsdogcats, dog, dogcatsdog, hippopotamuses, rat,
       ratcatdogcat
checking "catsdogcats"   (start = the letter number where a piece begins)

result  start  piece  rest         what happens
-       0      cat    sdogcats     cut after "cat": no word starts with s,
                                   so start 3 fails (remembered)
-       0      cats   dogcats      cut after "cats": go on
-       4      dog    cats         cut after "dog": go on
-       7      cat    s            start 10 fails: no word starts with s
true    7      cats   (nothing)    reached the end: concatenated</pre></div>
<pre><code class="language-js">function findAllConcatenatedWords(words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  const result = [];
  for (const word of words) {
    if (isConcatenated(trie, word)) {
      result.push(word);
    }
  }
  return result;
}

// LeetCode words are lowercase a-z, so reading word[i] by index is safe here.
function isConcatenated(trie, word) {
  if (word.length === 0) {
    return false; // "" is not made of two words
  }
  const failedStarts = new Set(); // start positions already known to lead nowhere

  function canSplitFrom(start) {
    if (start === word.length) {
      return true; // every letter is covered by pieces
    }
    if (failedStarts.has(start)) {
      return false; // tried this before: it failed
    }
    let node = trie.root;
    for (let i = start; i &lt; word.length; i++) {
      const letter = word[i];
      if (!node.children.has(letter)) {
        break; // no stored word continues this way
      }
      node = node.children.get(letter);
      const pieceEnd = i + 1;
      const isWholeWord = start === 0 &amp;&amp; pieceEnd === word.length; // the word itself
      if (node.isEnd &amp;&amp; !isWholeWord &amp;&amp; canSplitFrom(pieceEnd)) {
        return true;
      }
    }
    failedStarts.add(start);
    return false;
  }

  return canSplitFrom(0);
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const words = ["cat", "cats", "catsdogcats", "dog", "dogcatsdog", "hippopotamuses", "rat", "ratcatdogcat"];
console.log(findAllConcatenatedWords(words)); // ["catsdogcats","dogcatsdog","ratcatdogcat"]
console.log(findAllConcatenatedWords(["a", "aa", "aaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaab"])); // ["aa","aaa"]</code></pre>
<p>Why <code>failedStarts</code> matters: with the words a, aa, aaa, aaaa, aaaaa, aaaaaa, the word made of 30 a's and then a b (which can never be split, because of the b) needs about 880 million calls without it, in our test. With it, each of the 31 start positions is worked out only once, and the whole check took 166 calls.</p>
<p><strong>Cost:</strong> for a word of L letters, each of its L start positions is explored at most once, and each exploration walks at most L letters: O(L²) per word, O(S) to build the trie. Space: O(S) for the trie, plus O(L) per word for <code>failedStarts</code> and the call stack.</p>

<h3 id="ex-9">Example 9: Autocomplete system</h3>
<p><strong>The problem:</strong> LeetCode 642, the search box from What &amp; Why. You start with past sentences and how many times each was typed. Then the user types one character at a time. After each character, return the top 3 past sentences that start with what was typed: the most-typed first, and ties in character-code order (a space comes before letters). The character <code>'#'</code> means "the user pressed enter": save the typed sentence (one more use of it) and start again.</p>
<p><strong>The idea:</strong> A trie of sentences. Each node keeps a Map from every sentence that passes through it to how many times it was typed. After each character, walk to the node for the text so far, and sort its sentences.</p>
<div class="diagram"><pre>past: "i love you" 5, "island" 3, "iroman" 2, "i love leetcode" 2

top 3                                         typed so far
["i love you","island","i love leetcode"]     "i"
["i love you","i love leetcode"]              "i "
[]                                            "i a"
[]   (saves "i a" with a count of 1)          "i a#"

"i love leetcode" and "iroman" both have 2; " " comes before "r",
so "i love leetcode" wins the third place.</pre></div>
<pre><code class="language-js">function makeSentenceNode() {
  return { children: new Map(), counts: new Map() }; // counts: sentence -&gt; times typed
}

// Most-typed first; ties in plain character-code order.
function compareSuggestions(first, second) {
  if (first.count !== second.count) {
    return second.count - first.count;
  }
  if (first.sentence &lt; second.sentence) {
    return -1;
  }
  if (first.sentence &gt; second.sentence) {
    return 1;
  }
  return 0;
}

class AutocompleteSystem {
  constructor(sentences, times) {
    this.root = makeSentenceNode();
    for (let i = 0; i &lt; sentences.length; i++) {
      this.addSentence(sentences[i], times[i]);
    }
    this.typed = ""; // what the user has typed since the last '#'
  }

  addSentence(sentence, howMany) {
    let node = this.root;
    for (const character of sentence) {
      if (!node.children.has(character)) {
        node.children.set(character, makeSentenceNode());
      }
      node = node.children.get(character);
      let previous = 0;
      if (node.counts.has(sentence)) {
        previous = node.counts.get(sentence);
      }
      node.counts.set(sentence, previous + howMany);
    }
  }

  input(character) {
    if (character === "#") {
      this.addSentence(this.typed, 1); // the finished sentence was used once more
      this.typed = "";
      return [];
    }
    this.typed += character;
    let node = this.root;
    for (const typedCharacter of this.typed) {
      if (!node.children.has(typedCharacter)) {
        return []; // no past sentence starts this way
      }
      node = node.children.get(typedCharacter);
    }
    const options = [];
    for (const [sentence, count] of node.counts) {
      options.push({ sentence: sentence, count: count });
    }
    options.sort(compareSuggestions);
    const topThree = [];
    for (const option of options.slice(0, 3)) {
      topThree.push(option.sentence);
    }
    return topThree;
  }
}

const system = new AutocompleteSystem(["i love you", "island", "iroman", "i love leetcode"], [5, 3, 2, 2]);
console.log(system.input("i")); // ["i love you","island","i love leetcode"]
console.log(system.input(" ")); // ["i love you","i love leetcode"]
console.log(system.input("a")); // []
console.log(system.input("#")); // []
console.log(system.input("i")); // ["i love you","island","i love leetcode"]</code></pre>
<p>The tie order uses plain <code>&lt;</code> and <code>&gt;</code> on strings, which compare character codes, as the problem asks. <code>localeCompare</code> follows language rules instead: for example it puts "alice" before "Bob", while character codes put "Bob" first (capital letters have smaller codes).</p>
<p><strong>Cost:</strong> building adds each sentence of length L to L nodes: O(S) time, and O(S) Map entries in total (each entry points to the same string, it is not a copy). Each typed character costs O(T) to walk (T = characters typed so far) plus O(m log m) to sort the m sentences under that node. Real systems keep only the current top few at each node, which makes typing faster but inserting slower.</p>

<h3 id="ex-10">Example 10: Search suggestions system</h3>
<p><strong>The problem:</strong> LeetCode 1268. Given product names and a search word, after each typed letter return up to 3 product names that start with the letters typed so far, in alphabetical order.</p>
<p><strong>The idea:</strong> Put the products in a trie. After each letter, walk to the prefix node and do a DFS that visits children in alphabetical order. Stop as soon as 3 names are found. A node's own word comes before the words below it ("mouse" before "mousepad"), so the DFS naturally produces alphabetical order.</p>
<div class="diagram"><pre>products: mobile, mouse, moneypot, monitor, mousepad
search word: mouse

suggestions                         typed
[mobile, moneypot, monitor]         m
[mobile, moneypot, monitor]         mo
[mouse, mousepad]                   mou
[mouse, mousepad]                   mous
[mouse, mousepad]                   mouse</pre></div>
<pre><code class="language-js">function suggestedProducts(products, searchWord) {
  const trie = new Trie();
  for (const product of products) {
    trie.insert(product);
  }
  const result = [];
  let prefix = "";
  for (const letter of searchWord) {
    prefix += letter;
    const node = trie.walk(prefix);
    const matches = [];
    if (node !== null) {
      collectFirstThree(node, prefix, matches);
    }
    result.push(matches);
  }
  return result;
}

// DFS in alphabetical order; stop once 3 words are collected.
function collectFirstThree(node, pathSoFar, matches) {
  if (matches.length === 3) {
    return;
  }
  if (node.isEnd) {
    matches.push(pathSoFar);
  }
  const letters = [...node.children.keys()].sort(); // alphabetical order
  for (const letter of letters) {
    if (matches.length === 3) {
      return;
    }
    collectFirstThree(node.children.get(letter), pathSoFar + letter, matches);
  }
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const products = ["mobile", "mouse", "moneypot", "monitor", "mousepad"];
console.log(JSON.stringify(suggestedProducts(products, "mouse")));
// [["mobile","moneypot","monitor"],["mobile","moneypot","monitor"],["mouse","mousepad"],["mouse","mousepad"],["mouse","mousepad"]]
console.log(products[0]); // "mobile"  (the caller's list is untouched)</code></pre>
<p>This version does not sort the product list first. The DFS already visits letters in alphabetical order, so sorting the list would only cost O(N log N) extra time and reorder the caller's array.</p>
<p><strong>Cost:</strong> building is O(S). For each of the P letters typed: O(P) to walk and a short DFS that stops after 3 words, though it may pass through some nodes with no word end on the way. Sorting a node's children costs at most 26 log 26 for lowercase letters. Space: O(S) for the trie. A strong alternative without a trie: sort the products once, then for each prefix use binary search to find the first match and read the next 3. That is O(N log N) to sort and much less memory.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, huge, odd characters, and so on. Each item below says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Empty strings</h3>
<p><strong>What goes wrong:</strong> Inserting <code>""</code> runs the loop zero times, so it marks the <em>root</em> as a word end. Then <code>search("")</code> is true. And <code>startsWith("")</code> is always true, because every word starts with nothing. Some code never thinks about this.</p>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
console.log(trie.search("")); // false  (nothing inserted yet)
console.log(trie.startsWith("")); // true  (the empty path always exists)
trie.insert("");
console.log(trie.search("")); // true  (the root is now marked)</code></pre>
<p><strong>Fix:</strong> Decide what "" should mean in your problem, and ask in the interview. Many solutions skip empty words on insert (<code>if (word.length === 0) return;</code>).</p>

<h3>Duplicate inserts</h3>
<p><strong>What goes wrong:</strong> Inserting the same word twice causes no error: the second insert walks existing nodes and sets <code>isEnd</code> to true again. That is harmless for a plain trie. But in a counting trie (each node counts the words passing through it) the word is counted twice.</p>
<pre><code class="language-js">function makeCountingNode() {
  return { children: new Map(), count: 0, isEnd: false };
}

function insertCounting(root, word, skipDuplicates) {
  if (skipDuplicates &amp;&amp; isStored(root, word)) {
    return; // already stored once: don't count it again
  }
  let node = root;
  for (const letter of word) {
    if (!node.children.has(letter)) {
      node.children.set(letter, makeCountingNode());
    }
    node = node.children.get(letter);
    node.count += 1;
  }
  node.isEnd = true;
}

function isStored(root, word) {
  let node = root;
  for (const letter of word) {
    if (!node.children.has(letter)) {
      return false;
    }
    node = node.children.get(letter);
  }
  return node.isEnd;
}

const counted = makeCountingNode();
insertCounting(counted, "cat", false);
insertCounting(counted, "cat", false);
console.log(counted.children.get("c").count); // 2  (one word, counted twice)

const unique = makeCountingNode();
insertCounting(unique, "cat", true);
insertCounting(unique, "cat", true);
console.log(unique.children.get("c").count); // 1</code></pre>
<p><strong>Fix:</strong> Decide whether the count means "how many inserts" or "how many different words". For different words, check whether the word is already stored before counting (an extra O(L) walk). Either way, delete must subtract exactly what insert added.</p>

<h3>Memory blow-up with sparse alphabet</h3>
<p><strong>What goes wrong:</strong> "Sparse" means most of the possible children are missing. With a 26-slot array in every node, almost all slots are <code>null</code>, but every node still pays for all 26. With a larger alphabet it is much worse: a slot array for all 65,536 basic Unicode code units would be absurd.</p>
<p><strong>Tiny example:</strong> The five-word trie in What &amp; Why has 10 nodes and 9 links. Arrays: 260 slots for 9 links. Maps: 9 entries.</p>
<p><strong>Fix:</strong> Use a Map (or a plain object) for children unless the alphabet is small and fixed and you need the fastest lookup.</p>

<h3>Unicode / multi-byte characters</h3>
<p><strong>What goes wrong:</strong> JavaScript stores a string as 16-bit pieces called <em>code units</em>. Most characters are one code unit, but an emoji such as 😀 is <strong>two</strong>. Reading by index (<code>word[i]</code>, <code>word.length</code>) works in code units, so it splits the emoji into two meaningless halves. <code>for...of</code>, <code>[...word]</code> and <code>Array.from(word)</code> work in whole characters (code points), so they keep it whole.</p>
<p>The danger is mixing the two. If insert uses <code>for...of</code> but search uses <code>word[i]</code>, a stored emoji word can never be found.</p>
<pre><code class="language-js">const word = "hi😀";
console.log(word.length); // 4  (the emoji counts as 2 code units)

const byIndex = [];
for (let i = 0; i &lt; word.length; i++) {
  byIndex.push(word[i]); // the emoji arrives as two separate halves
}
console.log(byIndex.length); // 4

const byCharacter = [];
for (const character of word) {
  byCharacter.push(character); // the emoji arrives whole
}
console.log(byCharacter.length); // 3
console.log(Array.from(word).length); // 3</code></pre>
<p>One step further: some things a person sees as one character are several code points, such as 👍🏽 (thumbs up + skin tone) or a flag. If those must stay together, split the text with <code>Intl.Segmenter</code>, which groups code points the way a reader sees them.</p>
<p><strong>Fix:</strong> Pick one way of splitting text and use it in <em>every</em> operation. This page uses <code>for...of</code> to walk, and <code>Array.from(word)</code> wherever a function needs to look at letter number i (wildcard search, delete).</p>

<h3>Case sensitivity</h3>
<p><strong>What goes wrong:</strong> "A" and "a" are different characters, so "Apple" and "apple" become two separate paths. A user who types "app" will not see "Apple".</p>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("Apple");
console.log(trie.startsWith("app")); // false

const normalised = new Trie();
normalised.insert("Apple".toLowerCase());
console.log(normalised.startsWith("app".toLowerCase())); // true</code></pre>
<p><strong>Fix:</strong> Decide up front. Usually: lowercase everything on insert <em>and</em> on lookup. If you must show the original spelling, store it at the word-end node (for example <code>node.word = "Apple"</code>).</p>

<h3>Pruning after delete</h3>
<p><strong>What goes wrong:</strong> "Pruning" means removing nodes that are no longer needed. The trie holds "car" and "card". If deleting "car" removes the nodes c, a and r, then "card" is gone too, because it lives on the same path.</p>
<p><strong>Tiny example:</strong> Trace 5 in the Mental Model shows the right behaviour: deleting "card" removes only the d node, and the r node stays because it still ends "car".</p>
<p><strong>Fix:</strong> Remove a node only if it has no children and no <code>isEnd</code>, working back up from the end of the word, and stop at the first node that is still needed. The recursive <code>deleteWord</code> in Mechanics does exactly this.</p>

<h3>Large words list — memory</h3>
<p><strong>What goes wrong:</strong> A trie of a big word list can need far more memory than the list itself.</p>
<p><strong>Tiny example (measured in Node.js 22):</strong> 1,000,000 random 8-letter words have 8,000,000 letters. The trie shared the first few letters, so it needed about 4.4 million nodes, not 8 million. But at about 230 bytes per Map-based node, that came to <strong>about 1 GB</strong>. The same words in a Set took about 80 MB.</p>
<p><strong>Fix:</strong> For large dictionaries, use a compressed trie (radix tree), a more compact node (a sorted array of child letters, or a double-array trie), a sorted array with binary search, or keep the dictionary outside memory (a database or a file read on demand).</p>

<h3>Hash set vs trie for exact lookup</h3>
<p><strong>What goes wrong:</strong> Using a trie when the only question is "is this exact word stored?".</p>
<p><strong>Tiny example:</strong> A spam filter checks each incoming word against a banned list. Both a Set and a trie answer in O(L) time. The Set needs one line of code (<code>banned.has(word)</code>), much less memory (8 MB vs 119 MB in our 100,000-word test), and has a smaller cost per step.</p>
<p><strong>Fix:</strong> Use a Set for exact lookups. Use a trie only when prefixes are part of the question.</p>

<h3>Very long strings</h3>
<p><strong>What goes wrong:</strong> A trie is as deep as its longest word. A recursive function (delete, DFS, wildcard search) makes one nested call per letter, and every waiting call takes space on the call stack. When the stack runs out you get a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a>: in Node it is the error "Maximum call stack size exceeded".</p>
<p><strong>Tiny example:</strong> The recursive delete worked on a 5,000-letter word but crashed on a 10,000-letter word in our Node.js 22 test. The exact limit depends on the engine and on how much each call stores.</p>
<p><strong>Fix:</strong> For long strings, write the operation as a loop (an <a href="#/topic/dsa-words#w-iterative">iterative</a> version). Insert, search and startsWith are already loops. Here is delete as a loop: walk down and remember the path, then remove nodes on the way back up.</p>
<pre><code class="language-js">function deleteWordWithLoop(trie, word) {
  const path = []; // one entry per step: [the parent node, the letter taken]
  let node = trie.root;
  for (const letter of word) {
    if (!node.children.has(letter)) {
      return false; // the word was never stored
    }
    path.push([node, letter]);
    node = node.children.get(letter);
  }
  if (!node.isEnd) {
    return false; // only a prefix, not a stored word
  }
  node.isEnd = false;
  for (let i = path.length - 1; i &gt;= 0; i--) { // climb back up
    const [parent, letter] = path[i];
    const child = parent.children.get(letter);
    if (child.isEnd || child.children.size &gt; 0) {
      break; // still needed by another word: stop removing
    }
    parent.children.delete(letter);
  }
  return true;
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
const longWord = "a".repeat(100000);
trie.insert(longWord);
trie.insert("ab");
console.log(deleteWordWithLoop(trie, longWord)); // true
console.log(trie.search(longWord)); // false
console.log(trie.search("ab")); // true  (shares "a", so the a node stayed)</code></pre>
<p><strong>Cost:</strong> O(L) time. Space O(L) for the <code>path</code> array: the same amount as the recursion, but in an ordinary array, which has no small size limit.</p>

<h3>Concurrent modification</h3>
<p><strong>What goes wrong:</strong> "Concurrent" means two pieces of code changing the trie at the same moment. In languages with threads (Java, C++, Go), one thread inserting while another deletes can leave half-made nodes. A plain trie has no protection against that.</p>
<p><strong>Tiny example:</strong> JavaScript runs your code on one thread, so a normal app or interview answer is safe. Web Workers and Node worker threads each have their own copy of memory, so they can't share a trie object directly.</p>
<p><strong>Fix:</strong> In threaded languages, use a lock around changes, or "copy-on-write" (build a changed copy, then swap it in). Most interview problems are single-threaded; say so if asked.</p>

<h3>The "sentinel character" trick</h3>
<p><strong>What goes wrong:</strong> Some tries mark a word end with a special key, such as <code>"$"</code> or <code>"#"</code>, instead of an <code>isEnd</code> field. A special value like this is called a <a href="#/topic/dsa-words#w-sentinel">sentinel</a>. It makes the code short and costs slightly more memory per word end. But if the sentinel is a single character, a real word can contain it, and the two meanings clash.</p>
<pre><code class="language-js">function insertWithDollar(root, word) {
  let node = root;
  for (const letter of word) {
    if (!node[letter]) {
      node[letter] = {};
    }
    node = node[letter];
  }
  node["$"] = true; // the end marker uses the same key as the letter "$"
}

function searchWithDollar(root, word) {
  let node = root;
  for (const letter of word) {
    if (!node[letter]) {
      return false;
    }
    node = node[letter];
  }
  return node["$"] === true;
}

const root = {};
insertWithDollar(root, "a$");
console.log(searchWithDollar(root, "a$")); // true
insertWithDollar(root, "a"); // overwrites the "$" child of a with the value true
console.log(searchWithDollar(root, "a$")); // false  (the word "a$" was lost)</code></pre>
<p>Doing it in the other order fails differently: after "a", inserting "a$" tries to step into the value <code>true</code> and throws a TypeError in strict-mode code (in older sloppy-mode code it silently does nothing).</p>
<p><strong>Fix:</strong> Use a separate <code>isEnd</code> field, or a key that can never be one character, such as <code>"END"</code> (see the Object-based variant in Mechanics).</p>

<h3>Wildcard performance</h3>
<p><strong>What goes wrong:</strong> Each <code>'.'</code> in a wildcard search tries every child. A pattern of several dots, against a big trie, can visit a large part of the trie: in the worst case every node down to the pattern's length, O(S).</p>
<p><strong>Tiny example (measured):</strong> 100,000 random 8-letter words make about 507,000 nodes. The pattern "........" (8 dots) matches the first word it reaches, after 9 calls. But "......." (7 dots) matches nothing, because every stored word has 8 letters. So it must try every branch down to depth 7 before it can say no: about 408,000 calls. "c......" also fails, but it only explores the c branch: about 15,000 calls.</p>
<p><strong>Fix:</strong> That is acceptable for the LeetCode problem. For heavy pattern matching over a dictionary (full regular expressions), use an automaton-based approach (a <em>DFA</em>, a machine that reads one character at a time and keeps all possible match states at once), or index the words by length and letter position.</p>

<h3>Suffix trie space</h3>
<p><strong>What goes wrong:</strong> A suffix trie of a string of n letters stores all n suffixes. When the letters are all different, no suffixes share a start, so the trie has 1 + 2 + ... + n = n × (n + 1) / 2 letter nodes. That grows with n² ("twice the letters, four times the nodes").</p>
<pre><code class="language-js">function countSuffixTrieNodes(text) {
  const root = new Map(); // each node is just a Map of children here
  let nodeCount = 1; // the root
  for (let start = 0; start &lt; text.length; start++) {
    let node = root;
    for (const letter of text.slice(start)) { // insert the suffix from start
      if (!node.has(letter)) {
        node.set(letter, new Map());
        nodeCount += 1;
      }
      node = node.get(letter);
    }
  }
  return nodeCount;
}

console.log(countSuffixTrieNodes("banana")); // 16
console.log(countSuffixTrieNodes("abcdef")); // 22  (21 = 6 × 7 / 2 letter nodes + the root)</code></pre>
<p><strong>Fix:</strong> Use a suffix tree (the compressed form: O(n) space, built in O(n) time with Ukkonen's algorithm) or a suffix array (O(n) space, usually built in O(n log n)).</p>

<h3>Edit-distance autocomplete</h3>
<p><strong>What goes wrong:</strong> A user types "helo". Plain prefix search finds nothing, but they meant "hello". You want "every stored word within 2 typing mistakes". The <em>edit distance</em> between two words is the smallest number of single-letter inserts, deletes or changes that turns one into the other ("helo" to "hello" is 1 insert).</p>
<p><strong>Tiny example:</strong> Checking the typed word against each of N words separately repeats the same work for words that start the same way.</p>
<p><strong>Fix:</strong> Walk the trie with DFS and carry one row of the edit-distance table (a <a href="#/topic/dsa-words#w-dp">DP</a> table: each cell reuses the cells next to it) for the path so far. Each step down adds one letter and computes one new row from the parent's row, so words with a shared start share that work. If every number in the row is bigger than the limit, no word below can come back within the limit: <a href="#/topic/dsa-words#w-pruning">prune</a> the branch.</p>

<h3>Locale / collation</h3>
<p><strong>What goes wrong:</strong> A trie compares raw characters. But people treat some different characters as the same. German "ß" is often written "ss". And "é" can be stored as one character, or as "e" followed by a separate accent mark. Those look identical on screen but take different paths in the trie. (Collation means the language's rules for comparing and ordering text.)</p>
<pre><code class="language-js">const oneCharacter = String.fromCharCode(233); // "é" as a single character
const twoCharacters = String.fromCharCode(101, 769); // "e" + a combining accent: looks the same
console.log(oneCharacter === twoCharacters); // false  (different paths in a trie)
console.log(oneCharacter === twoCharacters.normalize("NFC")); // true</code></pre>
<p><strong>Fix:</strong> Clean text the same way before both insert and lookup: <code>normalize("NFC")</code> to merge accent forms, lowercase it, and apply language rules (like ß to ss) if your users expect them.</p>

<h3>Prefix counting overflow</h3>
<p><strong>What goes wrong:</strong> In a counting trie, the counts near the root grow with every insert. In Java or C++ a normal <code>int</code> stops at 2,147,483,647 and then wraps around to a negative number: that is <a href="#/topic/dsa-words#w-overflow">overflow</a>.</p>
<p><strong>Tiny example:</strong> JavaScript numbers count whole numbers exactly up to <code>Number.MAX_SAFE_INTEGER</code>, which is 9,007,199,254,740,991. A counting trie in JavaScript will not hit that in practice.</p>
<p><strong>Fix:</strong> In JavaScript, nothing to do for counts. In Java or C++, use a 64-bit <code>long</code> for counts that can grow large. Use <code>BigInt</code> only for numbers beyond that safe limit.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: Forgetting end-of-word marker</h3>
<p><strong>What goes wrong:</strong> A search that only checks that the path exists returns true for any prefix of a stored word.</p>
<pre><code class="language-js">function searchWithoutEndCheck(trie, word) {
  return trie.walk(word) !== null; // BUG: only checks that the path exists
}

function searchFixed(trie, word) {
  const node = trie.walk(word);
  return node !== null &amp;&amp; node.isEnd; // the path exists AND a word ends here
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("apple");
console.log(searchWithoutEndCheck(trie, "app")); // true  (wrong: "app" was never inserted)
console.log(searchFixed(trie, "app")); // false</code></pre>
<p><strong>Fix:</strong> Always end <code>search</code> with the <code>isEnd</code> check. Only <code>startsWith</code> skips it.</p>

<h3>Bug 2: Not pruning correctly on delete</h3>
<p><strong>What goes wrong:</strong> Removing every node on a deleted word's path also removes words that share it.</p>
<pre><code class="language-js">function deleteTooMuch(trie, word) {
  // BUG: removes the word's first node from the root, and everything under it
  const firstLetter = Array.from(word)[0];
  trie.root.children.delete(firstLetter);
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("car");
trie.insert("card");
deleteTooMuch(trie, "car");
console.log(trie.search("card")); // false  (wrong: "card" was never deleted)</code></pre>
<p><strong>Fix:</strong> Remove a node only when it has no children and no <code>isEnd</code>, from the bottom up, as <code>deleteWord</code> in Mechanics does.</p>

<h3>Bug 3: Sharing children objects across nodes</h3>
<p><strong>What goes wrong:</strong> If every node points to the <em>same</em> Map, there is really only one level, and every letter is a child of every node.</p>
<pre><code class="language-js">const sharedChildren = new Map();

class BadNode {
  constructor() {
    this.children = sharedChildren; // BUG: every node gets the same Map
    this.isEnd = false;
  }
}

class GoodNode {
  constructor() {
    this.children = new Map(); // each node gets its own Map
    this.isEnd = false;
  }
}

function insert(root, word, NodeType) {
  let node = root;
  for (const letter of word) {
    if (!node.children.has(letter)) {
      node.children.set(letter, new NodeType());
    }
    node = node.children.get(letter);
  }
  node.isEnd = true;
}

function startsWith(root, prefix) {
  let node = root;
  for (const letter of prefix) {
    if (!node.children.has(letter)) {
      return false;
    }
    node = node.children.get(letter);
  }
  return true;
}

const badRoot = new BadNode();
insert(badRoot, "ab", BadNode);
console.log(startsWith(badRoot, "ba")); // true  (wrong: only "ab" was stored)

const goodRoot = new GoodNode();
insert(goodRoot, "ab", GoodNode);
console.log(startsWith(goodRoot, "ba")); // false</code></pre>
<p><strong>Fix:</strong> Create the children Map inside the constructor, so each node gets a new one.</p>

<h3>Bug 4: Iterating string by index instead of code point</h3>
<p><strong>What goes wrong:</strong> <code>word[i]</code> reads code units, so an emoji arrives as two halves. If insert uses <code>for...of</code> and another operation uses an index, they disagree about what the "letters" are.</p>
<pre><code class="language-js">function deleteByIndex(trie, word) {
  // BUG: walks by index, so "😀" becomes two halves that are not in the trie
  let node = trie.root;
  for (let i = 0; i &lt; word.length; i++) {
    const half = word[i];
    if (!node.children.has(half)) {
      return false; // gives up: the word is not deleted
    }
    node = node.children.get(half);
  }
  node.isEnd = false;
  return true;
}

function deleteByCharacter(trie, word) {
  const node = trie.walk(word); // walk uses for...of, like insert
  if (node === null || !node.isEnd) {
    return false;
  }
  node.isEnd = false; // (unmark only; pruning is shown in Mechanics)
  return true;
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("hi😀");
console.log(deleteByIndex(trie, "hi😀")); // false
console.log(trie.search("hi😀")); // true  (still stored)
console.log(deleteByCharacter(trie, "hi😀")); // true
console.log(trie.search("hi😀")); // false</code></pre>
<p><strong>Fix:</strong> Use <code>for...of</code> to walk. When you need letter number i, make an array first with <code>Array.from(word)</code> and index that.</p>

<h3>Bug 5: Wildcard search exiting too early</h3>
<p><strong>What goes wrong:</strong> At a dot, the loop returns the result of the <em>first</em> child, true or false, without trying the others.</p>
<pre><code class="language-js">function searchEarlyExit(node, letters, i) {
  if (i === letters.length) {
    return node.isEnd;
  }
  const letter = letters[i];
  if (letter === ".") {
    for (const child of node.children.values()) {
      return searchEarlyExit(child, letters, i + 1); // BUG: stops after the first child
    }
    return false;
  }
  if (!node.children.has(letter)) {
    return false;
  }
  return searchEarlyExit(node.children.get(letter), letters, i + 1);
}

function searchAllChildren(node, letters, i) {
  if (i === letters.length) {
    return node.isEnd;
  }
  const letter = letters[i];
  if (letter === ".") {
    for (const child of node.children.values()) {
      if (searchAllChildren(child, letters, i + 1)) {
        return true; // only stop early on success
      }
    }
    return false;
  }
  if (!node.children.has(letter)) {
    return false;
  }
  return searchAllChildren(node.children.get(letter), letters, i + 1);
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const trie = new Trie();
trie.insert("ab");
trie.insert("cd");
const pattern = Array.from(".d");
console.log(searchEarlyExit(trie.root, pattern, 0)); // false  (wrong: tried only "a")
console.log(searchAllChildren(trie.root, pattern, 0)); // true</code></pre>
<p><strong>Fix:</strong> Inside the loop, return only on success (<code>if (...) return true;</code>). Return false after the loop, once every child has failed.</p>

<h3>Bug 6: Storing the full word at every node</h3>
<p><strong>What goes wrong:</strong> Some code stores the prefix string in every node (<code>node.text = word.slice(0, depth)</code>), so it never has to rebuild it. The path already spells it, so this is wasted memory. A 10-letter word then stores 1 + 2 + ... + 10 = 55 letters of strings along its path, instead of 10.</p>
<p><strong>Tiny example:</strong> Storing the finished word only at its <em>end</em> node (<code>node.word = word</code>) is different, and fine: it is one reference per word. Word Search II often does this, to avoid rebuilding the path string.</p>
<p><strong>Fix:</strong> Store the word only at end nodes, if at all. Otherwise rebuild it from the path during the DFS.</p>

<h3>Bug 7: Using object children with Object.keys ordering</h3>
<p><strong>What goes wrong:</strong> You need children in alphabetical order (as in Example 10) and assume an object or a Map gives it. Neither does. A Map keeps <em>insertion</em> order. A plain object puts keys that look like whole numbers ("0" to "9") first, in number order, and then the other keys in insertion order.</p>
<pre><code class="language-js">const objectChildren = {};
objectChildren["b"] = 1;
objectChildren["3"] = 1;
objectChildren["a"] = 1;
objectChildren["1"] = 1;
console.log(Object.keys(objectChildren)); // ["1","3","b","a"]  (digits first, then insertion order)

const mapChildren = new Map([["b", 1], ["3", 1], ["a", 1], ["1", 1]]);
console.log([...mapChildren.keys()]); // ["b","3","a","1"]  (insertion order)
console.log([...mapChildren.keys()].sort()); // ["1","3","a","b"]</code></pre>
<p><strong>Fix:</strong> When order matters, sort the child letters before visiting them, or use a 26-slot array, which is in alphabetical order by its slot numbers.</p>

<h3>Bug 8: Memory leak in long-lived tries</h3>
<p><strong>What goes wrong:</strong> A trie that lives as long as the app (say, a "recent searches" trie) gets new entries forever and never loses any. Its memory only grows. Something that grows and is never freed is a <em>memory leak</em>.</p>
<p><strong>Tiny example:</strong> A chat app adds every word ever typed to its suggestion trie. After months of use, the trie holds millions of one-time words and typos.</p>
<p><strong>Fix:</strong> Put a limit on it: drop the least recently used entries (an <a href="#/topic/dsa-words#w-lru-cache">LRU</a> policy), keep only words used more than once, or rebuild the trie from scratch now and then.</p>

<h3>Bug 9: Wildcard with stack overflow</h3>
<p><strong>What goes wrong:</strong> The recursive wildcard search goes one call deeper per character of the pattern. The depth is the pattern's <em>length</em>, not the number of dots. So a very long pattern (thousands of characters) can overflow the call stack, just like the recursive delete. Many dots make the search <em>slow</em> (see "Wildcard performance"), not deeper.</p>
<p><strong>Tiny example:</strong> Normal words are far too short to cause this. A 20,000-character pattern against a trie that holds a 20,000-letter word would.</p>
<p><strong>Fix:</strong> For very long patterns, replace the recursion with your own stack: an array of [node, position] pairs still to try, processed in a loop. Or limit the pattern length.</p>

<h3>Bug 10: Building trie inside a hot loop</h3>
<p><strong>What goes wrong:</strong> A "hot loop" is code that runs many times, such as once per query. Building the trie inside it repeats O(S) work every time, which throws away the whole point of the trie.</p>
<p><strong>Tiny example:</strong> 100,000 words of 8 letters (S = 800,000 letters) and 1,000 queries: building inside the loop is about 800 million steps. Building once and querying 1,000 times is about 800,000 + 1,000 × 8 steps.</p>
<p><strong>Fix:</strong> Build the trie once, before the loop, and reuse it.</p>

<h3>Anti-pattern 1: Trie when a hash set suffices</h3>
<p><strong>What goes wrong:</strong> Writing 40 lines of trie when the problem only asks "is this exact word in the list?".</p>
<p><strong>Tiny example:</strong> <code>new Set(words).has(word)</code> answers it in one line, at the same O(L) cost, with much less memory.</p>
<p><strong>Fix:</strong> Reach for a trie only when the question involves prefixes, wildcards, or walking many words letter by letter at once.</p>

<h3>Anti-pattern 2: Trie for tiny dictionaries</h3>
<p><strong>What goes wrong:</strong> For a small list, the trie's setup cost and memory outweigh its speed. A loop over 100 words with <code>startsWith</code> is fast enough and obviously correct.</p>
<p><strong>Tiny example:</strong> A settings screen filters 40 menu items as the user types. That is at most 40 short comparisons per key press.</p>
<p><strong>Fix:</strong> Start with the simple loop, or a sorted array with binary search. Switch to a trie when measurements show the simple way is too slow. Where the cross-over point lies depends on the data and the engine, so measure rather than guess.</p>

<h3>Anti-pattern 3: Storing very large strings</h3>
<p><strong>What goes wrong:</strong> A trie path is as long as the string. A 10 MB string makes a path of about 10 million nodes. At over 200 bytes per node that is gigabytes, and recursive code on it will overflow the stack.</p>
<p><strong>Tiny example:</strong> Indexing whole documents, DNA sequences or log files as trie words.</p>
<p><strong>Fix:</strong> Store something shorter (individual words, or fixed-length pieces), or use a structure made for long texts: a suffix array, or a full-text search index.</p>

<h3>Anti-pattern 4: Deeply nested children objects in hot code</h3>
<p><strong>What goes wrong:</strong> In very tight loops, the kind of children storage changes the speed: reading an array slot is usually faster than a Map lookup or an object property lookup. Choosing without measuring can leave speed on the table, or waste memory for nothing.</p>
<p><strong>Tiny example:</strong> A word game checks millions of letter combinations per second against a lowercase dictionary. 26-slot arrays can be noticeably faster there, at the memory cost shown in the Mental Model (about 154 MB vs 119 MB in our test).</p>
<p><strong>Fix:</strong> Default to a Map. Profile (measure where the time goes), and switch to arrays only if the trie is really the bottleneck and the alphabet is small.</p>

<h3>Anti-pattern 5: Not considering compressed tries</h3>
<p><strong>What goes wrong:</strong> Words with long, unshared endings (URLs, file paths, product codes) create long chains of single-child nodes. Each node in the chain costs a full node of memory.</p>
<p><strong>Tiny example:</strong> "https://shop.example.com/products/..." URLs share the start, then each one adds 30 or more single-child nodes for its unique ending.</p>
<p><strong>Fix:</strong> Use a radix tree, which stores each unshared ending as a single node (see "Compressed Trie / Radix Tree" in the Mental Model).</p>

<h3>Anti-pattern 6: Implementing trie when language has built-in trie-like structures</h3>
<p><strong>What goes wrong:</strong> Hand-writing a trie in production when the platform already offers a tested way to answer prefix queries.</p>
<p><strong>Tiny example:</strong> Java's <code>TreeMap</code> is not a trie (it is a sorted, balanced binary search tree), but it keeps keys in order, so <code>subMap(prefix, ...)</code> returns every key starting with a prefix. Apache Commons Collections has a real <code>PatriciaTrie</code>. Databases offer prefix search (<code>LIKE 'car%'</code> on an indexed column). JavaScript has no built-in trie, so you write your own, or use a sorted array with binary search.</p>
<p><strong>Fix:</strong> In production, check what your language, libraries and database already provide. In an interview, write the trie: that is what is being tested.</p>

<h3>Anti-pattern 7: Recursing for simple operations</h3>
<p><strong>What goes wrong:</strong> Writing insert or search as recursive functions. They follow a single path with no branching, so a loop is just as clear, and recursion only adds call-stack use (and a stack-overflow risk on long words).</p>
<p><strong>Tiny example:</strong> The <code>Trie</code> class on this page uses a plain <code>for...of</code> loop for insert, walk, search and startsWith.</p>
<p><strong>Fix:</strong> Use loops for single-path operations. Keep recursion for operations that branch: collecting all words, wildcard search, grid DFS.</p>

<h3>Anti-pattern 8: Mixing case without normalizing</h3>
<p><strong>What goes wrong:</strong> Some words are stored as typed ("App") and some lowercased ("app"). They become two different paths, and search results depend on how each word happened to be entered.</p>
<p><strong>Tiny example:</strong> "iPhone", "iphone" and "IPHONE" become three separate entries in a product search.</p>
<p><strong>Fix:</strong> Normalise every string the same way before insert and before lookup (see "Case sensitivity" above).</p>

<h3>Anti-pattern 9: Forgetting to handle empty strings</h3>
<p><strong>What goes wrong:</strong> Code that assumes words have at least one letter. Inserting "" marks the root as a word end, and an empty search returns that mark.</p>
<p><strong>Tiny example:</strong> In Example 8, without the <code>word.length === 0</code> check, the empty word would be reported as "concatenated" (it reaches the end at once).</p>
<p><strong>Fix:</strong> Decide what "" means, handle it at the top of each function, and test it (see "Empty strings" above).</p>

<h3>Anti-pattern 10: Ignoring memory in interview discussion</h3>
<p><strong>What goes wrong:</strong> Giving only time costs. Senior interviewers often follow up with "how much memory does that use?" or "how would you store a million dictionaries?".</p>
<p><strong>Tiny example:</strong> A good answer: "Up to one node per stored letter, O(S). In JavaScript that is about 230 bytes per Map-based node, so a million-word dictionary is around a gigabyte. A Set of the same words is much smaller. For big dictionaries I'd use a radix tree, a compact array-based trie, or keep the data on disk."</p>
<p><strong>Fix:</strong> Always state the space cost, and compare it with a Set or a sorted array.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 12 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Implement Trie</td><td>Insert / search / startsWith with Map children + <code>isEnd</code> (Example 1)</td></tr>
    <tr><td>Add and Search Word (WordDictionary)</td><td>Trie + DFS that tries every child at a '.' (Example 2)</td></tr>
    <tr><td>Word Search II</td><td>One trie of the words + DFS over the grid (Example 3)</td></tr>
    <tr><td>Replace Words</td><td>Trie of the roots; walk each sentence word until the first root ends (Mechanics)</td></tr>
    <tr><td>Map Sum Pairs</td><td>Trie with a running total at each node (Example 7)</td></tr>
    <tr><td>Stream of Characters</td><td>Trie of REVERSED words; read the newest letters backwards (Example 6)</td></tr>
    <tr><td>Maximum XOR Pair</td><td>Bit trie; greedy walk from the highest bit, preferring the opposite bit (Example 5)</td></tr>
    <tr><td>Concatenated Words</td><td>Trie + DFS that cuts at word ends; remember failed start positions (Example 8)</td></tr>
    <tr><td>Search Suggestions System</td><td>Trie + DFS in alphabetical order, stop at 3 (Example 10)</td></tr>
    <tr><td>Longest Word in Dictionary</td><td>Trie + DFS that only steps into word-end children (Example 4)</td></tr>
    <tr><td>Design Search Autocomplete</td><td>Trie with a sentence-to-count Map at each node (Example 9)</td></tr>
    <tr><td>Palindrome Pairs</td><td>A <a href="#/topic/dsa-words#w-palindrome">palindrome</a> reads the same backwards ("level"). Find pairs of words whose joined text is a palindrome. Put the words in a trie <em>reversed</em>; for each word, walk it and check whether the leftover part of the word, or of the trie path, is itself a palindrome. The fiddliest problem on this list.</td></tr>
  </tbody>
</table>

<h3>Pattern recognition cheatsheet</h3>
<table>
  <thead><tr><th>Problem says...</th><th>Likely trie?</th></tr></thead>
  <tbody>
    <tr><td>"prefix" / "starts with"</td><td>YES</td></tr>
    <tr><td>"autocomplete" / "search suggestions"</td><td>YES</td></tr>
    <tr><td>"dictionary of words"</td><td>OFTEN</td></tr>
    <tr><td>"word search" + many words</td><td>YES (trie + DFS)</td></tr>
    <tr><td>"concatenation of words"</td><td>OFTEN</td></tr>
    <tr><td>"maximum XOR" of N whole numbers</td><td>YES (bit trie)</td></tr>
    <tr><td>"stream of characters" + "ends with a word"</td><td>YES (reversed trie)</td></tr>
    <tr><td>Exact match of single words only</td><td>NO (use a Set)</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Implement a trie from scratch: insert, search, startsWith (Q2 below).</li>
  <li>Add wildcard search with the '.' character (Example 2).</li>
  <li>Build a trie + DFS for Word Search II (Q4 below).</li>
  <li>Implement the Stream Checker with a reversed trie (Example 6).</li>
  <li>Implement a bit trie for Maximum XOR (Example 5).</li>
  <li>Build an autocomplete system with counts (Example 9).</li>
</ol>

<h3>Spot the issue</h3>
<ul>
  <li>Search returns true for words that were only prefixes: the <code>isEnd</code> check is missing (Bug 1).</li>
  <li>Wildcard search gives up after the first child it tries: it should try every child and stop only on success (Bug 5).</li>
  <li>Walking a string by index breaks emoji: use <code>for...of</code>, or index into <code>Array.from(word)</code> (Bug 4).</li>
  <li>Delete removes a shared prefix: only remove nodes with no children and no <code>isEnd</code> (Bug 2).</li>
  <li>A trie is used for exact lookups in a small list: a Set is simpler (Anti-pattern 1).</li>
  <li>The trie is built inside the query loop: build it once, outside (Bug 10).</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Pattern recognition</td><td>You say "trie" before you start coding, and say why.</td></tr>
    <tr><td>Implementation fluency</td><td>You write insert / search / startsWith in about 30 lines without bugs.</td></tr>
    <tr><td>End-of-word discipline</td><td>You always include the <code>isEnd</code> flag and check it in search.</td></tr>
    <tr><td>Combining with DFS</td><td>You combine the trie with a grid DFS (Word Search II) cleanly, including un-marking cells.</td></tr>
    <tr><td>Memory awareness</td><td>You talk about Map vs array children, node counts, compressed tries, and how a trie compares with a Set.</td></tr>
    <tr><td>Wildcard handling</td><td>You implement '.' correctly as a DFS over all children.</td></tr>
    <tr><td>Variant fluency</td><td>You know the bit trie for XOR and the reversed trie for matching endings.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li>Tries fit common mobile features: contact search, place autocomplete, and recent-search history that highlights the matching prefix.</li>
  <li>SQLite (the database built into iOS and Android) has a full-text search extension, FTS5. It answers prefix queries like <code>app*</code> and can keep extra prefix indexes to make them fast. It stores its terms in sorted B-tree pages, not in a trie, but it solves the same problem.</li>
  <li>For a small list (a few thousand contacts), an in-memory trie or even a sorted array in JavaScript avoids a database round trip and is usually fast enough.</li>
  <li>For a big dictionary shipped inside the app (say 100,000 words for a keyboard), remember the memory numbers: a Map-based JavaScript trie can take over 100 MB. Use a compressed trie, a pre-built compact binary format, or SQLite instead.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why a prefix tree over a hash set?"</em> A hash set answers an exact lookup in O(L), but to list the words with a prefix it must check all N words: O(N × P). A trie walks P steps to the prefix node, then visits only the M nodes below it: O(P + M). That is the big win for autocomplete. For exact lookups only, the Set is simpler and smaller.</li>
  <li><em>"How would you handle case insensitivity?"</em> Lowercase every word on insert and every query on lookup. If the original spelling must be shown, keep it at the word-end node.</li>
  <li><em>"How does delete work?"</em> Walk to the word's last node and clear <code>isEnd</code>. Then, working back up, remove each node that has no children and no <code>isEnd</code>, and stop at the first node that is still needed.</li>
  <li><em>"Why a bit trie for XOR?"</em> XOR gives 1 where bits differ, and a higher bit is worth more than all lower bits together. So walk from the highest bit and, at each level, take the opposite bit when that branch exists. The trie makes each of those choices one step, so finding the best partner for a number costs 31 steps.</li>
  <li><em>"How would you fit a billion words?"</em> Not as a JavaScript object trie: in our test, 1 million random words already took about 1 GB (with random words; real dictionaries share more prefixes and come out smaller). Use a compressed trie or a compact array-based trie (such as a double-array trie), keep it on disk and read it through memory-mapped files (the operating system loads pages of the file only when they are touched), or use a different structure such as a sorted, compressed word list with binary search.</li>
</ul>

<h3>"What I'd do day one on the team"</h3>
<ul>
  <li>Check every "search-as-you-type" feature: is it scanning the whole list on each key press, where a trie or a sorted array would help?</li>
  <li>Find big in-memory word lists and measure them; consider a compressed trie or a Set.</li>
  <li>Measure the memory of any in-memory trie against the alternatives.</li>
  <li>Add tests for the edge cases: empty strings, duplicates, deletes, wildcards, capital letters and emoji.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd try a radix tree for our 200K-word word list to cut memory."</li>
  <li>"I'd add edit-distance search for typo-tolerant autocomplete."</li>
  <li>"I'd use a counting trie to power the 'top suggestions' feature."</li>
  <li>"I'd benchmark the trie against a sorted array with binary search for our actual lookups."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. What does a trie node look like, and why does it need an end-of-word flag?</div>
  <div class="qa-answer">
    <p>Each node holds its <code>children</code>: either a Map from a letter to the next node, or a 26-slot array when only a–z are allowed. It also holds a true/false flag, <code>isEnd</code>. The node does not store its own letter: that is the key in its parent's Map.</p>
    <p>The flag separates a stored word from a word that is only the start of one. After inserting "apple", the path for "app" exists, because "apple" passes through it. But <code>search("app")</code> must return false unless "app" itself was inserted. The flag is the only way to know. The classic bug is a search that skips the <code>isEnd</code> check and returns true for prefixes.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. Implement trie insert, search and startsWith.</div>
  <div class="qa-answer">
    <p>Nodes with a Map and a flag. A shared <code>walk</code> helper follows the letters. <code>search</code> checks the flag at the end; <code>startsWith</code> does not.</p>
<pre><code class="language-js">class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end here?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start
  }

  insert(word) {
    let node = this.root;
    for (const letter of word) { // for...of keeps emoji whole
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode()); // make the missing node
      }
      node = node.children.get(letter);
    }
    node.isEnd = true; // mark the word end
  }

  // The node where text's path ends, or null if a letter is missing.
  walk(text) {
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }

  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd; // path exists AND a word ends here
  }

  startsWith(prefix) {
    return this.walk(prefix) !== null; // the path existing is enough
  }
}

const trie = new Trie();
trie.insert("apple");
console.log(trie.search("apple")); // true
console.log(trie.search("app")); // false
console.log(trie.startsWith("app")); // true
trie.insert("app");
console.log(trie.search("app")); // true</code></pre>
    <p>Each method is O(L) time for L letters. The trie takes O(S) space for S stored letters; each call uses O(1) extra space.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. What are the time and space complexities of trie operations?</div>
  <div class="qa-answer">
    <p><strong>Time:</strong> insert, search and startsWith are each O(L), where L is the length of the word. That does not depend on how many words are stored. Listing all the words with a prefix of P letters is O(P + M), where M is the number of nodes below the prefix node, plus the time to write out the matches. A hash set needs O(N × P) for the same list, because it must check all N words.</p>
    <p><strong>Space:</strong> one node per different prefix, plus the root. In the worst case (no shared starts) that is one node per stored letter: O(S), where S is the total letters, or N × L for N words of L letters. When words share long starts it gets close to L + N nodes. Children in a Map cost one entry per real child; a 26-slot array costs 26 slots per node whether used or not.</p>
    <p><strong>In bytes:</strong> each node is an object, so in JavaScript a trie is usually far bigger than a Set of the same words (about 119 MB vs 8 MB for 100,000 random 8-letter words in Node.js 22). Compressed (radix) tries cut the node count for large dictionaries.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. In Word Search II, why does one shared trie beat searching for each word separately?</div>
  <div class="qa-answer">
    <p>The slow way runs a full grid DFS once per word. With 1,000 words that is 1,000 searches of the grid, and words with the same start ("car", "card", "care") explore the same paths again and again.</p>
    <p>With one trie of all the words, a single DFS from each cell searches for every word at once. You extend a path only while it is still a node in the trie, so a dead start is cut off at its first letter, and a node with <code>isEnd</code> reports a word. The win is largest when many words share starts. Build the trie once, outside the search loop.</p>
<pre><code class="language-js">function findWords(board, words) {
  const trie = new Trie();
  for (const word of words) {
    trie.insert(word);
  }
  const rowCount = board.length;
  const columnCount = board[0].length;
  const found = new Set(); // each word reported once

  function explore(row, column, node, pathSoFar) {
    if (row &lt; 0 || column &lt; 0 || row &gt;= rowCount || column &gt;= columnCount) {
      return; // off the grid
    }
    const letter = board[row][column];
    if (letter === "#" || !node.children.has(letter)) {
      return; // cell in use, or no word continues with this letter
    }
    const nextNode = node.children.get(letter);
    const path = pathSoFar + letter;
    if (nextNode.isEnd) {
      found.add(path);
    }
    board[row][column] = "#"; // in use on this path
    explore(row + 1, column, nextNode, path);
    explore(row - 1, column, nextNode, path);
    explore(row, column + 1, nextNode, path);
    explore(row, column - 1, nextNode, path);
    board[row][column] = letter; // free it for other paths
  }

  for (let row = 0; row &lt; rowCount; row++) {
    for (let column = 0; column &lt; columnCount; column++) {
      explore(row, column, trie.root, "");
    }
  }
  return [...found];
}

class TrieNode {
  constructor() {
    this.children = new Map(); // letter -&gt; child node
    this.isEnd = false; // does a whole word end at this node?
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode(); // the empty start; holds no letter
  }
  insert(word) {
    let node = this.root;
    for (const letter of word) {
      if (!node.children.has(letter)) {
        node.children.set(letter, new TrieNode());
      }
      node = node.children.get(letter);
    }
    node.isEnd = true;
  }
  walk(text) { // the node where text's path ends, or null if it breaks
    let node = this.root;
    for (const letter of text) {
      if (!node.children.has(letter)) {
        return null;
      }
      node = node.children.get(letter);
    }
    return node;
  }
  search(word) {
    const node = this.walk(word);
    return node !== null &amp;&amp; node.isEnd;
  }
  startsWith(prefix) {
    return this.walk(prefix) !== null;
  }
}

const board = [
  ["o", "a", "a", "n"],
  ["e", "t", "a", "e"],
  ["i", "h", "k", "r"],
  ["i", "f", "l", "v"],
];
console.log(findWords(board, ["oath", "pea", "eat", "rain"])); // ["oath","eat"]</code></pre>
    <p>Cost: O(S) to build the trie. The search is at worst O(R × C × 4 × 3<sup>L − 1</sup>) for an R × C grid and longest word L, but the trie cuts most paths after one or two letters. Space: O(S) for the trie and O(L) for the call stack.</p>
  </div>
</div>
` },

  ]
});
