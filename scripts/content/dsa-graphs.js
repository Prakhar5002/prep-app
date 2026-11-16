// Graphs, rewritten in plain English (Nov 2026). Main picture: a city metro map.
// Stations are vertices (nodes), the tracks between them are edges, and travel minutes are weights.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-graphs",
  module: "dsa",
  title: "Graphs",
  estimatedReadTime: "70 min",
  tags: ["graphs","bfs","dfs","topological-sort","union-find","dijkstra","bellman-ford","mst","shortest-path","cycles"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A graph is a set of <strong>nodes connected by edges</strong>, like stations and tracks on a metro map. You usually store it as a list of neighbours for each node. The key habit is to track visited nodes so you never loop forever, then pick the traversal that suits the question.</p>
  <p class="interview-say-why"><span>Why it matters</span> It models networks, maps, dependencies and relationships, and breadth-first search finds shortest paths in unweighted graphs.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into breadth-first versus depth-first, and when I'd use each, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">A <a href="#/topic/dsa-words#w-graph">graph</a> is a metro map: stations joined by tracks. <strong>Always keep a "visited" list</strong> so you never go round in circles, then pick the tool by the question: <strong>BFS</strong> for fewest stops, <strong>DFS</strong> for exploring and finding loops or an order, <strong>Dijkstra</strong> for the cheapest route when tracks have costs, <strong>union-find</strong> for "are these two in the same group?".</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Words:</strong> a station is a <a href="#/topic/dsa-words#w-vertex">vertex</a> (or node). A track is an <a href="#/topic/dsa-words#w-edge">edge</a>. V = number of stations, E = number of tracks. One-way tracks make a <a href="#/topic/dsa-words#w-directed-undirected">directed</a> graph; two-way tracks an undirected one. Tracks with a cost (minutes, km) make it <a href="#/topic/dsa-words#w-weighted">weighted</a>.</li>
    <li><strong>Store it as an <a href="#/topic/dsa-words#w-adjacency-list">adjacency list</a></strong>: for each station, a list of the stations one track away (its <em>neighbours</em>). Memory is O(V + E): one slot per station plus one per track. A V × V grid of yes/no (an <em>adjacency matrix</em>) costs O(V²) memory, so use it only for small, crowded graphs.</li>
    <li><strong>Always track <a href="#/topic/dsa-words#w-visited">visited</a></strong>. Without it, a <a href="#/topic/dsa-words#w-cycle">cycle</a> (a loop of tracks) makes the search run forever. In BFS, <strong>mark a station when you add it to the queue</strong>, not when you take it out, so it is never queued twice.</li>
    <li><strong><a href="#/topic/dsa-words#w-bfs">BFS</a> (breadth-first search) = fewest stops.</strong> It explores in rings: 1 stop away, then 2 stops, and so on, using a <a href="#/topic/dsa-words#w-queue">queue</a> (first in, first out). The first time it reaches a station is by the fewest tracks. Read the queue with a <code>head</code> index; <code>shift()</code> can move every item each time, making a big search <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a> (twice the items, four times the work).</li>
    <li><strong><a href="#/topic/dsa-words#w-dfs">DFS</a> (depth-first search) = explore one line to the end, then back up.</strong> Use it for <a href="#/topic/dsa-words#w-connected-component">connected components</a> (separate islands of stations), cycle checks and ordering. Deep <a href="#/topic/dsa-words#w-recursion">recursion</a> (a function calling itself) can crash JS (Node's default stack allows only about 6,000–10,000 nested calls), so switch to your own stack for big inputs.</li>
    <li><strong><a href="#/topic/dsa-words#w-topological-sort">Topological sort</a></strong> = an order of tasks where every "a before b" rule holds. It exists only for a <a href="#/topic/dsa-words#w-dag">DAG</a> (one-way graph with no loops). <strong>Kahn's algorithm</strong> keeps taking tasks with no unmet prerequisites; if it finishes fewer than V tasks, there is a cycle. The DFS version spots a cycle when it meets a "grey" (still open) station.</li>
    <li><strong>Cycle check depends on direction:</strong> one-way tracks → DFS with 3 colours (white = not seen, grey = on the current path, black = done; grey again = loop). Two-way tracks → DFS that ignores the station it just came from, or union-find.</li>
    <li><strong><a href="#/topic/dsa-words#w-union-find">Union-find</a></strong> (named after its two jobs: <em>union</em> two groups, <em>find</em> a member's group leader). With both tricks, <em>path compression</em> (point everyone you pass straight at the leader) and <em>union by rank</em> (hang the shorter tree under the taller one), each call costs α(n), which is at most 4 for any real input: practically constant.</li>
    <li><strong><a href="#/topic/dsa-words#w-shortest-path">Shortest-path</a> ladder:</strong> all tracks equal → BFS, O(V + E). Costs never negative → Dijkstra (always settle the closest unsettled station next) with a <a href="#/topic/dsa-words#w-heap">heap</a> (always hands you the smallest), O((V + E) log V); the <a href="#/topic/dsa-words#w-o-log-n">log V</a> is the small cost of each heap step, about 17 for 100,000 stations. Negative costs → Bellman-Ford (re-check every track V − 1 times), O(V × E), and it spots negative loops. Every pair of stations → Floyd-Warshall (try each station as a middle stop), O(V³).</li>
    <li><strong><a href="#/topic/dsa-words#w-mst">MST</a></strong> (minimum spanning tree) = the cheapest set of tracks that still connects every station. Kruskal: take the cheapest tracks first, skip any that would close a loop (union-find). Prim: grow one network outward, always adding the cheapest track that reaches a new station.</li>
    <li><strong><a href="#/topic/dsa-words#w-bipartite">Bipartite</a></strong> = can you colour every station red or blue so every track joins two different colours? Colour with BFS; a clash means an odd-length loop. Start from every unvisited station, so separate pieces are checked too.</li>
    <li><strong>Grids are graphs.</strong> Each cell is a station with up to 4 neighbours (up, down, left, right). "Number of islands", "rotting oranges" and "walls and gates" are BFS or DFS over a grid.</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Using Dijkstra when some tracks have negative costs.</strong> Textbook Dijkstra marks a station "final" the moment it is the closest, so a later negative track can't fix it, and the answer can be silently wrong. The common "lazy" heap version re-opens stations instead, so it loses its speed promise and loops forever on a negative cycle (a loop whose costs add up to less than 0). Use Bellman-Ford. Two related traps: skip stale heap entries (old, slower pairs left behind when a station got cheaper) (<code>if (distance &gt; best[node]) continue;</code>), and remember BFS counts <em>tracks</em>, not minutes, so it is wrong when tracks have different costs.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"First I note V and E, directed or not, weighted or not. Then the algorithm follows: BFS for fewest steps, DFS for structure, Dijkstra for non-negative weights, union-find for grouping."</div>
  <div class="revision-say">"I always keep a visited set, and in BFS I mark a node when I enqueue it, so it is never queued twice. I use a head index instead of shift() so dequeuing is O(1)."</div>
  <div class="revision-say">"Dijkstra assumes a settled node can't get cheaper later. A negative edge breaks that, so I'd switch to Bellman-Ford, which also detects negative cycles."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The picture: a city metro map</h3>
<p>Open a metro map. You see <strong>stations</strong> (dots) joined by <strong>tracks</strong> (lines). Some stations are busy junctions with many tracks. Some sit at the end of a line with just one. There is no "first" station and no single "top": anything can connect to anything.</p>
<p>That is a <a href="#/topic/dsa-words#w-graph">graph</a>. Every graph problem in this topic is a question you could ask about a metro map:</p>
<ul>
  <li>"What is the fewest number of stops from here to the airport?" (BFS)</li>
  <li>"Can I reach the stadium at all from here?" (BFS or DFS)</li>
  <li>"Which route takes the fewest <em>minutes</em>?" (Dijkstra)</li>
  <li>"Is the network one piece, or several separate pieces?" (DFS or union-find)</li>
  <li>"If there's a circular line, where is it?" (cycle detection)</li>
</ul>

<h3>What is a graph?</h3>
<p>In DSA words, a graph is two lists: the stations and the tracks. Textbooks write it as <strong>G = (V, E)</strong>:</p>
<ul>
  <li><strong>V</strong> is the set of <a href="#/topic/dsa-words#w-vertex">vertices</a> (one: vertex), also called <a href="#/topic/dsa-words#w-node">nodes</a>. These are the stations. In code we usually number them 0, 1, 2, …</li>
  <li><strong>E</strong> is the set of <a href="#/topic/dsa-words#w-edge">edges</a>. Each edge joins two vertices. These are the tracks. In code an edge is a pair like <code>[0, 1]</code>: "a track between station 0 and station 1".</li>
</ul>
<p>We also use V and E as the <em>counts</em>: "V = 6 stations, E = 7 tracks". Edges come in a few flavours:</p>
<ul>
  <li><strong><a href="#/topic/dsa-words#w-directed-undirected">Directed</a></strong> (one-way, a → b) or <strong>undirected</strong> (two-way, a ↔ b). Instagram "follow" is one-way; a metro track is two-way.</li>
  <li><strong><a href="#/topic/dsa-words#w-weighted">Weighted</a></strong> (each edge has a number, like 4 minutes or 12 km) or <strong>unweighted</strong> (every edge counts the same: "one stop").</li>
  <li><strong>Self-loops:</strong> an edge from a vertex to itself, like a track that leaves a station and comes straight back.</li>
  <li><strong>Multi-edges:</strong> two separate edges between the same pair, like a fast line and a slow line both joining A and B. A graph with no self-loops and no multi-edges is called <em>simple</em>.</li>
</ul>
<p>Here is the small map used all through this topic. Six stations, numbered 0 to 5, joined by six two-way tracks:</p>
<div class="diagram"><pre>   (0)-------(1)-------(3)-------(5)
     \       /
      \     /
       \   /
        (2)-------(4)

tracks (edges): 0-1  0-2  1-2  1-3  3-5  2-4
V = 6 stations, E = 6 tracks</pre></div>

<h3>A real problem: fewest stops from your station</h3>
<p>You live at station 0. A friend asks: <em>"How many stops is it from your place to each station on the map?"</em></p>
<p>Looking at the picture you can answer: 1 and 2 are one stop away. 3 and 4 are two stops away (0 → 1 → 3 and 0 → 2 → 4). 5 is three stops away (0 → 1 → 3 → 5). A computer can't "look at the picture". It needs a method.</p>

<h3>The slow way, counted in steps</h3>
<p>A first idea: work out the answer in rounds. In round 1, scan every track and mark any station touching station 0 as "1 stop". In round 2, scan every track again and mark any unmarked station touching a "1 stop" station as "2 stops". Keep going until a round finds nothing new.</p>
<pre><code class="language-js">function stopsSlow(stationCount, tracks, home) {
  const stops = new Array(stationCount).fill(-1); // -1 means "not reached yet"
  stops[home] = 0;
  let round = 0;
  let foundSomething = true;
  while (foundSomething) {
    foundSomething = false;
    for (const [a, b] of tracks) { // re-scan EVERY track in every round
      if (stops[a] === round &amp;&amp; stops[b] === -1) {
        stops[b] = round + 1;
        foundSomething = true;
      }
      if (stops[b] === round &amp;&amp; stops[a] === -1) {
        stops[a] = round + 1;
        foundSomething = true;
      }
    }
    round = round + 1;
  }
  return stops;
}
const tracks = [[0, 1], [0, 2], [1, 2], [1, 3], [3, 5], [2, 4]];
console.log(stopsSlow(6, tracks, 0)); // [0, 1, 1, 2, 2, 3]</code></pre>
<p>It gives the right answer. Now count the work. Each round scans all E tracks. There can be up to V rounds (on a long single line, each round reaches only one new station). So the work is about <strong>V × E</strong> checks.</p>
<ul>
  <li>Our map: up to 6 rounds × 6 tracks = 36 checks. Fine.</li>
  <li>A real city network with 10,000 stops and 30,000 links: up to 10,000 × 30,000 = <strong>300 million checks</strong>.</li>
</ul>
<p>Most of that is wasted. In round 5, the scan looks again at tracks between stations that were settled in round 1. Nothing new can come from them.</p>
<p>An even worse first idea is "list every possible route and keep the shortest". The number of routes grows explosively with the size of the map, and a route can go round a loop forever unless you stop it. Never do that.</p>

<h3>What BFS fixes</h3>
<p>BFS (<a href="#/topic/dsa-words#w-bfs">breadth-first search</a>, "breadth" meaning width: it finishes a whole ring before going further out) keeps a waiting line of stations to explore, in the order they were found. When you take a station out of the line, you look only at <strong>its own</strong> tracks, and add any station not seen before to the back of the line.</p>
<ul>
  <li>Each station enters the line once (the visited mark stops repeats).</li>
  <li>Each station's track list is read once, when it leaves the line. Over the whole run that reads every track once from each end: 2 × E reads for two-way tracks.</li>
</ul>
<p>So the total work is about <strong>V + E</strong> steps. For the city network: 10,000 + 30,000 = about 40,000 steps, instead of 300 million. That is the whole idea of this topic: <strong>give each station a list of its own neighbours, keep a visited mark, and touch each station and each track a fixed number of times.</strong></p>
<p>We write that cost as <a href="#/topic/dsa-words#w-big-o">O(V + E)</a>: "the work grows in step with the number of stations plus the number of tracks". Double the map, double the work.</p>

<h3>The toolbox, in one line each</h3>
<p>Each graph algorithm is named after a person or after what it does. Here is what each name means; each one gets its own section below.</p>
<table>
  <thead><tr><th>Name</th><th>What it does, in plain words</th><th>Metro question it answers</th></tr></thead>
  <tbody>
    <tr><td><a href="#/topic/dsa-words#w-bfs">BFS</a> (breadth-first search)</td><td>Explore in rings: everything 1 stop away, then 2 stops, …</td><td>Fewest stops from A to B</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-dfs">DFS</a> (depth-first search)</td><td>Follow one line to its end, back up to the last junction, try the next line</td><td>Is it one network? Is there a loop?</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-shortest-path">Dijkstra</a> (Edsger Dijkstra, 1956)</td><td>Always settle the closest unsettled station next, using a <a href="#/topic/dsa-words#w-priority-queue">priority queue</a></td><td>Fewest minutes, when no track has a negative cost</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-shortest-path">Bellman-Ford</a> (Richard Bellman and Lester Ford)</td><td>Re-check every track, V − 1 times over</td><td>Fewest "minutes" when some tracks are negative (refunds)</td></tr>
    <tr><td>Floyd-Warshall (Robert Floyd and Stephen Warshall)</td><td>Fill a V × V table, trying each station as a middle stop</td><td>Fewest minutes between <em>every</em> pair</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-topological-sort">Topological sort</a>, e.g. Kahn's algorithm (Arthur Kahn, 1962)</td><td>Put tasks in an order that respects every "a before b"</td><td>In what order can lines be built if some depend on others?</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-union-find">Union-find</a></td><td>Keep groups; <em>union</em> merges two groups, <em>find</em> names a member's group</td><td>Are these two stations in the same network?</td></tr>
    <tr><td><a href="#/topic/dsa-words#w-mst">MST</a>: Kruskal (Joseph Kruskal) and Prim (Robert Prim)</td><td>Cheapest set of tracks that connects every station</td><td>Cheapest way to lay cable to every station</td></tr>
  </tbody>
</table>

<h3>Real-world graphs are everywhere</h3>
<table>
  <thead><tr><th>Domain</th><th>Vertices (the "stations")</th><th>Edges (the "tracks")</th></tr></thead>
  <tbody>
    <tr><td>Social network</td><td>People</td><td>Friendship (two-way) or follow (one-way)</td></tr>
    <tr><td>Maps / routing</td><td>Intersections</td><td>Roads, weighted by distance or time</td></tr>
    <tr><td>Web</td><td>Pages</td><td>Links (one-way)</td></tr>
    <tr><td>Build system</td><td>Tasks / files</td><td>"Must build first" rules: a <a href="#/topic/dsa-words#w-dag">DAG</a> → topological sort</td></tr>
    <tr><td>Game state</td><td>Board positions</td><td>Legal moves</td></tr>
    <tr><td>Compiler</td><td>Variables / instructions</td><td>Data flow / control flow</td></tr>
    <tr><td>UI navigation</td><td>Screens</td><td>Allowed transitions (one-way)</td></tr>
    <tr><td>Module dependencies</td><td>Files / packages</td><td>Imports (one-way)</td></tr>
  </tbody>
</table>

<h3>Why graphs in interviews</h3>
<p>Graph problems test four things at once:</p>
<ol>
  <li><strong>Spotting the graph.</strong> Many questions never say "graph". "Number of islands" is a grid; "word ladder" is a list of words. Seeing "this is really a connected-components question" is half the answer.</li>
  <li><strong>Choosing the right tool.</strong> BFS vs DFS vs Dijkstra vs union-find, chosen for the right reason (fewest steps? weights? grouping?).</li>
  <li><strong>Careful code.</strong> Visited tracking, queue vs stack, and the edge cases: separate pieces, loops, unreachable targets.</li>
  <li><strong>Counting the cost.</strong> Answers mix V, E and log V, and you must say which is which.</li>
</ol>

<h3>Trees are graphs but with rules</h3>
<p>A <a href="#/topic/dsa-words#w-tree">tree</a> is a graph that follows strict rules. A general graph does not have to.</p>
<table>
  <thead><tr><th>Tree</th><th>Graph</th></tr></thead>
  <tbody>
    <tr><td>One piece, no loops, has a <a href="#/topic/dsa-words#w-root-leaf">root</a> (a top node)</td><td>May be in several pieces, may have loops, no root</td></tr>
    <tr><td>n nodes always have exactly n − 1 edges</td><td>Any number of edges</td></tr>
    <tr><td>Recursion is natural: each child is visited once</td><td>Recursion needs a visited set, or a loop sends it round forever</td></tr>
    <tr><td>BFS = level order (row by row from the root)</td><td>BFS = rings of distance from the start vertex</td></tr>
  </tbody>
</table>

<h3>What "good" looks like</h3>
<ul>
  <li>Before coding, you say V, E, directed or undirected, weighted or unweighted.</li>
  <li>You pick an adjacency list almost every time.</li>
  <li>You always wire up the visited set or array.</li>
  <li>You ask which kind of question it is: shortest path, connectivity, ordering, or structure (loops, two-colouring).</li>
  <li>You name the algorithm before writing it: BFS for fewest steps, DFS for cycles and order.</li>
  <li>You handle a graph that comes in several separate pieces, if the problem allows it.</li>
  <li>You quote the cost: O(V + E) for BFS and DFS, O((V + E) log V) for Dijkstra with a heap (each of up to V + E heap steps costs about log V, which is about 17 for 100,000 stations), and nearly O(V + E) for union-find.</li>
</ul>
` },


// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>This section shows each tool <em>working</em>, step by step, on the small metro map from What &amp; Why. A <strong>trace</strong> is a table of what every variable holds after each step. In each trace the first column is the answer being built.</p>
<div class="diagram"><pre>   (0)-------(1)-------(3)-------(5)
     \       /
      \     /
       \   /
        (2)-------(4)

tracks: 0-1  0-2  1-2  1-3  3-5  2-4   (all two-way)</pre></div>

<h3>Two representations</h3>
<p>Before any search, the map has to be stored in memory. There are two main ones, plus the edge list you are usually given.</p>
<table>
  <thead><tr><th>Shape</th><th>What it is</th><th>Memory</th><th>List a station's neighbours</th><th>"Is there a track a–b?"</th><th>When to use</th></tr></thead>
  <tbody>
    <tr><td><a href="#/topic/dsa-words#w-adjacency-list">Adjacency list</a></td><td>For each station, a list of the stations one track away</td><td>O(V + E)</td><td>O(degree): just read its list</td><td>O(degree): scan its list</td><td>The default. Most real graphs are <em>sparse</em> (few tracks per station)</td></tr>
    <tr><td>Adjacency matrix</td><td>A V × V table; cell [a][b] is 1 if there is a track a–b</td><td>O(V²)</td><td>O(V): scan a whole row</td><td>O(1): read one cell</td><td>Small, <em>dense</em> graphs (nearly every pair joined), or algorithms that need instant "is there a track?" checks, like Floyd-Warshall</td></tr>
    <tr><td>Edge list</td><td>Just the list of tracks, e.g. <code>[[0, 1], [0, 2], …]</code></td><td>O(E)</td><td>O(E): scan everything</td><td>O(E)</td><td>Algorithms that work track by track: Kruskal's MST, Bellman-Ford</td></tr>
  </tbody>
</table>
<p>The <a href="#/topic/dsa-words#w-degree">degree</a> of a station is how many tracks touch it. Station 1 above has degree 3. On a one-way graph, <em>in-degree</em> counts arrows coming in and <em>out-degree</em> counts arrows going out.</p>
<p>Why the list wins on memory: a city with 10,000 stops and 30,000 links needs 10,000 + 2 × 30,000 = 70,000 list entries. A matrix needs 10,000 × 10,000 = 100 million cells, almost all of them 0.</p>
<div class="diagram"><pre>the same map, two ways

adjacency list                 adjacency matrix (1 = track)
station: neighbours                0  1  2  3  4  5
0: [1, 2]                      0 [ 0  1  1  0  0  0 ]
1: [0, 2, 3]                   1 [ 1  0  1  1  0  0 ]
2: [0, 1, 4]                   2 [ 1  1  0  0  1  0 ]
3: [1, 5]                      3 [ 0  1  0  0  0  1 ]
4: [2]                         4 [ 0  0  1  0  0  0 ]
5: [3]                         5 [ 0  0  0  1  0  0 ]

list: 6 rows + 12 entries        matrix: 36 cells, 24 of them 0</pre></div>

<h3>Adjacency list — JS shapes</h3>
<p>In JavaScript an adjacency list takes one of three shapes:</p>
<pre><code class="language-js">// Shape 1: a Map from a name to a list of neighbour names.
// Use it when stations have names (strings) or numbers with big gaps.
const lines = new Map();
lines.set("Airport", ["Central", "Docks"]);
lines.set("Central", ["Airport"]);
lines.set("Docks", ["Airport"]);
console.log(lines.get("Airport")); // ["Central", "Docks"]

// Shape 2: an array of arrays, when stations are numbered 0 .. V-1.
// graph[3] is the list of station 3's neighbours.
const stationCount = 3;
const graph = [];
for (let station = 0; station &lt; stationCount; station++) {
  graph.push([]); // every station starts with no tracks
}
graph[0].push(1); // a two-way track 0-1 is stored twice:
graph[1].push(0); // once in each station's list
console.log(graph); // [[1], [0], []]

// Shape 3: a weighted graph stores [neighbour, cost] pairs.
const weighted = [[], [], []];
weighted[0].push([1, 5]); // a track 0 -&gt; 1 that takes 5 minutes
weighted[1].push([0, 5]); // and back, if it is two-way
console.log(weighted[0]); // [[1, 5]]</code></pre>
<p>Why not <code>Array(n).fill([])</code>? <code>fill</code> puts the <em>same</em> array object in every slot, so pushing to one station's list would push to all of them. The loop creates a fresh empty array for each station.</p>

<h3>BFS — the shortest-path-in-unweighted workhorse</h3>
<p><strong>The picture:</strong> drop a stone in a pond. The ripple reaches everything 1 ring out, then 2 rings out, then 3. BFS explores the map in the same rings: every station 1 stop from the start, then every station 2 stops away, and so on.</p>
<p>It uses a <a href="#/topic/dsa-words#w-queue">queue</a>: a waiting line where the first one in is the first one out, like a ticket counter. Stations found early (near the start) leave the line before stations found later (further away). That is why the rings come out in order.</p>
<p><strong>Trace:</strong> fewest stops from station 0. "New" means not seen before: it gets its stop count and joins the back of the line straight away. "Seen" means it already has a count, so it is ignored.</p>
<div class="diagram"><pre>answer: stops from 0       take  its neighbours          waiting line
0:0                        -     -                       0
0:0 1:1 2:1                0     1 new, 2 new            1 2
0:0 1:1 2:1 3:2            1     0 seen, 2 seen, 3 new   2 3
0:0 1:1 2:1 3:2 4:2        2     0 seen, 1 seen, 4 new   3 4
0:0 1:1 2:1 3:2 4:2 5:3    3     1 seen, 5 new           4 5
(no change)                4     2 seen                  5
(no change)                5     3 seen                  (empty)

Each station joined the line once. Each list was read once.
Answer: 0:0  1:1  2:1  3:2  4:2  5:3</pre></div>
<p><strong>Why the first visit is the shortest:</strong> everything 1 stop away joins the line before anything 2 stops away, because 2-stop stations are only found <em>from</em> 1-stop stations. So when a station is first found, no shorter route can still be waiting in the line.</p>
<p><strong>The queue in JavaScript:</strong> a plain array plus a number called <code>head</code>, the position of the next station to take out. "Take out" means read <code>queue[head]</code> and add 1 to <code>head</code>. Nothing is removed from the array. In the trace, the array ends as <code>[0, 1, 2, 3, 4, 5]</code> and <code>head</code> ends at 6.</p>
<p>Why not <code>queue.shift()</code>? <code>shift()</code> removes the first item and slides every other item one place to the left. For a long queue that is one move per item, every time. In Node, draining a 100,000-item queue with <code>shift()</code> took about 0.6 seconds, and 400,000 items about 10 seconds (four times the items, sixteen times the time: that is O(n²) growth). The <code>head</code> index drained them in about a millisecond. Engines sometimes make <code>shift()</code> cheap for small arrays, but you can't rely on it.</p>
<pre><code class="language-js">// BFS template: fewest stops from start to every reachable station.
// graph is a Map: station -&gt; list of neighbours.
function bfs(graph, start) {
  const stops = new Map(); // station -&gt; fewest stops; also our "visited" record
  stops.set(start, 0);
  const queue = [start];
  let head = 0; // index of the next station to take out of the queue
  while (head &lt; queue.length) {
    const station = queue[head];
    head = head + 1; // "take out" = move head forward; O(1), unlike shift()
    const neighbours = graph.get(station) ?? []; // a station with no tracks has no entry
    for (const next of neighbours) {
      if (!stops.has(next)) {
        stops.set(next, stops.get(station) + 1); // mark it NOW, as it joins the queue
        queue.push(next);
      }
    }
  }
  return stops;
}
const metro = new Map([
  [0, [1, 2]], [1, [0, 2, 3]], [2, [0, 1, 4]],
  [3, [1, 5]], [4, [2]], [5, [3]],
]);
console.log(bfs(metro, 0)); // Map(6) { 0 =&gt; 0, 1 =&gt; 1, 2 =&gt; 1, 3 =&gt; 2, 4 =&gt; 2, 5 =&gt; 3 }</code></pre>
<p><strong>Cost:</strong> time O(V + E): each reachable station joins the queue once and each track is looked at once from each end. Space O(V) for the <code>stops</code> map and the queue.</p>

<h3>DFS — recursion or stack</h3>
<p><strong>The picture:</strong> exploring a cave. Follow one tunnel as deep as it goes. At a dead end, walk back to the last fork and try the next tunnel there. DFS (<a href="#/topic/dsa-words#w-dfs">depth-first search</a>, "depth" because it goes deep first) explores the metro map the same way.</p>
<p>The "walk back to the last fork" memory is a <a href="#/topic/dsa-words#w-stack">stack</a>: a pile where the last thing added is the first taken off, like a stack of plates. With <a href="#/topic/dsa-words#w-recursion">recursion</a> (a function that calls itself), JavaScript's own <a href="#/topic/dsa-words#w-call-stack">call stack</a> is that pile. You can also keep your own array as the stack.</p>
<p><strong>Trace:</strong> recursive DFS from station 0. Neighbours are tried in list order: 0: [1, 2], 1: [0, 2, 3], 2: [0, 1, 4], 3: [1, 5], 4: [2], 5: [3]. The last column is the call stack: the path of open calls.</p>
<div class="diagram"><pre>visit order (answer)   at  what happens                  open calls
0                      0   start at 0                    0
0 1                    1   0 -&gt; 1 is new: go in          0 1
0 1 2                  2   1 -&gt; 0 seen, 1 -&gt; 2 new       0 1 2
0 1 2 4                4   2 -&gt; 0, 1 seen, 2 -&gt; 4 new    0 1 2 4
0 1 2 4                2   4 -&gt; 2 seen: 4 done, back     0 1 2
0 1 2 4                1   2 has nothing new: back       0 1
0 1 2 4 3              3   1 -&gt; 3 new: go in             0 1 3
0 1 2 4 3 5            5   3 -&gt; 1 seen, 3 -&gt; 5 new       0 1 3 5
0 1 2 4 3 5            0   5, 3, 1 have nothing new      0
(done)                 -   0 -&gt; 2 seen: 0 done           (none)

Finish order (when each call ends): 4 2 5 3 1 0</pre></div>
<p>The <em>finish order</em> matters later: reversed, it gives a <a href="#/topic/dsa-words#w-topological-sort">topological order</a> on a one-way graph with no loops.</p>
<pre><code class="language-js">// DFS, two ways. graph is a Map: station -&gt; list of neighbours.

// 1. Recursive: short, but each step deeper is one more nested call.
function dfs(graph, station, visited) {
  if (visited.has(station)) {
    return; // already explored: stop, or we would loop forever
  }
  visited.add(station);
  // "pre-order" work goes here: we have just arrived at this station
  const neighbours = graph.get(station) ?? [];
  for (const next of neighbours) {
    dfs(graph, next, visited); // go deep before trying the next neighbour
  }
  // "post-order" work goes here: everything reachable from it is done
}

// 2. Iterative: our own array is the stack, so no deep nesting of calls.
function dfsWithStack(graph, start) {
  const visited = new Set();
  const order = [];
  const stack = [start];
  while (stack.length &gt; 0) {
    const station = stack.pop(); // take the most recently added station
    if (visited.has(station)) {
      continue; // it was pushed twice (from two neighbours); skip the copy
    }
    visited.add(station);
    order.push(station);
    const neighbours = graph.get(station) ?? [];
    for (const next of neighbours) {
      if (!visited.has(next)) {
        stack.push(next);
      }
    }
  }
  return order;
}

const metro = new Map([
  [0, [1, 2]], [1, [0, 2, 3]], [2, [0, 1, 4]],
  [3, [1, 5]], [4, [2]], [5, [3]],
]);
const seen = new Set();
dfs(metro, 0, seen);
console.log([...seen]); // [0, 1, 2, 4, 3, 5]
console.log(dfsWithStack(metro, 0)); // [0, 2, 4, 1, 3, 5]</code></pre>
<p>The two orders differ. The stack version takes the <em>last</em> neighbour pushed first, so from 0 it goes to 2 before 1. Both visit every reachable station once. If you need the same order as recursion, push the neighbours in reverse.</p>
<p><strong>Why the iterative version exists:</strong> each recursive call uses a slot on JavaScript's call stack, and Node's default stack holds only about 6,000–10,000 nested calls. A long chain of stations (or a big grid) can go deeper than that and crash with "Maximum call stack size exceeded", a <a href="#/topic/dsa-words#w-stack-overflow">stack overflow</a>. Your own array can grow to millions of items.</p>
<p><strong>Cost (both):</strong> time O(V + E). Space O(V) for <code>visited</code>. The recursive call stack is up to O(V) deep. The iterative stack can hold up to O(E) entries, because a station can be pushed once from each neighbour before it is visited.</p>

<h3>Visited tracking — the universal rule</h3>
<p>The map has loops: 0 → 1 → 2 → 0 is a <a href="#/topic/dsa-words#w-cycle">cycle</a>. Without a <a href="#/topic/dsa-words#w-visited">visited</a> record, a search goes 0 → 1 → 2 → 0 → 1 → … forever. It is like marking each cave room with chalk so you know you have been there. Three common forms:</p>
<ul>
  <li><strong>A Set:</strong> for any kind of key: strings, objects, numbers with gaps.</li>
  <li><strong>A true/false array:</strong> for stations numbered 0 .. V − 1. A little faster and lighter than a Set.</li>
  <li><strong>Three states (white / grey / black):</strong> for finding loops in a one-way graph. White = not seen yet. Grey = "I am inside this station's call right now" (it is on the current path). Black = finished. Reaching a grey station means you came back to your own path: a loop.</li>
</ul>
<p>Here is the three-state idea traced on a one-way graph with arrows 0 → 1, 1 → 2, 2 → 0:</p>
<div class="diagram"><pre>loop found? (answer)  at  colours 0 1 2   what happens
no                    0   G W W           start: 0 turns grey
no                    1   G G W           0 -&gt; 1 is white: go in
no                    2   G G G           1 -&gt; 2 is white: go in
YES                   2   G G G           2 -&gt; 0 is GREY: 0 is still on
                                          the current path, so the
                                          arrows lead back into it

W = white (not seen)  G = grey (on the current path)  B = black (done)
Without the arrow 2 -&gt; 0, station 2 would turn black, then 1, then 0,
and no grey station would ever be met again: no loop.</pre></div>

<h3>Topological sort</h3>
<p><strong>The picture:</strong> getting dressed. Socks before shoes. Shirt before tie. Any order that respects all the "before" rules is fine. A <a href="#/topic/dsa-words#w-topological-sort">topological sort</a> is such an order. ("Topological" here just means "about how things are connected".)</p>
<p>It only exists for a <a href="#/topic/dsa-words#w-dag">DAG</a>, a <em>directed acyclic graph</em>: arrows are one-way and there is no loop. If shoes needed socks and socks needed shoes, no order would work. There are two ways to compute it:</p>
<ol>
  <li><strong>Kahn's algorithm</strong> (a BFS idea). Count each task's unmet prerequisites; that count is its <a href="#/topic/dsa-words#w-degree">in-degree</a> (arrows coming in). Put every task with 0 in a queue. Take one out, add it to the order, and lower the count of everything that depended on it. Any task that drops to 0 joins the queue. <strong>If the order ends with fewer than V tasks, there is a cycle</strong>: the tasks in the loop never reach 0.</li>
  <li><strong>DFS finish order, reversed.</strong> Run DFS; when a task's call finishes, all tasks after it are already done, so push it onto a list. Reverse the list at the end. A grey task met during the DFS means a cycle.</li>
</ol>
<p><strong>Trace (Kahn's):</strong> four courses. 0 = JS basics, 1 = Arrays, 2 = Hashing, 3 = Graphs. Rules: 0 → 1, 0 → 2, 1 → 3, 2 → 3 ("0 before 1", and so on).</p>
<div class="diagram"><pre>order (answer)  take  lowers                 in-degree 0 1 2 3   ready
-               -     -                                0 1 1 2   0
0               0     1 to 0, 2 to 0                   - 0 0 2   1 2
0 1             1     3 to 1                           - - 0 1   2
0 1 2           2     3 to 0                           - - - 0   3
0 1 2 3         3     -                                - - - -   (empty)

4 of 4 courses placed: no cycle. Answer: 0, 1, 2, 3

Now add the rule 3 -&gt; 1 ("Graphs before Arrays"). Course 1 starts at 2.
0               0     1 to 1, 2 to 0                   - 1 0 2   2
0 2             2     3 to 1                           - 1 - 1   (empty)
Only 2 of 4 placed: 1 and 3 wait for each other. That is the cycle.</pre></div>

<h3>Dijkstra: the cheapest route when tracks have costs</h3>
<p>BFS counts <em>stops</em>. Real journeys care about <em>minutes</em>, and tracks take different times: a <a href="#/topic/dsa-words#w-weighted">weighted</a> graph. Dijkstra's algorithm (named after Edsger Dijkstra) answers "fewest minutes from the start to every station".</p>
<p><strong>The idea:</strong> keep a best-known time for every station (start = 0, the rest = ∞, "not reached"). Repeatedly pick the unsettled station with the smallest best-known time. Nothing can reach it more cheaply later, <em>because no track has a negative time</em>, so it is settled. Then check its tracks: "would going through here be quicker?" If yes, update that neighbour. That update is called <strong>relaxing</strong> an edge.</p>
<p>To find "the smallest time" fast, Dijkstra keeps (time, station) pairs in a min-<a href="#/topic/dsa-words#w-heap">heap</a>, a structure that always hands you the smallest item in O(log n). It does not delete old pairs when a station gets cheaper. It just adds the new pair and later skips the old, <em>stale</em> one when it comes out. This is <a href="#/topic/dsa-words#w-lazy-deletion">lazy deletion</a>.</p>
<div class="diagram"><pre>   (0)----4----(1)----1----(3)----3----(4)
     \         /           /
      1       2           /
       \     /           /
        (2)------5------+
tracks (minutes): 0-1:4  0-2:1  1-2:2  1-3:1  2-3:5  3-4:3

best (answer)  take   cheaper routes found       heap after (time,stn)
0 ∞ ∞ ∞ ∞      -      start                      (0,0)
0 4 1 ∞ ∞      (0,0)  1: 0+4=4   2: 0+1=1        (1,2) (4,1)
0 3 1 6 ∞      (1,2)  1: 1+2=3   3: 1+5=6        (3,1) (4,1) (6,3)
0 3 1 4 ∞      (3,1)  3: 3+1=4                   (4,1) (4,3) (6,3)
0 3 1 4 ∞      (4,1)  stale: 4 &gt; best 3, skip    (4,3) (6,3)
0 3 1 4 7      (4,3)  4: 4+3=7                   (6,3) (7,4)
0 3 1 4 7      (6,3)  stale: 6 &gt; best 4, skip    (7,4)
0 3 1 4 7      (7,4)  nothing cheaper            (empty)

Answer: 0:0  1:3 (via 2)  2:1  3:4  4:7
The direct track 0-1 (4 min) lost to 0-2-1 (1 + 2 = 3 min).</pre></div>
<p><strong>Cost:</strong> each track can add one pair to the heap, and each heap step costs O(log V). So time is O((V + E) log V). Space is O(V + E): the best-time array plus up to one heap pair per track.</p>
<p><strong>Why negative tracks break it:</strong> "settled means final" is only true if every track adds time. A track with −10 minutes (say, a refund) could make an already-settled station cheaper later. See <a href="#/topic/dsa-graphs#bug-4">Pitfalls, Bug 4</a> for a run that shows the wrong answer.</p>

<h3>Union-Find mental model</h3>
<p><strong>The picture:</strong> companies merging. Every employee knows their boss, and bosses have bosses, up to one top boss. To ask "do Asha and Ravi now work for the same company?", each follows the chain up to their top boss, and you compare the two answers.</p>
<p><a href="#/topic/dsa-words#w-union-find">Union-find</a> (also called DSU, "disjoint set union": groups that never overlap) works the same way. It keeps an array <code>parent</code>; each item points to its "boss". A top boss points to itself and is called the <em>root</em>, the name of the group.</p>
<ul>
  <li><strong>find(x):</strong> follow <code>parent</code> from x until you reach the root. Return the root.</li>
  <li><strong>union(a, b):</strong> find both roots. If they differ, make one root the boss of the other. Two groups become one.</li>
</ul>
<p>Two tricks keep the chains short:</p>
<ul>
  <li><strong>Path compression:</strong> after a find, point every item you passed straight at the root. Next time, it is one step.</li>
  <li><strong>Union by rank:</strong> <em>rank</em> is a rough height of a group's tree. Put the shorter tree under the taller one, so trees stay flat.</li>
</ul>
<p>With both tricks, any sequence of m calls on n items costs O(m × α(n)). α is the <em>inverse Ackermann function</em>, which grows so slowly that it is at most 4 for any n that fits in a computer. So each call is <strong>practically constant</strong> time, though not strictly O(1). With only one of the two tricks it is O(log n) per call (worst case with rank alone, averaged over many calls with compression alone); with neither, a chain can be n long, so one call can cost O(n).</p>
<p><strong>Trace:</strong> 5 friends, 0 to 4. Each starts alone.</p>
<div class="diagram"><pre>groups (answer)   call        parent     rank       what happens
{0}{1}{2}{3}{4}   start       0 1 2 3 4  0 0 0 0 0  all are roots
{0 1}{2}{3}{4}    union(0,1)  0 0 2 3 4  1 0 0 0 0  tie: 1 joins 0
{0 1}{2 3}{4}     union(2,3)  0 0 2 2 4  1 0 1 0 0  tie: 3 joins 2
{0 1 2 3}{4}      union(1,3)  0 0 0 2 4  2 0 1 0 0  tie: 2 joins 0
{0 1 2 3}{4}      find(3)     0 0 0 0 4  2 0 1 0 0  3 -&gt; 2 -&gt; 0; now 3 -&gt; 0

Answer: 2 groups. find(1) = 0 and find(3) = 0, so 1 and 3 are together.
After compression, 3 points straight at 0: next time it is one step.</pre></div>
<p>Use union-find for:</p>
<ul>
  <li>Connected pieces of a graph when tracks are only ever <em>added</em>, never removed.</li>
  <li>Kruskal's MST: "would this track close a loop?" is "are both ends already in the same group?".</li>
  <li>"Have these two accounts been merged?" or "Is this network split into parts?"</li>
</ul>

<h3>How to recognise a graph question</h3>
<p>Many graph questions never use the word "graph". Look for:</p>
<ol>
  <li><strong>Things joined by pairwise links:</strong> people and friendships, cities and flights, words that differ by one letter, cells next to each other in a grid, tasks and "must come before" rules.</li>
  <li><strong>A question about routes or groups:</strong> "fewest steps", "can I reach", "how many separate groups", "is there a loop", "in what order".</li>
</ol>
<p>Then ask: are links one-way or two-way? Do they have costs? Are costs ever negative? The answers pick the tool.</p>

<h3>Pattern selection cheatsheet</h3>
<table>
  <thead><tr><th>The question says…</th><th>Reach for…</th></tr></thead>
  <tbody>
    <tr><td>"Shortest path" / "fewest steps", all links equal</td><td>BFS</td></tr>
    <tr><td>"Shortest path" with costs that are never negative</td><td>Dijkstra</td></tr>
    <tr><td>"Shortest path" with some negative costs</td><td>Bellman-Ford</td></tr>
    <tr><td>Shortest path between <em>every</em> pair ("all-pairs")</td><td>Floyd-Warshall</td></tr>
    <tr><td>"Connected components", "number of islands", "provinces"</td><td>BFS/DFS sweep from every unvisited start, or union-find</td></tr>
    <tr><td>"Order tasks with dependencies", "prerequisites"</td><td>Topological sort (Kahn's or DFS)</td></tr>
    <tr><td>"Detect a cycle", one-way links</td><td>DFS with white / grey / black</td></tr>
    <tr><td>"Detect a cycle", two-way links</td><td>DFS that skips the parent, or union-find</td></tr>
    <tr><td>"Split into two groups", "two-colour", "bipartite"</td><td>BFS/DFS colouring</td></tr>
    <tr><td>"Minimum spanning tree", "cheapest way to connect all"</td><td>Kruskal or Prim</td></tr>
    <tr><td>"Word ladder", "fewest transformations"</td><td>BFS over an <em>implicit</em> graph: the links are worked out on the fly, never stored</td></tr>
    <tr><td>"Network flow", "maximum matching"</td><td>Max-flow algorithms (rare in interviews)</td></tr>
  </tbody>
</table>
<p><strong>Red flags:</strong> if the links clearly form a tree (one parent each, no loops), the <a href="#/topic/dsa-trees">Trees</a> topic's simpler recursion is enough. If you only need the next-smallest item over and over, that is a <a href="#/topic/dsa-heaps">heap</a> question, not a graph one.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"BFS finds the shortest path, so it works for road distances too." It does not. BFS finds the fewest <em>tracks</em>. A route with 2 slow tracks (10 + 10 minutes) beats a route with 3 quick tracks (1 + 1 + 1 minutes) in BFS's eyes. As soon as tracks have different costs, use Dijkstra.</p>
</div>
` },


// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Every core graph routine, written as real code you can paste into Node. Each block is complete on its own, so blocks that need a graph carry their own small <code>buildGraph</code> helper. The first block explains that helper line by line; later copies are the same code without the comments. In each block the main function comes first, then any helper, then the calls.</p>

<h3>Build adjacency list from edges</h3>
<p>Most questions give you an <em>edge list</em>, like <code>[[0, 1], [0, 2]]</code>. Your first job is to turn it into an <a href="#/topic/dsa-words#w-adjacency-list">adjacency list</a>, so you can ask "who are station 3's neighbours?" without scanning every edge.</p>
<pre><code class="language-js">// Turn an edge list into an adjacency list.
// nodeCount: stations are numbered 0 .. nodeCount - 1.
// edges: pairs [from, to]. isDirected: true if tracks are one-way.
function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]); // a fresh empty neighbour list for every station
  }
  for (const [from, to] of edges) {
    graph[from].push(to); // the track from -&gt; to
    if (!isDirected) {
      graph[to].push(from); // two-way: also store to -&gt; from
    }
  }
  return graph;
}

// The same idea when stations have names instead of numbers.
function buildGraphFromNames(edges, isDirected) {
  const graph = new Map();
  for (const [from, to] of edges) {
    if (!graph.has(from)) {
      graph.set(from, []); // first time we meet this name
    }
    if (!graph.has(to)) {
      graph.set(to, []); // so stations with no outgoing track still appear
    }
    graph.get(from).push(to);
    if (!isDirected) {
      graph.get(to).push(from);
    }
  }
  return graph;
}

console.log(buildGraph(4, [[0, 1], [0, 2], [2, 3]], false)); // [[1, 2], [0], [0, 3], [2]]
console.log(buildGraph(4, [[0, 1], [0, 2], [2, 3]], true)); // [[1, 2], [], [3], []]
console.log(buildGraphFromNames([["Home", "Office"]], true)); // Map(2) { 'Home' =&gt; ['Office'], 'Office' =&gt; [] }</code></pre>
<p><strong>Walkthrough:</strong> the first loop makes one empty list per station (a fresh <code>[]</code> each time, never a shared one). The second loop reads each edge once and adds it to the list of its starting station. For two-way tracks it adds the reverse too, so each two-way edge appears twice in total.</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V + E): V lists holding E entries (2E for two-way).</p>

<h3>BFS for shortest unweighted path</h3>
<p>Fewest stops from <code>start</code> to <code>end</code>, and the actual route. Besides each station's stop count, remember <em>which station you came from</em> (<code>cameFrom</code>). At the end, walk those links backwards from <code>end</code> to rebuild the route.</p>
<pre><code class="language-js">function shortestPath(graph, start, end) {
  const stops = new Array(graph.length).fill(-1); // -1 = not reached yet (also our visited mark)
  const cameFrom = new Array(graph.length).fill(-1); // the station we reached each one from
  stops[start] = 0;
  const queue = [start];
  let head = 0; // index of the next station to take out
  while (head &lt; queue.length) {
    const station = queue[head];
    head = head + 1;
    if (station === end) {
      break; // first time we take out end = fewest stops; stop early
    }
    for (const next of graph[station]) {
      if (stops[next] === -1) {
        stops[next] = stops[station] + 1; // mark on enqueue
        cameFrom[next] = station;
        queue.push(next);
      }
    }
  }
  if (stops[end] === -1) {
    return null; // end is in a different piece of the map: no route
  }
  const path = [];
  let current = end;
  while (current !== -1) {
    path.push(current); // walk back: end, its cameFrom, that one's cameFrom, ...
    current = cameFrom[current];
  }
  path.reverse(); // we collected it backwards
  return path;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

const metro = buildGraph(7, [[0, 1], [0, 2], [1, 2], [1, 3], [3, 5], [2, 4]], false);
console.log(shortestPath(metro, 0, 5)); // [0, 1, 3, 5]
console.log(shortestPath(metro, 0, 6)); // null  (station 6 has no tracks)</code></pre>
<p><strong>Walkthrough:</strong> this is the BFS from the Mental Model with two additions. <code>cameFrom</code> records each station's "previous stop", set at the same moment as its stop count. The early <code>break</code> stops once <code>end</code> comes out of the queue, since its count can no longer improve. The start station's <code>cameFrom</code> stays −1, which ends the walk back.</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V) for <code>stops</code>, <code>cameFrom</code> and the queue.</p>

<h3>DFS — connected components count</h3>
<p>A <a href="#/topic/dsa-words#w-connected-component">connected component</a> is one separate piece of the map: you can travel anywhere inside it, but not to another piece. Count them by trying every station as a start. Each time you find an unvisited one, that is a new piece: explore all of it with DFS, then add 1.</p>
<pre><code class="language-js">function countComponents(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, false);
  const visited = new Array(nodeCount).fill(false);
  function explore(station) {
    if (visited[station]) {
      return;
    }
    visited[station] = true;
    for (const next of graph[station]) {
      explore(next); // mark everything in this piece
    }
  }
  let pieces = 0;
  for (let station = 0; station &lt; nodeCount; station++) {
    if (!visited[station]) {
      explore(station); // a station no earlier piece reached: a new piece
      pieces = pieces + 1;
    }
  }
  return pieces;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(countComponents(5, [[0, 1], [1, 2], [3, 4]])); // 2  ({0,1,2} and {3,4})
console.log(countComponents(3, [])); // 3  (three lonely stations)</code></pre>
<p><strong>Walkthrough:</strong> the outer <code>for</code> loop is the "sweep". It is what makes the code handle a map in several pieces. A single DFS from station 0 would only ever see station 0's piece.</p>
<p><strong>Cost:</strong> time O(V + E): each station is explored once and each edge read twice. Space O(V) for <code>visited</code>, plus the recursion depth, which can reach O(V) on a long chain. For very large inputs use the stack version of DFS.</p>

<h3>Cycle detection — undirected (Union-Find)</h3>
<p>For two-way tracks: read the tracks one by one and keep groups of joined stations. If a new track joins two stations that are <em>already</em> in the same group, there was already a route between them, so this track closes a loop.</p>
<pre><code class="language-js">function hasCycleUndirected(nodeCount, edges) {
  const parent = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    parent.push(node); // everyone starts as the root of their own group
  }
  for (const [a, b] of edges) {
    const rootA = findRoot(parent, a);
    const rootB = findRoot(parent, b);
    if (rootA === rootB) {
      return true; // already connected, so this track closes a loop
    }
    parent[rootA] = rootB; // merge the two groups
  }
  return false;
}

function findRoot(parent, item) {
  let current = item;
  while (parent[current] !== current) {
    const grandparent = parent[parent[current]];
    parent[current] = grandparent; // "path halving": skip a level as we climb
    current = grandparent;
  }
  return current;
}

console.log(hasCycleUndirected(3, [[0, 1], [1, 2], [2, 0]])); // true   (a triangle)
console.log(hasCycleUndirected(4, [[0, 1], [1, 2], [2, 3]])); // false  (a straight line)
console.log(hasCycleUndirected(1, [[0, 0]])); // true   (a self-loop is a 1-track loop)</code></pre>
<p><strong>Walkthrough:</strong> <code>findRoot</code> climbs from an item to its group's root. On the way it points each item at its grandparent ("path halving", a light form of path compression), so later climbs are shorter. The merge line simply hangs one root under the other.</p>
<p><strong>Cost:</strong> this short version uses path halving but not union by rank, so each call is O(log V) averaged over many calls, and the whole run is O(E log V). Add union by rank (the full version is further down) to get α(V) per call: practically constant. Space O(V) for <code>parent</code>.</p>

<h3>Cycle detection — directed (white/gray/black DFS)</h3>
<p>For one-way tracks, the undirected trick is wrong: 0 → 1, 0 → 2, 1 → 2 is not a loop (you can't get back to 0), but union-find would say 1 and 2 were already connected. Use the three colours from the Mental Model instead: a loop exists exactly when DFS reaches a grey station, one that is still on the current path.</p>
<pre><code class="language-js">const WHITE = 0; // not visited yet
const GREY = 1; // on the current DFS path (its call has not finished)
const BLACK = 2; // finished: everything reachable from it has been explored

function hasCycleDirected(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, true);
  const colour = new Array(nodeCount).fill(WHITE);
  function visit(station) {
    colour[station] = GREY;
    for (const next of graph[station]) {
      if (colour[next] === GREY) {
        return true; // an arrow back into the current path: a loop
      }
      if (colour[next] === WHITE &amp;&amp; visit(next)) {
        return true; // a loop was found deeper down
      }
      // BLACK: already fully explored from another path, no loop through it
    }
    colour[station] = BLACK;
    return false;
  }
  for (let station = 0; station &lt; nodeCount; station++) {
    if (colour[station] === WHITE &amp;&amp; visit(station)) {
      return true;
    }
  }
  return false;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(hasCycleDirected(3, [[0, 1], [1, 2], [2, 0]])); // true
console.log(hasCycleDirected(3, [[0, 1], [0, 2], [1, 2]])); // false (two routes to 2, but no way back)</code></pre>
<p><strong>Why black is not a loop:</strong> in the second call, DFS goes 0 → 1 → 2, finishes 2 (black), then back at 0 it looks at 2 again. 2 is black, not grey: it was reached by another route but is not on the current path. A plain visited set can't tell those two cases apart, which is why it gives false alarms.</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V) for colours plus up to O(V) recursion depth.</p>

<h3>Topological sort — Kahn's (BFS, in-degree)</h3>
<p>Kahn's algorithm: count each task's unmet prerequisites (its <a href="#/topic/dsa-words#w-degree">in-degree</a>). Start with the tasks that have none. Each time you do a task, its dependants have one fewer unmet prerequisite.</p>
<pre><code class="language-js">function topoSort(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, true); // edge [a, b] means "a before b"
  const inDegree = new Array(nodeCount).fill(0);
  for (const [, after] of edges) {
    inDegree[after] = inDegree[after] + 1; // one more prerequisite for "after"
  }
  const queue = [];
  for (let task = 0; task &lt; nodeCount; task++) {
    if (inDegree[task] === 0) {
      queue.push(task); // nothing to wait for: ready now
    }
  }
  const order = [];
  let head = 0;
  while (head &lt; queue.length) {
    const task = queue[head];
    head = head + 1;
    order.push(task);
    for (const next of graph[task]) {
      inDegree[next] = inDegree[next] - 1; // one of its prerequisites is done
      if (inDegree[next] === 0) {
        queue.push(next); // all its prerequisites are done
      }
    }
  }
  if (order.length &lt; nodeCount) {
    return []; // some tasks never became ready: they sit on a cycle
  }
  return order;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(topoSort(4, [[0, 1], [0, 2], [1, 3], [2, 3]])); // [0, 1, 2, 3]
console.log(topoSort(4, [[0, 1], [0, 2], [1, 3], [2, 3], [3, 1]])); // []  (1 and 3 wait on each other)</code></pre>
<p><strong>Walkthrough:</strong> this is the Mental Model trace in code. The final length check is the cycle test: on a loop, every task is waiting for another task in the loop, so none of them ever reaches 0.</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V + E) for the graph, plus O(V) for <code>inDegree</code>, the queue and <code>order</code>.</p>

<h3>Topological sort — DFS postorder</h3>
<p>DFS version: a task's call finishes only after every task that must come after it has finished. So the <em>finish order</em> lists tasks "last first". Reverse it to get a valid order. The grey colour catches cycles, as in the directed cycle check.</p>
<pre><code class="language-js">const WHITE = 0;
const GREY = 1;
const BLACK = 2;

function topoSortDFS(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, true);
  const colour = new Array(nodeCount).fill(WHITE);
  const finished = []; // tasks in the order their DFS calls end
  let foundCycle = false;
  function visit(task) {
    colour[task] = GREY;
    for (const next of graph[task]) {
      if (colour[next] === GREY) {
        foundCycle = true; // arrow back into the current path
      } else if (colour[next] === WHITE) {
        visit(next);
      }
    }
    colour[task] = BLACK;
    finished.push(task); // everything after this task is already in the list
  }
  for (let task = 0; task &lt; nodeCount; task++) {
    if (colour[task] === WHITE) {
      visit(task); // the sweep: covers tasks with no link to task 0
    }
  }
  if (foundCycle) {
    return []; // no valid order exists
  }
  finished.reverse(); // "last first" becomes "first first"
  return finished;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(topoSortDFS(4, [[0, 1], [0, 2], [1, 3], [2, 3]])); // [0, 2, 1, 3]
console.log(topoSortDFS(2, [[0, 1], [1, 0]])); // []</code></pre>
<p>The answer <code>[0, 2, 1, 3]</code> differs from Kahn's <code>[0, 1, 2, 3]</code>. Both are valid: a DAG often has many correct orders. (The original version of this code threw an error on a cycle; this one returns <code>[]</code>, the same signal Kahn's uses.)</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V + E) for the graph, O(V) for colours and the list, plus up to O(V) recursion depth.</p>

<h3>Bipartite check (BFS 2-coloring)</h3>
<p><a href="#/topic/dsa-words#w-bipartite">Bipartite</a> means: can every station be painted red or blue so that every track joins a red station to a blue one? Like seating wedding guests at two tables so that no two who argue share a table. Paint the start red, its neighbours blue, their neighbours red, and so on with BFS. If a track ever joins two stations of the same colour, it can't be done.</p>
<pre><code class="language-js">function isBipartite(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, false);
  const colour = new Array(nodeCount).fill(-1); // -1 = not painted yet
  for (let start = 0; start &lt; nodeCount; start++) {
    if (colour[start] !== -1) {
      continue; // already painted as part of an earlier piece
    }
    colour[start] = 0; // a new piece: paint its first station colour 0
    const queue = [start];
    let head = 0;
    while (head &lt; queue.length) {
      const station = queue[head];
      head = head + 1;
      for (const next of graph[station]) {
        if (colour[next] === -1) {
          colour[next] = 1 - colour[station]; // the other colour: 0 -&gt; 1, 1 -&gt; 0
          queue.push(next);
        } else if (colour[next] === colour[station]) {
          return false; // a track between two same-coloured stations
        }
      }
    }
  }
  return true;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(isBipartite(4, [[0, 1], [1, 2], [2, 3], [3, 0]])); // true  (a square: 0,2 red; 1,3 blue)
console.log(isBipartite(3, [[0, 1], [1, 2], [2, 0]])); // false (a triangle: an odd loop)</code></pre>
<p><strong>Why a clash means an odd loop:</strong> colours alternate along every route. Going round a loop and returning to the same colour needs an even number of tracks. A triangle has 3, so the third station clashes.</p>
<p><strong>Cost:</strong> time O(V + E). Space O(V) for colours and the queue.</p>

<h3>Dijkstra — single-source shortest path (non-negative weights)</h3>
<p>"Single-source" means: from one start station to every other. JavaScript has no built-in heap, so the block includes a small min-heap of <code>[time, station]</code> pairs. This copy is commented; later copies are the same code without comments. (The <a href="#/topic/dsa-heaps">Heaps</a> topic explains heaps in full.)</p>
<pre><code class="language-js">// graph[station] = list of [neighbour, minutes] pairs.
function dijkstra(graph, start) {
  const best = new Array(graph.length).fill(Infinity); // Infinity = not reached
  best[start] = 0;
  const heap = new MinHeap();
  heap.push([0, start]);
  while (heap.size() &gt; 0) {
    const [time, station] = heap.pop(); // the cheapest pair still waiting
    if (time &gt; best[station]) {
      continue; // a stale pair: we already found a cheaper time for this station
    }
    for (const [next, minutes] of graph[station]) {
      const newTime = time + minutes;
      if (newTime &lt; best[next]) {
        best[next] = newTime; // "relax": a quicker way to reach next
        heap.push([newTime, next]); // the older, slower pair stays and goes stale
      }
    }
  }
  return best;
}

// A min-heap of [key, value] pairs, smallest key on top.
// It is a binary tree stored in an array: item i has children 2i+1 and 2i+2.
class MinHeap {
  constructor() {
    this.items = [];
  }
  size() {
    return this.items.length;
  }
  push(pair) {
    this.items.push(pair); // add at the bottom of the tree...
    let child = this.items.length - 1;
    while (child &gt; 0) {
      const parent = Math.floor((child - 1) / 2);
      if (this.items[parent][0] &lt;= this.items[child][0]) {
        break; // ...and bubble it up until its parent is not bigger
      }
      this.swap(parent, child);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0]; // the smallest pair
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last pair to the top...
      let parent = 0;
      while (true) { // ...and sink it until both children are bigger
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let smallest = parent;
        if (left &lt; this.items.length &amp;&amp; this.items[left][0] &lt; this.items[smallest][0]) {
          smallest = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.items[right][0] &lt; this.items[smallest][0]) {
          smallest = right;
        }
        if (smallest === parent) {
          break;
        }
        this.swap(parent, smallest);
        parent = smallest;
      }
    }
    return top;
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

// The weighted map from the Mental Model, two-way tracks.
const tracks = [[0, 1, 4], [0, 2, 1], [1, 2, 2], [1, 3, 1], [2, 3, 5], [3, 4, 3]];
const graph = [[], [], [], [], []];
for (const [a, b, minutes] of tracks) {
  graph[a].push([b, minutes]);
  graph[b].push([a, minutes]);
}
console.log(dijkstra(graph, 0)); // [0, 3, 1, 4, 7]</code></pre>
<p><strong>Walkthrough:</strong> the heap always hands back the cheapest waiting pair. If its time is worse than the best already recorded, it is stale and skipped. Otherwise the station is settled, and each of its tracks is checked for a quicker route. A station can sit in the heap several times; only its cheapest pair is used.</p>
<p><strong>Cost:</strong> time O((V + E) log V): up to one heap push per track, each O(log V). (The heap can hold up to E pairs, and log E is at most 2 log V, so it is still O(log V) per step.) Space O(V + E): the <code>best</code> array plus up to one heap pair per track. <strong>Only for tracks that are never negative.</strong></p>

<h3>Bellman-Ford — handles negative weights, detects negative cycles</h3>
<p>Bellman-Ford (Richard Bellman and Lester Ford) is the slow, safe option. It does not pick stations in a clever order. It simply re-checks <em>every</em> track, over and over. Any shortest route uses at most V − 1 tracks (more would repeat a station), and each full round fixes at least one more track of it. So V − 1 rounds are always enough.</p>
<p>A <em>negative cycle</em> is a loop whose costs add up to less than 0. Going round it again always makes the route cheaper, so there is no "shortest" route. Bellman-Ford spots it with one extra round: if anything still gets cheaper after V − 1 rounds, a negative cycle is reachable.</p>
<pre><code class="language-js">// edges: [from, to, cost] triples, one-way. Costs may be negative.
function bellmanFord(nodeCount, edges, start) {
  const best = new Array(nodeCount).fill(Infinity);
  best[start] = 0;
  for (let round = 1; round &lt;= nodeCount - 1; round++) {
    let changed = false;
    for (const [from, to, cost] of edges) {
      if (best[from] === Infinity) {
        continue; // can't reach "from" yet, so this track can't help
      }
      if (best[from] + cost &lt; best[to]) {
        best[to] = best[from] + cost; // relax this track
        changed = true;
      }
    }
    if (!changed) {
      break; // a whole round with no change: nothing will change later either
    }
  }
  for (const [from, to, cost] of edges) {
    if (best[from] !== Infinity &amp;&amp; best[from] + cost &lt; best[to]) {
      return null; // still improving after V - 1 rounds: a negative cycle
    }
  }
  return best;
}

console.log(bellmanFord(4, [[0, 1, 2], [0, 2, 5], [2, 1, -10], [1, 3, 1]], 0)); // [0, -5, 5, -4]
console.log(bellmanFord(3, [[0, 1, 1], [1, 2, -3], [2, 1, 1]], 0)); // null  (loop 1-2-1 costs -2)</code></pre>
<p><strong>Cost:</strong> time O(V × E): up to V − 1 rounds, each reading all E tracks. Space O(V) for <code>best</code>. Much slower than Dijkstra, so only use it when costs can be negative.</p>

<h3>Union-Find with path compression + union by rank</h3>
<p>The full <a href="#/topic/dsa-words#w-union-find">union-find</a>, with both speed tricks from the Mental Model. This copy is commented; later copies are the same code without comments.</p>
<pre><code class="language-js">class UnionFind {
  constructor(size) {
    this.parent = [];
    this.rank = [];
    for (let item = 0; item &lt; size; item++) {
      this.parent.push(item); // each item starts as the root of its own group
      this.rank.push(0); // a group of one has height 0
    }
  }
  find(item) {
    if (this.parent[item] !== item) {
      const root = this.find(this.parent[item]); // climb to the root...
      this.parent[item] = root; // ...then point straight at it (path compression)
    }
    return this.parent[item];
  }
  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) {
      return false; // already in the same group
    }
    if (this.rank[rootA] &lt; this.rank[rootB]) {
      this.parent[rootA] = rootB; // shorter tree goes under the taller one
    } else if (this.rank[rootA] &gt; this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA; // equal heights: pick one...
      this.rank[rootA] = this.rank[rootA] + 1; // ...and it grows one taller
    }
    return true;
  }
}

const groups = new UnionFind(5);
groups.union(0, 1);
groups.union(2, 3);
groups.union(1, 3);
console.log(groups.find(3) === groups.find(0)); // true  (same group)
console.log(groups.find(4) === groups.find(0)); // false (4 is alone)
console.log(groups.parent); // [0, 0, 0, 0, 4]</code></pre>
<p><strong>Walkthrough:</strong> these are the exact calls from the union-find trace in the Mental Model, and the final <code>parent</code> array matches it. <code>union</code> returns <code>true</code> only when it really merged two groups. Kruskal's MST uses that answer.</p>
<p><strong>Cost:</strong> α(n) per call, averaged over many calls: practically constant (α(n) is at most 4 for any real n). Space O(n) for the two arrays. Union by rank keeps trees O(log n) tall, so the recursive <code>find</code> never nests deeply.</p>

<h3>Kruskal's MST</h3>
<p>An <a href="#/topic/dsa-words#w-mst">MST</a> (minimum spanning tree) is the cheapest set of tracks that still connects every station. "Spanning" = reaches every station; "tree" = no loops (a loop would include a track you could drop). It always has exactly V − 1 tracks.</p>
<p>Kruskal's algorithm (Joseph Kruskal): sort all tracks from cheapest to dearest. Go through them in that order, and keep a track unless both its ends are already connected (then it would close a loop). Union-find answers "already connected?" instantly.</p>
<pre><code class="language-js">// edges: [from, to, cost] triples. Returns the MST's total cost, or null if disconnected.
function kruskal(nodeCount, edges) {
  const sorted = edges.slice(); // copy, so the caller's array keeps its order
  sorted.sort((x, y) =&gt; x[2] - y[2]); // cheapest track first
  const groups = new UnionFind(nodeCount);
  let totalCost = 0;
  let tracksUsed = 0;
  for (const [a, b, cost] of sorted) {
    if (groups.union(a, b)) { // true only if a and b were in different groups
      totalCost = totalCost + cost;
      tracksUsed = tracksUsed + 1;
      if (tracksUsed === nodeCount - 1) {
        break; // a tree on V stations has exactly V - 1 tracks
      }
    }
  }
  if (tracksUsed &lt; nodeCount - 1) {
    return null; // some station could not be connected
  }
  return totalCost;
}

class UnionFind {
  constructor(size) {
    this.parent = [];
    this.rank = [];
    for (let item = 0; item &lt; size; item++) {
      this.parent.push(item);
      this.rank.push(0);
    }
  }
  find(item) {
    if (this.parent[item] !== item) {
      const root = this.find(this.parent[item]);
      this.parent[item] = root;
    }
    return this.parent[item];
  }
  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) {
      return false;
    }
    if (this.rank[rootA] &lt; this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] &gt; this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] = this.rank[rootA] + 1;
    }
    return true;
  }
}

const tracks = [[0, 1, 4], [0, 2, 1], [1, 2, 2], [1, 3, 1], [2, 3, 5], [3, 4, 3]];
console.log(kruskal(5, tracks)); // 7  (tracks 0-2:1, 1-3:1, 1-2:2, 3-4:3)
console.log(kruskal(3, [[0, 1, 1]])); // null (station 2 is cut off)</code></pre>
<p><strong>Walkthrough:</strong> on the weighted map, sorted tracks are 0-2 (1), 1-3 (1), 1-2 (2), 3-4 (3), 0-1 (4), 2-3 (5). The first four join new groups and are kept: 1 + 1 + 2 + 3 = 7. That is 4 tracks for 5 stations, so it stops. 0-1 and 2-3 would have closed loops.</p>
<p><strong>Cost:</strong> time O(E log E) for the sort; the union-find part is nearly O(E). Space O(V) for union-find plus O(E) for the sorted copy. (The original sorted the caller's array in place. That changes the input; if that is allowed, skip the copy.)</p>

<h3>Number of Islands (grid as graph)</h3>
<p>A grid is a graph in disguise. Each cell is a station; its neighbours are the cells directly up, down, left and right. "Land" cells are <code>"1"</code>, water is <code>"0"</code>. An island is a <a href="#/topic/dsa-words#w-connected-component">connected component</a> of land. Count islands with the same sweep as counting components: find unvisited land, sink the whole island, add 1.</p>
<pre><code class="language-js">function numIslands(grid) {
  if (grid.length === 0) {
    return 0;
  }
  const rows = grid.length;
  const cols = grid[0].length;
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // down, up, right, left
  let islands = 0;
  for (let r = 0; r &lt; rows; r++) {
    for (let c = 0; c &lt; cols; c++) {
      if (grid[r][c] !== "1") {
        continue; // water, or land already sunk
      }
      islands = islands + 1; // new island found: now sink all of it
      grid[r][c] = "0"; // sinking = marking visited, so no extra array is needed
      const stack = [[r, c]];
      while (stack.length &gt; 0) {
        const [row, col] = stack.pop();
        for (const [dr, dc] of steps) {
          const nextRow = row + dr;
          const nextCol = col + dc;
          const inside = nextRow &gt;= 0 &amp;&amp; nextRow &lt; rows &amp;&amp; nextCol &gt;= 0 &amp;&amp; nextCol &lt; cols;
          if (inside &amp;&amp; grid[nextRow][nextCol] === "1") {
            grid[nextRow][nextCol] = "0"; // mark when pushed, so it is pushed once
            stack.push([nextRow, nextCol]);
          }
        }
      }
    }
  }
  return islands;
}

const grid = [
  ["1", "1", "0", "0"],
  ["1", "0", "0", "1"],
  ["0", "0", "1", "1"],
];
console.log(numIslands(grid)); // 2
const bigLand = [];
for (let r = 0; r &lt; 300; r++) {
  bigLand.push(new Array(300).fill("1")); // one 90,000-cell island
}
console.log(numIslands(bigLand)); // 1  (no stack overflow: our own stack)</code></pre>
<p><strong>Walkthrough:</strong> instead of a separate visited array, the code turns visited land into water. That saves memory but <strong>changes the caller's grid</strong>; copy the grid first if they need it back. It uses its own stack instead of recursion. The original recursive version crashed with "Maximum call stack size exceeded" on a 100 × 100 all-land grid when run in Node, because one island can be thousands of cells deep.</p>
<p><strong>Cost:</strong> time O(rows × cols): each cell is pushed at most once and checks 4 neighbours. Space O(rows × cols) in the worst case for the stack (a grid that is all land).</p>
` },


// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea, a short trace, code you can paste into Node, and its cost in words. Blocks that need a heap or union-find carry their own copy, without comments (the commented copies are in Mechanics).</p>

<h3 id="ex-1">Example 1: Course Schedule (cycle in directed graph)</h3>
<p><strong>The problem:</strong> There are <code>n</code> courses, numbered 0 to n − 1. Each rule <code>[a, b]</code> says "you must take b before a". Can you finish every course? (LeetCode 207.)</p>
<p><strong>The idea:</strong> Courses are stations; each rule is a one-way arrow b → a. You can finish everything exactly when the arrows have no loop. Run Kahn's algorithm (topological sort by in-degree) and count how many courses you manage to take. If it is fewer than n, some courses wait on each other forever.</p>
<div class="diagram"><pre>n = 4, rules [[1,0], [2,0], [3,1], [3,2]]  -&gt;  arrows 0-&gt;1, 0-&gt;2, 1-&gt;3, 2-&gt;3

taken (answer)  take  unmet prerequisites 0 1 2 3   ready
0               -                         0 1 1 2   0
1               0                         - 0 0 2   1 2
2               1                         - - 0 1   2
3               2                         - - - 0   3
4               3                         - - - -   (empty)
4 of 4 taken -&gt; true

rules [[1,0], [0,1]]: both courses start with 1 unmet prerequisite.
Nothing is ever ready, 0 of 2 taken -&gt; false</pre></div>
<pre><code class="language-js">function canFinish(courseCount, prerequisites) {
  const unlocks = []; // unlocks[b] = courses that need b
  for (let course = 0; course &lt; courseCount; course++) {
    unlocks.push([]);
  }
  const unmet = new Array(courseCount).fill(0); // unmet prerequisites per course
  for (const [course, before] of prerequisites) {
    unlocks[before].push(course); // arrow before -&gt; course
    unmet[course] = unmet[course] + 1;
  }
  const queue = [];
  for (let course = 0; course &lt; courseCount; course++) {
    if (unmet[course] === 0) {
      queue.push(course); // can be taken right away
    }
  }
  let taken = 0;
  let head = 0;
  while (head &lt; queue.length) {
    const course = queue[head];
    head = head + 1;
    taken = taken + 1;
    for (const next of unlocks[course]) {
      unmet[next] = unmet[next] - 1;
      if (unmet[next] === 0) {
        queue.push(next); // its last prerequisite just got done
      }
    }
  }
  return taken === courseCount; // fewer means a loop of prerequisites
}

console.log(canFinish(4, [[1, 0], [2, 0], [3, 1], [3, 2]])); // true
console.log(canFinish(2, [[1, 0], [0, 1]])); // false</code></pre>
<p><strong>Cost:</strong> time O(V + E), V = courses and E = rules. Space O(V + E) for the <code>unlocks</code> lists, plus O(V) for the counts and the queue. (Course Schedule II asks for the order itself: push each taken course into an array and return it, or <code>[]</code> on a loop.)</p>

<h3 id="ex-2">Example 2: Word Ladder (BFS on implicit graph)</h3>
<p><strong>The problem:</strong> Turn <code>"hit"</code> into <code>"cog"</code> by changing one letter at a time. Every word in between must be in the given word list. How many words are in the shortest such chain, counting both ends? (LeetCode 127. Return 0 if it can't be done.)</p>
<p><strong>The idea:</strong> Each word is a station. Two words are joined by a track if they differ in exactly one letter. Nobody gives you this graph; it is <em>implicit</em>: you work out a word's neighbours on the spot by trying all 26 letters in each position. "Shortest chain" = fewest steps = BFS. Removing a word from the dictionary set when it joins the queue is the visited mark.</p>
<div class="diagram"><pre>words: hot dot dog lot log cog       start: hit     goal: cog

chain length (answer)  words at this ring        found from
1                      hit                       (start)
2                      hot                       hit: h_t -&gt; hot
3                      dot  lot                  hot: _ot -&gt; dot, lot
4                      dog  log                  dot -&gt; dog, lot -&gt; log
5                      cog                       dog -&gt; cog  (goal!)
Answer: 5   (hit -&gt; hot -&gt; dot -&gt; dog -&gt; cog)</pre></div>
<pre><code class="language-js">function ladderLength(beginWord, endWord, wordList) {
  const unused = new Set(wordList); // words we may still step onto
  if (!unused.has(endWord)) {
    return 0; // the goal is not even allowed
  }
  unused.delete(beginWord); // never step back onto the start
  const queue = [[beginWord, 1]]; // [word, chain length so far]
  let head = 0;
  while (head &lt; queue.length) {
    const [word, length] = queue[head];
    head = head + 1;
    if (word === endWord) {
      return length;
    }
    for (let i = 0; i &lt; word.length; i++) {
      for (let code = 97; code &lt;= 122; code++) { // character codes for "a" .. "z"
        const letter = String.fromCharCode(code);
        const next = word.slice(0, i) + letter + word.slice(i + 1); // change letter i
        if (unused.has(next)) {
          unused.delete(next); // visited: mark it as it joins the queue
          queue.push([next, length + 1]);
        }
      }
    }
  }
  return 0; // the queue ran dry: no chain exists
}

console.log(ladderLength("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"])); // 5
console.log(ladderLength("hit", "cog", ["hot", "dot", "dog", "lot", "log"])); // 0</code></pre>
<p><strong>Cost:</strong> say N = number of words and L = word length. Each word joins the queue at most once. For each, we try L positions × 26 letters, and building each new string takes L steps. So time is O(N × L² × 26), usually written O(N × L²). Space O(N × L) for the set and the queue. (The <code>delete(beginWord)</code> line is a small tidy-up added here: if the start word is also in the list, it can no longer be queued a second time.)</p>

<h3 id="ex-3">Example 3: Network Delay Time (Dijkstra)</h3>
<p><strong>The problem:</strong> A network has <code>n</code> computers, numbered 1 to n. <code>times[i] = [from, to, ms]</code> means a signal takes <code>ms</code> milliseconds to travel one way from <code>from</code> to <code>to</code>. A signal starts at computer <code>k</code>. How long until every computer has it? Return −1 if some computer never gets it. (LeetCode 743.)</p>
<p><strong>The idea:</strong> The signal spreads along every link at once, so each computer receives it at its fastest-route time. That is Dijkstra from <code>k</code>. Everyone has it once the <em>slowest</em> of those fastest times has passed: take the maximum. Computers are numbered from 1, so the arrays get n + 1 slots and slot 0 is unused.</p>
<div class="diagram"><pre>times: 2-&gt;1 (1 ms)   2-&gt;3 (1 ms)   3-&gt;4 (1 ms)     n = 4, k = 2

best (answer)   take   faster routes found    heap after (ms, pc)
pc: 1 2 3 4
    ∞ 0 ∞ ∞     -      start                  (0,2)
    1 0 1 ∞     (0,2)  1: 0+1=1   3: 0+1=1    (1,1) (1,3)
    1 0 1 ∞     (1,1)  1 has no links out     (1,3)
    1 0 1 2     (1,3)  4: 1+1=2               (2,4)
    1 0 1 2     (2,4)  4 has no links out     (empty)
Slowest of the best times = 2 ms. Answer: 2</pre></div>
<pre><code class="language-js">function networkDelayTime(times, n, k) {
  const graph = [];
  for (let pc = 0; pc &lt;= n; pc++) {
    graph.push([]); // n + 1 lists: computers are numbered 1 .. n
  }
  for (const [from, to, ms] of times) {
    graph[from].push([to, ms]); // one-way link
  }
  const best = new Array(n + 1).fill(Infinity);
  best[k] = 0;
  const heap = new MinHeap();
  heap.push([0, k]);
  while (heap.size() &gt; 0) {
    const [time, pc] = heap.pop();
    if (time &gt; best[pc]) {
      continue; // stale pair
    }
    for (const [next, ms] of graph[pc]) {
      const newTime = time + ms;
      if (newTime &lt; best[next]) {
        best[next] = newTime;
        heap.push([newTime, next]);
      }
    }
  }
  let slowest = 0;
  for (let pc = 1; pc &lt;= n; pc++) { // skip the unused slot 0
    slowest = Math.max(slowest, best[pc]);
  }
  if (slowest === Infinity) {
    return -1; // some computer never got the signal
  }
  return slowest;
}

class MinHeap {
  constructor() {
    this.items = [];
  }
  size() {
    return this.items.length;
  }
  push(pair) {
    this.items.push(pair);
    let child = this.items.length - 1;
    while (child &gt; 0) {
      const parent = Math.floor((child - 1) / 2);
      if (this.items[parent][0] &lt;= this.items[child][0]) {
        break;
      }
      this.swap(parent, child);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let smallest = parent;
        if (left &lt; this.items.length &amp;&amp; this.items[left][0] &lt; this.items[smallest][0]) {
          smallest = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.items[right][0] &lt; this.items[smallest][0]) {
          smallest = right;
        }
        if (smallest === parent) {
          break;
        }
        this.swap(parent, smallest);
        parent = smallest;
      }
    }
    return top;
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

console.log(networkDelayTime([[2, 1, 1], [2, 3, 1], [3, 4, 1]], 4, 2)); // 2
console.log(networkDelayTime([[1, 2, 1]], 2, 2)); // -1  (computer 1 is never reached)</code></pre>
<p><strong>Cost:</strong> time O((V + E) log V), V = computers and E = links. Space O(V + E): the graph, <code>best</code>, and up to one heap pair per link.</p>

<h3 id="ex-4">Example 4: Clone Graph (DFS with map)</h3>
<p><strong>The problem:</strong> You get one node of a connected undirected graph. Each node is an object <code>{ val, neighbors }</code>. Return a <em>deep copy</em>: brand-new node objects with the same values and the same links, sharing nothing with the original. (LeetCode 133.)</p>
<p><strong>The idea:</strong> Walk the graph with DFS. Keep a Map from each original node to its copy. The Map does two jobs: it is the visited set (stops loops), and it lets a neighbour's link point at the copy that already exists instead of making a second one. Create the copy and put it in the Map <em>before</em> visiting the neighbours. Otherwise a loop leads back to a node whose copy isn't in the Map yet, and the recursion never ends.</p>
<div class="diagram"><pre>a square:  1 - 2
           |   |
           4 - 3        neighbours: 1:[2,4]  2:[1,3]  3:[2,4]  4:[1,3]

copies (answer)  at    what happens
1'               1     copy 1, then visit its neighbour 2
1' 2'            2     copy 2; 1 is in the Map: link 2' to 1'
1' 2' 3'         3     copy 3; 2 is in the Map: link 3' to 2'
1' 2' 3' 4'      4     copy 4; 1 and 3 are in the Map: link both
1' 2' 3' 4'      back  3' gets 4', 2' gets 3', 1' gets 2' and 4'
Every node copied once; every link points at a copy.</pre></div>
<pre><code class="language-js">function cloneGraph(node) {
  if (node === null) {
    return null;
  }
  const copyOf = new Map(); // original node -&gt; its copy (also the visited set)
  function copy(original) {
    if (copyOf.has(original)) {
      return copyOf.get(original); // already copied: reuse it, don't recurse
    }
    const clone = { val: original.val, neighbors: [] };
    copyOf.set(original, clone); // register BEFORE visiting neighbours (loops!)
    for (const neighbour of original.neighbors) {
      clone.neighbors.push(copy(neighbour));
    }
    return clone;
  }
  return copy(node);
}

// Build the square 1-2-3-4-1.
const n1 = { val: 1, neighbors: [] };
const n2 = { val: 2, neighbors: [] };
const n3 = { val: 3, neighbors: [] };
const n4 = { val: 4, neighbors: [] };
n1.neighbors.push(n2, n4);
n2.neighbors.push(n1, n3);
n3.neighbors.push(n2, n4);
n4.neighbors.push(n1, n3);

const c1 = cloneGraph(n1);
console.log(c1.val, c1.neighbors.map((nb) =&gt; nb.val)); // 1 [2, 4]
console.log(c1 !== n1); // true  (a new object)
console.log(c1.neighbors[0].neighbors[0] === c1); // true  (2's copy links back to 1's copy)</code></pre>
<p><strong>Cost:</strong> time O(V + E): each node is copied once and each link followed once from each end. Space O(V) for the Map, plus up to O(V) recursion depth (use a stack or BFS for very large graphs).</p>

<h3 id="ex-5">Example 5: Friend Circles / Provinces (Union-Find on matrix)</h3>
<p><strong>The problem:</strong> <code>n</code> cities. <code>isConnected[i][j] = 1</code> if city i and city j are directly linked. A <em>province</em> is a group of cities linked directly or through others. How many provinces are there? (LeetCode 547. The older version calls them "friend circles".)</p>
<p><strong>The idea:</strong> The graph is given as an <em>adjacency matrix</em>. Provinces are connected components. Start with n groups (one per city). Each successful <code>union</code> merges two groups into one, so the count drops by 1. Only the top half of the matrix is read (<code>j &gt; i</code>), because <code>[i][j]</code> and <code>[j][i]</code> describe the same link.</p>
<div class="diagram"><pre>isConnected = [ [1, 1, 0],
                [1, 1, 0],
                [0, 0, 1] ]

provinces (answer)  read [i][j]  linked?  union result
3                   -            -        start: {0} {1} {2}
2                   [0][1]       yes      merged: {0 1} {2}
2                   [0][2]       no       -
2                   [1][2]       no       -
Answer: 2</pre></div>
<pre><code class="language-js">function findCircleNum(isConnected) {
  const cityCount = isConnected.length;
  const groups = new UnionFind(cityCount);
  let provinces = cityCount; // every city starts as its own province
  for (let i = 0; i &lt; cityCount; i++) {
    for (let j = i + 1; j &lt; cityCount; j++) { // top half only: [i][j] = [j][i]
      if (isConnected[i][j] === 1 &amp;&amp; groups.union(i, j)) {
        provinces = provinces - 1; // two provinces just became one
      }
    }
  }
  return provinces;
}

class UnionFind {
  constructor(size) {
    this.parent = [];
    this.rank = [];
    for (let item = 0; item &lt; size; item++) {
      this.parent.push(item);
      this.rank.push(0);
    }
  }
  find(item) {
    if (this.parent[item] !== item) {
      const root = this.find(this.parent[item]);
      this.parent[item] = root;
    }
    return this.parent[item];
  }
  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) {
      return false;
    }
    if (this.rank[rootA] &lt; this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] &gt; this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA] = this.rank[rootA] + 1;
    }
    return true;
  }
}

console.log(findCircleNum([[1, 1, 0], [1, 1, 0], [0, 0, 1]])); // 2
console.log(findCircleNum([[1, 0, 0], [0, 1, 0], [0, 0, 1]])); // 3</code></pre>
<p><strong>Cost:</strong> time O(n² × α(n)): the matrix has about n² / 2 cells to read, each with a practically-constant union-find call. Space O(n) for union-find. (The original collected every root into a Set at the end; counting successful unions gives the same answer without that extra Set.) A DFS sweep over the matrix works too, also O(n²).</p>

<h3 id="ex-6">Example 6: Pacific Atlantic Water Flow (multi-source BFS)</h3>
<p><strong>The problem:</strong> A grid of land heights. The Pacific Ocean touches the top and left edges; the Atlantic touches the bottom and right edges. Rain flows from a cell to a neighbour (up, down, left, right) whose height is <em>equal or lower</em>. List every cell from which rain can reach <em>both</em> oceans. (LeetCode 417.)</p>
<p><strong>The idea:</strong> Checking each cell's downhill paths separately would repeat a lot of work. Turn it around: start from the ocean and climb <em>uphill</em> (to neighbours that are equal or higher). Every cell you can climb to can drain back down to that ocean. A <strong>multi-source BFS</strong> starts with <em>many</em> cells in the queue at once: here, every cell on that ocean's edges. Do it once for each ocean; the answer is the cells reached both times.</p>
<div class="diagram"><pre>heights:   1 2 3      Pacific edges: top row, left column
           8 9 4      Atlantic edges: bottom row, right column
           7 6 5

reaches both (answer)   P = reaches Pacific   A = reaches Atlantic
. . B                   P P P                 . . A
B B B                   P P P                 A A A
B B B                   P P P                 A A A

Atlantic climb: starts from 7 6 5 and 3 4 5. 7 -&gt; 8 -&gt; 9, 4 -&gt; 9.
2 is lower than 3 and 9, and 1 is lower than 2 and 8,
so no climb from the Atlantic edge reaches them.
Answer: 7 cells, all except (0,0) and (0,1).</pre></div>
<pre><code class="language-js">function pacificAtlantic(heights) {
  if (heights.length === 0) {
    return [];
  }
  const rows = heights.length;
  const cols = heights[0].length;
  const pacificStarts = [];
  const atlanticStarts = [];
  for (let r = 0; r &lt; rows; r++) {
    pacificStarts.push([r, 0]); // left column
    atlanticStarts.push([r, cols - 1]); // right column
  }
  for (let c = 0; c &lt; cols; c++) {
    pacificStarts.push([0, c]); // top row
    atlanticStarts.push([rows - 1, c]); // bottom row
  }
  const pacific = climbFrom(heights, pacificStarts);
  const atlantic = climbFrom(heights, atlanticStarts);
  const both = [];
  for (let r = 0; r &lt; rows; r++) {
    for (let c = 0; c &lt; cols; c++) {
      if (pacific[r][c] &amp;&amp; atlantic[r][c]) {
        both.push([r, c]);
      }
    }
  }
  return both;
}

// Multi-source BFS: every start cell goes in the queue at once,
// then we climb to neighbours that are equal or higher.
function climbFrom(heights, starts) {
  const rows = heights.length;
  const cols = heights[0].length;
  const reached = [];
  for (let r = 0; r &lt; rows; r++) {
    reached.push(new Array(cols).fill(false));
  }
  const queue = [];
  for (const [r, c] of starts) {
    if (!reached[r][c]) { // corner cells appear in two edge lists
      reached[r][c] = true;
      queue.push([r, c]);
    }
  }
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let head = 0;
  while (head &lt; queue.length) {
    const [r, c] = queue[head];
    head = head + 1;
    for (const [dr, dc] of steps) {
      const nr = r + dr;
      const nc = c + dc;
      const inside = nr &gt;= 0 &amp;&amp; nr &lt; rows &amp;&amp; nc &gt;= 0 &amp;&amp; nc &lt; cols;
      if (inside &amp;&amp; !reached[nr][nc] &amp;&amp; heights[nr][nc] &gt;= heights[r][c]) {
        reached[nr][nc] = true; // water could flow from (nr, nc) down to (r, c)
        queue.push([nr, nc]);
      }
    }
  }
  return reached;
}

console.log(pacificAtlantic([[1, 2, 3], [8, 9, 4], [7, 6, 5]]));
// [[0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]]</code></pre>
<p><strong>Cost:</strong> time O(rows × cols): each BFS adds each cell to its queue at most once. Space O(rows × cols) for the two <code>reached</code> grids and the queues. (The original used recursive DFS under this BFS heading. Both give the same answer; BFS also avoids deep recursion on big grids.)</p>

<h3 id="ex-7">Example 7: Min Cost to Connect All Points (MST via Prim)</h3>
<p><strong>The problem:</strong> Some points on a grid, like <code>[[0,0], [2,2], [3,10], [5,2], [7,0]]</code>. Linking two points costs their <em>Manhattan distance</em>: <code>|x1 − x2| + |y1 − y2|</code> (how far a taxi drives on a street grid). What is the cheapest way to link every point? (LeetCode 1584.)</p>
<p><strong>The idea:</strong> The points are stations and <em>every</em> pair can be linked, so this is an MST question. Prim's algorithm (Robert Prim) grows one network: start from point 0, and keep adding the point that is cheapest to link to the network so far. Keep an array <code>cheapest[p]</code> = the cheapest link from the network to point p. After adding a point, check whether it offers any outside point a cheaper link.</p>
<div class="diagram"><pre>points: 0 (0,0)  1 (2,2)  2 (3,10)  3 (5,2)  4 (7,0)

total (answer)  add  cheapest link to each outside point
0               0    1: 4    2: 13   3: 7    4: 7
4               1    2: 9    3: 3    4: 7       (1 offers 2: 9, 3: 3)
7               3    2: 9            4: 4       (3 offers 4: 2+2 = 4)
11              4    2: 9                       (4 offers 2: 14, no)
20              2    (all points linked)
Answer: 20</pre></div>
<pre><code class="language-js">function minCostConnectPoints(points) {
  const count = points.length;
  const inNetwork = new Array(count).fill(false);
  const cheapest = new Array(count).fill(Infinity); // cheapest link into the network
  cheapest[0] = 0; // start the network at point 0, for free
  let total = 0;
  for (let added = 0; added &lt; count; added++) {
    let pick = -1;
    for (let p = 0; p &lt; count; p++) { // find the cheapest outside point
      if (!inNetwork[p] &amp;&amp; (pick === -1 || cheapest[p] &lt; cheapest[pick])) {
        pick = p;
      }
    }
    inNetwork[pick] = true;
    total = total + cheapest[pick];
    for (let p = 0; p &lt; count; p++) { // does the new point offer cheaper links?
      if (!inNetwork[p]) {
        const dx = Math.abs(points[pick][0] - points[p][0]);
        const dy = Math.abs(points[pick][1] - points[p][1]);
        cheapest[p] = Math.min(cheapest[p], dx + dy);
      }
    }
  }
  return total;
}

console.log(minCostConnectPoints([[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]])); // 20
console.log(minCostConnectPoints([[3, 12], [-2, 5], [-4, 1]])); // 18</code></pre>
<p><strong>Cost:</strong> time O(n²): n rounds, each scanning all n points twice. Space O(n) for the two arrays.</p>
<p><strong>Why no heap here:</strong> the usual Prim keeps candidate links in a min-heap, which costs O((V + E) log V). But here every pair of points is linked, so E is about n² / 2, and the heap version costs O(n² log n) time. The original heap version also pushed up to n² pairs into the heap, so O(n²) memory. On a "complete" graph like this, the plain-array Prim above is both faster and lighter. On a sparse graph, use the heap version.</p>

<h3 id="ex-8">Example 8: Detect Cycle in Undirected Graph (DFS)</h3>
<p><strong>The problem:</strong> Given <code>n</code> stations and a list of two-way tracks, is there a loop anywhere?</p>
<p><strong>The idea:</strong> Run DFS. If you meet an already-visited station, that usually means a second route to it: a loop. One exception: the station you <em>just came from</em>. A two-way track 0-1 is stored as 0 → 1 and 1 → 0, so from 1 you always "see" 0 again. That is the same track, not a loop. So pass along the <code>parent</code> (the station you came from) and ignore it once. Sweep every station so separate pieces are checked too.</p>
<div class="diagram"><pre>tracks 0-1, 1-2, 2-0 (a triangle) and 3-4 (separate)

loop? (answer)  at  came from  neighbours   what happens
no              0   -          1 2          go to 1
no              1   0          0 2          0 is the parent: ignore; go to 2
YES             2   1          1 0          1 is the parent: ignore;
                                            0 is visited and NOT the parent</pre></div>
<pre><code class="language-js">function hasCycle(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, false);
  const visited = new Array(nodeCount).fill(false);
  function visit(station, parent) {
    visited[station] = true;
    for (const next of graph[station]) {
      if (!visited[next]) {
        if (visit(next, station)) {
          return true; // a loop was found deeper down
        }
      } else if (next !== parent) {
        return true; // visited, and not where we just came from: a loop
      }
    }
    return false;
  }
  for (let station = 0; station &lt; nodeCount; station++) {
    if (!visited[station] &amp;&amp; visit(station, -1)) { // -1: the start has no parent
      return true;
    }
  }
  return false;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(hasCycle(5, [[0, 1], [1, 2], [2, 0], [3, 4]])); // true
console.log(hasCycle(4, [[0, 1], [1, 2], [2, 3]])); // false
console.log(hasCycle(2, [[0, 1], [0, 1]])); // true  (two parallel tracks form a loop)</code></pre>
<p><strong>Cost:</strong> time O(V + E). Space O(V) for <code>visited</code> plus up to O(V) recursion depth.</p>
<p><strong>Parallel tracks:</strong> the last call has the track 0-1 twice. Station 1 ignores 0 (its parent) both times, but back at station 0, the second copy of 1 is visited and is not 0's parent, so it reports a loop. That is correct if parallel tracks are real. If the input may list the same track twice by mistake, remove duplicates first.</p>

<h3 id="ex-9">Example 9: Reconstruct Itinerary (Hierholzer / DFS Eulerian path)</h3>
<p><strong>The problem:</strong> You have a pile of one-way flight tickets <code>[from, to]</code>. Starting at "JFK", use <strong>every ticket exactly once</strong>. If several routes work, return the one that comes first in dictionary order. (LeetCode 332. A valid route always exists.)</p>
<p><strong>The idea:</strong> A route that uses every edge exactly once is an <strong>Eulerian path</strong> (after Leonhard Euler, who studied the Königsberg bridges puzzle in 1736). Hierholzer's algorithm (Carl Hierholzer, 1873) finds one: keep flying, always taking the alphabetically smallest unused ticket. When you get stuck at an airport, that airport must be the <em>end</em> of the remaining route, so add it to the route and back up. The route is built backwards, so reverse it at the end. Each ticket is removed as it is used, so it can't be used twice.</p>
<div class="diagram"><pre>tickets: JFK-&gt;KUL  JFK-&gt;NRT  NRT-&gt;JFK

route (built backwards)  at   what happens
-                        JFK  smallest ticket: JFK-&gt;KUL, fly
-                        KUL  no tickets left here: stuck
KUL                      KUL  stuck, so KUL ends the route; back to JFK
KUL                      JFK  next ticket JFK-&gt;NRT, fly
KUL                      NRT  NRT-&gt;JFK, fly
KUL JFK                  JFK  no tickets left: add JFK, back up
KUL JFK NRT              NRT  no tickets left: add NRT, back up
KUL JFK NRT JFK          JFK  no tickets left: add JFK, done
Reversed answer: JFK NRT JFK KUL
A plain greedy walk that never backs up would end at KUL, 2 tickets unused.</pre></div>
<pre><code class="language-js">function findItinerary(tickets) {
  const flights = new Map(); // airport -&gt; destinations not yet used
  for (const [from, to] of tickets) {
    if (!flights.has(from)) {
      flights.set(from, []);
    }
    flights.get(from).push(to);
  }
  for (const destinations of flights.values()) {
    destinations.sort(); // A to Z...
    destinations.reverse(); // ...then Z to A, so pop() gives the smallest in O(1)
  }
  const route = []; // filled backwards: last airport first
  function fly(airport) {
    const destinations = flights.get(airport);
    while (destinations !== undefined &amp;&amp; destinations.length &gt; 0) {
      const next = destinations.pop(); // use up the smallest remaining ticket
      fly(next);
    }
    route.push(airport); // stuck here: this airport ends what is left
  }
  fly("JFK");
  route.reverse();
  return route;
}

console.log(findItinerary([["JFK", "KUL"], ["JFK", "NRT"], ["NRT", "JFK"]]));
// ["JFK", "NRT", "JFK", "KUL"]
console.log(findItinerary([["JFK", "SFO"], ["JFK", "ATL"], ["SFO", "ATL"], ["ATL", "JFK"], ["ATL", "SFO"]]));
// ["JFK", "ATL", "JFK", "SFO", "ATL", "SFO"]</code></pre>
<p><strong>Cost:</strong> time O(E log E), E = tickets, for sorting the lists; the walk itself uses each ticket once. Space O(E) for the lists, the route and the recursion depth (up to E nested calls).</p>
<p><strong>Change from the original:</strong> it sorted A to Z and used <code>shift()</code>, which can cost O(k) per call on a list of k tickets. Sorting Z to A and using <code>pop()</code> gives the same order at O(1) per ticket. The ticket lists are our own copy, built inside the function, so using them up does not touch the caller's input.</p>

<h3 id="ex-10">Example 10: All Paths from Source to Target (DAG)</h3>
<p><strong>The problem:</strong> A one-way graph with no loops (a <a href="#/topic/dsa-words#w-dag">DAG</a>) has nodes 0 to n − 1. <code>graph[i]</code> lists the nodes you can go to from i. List every path from node 0 to node n − 1. (LeetCode 797.)</p>
<p><strong>The idea:</strong> DFS that keeps the current path in an array. Step to a neighbour (push it), explore, then step back (pop it) and try the next neighbour. This choose → explore → un-choose rhythm is <a href="#/topic/dsa-words#w-backtracking">backtracking</a>. No visited set is needed: a DAG has no loops, so a path can never come back to a node on it. And we <em>want</em> to reach the same node by different paths.</p>
<div class="diagram"><pre>graph = [[1, 2], [3], [3], []]      0 -&gt; 1 -&gt; 3,   0 -&gt; 2 -&gt; 3

paths found (answer)       path now   what happens
-                          0          start
-                          0 1        push 1
[0 1 3]                    0 1 3      3 is the target: save a copy
[0 1 3]                    0          pop 3, pop 1 (1 has no more)
[0 1 3]                    0 2        push 2
[0 1 3] [0 2 3]            0 2 3      target again: save a copy</pre></div>
<pre><code class="language-js">function allPathsSourceTarget(graph) {
  const target = graph.length - 1;
  const paths = [];
  const path = [0];
  function walk(node) {
    if (node === target) {
      paths.push(path.slice()); // save a COPY: path keeps changing after this
      return;
    }
    for (const next of graph[node]) {
      path.push(next); // choose
      walk(next); // explore
      path.pop(); // un-choose, ready for the next neighbour
    }
  }
  walk(0);
  return paths;
}

console.log(allPathsSourceTarget([[1, 2], [3], [3], []])); // [[0, 1, 3], [0, 2, 3]]
console.log(allPathsSourceTarget([[4, 3, 1], [3, 2, 4], [3], [4], []]).length); // 5</code></pre>
<p><strong>Cost:</strong> the number of paths can explode. In a DAG where every node links to every later node, there are 2<sup>n − 2</sup> paths from first to last, each up to n long. So time and output size are O(2<sup>n</sup> × n) in the worst case. That is fine, because the question asks for every path. Space besides the output: O(n) for <code>path</code> and the recursion.</p>
` },


// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: a loop on one station, a map in several pieces, a station you can't reach. Each item says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Self-loops</h3>
<p><strong>What goes wrong:</strong> a track from a station back to itself. In a two-way graph it is stored twice in that station's own list, so its degree counts it twice. BFS and DFS are fine (the station is already visited). But cycle checks <em>will</em> report it: a self-loop is a loop of one track.</p>
<p><strong>Tiny example:</strong> <code>hasCycleUndirected(1, [[0, 0]])</code> returns <code>true</code> (see Mechanics). If the problem says self-loops don't count, that is a wrong answer.</p>
<p><strong>Fix:</strong> decide what the problem wants. To ignore self-loops, skip any edge where <code>from === to</code> while building the graph.</p>

<h3>Multi-edges</h3>
<p><strong>What goes wrong:</strong> two separate tracks between the same pair, like a fast line and a slow line. An adjacency list just stores both. A matrix has one cell per pair, so it must choose: keep a count, keep the cheaper cost, or keep only "yes". The parent-check DFS reports two parallel tracks as a loop (<a href="#/topic/dsa-graphs#ex-8">Example 8</a>).</p>
<p><strong>Tiny example:</strong> tracks <code>[0, 1, 5]</code> and <code>[0, 1, 2]</code>. For shortest path the answer is 2. For network capacity (how much can flow) you would add them: 7.</p>
<p><strong>Fix:</strong> for shortest paths, keep the cheaper one (Dijkstra and Bellman-Ford already do, because they only keep improvements). For flow, add them. Remove duplicates first if they are mistakes in the input.</p>

<h3>Disconnected components</h3>
<p><strong>What goes wrong:</strong> one BFS or DFS only reaches the piece of the map that its start station is in. Any station in another piece is never visited, so a count, a colouring or a cycle check silently ignores it.</p>
<p><strong>Tiny example:</strong> tracks 0-1 and 2-3. A DFS from 0 visits 0 and 1 only.</p>
<p><strong>Fix:</strong> sweep: try every station as a start, and skip the ones already visited.</p>
<pre><code class="language-js">function visitAllPieces(nodeCount, edges) {
  const graph = buildGraph(nodeCount, edges, false);
  const visited = new Array(nodeCount).fill(false);
  const pieces = [];
  for (let start = 0; start &lt; nodeCount; start++) { // the sweep
    if (visited[start]) {
      continue; // already part of an earlier piece
    }
    const piece = [];
    const stack = [start];
    visited[start] = true;
    while (stack.length &gt; 0) {
      const station = stack.pop();
      piece.push(station);
      for (const next of graph[station]) {
        if (!visited[next]) {
          visited[next] = true;
          stack.push(next);
        }
      }
    }
    pieces.push(piece);
  }
  return pieces;
}

function buildGraph(nodeCount, edges, isDirected) {
  const graph = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    graph.push([]);
  }
  for (const [from, to] of edges) {
    graph[from].push(to);
    if (!isDirected) {
      graph[to].push(from);
    }
  }
  return graph;
}

console.log(visitAllPieces(5, [[0, 1], [2, 3]])); // [[0, 1], [2, 3], [4]]</code></pre>

<h3>Negative weights</h3>
<p><strong>What goes wrong:</strong> Dijkstra assumes that once a station is the cheapest one waiting, nothing can make it cheaper later. A negative track breaks that. Textbook Dijkstra can then return wrong times without any error (see <a href="#/topic/dsa-graphs#bug-4">Bug 4</a> for a run).</p>
<p><strong>Tiny example:</strong> 0 → 1 costs 2, 0 → 2 costs 5, 2 → 1 costs −10. The true best for 1 is 5 − 10 = −5, but textbook Dijkstra settles 1 at 2 first.</p>
<p><strong>Fix:</strong> use Bellman-Ford whenever any cost can be negative. If a <em>negative cycle</em> (a loop whose costs add up to below 0) is reachable, there is no shortest path at all, and Bellman-Ford reports it.</p>

<h3>Negative cycles in routing</h3>
<p><strong>What goes wrong:</strong> if you can reach a loop that costs less than 0 in total, you can go round it again and again, and the "cost" drops forever. "Shortest path" has no answer. Code that ignores this either loops forever or returns a meaningless number.</p>
<p><strong>Tiny example:</strong> 1 → 2 costs −3 and 2 → 1 costs +1. Each lap costs −2. A real case: currency trading, where a loop of exchanges that ends with more money than it started is a negative cycle (once rates are turned into costs with logarithms).</p>
<p><strong>Fix:</strong> run Bellman-Ford's extra round. If any track still improves after V − 1 rounds, report "negative cycle" instead of distances.</p>

<h3>Disconnected source for shortest path</h3>
<p><strong>What goes wrong:</strong> if <code>end</code> is in a different piece from <code>start</code>, BFS or Dijkstra finishes without ever reaching it. Its distance is still the starting value: <code>Infinity</code> or −1. Code that returns it as is, or reads a path from <code>cameFrom</code>, gives nonsense.</p>
<p><strong>Tiny example:</strong> in <a href="#/topic/dsa-graphs#ex-3">Example 3</a>, <code>networkDelayTime([[1, 2, 1]], 2, 2)</code> starts at computer 2, which has no links out, so computer 1 stays at <code>Infinity</code>.</p>
<p><strong>Fix:</strong> check for the "not reached" value and return what the problem asks for: −1, <code>null</code>, or an empty path.</p>

<h3>0-weight edges</h3>
<p><strong>What goes wrong:</strong> nothing, if you are careful. Dijkstra needs costs that are <em>not negative</em>; 0 is allowed. But zero-cost tracks create ties and more improvements, so more stale pairs pile up in the heap.</p>
<p><strong>Tiny example:</strong> 0 → 1 costs 0 and 0 → 2 costs 0. Both 1 and 2 are at time 0 and come out of the heap in either order. Both orders give correct times.</p>
<p><strong>Fix:</strong> keep the stale check <code>if (time &gt; best[station]) continue;</code> and don't assume a particular order among ties.</p>

<h3>BFS with weighted graphs</h3>
<p><strong>What goes wrong:</strong> BFS finds the fewest <em>tracks</em>, not the fewest minutes.</p>
<p><strong>Tiny example:</strong> route A is 0 → 1 → 2 with tracks of 10 and 10 minutes (2 tracks, 20 minutes). Route B is 0 → 3 → 4 → 2 at 1 minute each (3 tracks, 3 minutes). BFS picks route A.</p>
<p><strong>Fix:</strong> use Dijkstra when costs differ. Special case: if every cost is 0 or 1, use <strong>0-1 BFS</strong>. It keeps a <a href="#/topic/dsa-words#w-deque">deque</a> (a line you can add to at both ends). A 0-cost neighbour goes to the <em>front</em> (same distance), a 1-cost neighbour to the <em>back</em>. That is O(V + E), with no heap.</p>

<h3>Topo sort on a graph with cycles</h3>
<p><strong>What goes wrong:</strong> there is no valid order. Code that doesn't check returns a <em>partial</em> order that looks fine but leaves tasks out.</p>
<p><strong>Tiny example:</strong> rules 0 → 1, 1 → 2, 2 → 1. Kahn's places 0, then 1 and 2 wait on each other forever: the order is just <code>[0]</code>.</p>
<p><strong>Fix:</strong> both methods must check. Kahn's: if the order is shorter than V, some tasks kept an in-degree above 0, so there is a cycle. DFS: meeting a grey task means a cycle. See <a href="#/topic/dsa-graphs#bug-7">Bug 7</a>.</p>

<h3>Disconnected source for topo sort</h3>
<p><strong>What goes wrong:</strong> usually nothing, but know why. A set of tasks can be in several unrelated groups (cooking and laundry). There is no single "first task".</p>
<p><strong>Tiny example:</strong> rules 0 → 1 and 2 → 3. Kahn's queue starts with <em>both</em> 0 and 2, because both have in-degree 0. The DFS version covers both groups only because of its sweep over every task.</p>
<p><strong>Fix:</strong> in Kahn's, put <em>every</em> in-degree-0 task in the queue at the start, not just one. In the DFS version, keep the outer sweep loop.</p>

<h3>Recursion depth in DFS</h3>
<p><strong>What goes wrong:</strong> each recursive call takes a slot on JavaScript's <a href="#/topic/dsa-words#w-call-stack">call stack</a>. Node's default stack fits only about 6,000–10,000 nested calls (it depends on how much each call stores). A long chain of stations goes deeper than that, and the code crashes with <code>RangeError: Maximum call stack size exceeded</code>.</p>
<p><strong>Tiny example:</strong> a straight line of 20,000 stations:</p>
<pre><code class="language-js">function depthRecursive(graph, station, visited) {
  visited[station] = true;
  for (const next of graph[station]) {
    if (!visited[next]) {
      depthRecursive(graph, next, visited); // one more nested call per station
    }
  }
}

function depthWithStack(graph, start) {
  const visited = new Array(graph.length).fill(false);
  const stack = [start];
  visited[start] = true;
  let count = 0;
  while (stack.length &gt; 0) {
    const station = stack.pop();
    count = count + 1;
    for (const next of graph[station]) {
      if (!visited[next]) {
        visited[next] = true;
        stack.push(next); // our own array: it can grow to millions
      }
    }
  }
  return count;
}

const size = 20000;
const line = [];
for (let i = 0; i &lt; size; i++) {
  line.push(i + 1 &lt; size ? [i + 1] : []); // 0 -&gt; 1 -&gt; 2 -&gt; ... -&gt; 19999
}
try {
  depthRecursive(line, 0, new Array(size).fill(false));
  console.log("recursive: finished");
} catch (error) {
  console.log("recursive: " + error.message); // recursive: Maximum call stack size exceeded
}
console.log("with stack: visited " + depthWithStack(line, 0)); // with stack: visited 20000</code></pre>
<p><strong>Fix:</strong> for big inputs, use your own stack (above) or BFS. Another option is <em>trampolining</em>: each step returns "what to do next" instead of calling it, and a plain loop runs the steps. It is rarely worth it in interviews; mention it only if asked.</p>

<h3>Map.get returning undefined</h3>
<p><strong>What goes wrong:</strong> with a Map graph, a station with no outgoing tracks may have no entry. <code>graph.get(station)</code> then returns <code>undefined</code>, and <code>for … of undefined</code> throws a TypeError.</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">const graph = new Map([["A", ["B"]]]); // B has no entry: it has no tracks out
try {
  for (const next of graph.get("B")) { // undefined is not a list
    console.log(next);
  }
} catch (error) {
  console.log(error.constructor.name); // TypeError
}
const neighbours = graph.get("B") ?? []; // ?? means "if undefined or null, use []"
console.log(neighbours.length); // 0</code></pre>
<p>Or add every station to the Map when you build it, as <code>buildGraphFromNames</code> in Mechanics does.</p>

<h3>Edge double-counting (undirected)</h3>
<p><strong>What goes wrong:</strong> a two-way track is stored in both stations' lists. Walking the lists to <em>count</em> or <em>sum</em> tracks therefore counts each one twice. (BFS and DFS are fine: the visited mark stops the repeat.)</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">const tracks = [[0, 1, 4], [1, 2, 3]]; // [from, to, minutes], two-way
const graph = [[], [], []];
for (const [a, b, minutes] of tracks) {
  graph[a].push([b, minutes]);
  graph[b].push([a, minutes]);
}
let wrongTotal = 0;
for (let station = 0; station &lt; graph.length; station++) {
  for (const [, minutes] of graph[station]) {
    wrongTotal = wrongTotal + minutes; // every track seen from both ends
  }
}
console.log(wrongTotal); // 14  (should be 7)
let rightTotal = 0;
for (const [, , minutes] of tracks) {
  rightTotal = rightTotal + minutes; // sum the edge list instead: each track once
}
console.log(rightTotal); // 7</code></pre>
<p>Other fixes: divide the list total by 2, or count a track only from its smaller end (<code>if (station &lt; next)</code>).</p>

<h3>Vertex IDs not contiguous</h3>
<p><strong>What goes wrong:</strong> the code assumes stations are numbered 0 to V − 1 with no gaps. Real IDs may be strings ("JFK") or big numbers with gaps (user IDs like 7 and 900,000). An array sized to the biggest ID wastes memory, and a string ID can't index an array at all.</p>
<p><strong>Tiny example:</strong> stations 7 and 900000 joined by one track. <code>new Array(900001)</code> makes 900,001 slots to hold 2 stations.</p>
<p><strong>Fix:</strong> use a Map graph, or give each ID a small number first ("remap"):</p>
<pre><code class="language-js">const edges = [[7, 900000], [900000, 42]];
const indexOf = new Map(); // original ID -&gt; 0, 1, 2, ...
for (const [a, b] of edges) {
  for (const id of [a, b]) {
    if (!indexOf.has(id)) {
      indexOf.set(id, indexOf.size); // next free small number
    }
  }
}
const compact = [];
for (const [a, b] of edges) {
  compact.push([indexOf.get(a), indexOf.get(b)]);
}
console.log(compact); // [[0, 1], [1, 2]]
console.log(indexOf.size); // 3  (3 slots needed, not 900,001)</code></pre>

<h3>Large grid problems</h3>
<p><strong>What goes wrong:</strong> a grid with m rows and n columns has m × n cells, and each cell links to up to 4 neighbours, so about 2mn two-way tracks. Recursive DFS on a big island goes very deep. When run in Node, the recursive "number of islands" crashed on a 100 × 100 all-land grid (10,000 cells). So "recursive DFS is fine up to about a million cells" is <strong>not</strong> true in JavaScript.</p>
<p><strong>Tiny example:</strong> a 1000 × 1000 grid that is all land: one island of 1,000,000 cells. Recursion would need far more nested calls than Node allows.</p>
<p><strong>Fix:</strong> use your own stack or BFS (as the Mechanics version of Number of Islands does). For about a million cells or more, save memory too: store "visited" in a <code>Uint8Array</code> (1 byte per cell) and store a cell as one number <code>row * cols + col</code> instead of a <code>[row, col]</code> array.</p>

<h3>Bidirectional BFS</h3>
<p><strong>What goes wrong:</strong> a plain BFS on a huge graph explores a ring that grows very fast. If each station has about b neighbours (the "branching factor"), the ring d steps out has about b<sup>d</sup> stations.</p>
<p><strong>Tiny example:</strong> b = 10 and the target is d = 6 steps away. One-sided BFS can touch about 10<sup>6</sup> = 1,000,000 stations. Searching from <em>both</em> ends until the two searches meet in the middle touches about 2 × 10<sup>3</sup> = 2,000.</p>
<p><strong>Fix:</strong> bidirectional BFS: run one BFS from the start and one from the target, always growing the smaller side by one ring, and stop when a station is seen by both. Used in word ladder and "degrees of separation" questions. It needs a known target, and both directions of travel.</p>

<h3>Stale priority queue entries</h3>
<p><strong>What goes wrong:</strong> when Dijkstra finds a quicker time for a station, it pushes a new pair but leaves the old, slower pair in the heap. That old pair is <em>stale</em>. If you don't skip it when it comes out, you re-check all its tracks for nothing. See <a href="#/topic/dsa-graphs#bug-5">Bug 5</a>.</p>
<p><strong>Tiny example:</strong> in the Mental Model trace, (4,1) and (6,3) came out stale and were skipped.</p>
<p><strong>Fix:</strong> <code>if (time &gt; best[station]) continue;</code> right after popping. This is <a href="#/topic/dsa-words#w-lazy-deletion">lazy deletion</a>. Some heaps offer <em>decrease-key</em> (lower a waiting item's time in place), but JavaScript has no built-in heap, and lazy deletion is simpler.</p>

<h3>Floating-point weight comparisons</h3>
<p><strong>What goes wrong:</strong> decimal costs can't always be stored exactly, so sums drift. Two routes that "should" tie may compare as different.</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">const routeA = 0.1 + 0.2; // two tracks
const routeB = 0.3; // one track
console.log(routeA === routeB); // false  (routeA is 0.30000000000000004)
const EPSILON = 1e-9; // "close enough" tolerance
console.log(Math.abs(routeA - routeB) &lt; EPSILON); // true
console.log(10 + 20 === 30); // true  (or store costs as whole numbers, e.g. paise)</code></pre>

<h3>DAG vs cycle on the same input</h3>
<p><strong>What goes wrong:</strong> some problems first need "is this possible?" and then "give me the order". Running a separate cycle check first, then a topo sort, does the work twice.</p>
<p><strong>Tiny example:</strong> Course Schedule II: return an order to take all courses, or <code>[]</code> if impossible.</p>
<p><strong>Fix:</strong> run one topological sort. If it returns all V tasks, there is no cycle and you have the order. If not, reject. The Mechanics <code>topoSort</code> does exactly this.</p>

<h3>Tarjan / Kosaraju for SCC</h3>
<p><strong>What goes wrong:</strong> on a one-way graph, "connected" is not enough. A <strong>strongly connected component</strong> (SCC) is a group where every station can reach every other station <em>following the arrows</em>. Plain BFS from one station finds what it can reach, not who can reach it back.</p>
<p><strong>Tiny example:</strong> 0 → 1, 1 → 0, 1 → 2. Stations 0 and 1 form one SCC (each reaches the other). Station 2 is its own SCC: 1 reaches it, but it can't get back.</p>
<p><strong>Fix:</strong> rare in interviews. If asked, Kosaraju's algorithm (S. Rao Kosaraju) is easier to write: one DFS to get the finish order, then a second DFS on the reversed graph, in reverse finish order; each tree of the second pass is one SCC. Tarjan's algorithm (Robert Tarjan) does it in one DFS, tracking for each station the earliest station it can reach back to (its "low-link" value). Both are O(V + E).</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<p>An "anti-pattern" is a common way of writing it that looks fine but is wrong or slow.</p>

<h3>Bug 1: Forgetting visited tracking</h3>
<p><strong>What goes wrong:</strong> without a visited record, DFS follows a loop round and round, forever (or until the stack overflows).</p>
<p><strong>Tiny example:</strong> the loop 0 → 1 → 0. The demo stops itself after 1,000 calls to prove the point.</p>
<pre><code class="language-js">const graph = [[1], [0]]; // 0 -&gt; 1 and 1 -&gt; 0
let calls = 0;
function dfsNoVisited(station) {
  calls = calls + 1;
  if (calls &gt; 1000) {
    throw new Error("still going after 1000 calls"); // safety stop for the demo
  }
  for (const next of graph[station]) {
    dfsNoVisited(next); // BAD: no check, so 0 -&gt; 1 -&gt; 0 -&gt; 1 -&gt; ...
  }
}
try {
  dfsNoVisited(0);
} catch (error) {
  console.log(error.message); // still going after 1000 calls
}</code></pre>
<p><strong>Fix:</strong> keep a visited set or array, and check it before going into a station.</p>

<h3>Bug 2: Marking visited too late in BFS</h3>
<p><strong>What goes wrong:</strong> if you mark a station as visited when it <em>leaves</em> the queue, it can be added many times while it waits: once from every neighbour that finds it first. With a "skip if already visited" check after taking it out, the answers stay right, but the queue can grow to O(E) entries instead of O(V), and every extra entry is a wasted step.</p>
<p><strong>Tiny example:</strong> 100 stations, every pair joined (4,950 tracks):</p>
<pre><code class="language-js">function countPushes(graph, start, markOnEnqueue) {
  const visited = new Array(graph.length).fill(false);
  const queue = [start];
  let head = 0;
  if (markOnEnqueue) {
    visited[start] = true;
  }
  while (head &lt; queue.length) {
    const station = queue[head];
    head = head + 1;
    if (!markOnEnqueue) {
      if (visited[station]) {
        continue; // BAD version: a duplicate copy, skip it
      }
      visited[station] = true; // BAD: marked only now
    }
    for (const next of graph[station]) {
      if (!visited[next]) {
        if (markOnEnqueue) {
          visited[next] = true; // GOOD: marked as it joins the queue
        }
        queue.push(next);
      }
    }
  }
  return queue.length; // how many entries were ever added
}

const size = 100;
const complete = [];
for (let a = 0; a &lt; size; a++) {
  const neighbours = [];
  for (let b = 0; b &lt; size; b++) {
    if (a !== b) {
      neighbours.push(b);
    }
  }
  complete.push(neighbours);
}
console.log(countPushes(complete, 0, false)); // 4951  (mark on dequeue)
console.log(countPushes(complete, 0, true)); // 100   (mark on enqueue)</code></pre>
<p><strong>Fix:</strong> mark a station visited (and set its distance) at the moment you add it to the queue.</p>

<h3 id="bug-3">Bug 3: <code>shift()</code> in BFS on huge graphs</h3>
<p><strong>What goes wrong:</strong> <code>queue.shift()</code> removes the first item and can slide every other item down one place, so each call can cost O(n). Over a whole BFS that can add up to O(n²). In Node 22, draining a 100,000-item array with <code>shift()</code> took about 0.6 s, and 400,000 items about 10 s. With a <code>head</code> index both took about 1 ms. For small arrays engines often make <code>shift()</code> fast, which is why the bug hides in tests.</p>
<p><strong>Fix:</strong> keep a <code>head</code> index and never remove anything:</p>
<pre><code class="language-js">const queue = ["start"];
let head = 0; // index of the next item to take out
const order = [];
while (head &lt; queue.length) {
  const item = queue[head];
  head = head + 1; // O(1): just move the index
  order.push(item);
  if (item === "start") {
    queue.push("a", "b"); // new items go on the back as usual
  }
}
console.log(order); // ["start", "a", "b"]</code></pre>
<p>The cost: the array keeps every item ever added, so it uses O(total items added) memory, the same as the most a <code>shift()</code> queue could hold in BFS (each station is added once). If memory matters in a long-running queue, cut off the used front now and then with <code>queue = queue.slice(head)</code> and reset <code>head</code> to 0.</p>

<h3 id="bug-4">Bug 4: Negative weights with Dijkstra</h3>
<p><strong>What goes wrong:</strong> textbook Dijkstra marks each station <em>settled</em> (final) when it is picked as the cheapest, and never changes it again. A negative track found later can't fix a settled station, so the answer can be silently wrong. The lazy heap version in Mechanics never marks stations final, so if there is no negative cycle it still ends with the right times. But a station can be re-processed many times, so it loses its O((V + E) log V) promise (it can take exponentially long), and on a negative cycle it never stops.</p>
<p><strong>Tiny example:</strong> textbook Dijkstra (the simple O(V²) array form) next to Bellman-Ford:</p>
<pre><code class="language-js">// Textbook Dijkstra: pick the cheapest unsettled station, settle it for good.
function dijkstraTextbook(graph, start) {
  const best = new Array(graph.length).fill(Infinity);
  const settled = new Array(graph.length).fill(false);
  best[start] = 0;
  for (let round = 0; round &lt; graph.length; round++) {
    let pick = -1;
    for (let s = 0; s &lt; graph.length; s++) {
      if (!settled[s] &amp;&amp; (pick === -1 || best[s] &lt; best[pick])) {
        pick = s; // the cheapest station not yet settled
      }
    }
    if (best[pick] === Infinity) {
      break; // everything left is unreachable
    }
    settled[pick] = true; // final: never changed again
    for (const [next, cost] of graph[pick]) {
      if (!settled[next] &amp;&amp; best[pick] + cost &lt; best[next]) {
        best[next] = best[pick] + cost;
      }
    }
  }
  return best;
}

function bellmanFord(nodeCount, edges, start) {
  const best = new Array(nodeCount).fill(Infinity);
  best[start] = 0;
  for (let round = 1; round &lt;= nodeCount - 1; round++) {
    for (const [from, to, cost] of edges) {
      if (best[from] !== Infinity &amp;&amp; best[from] + cost &lt; best[to]) {
        best[to] = best[from] + cost;
      }
    }
  }
  return best;
}

const edges = [[0, 1, 2], [0, 2, 5], [2, 1, -10], [1, 3, 1]]; // [from, to, cost], one-way
const graph = [[], [], [], []];
for (const [from, to, cost] of edges) {
  graph[from].push([to, cost]);
}
console.log(dijkstraTextbook(graph, 0)); // [0, 2, 5, 3]   WRONG for 1 and 3
console.log(bellmanFord(4, edges, 0)); // [0, -5, 5, -4]  right</code></pre>
<p>Dijkstra settled station 1 at time 2 before it looked at station 2. The route 0 → 2 → 1 costs 5 − 10 = −5, but by then 1 was final.</p>
<p><strong>Fix:</strong> with any negative cost, use Bellman-Ford (O(V × E)).</p>

<h3 id="bug-5">Bug 5: Stale priority queue entries unhandled</h3>
<p><strong>What goes wrong:</strong> without the stale check, every old pair that comes out of the heap re-checks all of its station's tracks. The times stay correct (an old, slower time can never "improve" anything), but the extra work can be large when a busy station is improved many times.</p>
<p><strong>Tiny example:</strong> a hub station improved 40 times, with 1,000 tracks out of it. Count the track checks:</p>
<pre><code class="language-js">function dijkstraCountingChecks(graph, start, skipStale) {
  const best = new Array(graph.length).fill(Infinity);
  best[start] = 0;
  const heap = new MinHeap();
  heap.push([0, start]);
  let checks = 0;
  while (heap.size() &gt; 0) {
    const [time, station] = heap.pop();
    if (skipStale &amp;&amp; time &gt; best[station]) {
      continue; // GOOD: ignore an out-of-date pair
    }
    for (const [next, minutes] of graph[station]) {
      checks = checks + 1;
      if (time + minutes &lt; best[next]) {
        best[next] = time + minutes;
        heap.push([time + minutes, next]);
      }
    }
  }
  return checks;
}

class MinHeap {
  constructor() {
    this.items = [];
  }
  size() {
    return this.items.length;
  }
  push(pair) {
    this.items.push(pair);
    let child = this.items.length - 1;
    while (child &gt; 0) {
      const parent = Math.floor((child - 1) / 2);
      if (this.items[parent][0] &lt;= this.items[child][0]) {
        break;
      }
      this.swap(parent, child);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last;
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let smallest = parent;
        if (left &lt; this.items.length &amp;&amp; this.items[left][0] &lt; this.items[smallest][0]) {
          smallest = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.items[right][0] &lt; this.items[smallest][0]) {
          smallest = right;
        }
        if (smallest === parent) {
          break;
        }
        this.swap(parent, smallest);
        parent = smallest;
      }
    }
    return top;
  }
  swap(i, j) {
    const temp = this.items[i];
    this.items[i] = this.items[j];
    this.items[j] = temp;
  }
}

// Station 0 = start, 1 = hub, 2..41 = feeders, 42..1041 = the hub's 1,000 neighbours.
const graph = [];
for (let s = 0; s &lt; 1042; s++) {
  graph.push([]);
}
graph[0].push([1, 100]); // direct to the hub: 100 minutes
for (let i = 1; i &lt;= 40; i++) {
  graph[0].push([1 + i, i]); // feeder i is i minutes away...
  graph[1 + i].push([1, 100 - 2 * i]); // ...and offers the hub at 100 - i minutes
}
for (let n = 42; n &lt; 1042; n++) {
  graph[1].push([n, 1000]); // the hub's many tracks
}
console.log(dijkstraCountingChecks(graph, 0, true)); // 1081
console.log(dijkstraCountingChecks(graph, 0, false)); // 41081</code></pre>
<p>Each of the 40 out-of-date hub pairs re-read all 1,000 hub tracks: 40,000 wasted checks.</p>
<p><strong>Fix:</strong> right after <code>pop()</code>, add <code>if (time &gt; best[station]) continue;</code>.</p>

<h3>Bug 6: Cycle-detect undirected with parent omitted</h3>
<p><strong>What goes wrong:</strong> in a two-way graph, the track you just came along is in the next station's list too. A DFS that treats every visited neighbour as "a loop" sees that track and reports a loop that isn't there.</p>
<p><strong>Tiny example:</strong> one track, 0-1. No loop.</p>
<pre><code class="language-js">function hasLoopBad(graph, start) {
  const visited = new Set([start]);
  function visit(station) {
    for (const next of graph[station]) {
      if (visited.has(next)) {
        return true; // BAD: "next" may just be where we came from
      }
      visited.add(next);
      if (visit(next)) {
        return true;
      }
    }
    return false;
  }
  return visit(start);
}

function hasLoopGood(graph, start) {
  const visited = new Set([start]);
  function visit(station, parent) {
    for (const next of graph[station]) {
      if (!visited.has(next)) {
        visited.add(next);
        if (visit(next, station)) {
          return true;
        }
      } else if (next !== parent) {
        return true; // visited AND not the station we came from
      }
    }
    return false;
  }
  return visit(start, -1);
}

const oneTrack = [[1], [0]]; // 0-1 stored both ways
console.log(hasLoopBad(oneTrack, 0)); // true   (false alarm)
console.log(hasLoopGood(oneTrack, 0)); // false</code></pre>
<p><strong>Fix:</strong> pass the parent along and ignore it once, as in <a href="#/topic/dsa-graphs#ex-8">Example 8</a>, or use union-find.</p>

<h3 id="bug-7">Bug 7: Topo sort but graph has cycle</h3>
<p><strong>What goes wrong:</strong> Kahn's loop simply stops when no task is ready. If you return <code>order</code> without checking its length, a cyclic input gives a short, wrong "order".</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">function kahnOrder(nodeCount, edges) {
  const graph = [];
  for (let task = 0; task &lt; nodeCount; task++) {
    graph.push([]);
  }
  const inDegree = new Array(nodeCount).fill(0);
  for (const [before, after] of edges) {
    graph[before].push(after);
    inDegree[after] = inDegree[after] + 1;
  }
  const queue = [];
  for (let task = 0; task &lt; nodeCount; task++) {
    if (inDegree[task] === 0) {
      queue.push(task);
    }
  }
  const order = [];
  let head = 0;
  while (head &lt; queue.length) {
    const task = queue[head];
    head = head + 1;
    order.push(task);
    for (const next of graph[task]) {
      inDegree[next] = inDegree[next] - 1;
      if (inDegree[next] === 0) {
        queue.push(next);
      }
    }
  }
  return order;
}

const order = kahnOrder(3, [[0, 1], [1, 2], [2, 1]]);
console.log(order); // [0]   BAD if returned as is: 1 and 2 are missing
console.log(order.length === 3 ? order : []); // []  GOOD: a short order means a cycle</code></pre>

<h3>Bug 8: Mutating the input graph during traversal</h3>
<p><strong>What goes wrong:</strong> deleting tracks from a list while a <code>for … of</code> loop is walking that same list makes the loop skip items: everything after the deleted one slides left, and the loop's position moves past one of them. It also destroys the caller's graph.</p>
<p><strong>Tiny example:</strong></p>
<pre><code class="language-js">const neighbours = [1, 2, 3, 4];
const seen = [];
for (const next of neighbours) {
  seen.push(next);
  neighbours.splice(neighbours.indexOf(next), 1); // BAD: remove while looping
}
console.log(seen); // [1, 3]  (2 and 4 were skipped)
console.log(neighbours); // [2, 4]  (and the input is damaged)</code></pre>
<p><strong>Fix:</strong> mark stations visited instead of deleting tracks. If an algorithm really must use tracks up (like Hierholzer's in <a href="#/topic/dsa-graphs#ex-9">Example 9</a>), build your own copy of the lists first, and take items with <code>pop()</code> in a <code>while</code> loop, not inside a <code>for … of</code> over the same list.</p>

<h3>Bug 9: Edges added twice for undirected graphs</h3>
<p><strong>What goes wrong:</strong> some inputs already list both directions of every two-way track, like <code>[0, 1]</code> and <code>[1, 0]</code>. Building with "push both ways" then stores each track twice in each list.</p>
<p><strong>Tiny example:</strong></p>
<pre><code class="language-js">const edges = [[0, 1], [1, 0]]; // the input already has both directions
const graph = [[], []];
for (const [from, to] of edges) {
  graph[from].push(to);
  graph[to].push(from); // BAD here: this direction is already in the input
}
console.log(graph); // [[1, 1], [0, 0]]  (each track stored twice)</code></pre>
<p>Degrees double, every list is read twice, and the parent-check cycle detection now reports a loop (it sees a second, parallel track).</p>
<p><strong>Fix:</strong> read the problem statement. If both directions are already listed, build the graph as directed (one push per edge).</p>

<h3>Bug 10: DSU without path compression / union by rank</h3>
<p><strong>What goes wrong:</strong> without either trick, unions can build one long chain, and every <code>find</code> walks all of it: O(n) per call. With both tricks it is α(n) per call, practically constant.</p>
<p><strong>Tiny example:</strong> join 0-1, 1-2, 2-3, … in order, then look up every item once and count the steps:</p>
<pre><code class="language-js">function stepsNaive(size) {
  const parent = [];
  for (let i = 0; i &lt; size; i++) {
    parent.push(i);
  }
  function find(item) {
    let steps = 0;
    let current = item;
    while (parent[current] !== current) {
      current = parent[current];
      steps = steps + 1;
    }
    return [current, steps];
  }
  for (let i = 0; i + 1 &lt; size; i++) {
    const [rootA] = find(i);
    const [rootB] = find(i + 1);
    parent[rootA] = rootB; // BAD: always hang A under B, so a chain grows
  }
  let total = 0;
  for (let i = 0; i &lt; size; i++) {
    const [, steps] = find(i); // look up every item once
    total = total + steps;
  }
  return total;
}

function stepsWithBothTricks(size) {
  const parent = [];
  const rank = [];
  for (let i = 0; i &lt; size; i++) {
    parent.push(i);
    rank.push(0);
  }
  let total = 0;
  function find(item) {
    if (parent[item] !== item) {
      total = total + 1;
      parent[item] = find(parent[item]); // path compression
    }
    return parent[item];
  }
  for (let i = 0; i + 1 &lt; size; i++) {
    const rootA = find(i);
    const rootB = find(i + 1);
    if (rootA !== rootB) {
      if (rank[rootA] &lt; rank[rootB]) { // union by rank
        parent[rootA] = rootB;
      } else if (rank[rootA] &gt; rank[rootB]) {
        parent[rootB] = rootA;
      } else {
        parent[rootB] = rootA;
        rank[rootA] = rank[rootA] + 1;
      }
    }
  }
  total = 0; // count only the lookups below
  for (let i = 0; i &lt; size; i++) {
    find(i); // look up every item once
  }
  return total;
}

console.log(stepsNaive(5000)); // 12497500  (item i sits 4,999 - i links down the chain)
console.log(stepsWithBothTricks(5000)); // 4999  (every item is 1 step from the root)</code></pre>
<p><strong>Fix:</strong> always write union-find with both tricks (the Mechanics <code>UnionFind</code> class). It is about 25 lines.</p>

<h3>Anti-pattern 1: Adjacency matrix for sparse graphs</h3>
<p><strong>What goes wrong:</strong> a matrix needs V × V cells and O(V) time to list one station's neighbours, even when it has only a few.</p>
<p><strong>Tiny example:</strong> 100,000 users with about 10 friends each. A matrix needs 10<sup>10</sup> cells (about 10 GB even at one byte each). An adjacency list needs about 100,000 lists holding 2 million entries.</p>
<p><strong>Fix:</strong> use an adjacency list unless the graph is <em>dense</em> (E close to V²) or you need instant "is there a track a–b?" checks on a small graph.</p>

<h3>Anti-pattern 2: Reaching for Dijkstra on unweighted graphs</h3>
<p><strong>What goes wrong:</strong> when every track counts the same, Dijkstra gives the same answer as BFS but is slower (O((V + E) log V) instead of O(V + E)) and needs a hand-written heap.</p>
<p><strong>Tiny example:</strong> "fewest moves for a knight on a chessboard": every move costs 1, so BFS.</p>
<p><strong>Fix:</strong> BFS for equal costs; Dijkstra only when costs differ.</p>

<h3>Anti-pattern 3: Reinventing Union-Find</h3>
<p><strong>What goes wrong:</strong> a quickly invented version (a plain parent array, or relabelling every member on each merge) is O(n) per operation in the worst case (see Bug 10).</p>
<p><strong>Tiny example:</strong> relabelling: merging two groups of 50,000 means rewriting 50,000 labels, every merge.</p>
<p><strong>Fix:</strong> learn the standard version with path compression and union by rank by heart, or use a tested one.</p>

<h3>Anti-pattern 4: Recursion on grid graphs without iteration consideration</h3>
<p><strong>What goes wrong:</strong> a 1000 × 1000 grid has a million cells, and one island's DFS can be hundreds of thousands of calls deep. In Node, recursive DFS already crashed on a 100 × 100 all-land grid.</p>
<p><strong>Tiny example:</strong> see Large grid problems above.</p>
<p><strong>Fix:</strong> write grid searches with your own stack or with BFS from the start. Say so in the interview: "recursion is clearer, but I'll use a stack because the grid can be large."</p>

<h3>Anti-pattern 5: Ignoring the difference between directed and undirected</h3>
<p><strong>What goes wrong:</strong> the two kinds need different code. Building differs (one push vs two). Cycle detection differs (white/grey/black vs parent check or union-find).</p>
<p><strong>Tiny example:</strong> arrows 0 → 1, 0 → 2, 1 → 2. Union-find says "loop" at 1 → 2, but you can never get back to where you started. There is no directed loop.</p>
<p><strong>Fix:</strong> say out loud which kind of graph you have before coding, and pick the matching version.</p>

<h3>Anti-pattern 6: Building the graph on every call</h3>
<p><strong>What goes wrong:</strong> if a function answers many questions about the same map ("is X reachable from Y?") and rebuilds the adjacency list each time, every question pays O(V + E) just to build.</p>
<p><strong>Tiny example:</strong> 10,000 queries on a 100,000-track map rebuild about 10<sup>9</sup> list entries in total.</p>
<p><strong>Fix:</strong> build the graph once and pass it in (or keep it in a class). For many "same group?" questions, run union-find or a component labelling once, then answer each question in O(1).</p>

<h3>Anti-pattern 7: Using <code>JSON.stringify</code> as a state hash</h3>
<p><strong>What goes wrong:</strong> in "state" BFS (sliding puzzles, lock combinations), each station is a whole arrangement, and the visited set needs a key for it. <code>JSON.stringify</code> works but makes long keys full of brackets and commas, slowly, for every state you see.</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">const board = [[1, 2, 3], [4, 0, 5]]; // a sliding-puzzle state
console.log(JSON.stringify(board)); // [[1,2,3],[4,0,5]]  (17 characters)
let key = "";
for (const row of board) {
  for (const tile of row) {
    key = key + tile; // tiles are single digits, so no separator is needed
  }
}
console.log(key); // 123405  (6 characters)</code></pre>
<p>For small states you can go further and pack the state into a single number (a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>).</p>

<h3>Anti-pattern 8: BFS without breaking early</h3>
<p><strong>What goes wrong:</strong> when you only need the path to one target, BFS keeps exploring the rest of the map after the target has already been found.</p>
<p><strong>Tiny example:</strong> the target is 2 stops away in a map of a million stations. Without an early exit, BFS still visits all million.</p>
<p><strong>Fix:</strong> return as soon as the target comes out of the queue (as <code>shortestPath</code> in Mechanics does). With equal costs you can even return when the target is first <em>added</em>, since its distance is already final then.</p>

<h3>Anti-pattern 9: Confusing in-degree with out-degree</h3>
<p><strong>What goes wrong:</strong> Kahn's algorithm needs <em>in</em>-degree: the number of arrows coming <em>into</em> a task (its unmet prerequisites). Counting arrows going <em>out</em> picks the wrong starting tasks.</p>
<p><strong>Tiny example:</strong> arrow 0 → 1 ("0 before 1"). In-degrees: 0 has 0, 1 has 1, so 0 starts. Counting out-degree instead gives task 0 a count of 1 and task 1 a count of 0, so task 1 would look "ready" first: wrong.</p>
<p><strong>Fix:</strong> for each edge <code>[before, after]</code>, add 1 to <code>inDegree[after]</code>. If you reverse a graph, both the arrows and the degree roles flip; say which one you mean.</p>

<h3>Anti-pattern 10: Mixing 0-indexed and 1-indexed vertices</h3>
<p><strong>What goes wrong:</strong> many problems number stations 1 to n. An array of size n has slots 0 to n − 1, so station n has no slot.</p>
<p><strong>Tiny example and fix:</strong></p>
<pre><code class="language-js">const n = 3;
const edges = [[1, 2], [2, 3]]; // stations are numbered 1 .. 3
const tooSmall = [];
for (let i = 0; i &lt; n; i++) {
  tooSmall.push([]); // slots 0, 1, 2 only
}
try {
  for (const [a, b] of edges) {
    tooSmall[a].push(b);
    tooSmall[b].push(a); // tooSmall[3] is undefined
  }
} catch (error) {
  console.log(error.constructor.name); // TypeError
}
const rightSize = [];
for (let i = 0; i &lt;= n; i++) {
  rightSize.push([]); // n + 1 slots; slot 0 stays unused
}
for (const [a, b] of edges) {
  rightSize[a].push(b);
  rightSize[b].push(a);
}
console.log(rightSize); // [[], [2], [1, 3], [2]]</code></pre>
<p>The other fix is to convert at the edge of your code: subtract 1 from every ID when reading, add 1 when returning.</p>
` },


// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 16 problems worth memorizing patterns for</h3>
<p>If you can say the pattern for each of these in one breath, you can handle most graph rounds.</p>
<table>
  <thead><tr><th>Problem</th><th>In plain words</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Number of Islands / Provinces</td><td>Count separate groups of land cells or linked cities</td><td>BFS/DFS sweep, or union-find</td></tr>
    <tr><td>Course Schedule I / II</td><td>Can you finish all courses? In what order?</td><td>Topological sort (Kahn's) with the cycle check</td></tr>
    <tr><td>Clone Graph</td><td>Deep-copy a graph of node objects</td><td>BFS/DFS with a Map from original to copy</td></tr>
    <tr><td>Word Ladder I / II</td><td>Fewest one-letter changes from word A to word B</td><td>BFS over an implicit graph (II also lists every shortest chain)</td></tr>
    <tr><td>Network Delay Time</td><td>How long until a signal reaches every computer</td><td>Dijkstra, then the largest time</td></tr>
    <tr><td>Cheapest Flights Within K Stops</td><td>Cheapest route using at most K stopovers</td><td>Bellman-Ford limited to K + 1 rounds, or BFS by number of stops</td></tr>
    <tr><td>Min Cost to Connect Points</td><td>Cheapest way to link every point</td><td>MST (Prim or Kruskal)</td></tr>
    <tr><td>Detect Cycle</td><td>Is there a loop?</td><td>One-way: white/grey/black DFS. Two-way: parent check or union-find</td></tr>
    <tr><td>Bipartite</td><td>Can it be split into two teams with no inside links?</td><td>2-colour with BFS/DFS</td></tr>
    <tr><td>Reconstruct Itinerary</td><td>Use every flight ticket once, alphabetically first</td><td>Hierholzer's Eulerian path (DFS, record when stuck)</td></tr>
    <tr><td>Pacific Atlantic Water Flow</td><td>Cells whose rain reaches both oceans</td><td>Multi-source BFS/DFS uphill from each ocean's edges</td></tr>
    <tr><td>Surrounded Regions</td><td>Flip every "O" region not touching the border</td><td>BFS/DFS from border "O"s; everything not reached gets flipped</td></tr>
    <tr><td>Walls and Gates</td><td>Fill each room with its distance to the nearest gate</td><td>Multi-source BFS starting from every gate at once</td></tr>
    <tr><td>Rotting Oranges</td><td>Minutes until every orange is rotten</td><td>Multi-source BFS from all rotten oranges; count rings</td></tr>
    <tr><td>Critical Connections (Bridges)</td><td>Links whose removal splits the network</td><td>Tarjan's low-link DFS</td></tr>
    <tr><td>Alien Dictionary</td><td>Work out letter order from a sorted list of alien words</td><td>Build "a before b" edges from neighbouring words, then topological sort</td></tr>
  </tbody>
</table>

<h3>Algorithm-cheatsheet</h3>
<p>V = number of vertices (stations), E = number of edges (tracks).</p>
<table>
  <thead><tr><th>Need</th><th>Algorithm</th><th>Time</th><th>Extra space</th></tr></thead>
  <tbody>
    <tr><td>Visit everything reachable</td><td>BFS / DFS</td><td>O(V + E)</td><td>O(V)</td></tr>
    <tr><td>Shortest path, all costs equal</td><td>BFS</td><td>O(V + E)</td><td>O(V)</td></tr>
    <tr><td>Shortest path, costs never negative</td><td>Dijkstra with a heap</td><td>O((V + E) log V)</td><td>O(V + E) (stale heap pairs)</td></tr>
    <tr><td>Shortest path with negative costs</td><td>Bellman-Ford</td><td>O(V × E)</td><td>O(V)</td></tr>
    <tr><td>Shortest path between every pair</td><td>Floyd-Warshall</td><td>O(V³)</td><td>O(V²)</td></tr>
    <tr><td>MST</td><td>Kruskal / Prim</td><td>O(E log E) / O((V + E) log V) with a heap, or O(V²) with arrays</td><td>O(V + E) / O(V + E) or O(V)</td></tr>
    <tr><td>Connected components</td><td>BFS/DFS sweep, or union-find</td><td>O(V + E), or O(V + E × α(V))</td><td>O(V)</td></tr>
    <tr><td>Topological sort</td><td>Kahn's / DFS</td><td>O(V + E)</td><td>O(V)</td></tr>
    <tr><td>Cycle check, one-way</td><td>DFS with colours</td><td>O(V + E)</td><td>O(V)</td></tr>
    <tr><td>Bridges / articulation points</td><td>Tarjan</td><td>O(V + E)</td><td>O(V)</td></tr>
    <tr><td>Strongly connected components</td><td>Kosaraju / Tarjan</td><td>O(V + E)</td><td>O(V) (Kosaraju also stores the reversed graph: O(V + E))</td></tr>
  </tbody>
</table>
<p>An <em>articulation point</em> is a station whose closure would split the network, the station version of a bridge. "Extra space" leaves out the graph itself, which is O(V + E).</p>

<h3>Live coding warmups</h3>
<p>Practise writing each of these from a blank page, out loud. Each one is in Mechanics or Examples above.</p>
<ol>
  <li>Build an adjacency list from edges, directed and undirected.</li>
  <li>Count connected components.</li>
  <li>Course Schedule (cycle check with Kahn's).</li>
  <li>Number of Islands (with your own stack).</li>
  <li>Word Ladder.</li>
  <li>Bipartite check.</li>
  <li>Dijkstra from scratch, including a hand-written min-heap.</li>
  <li>Union-find with path compression and union by rank.</li>
</ol>

<h3>Spot the issue</h3>
<p>Interviewers often show code with one of these mistakes. Name it and the fix:</p>
<ul>
  <li>BFS using <code>shift()</code> on a huge input. Fix: a <code>head</code> index (Bug 3).</li>
  <li>Dijkstra on a graph with negative edges. Fix: Bellman-Ford (Bug 4).</li>
  <li>Union-find without path compression or union by rank. It can fall to O(n) per call. Fix: add both (Bug 10).</li>
  <li>Undirected cycle check without tracking the parent. It reports a false loop on every edge. Fix: skip the parent once (Bug 6).</li>
  <li>Topological sort that returns a partial order on a cyclic graph. Fix: check <code>order.length === n</code> (Bug 7).</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want to see</th></tr></thead>
  <tbody>
    <tr><td>Pattern recognition</td><td>You name the algorithm, and why, before writing code.</td></tr>
    <tr><td>Visited discipline</td><td>Always tracked, and marked at the right moment (on enqueue in BFS).</td></tr>
    <tr><td>Representation choice</td><td>You default to an adjacency list and can say when a matrix is better.</td></tr>
    <tr><td>Algorithm fluency</td><td>You can write BFS, DFS, Dijkstra, union-find and topological sort from scratch.</td></tr>
    <tr><td>Complexity articulation</td><td>You quote V, E and log V correctly, and say whether the graph is sparse (few edges) or dense (many).</td></tr>
    <tr><td>Edge case handling</td><td>You handle disconnected pieces, loops, an empty graph and a single vertex.</td></tr>
    <tr><td>Iterative fallback</td><td>You switch from recursion to your own stack when the depth could be large.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<p>Graph ideas show up in React Native work too. These make good "real world" answers:</p>
<ul>
  <li><strong>Module dependency graph:</strong> Metro (the RN bundler) walks a graph of <code>import</code>s, starting from your entry file. Modules must be set up before the modules that import them, which is a topological-order idea. A circular import (a cycle) means one module can see another's exports as <code>undefined</code> while it is still loading.</li>
  <li><strong>Navigation graph:</strong> screens are vertices and allowed transitions are one-way edges. "Can a user reach Checkout from Settings?" is a reachability question: BFS from Settings.</li>
  <li><strong>App state machines:</strong> states are vertices, events are edges. A state that no BFS from the start state can reach is dead code worth deleting.</li>
  <li><strong>React's fiber tree:</strong> React stores the component tree as linked objects (each fiber points to its first child, next sibling and parent) and walks it depth-first in a loop, not with recursion, so it can pause and resume work.</li>
  <li><strong>Layout:</strong> layout engines such as Yoga size children before finishing their parent, which is a post-order walk of the view tree.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why does Dijkstra fail on negative edges?"</em> It settles the closest unsettled station and treats its time as final. That is only safe if every later track adds time. A negative track found later could make a settled station cheaper, but textbook Dijkstra never revisits it, so the answer can be wrong. (The lazy heap version re-opens stations, so with no negative cycle it still ends with the right times, but it loses its speed guarantee and never stops on a negative cycle.) Bellman-Ford avoids the problem by re-checking every edge V − 1 times.</li>
  <li><em>"How does path compression work in DSU?"</em> During <code>find</code>, you climb from an item up to its root. On the way back, you point every item you passed directly at the root. The next <code>find</code> on any of them is one step.</li>
  <li><em>"BFS vs DFS for shortest path on a maze with obstacles?"</em> BFS. Each move costs the same, so the maze is an unweighted graph, and BFS's ring-by-ring order finds the fewest moves in O(V + E). DFS finds <em>a</em> path, but not necessarily the shortest one.</li>
  <li><em>"What's the difference between Prim's and Kruskal's?"</em> Prim grows <em>one</em> network from a start station, always adding the cheapest track that reaches a new station (a heap, or plain arrays on dense graphs). Kruskal looks at <em>all</em> tracks from cheapest up and joins separate groups, skipping tracks that would close a loop (union-find). Both give a minimum spanning tree. Kruskal is natural when you are given an edge list and the graph is sparse; Prim with arrays (O(V²)) suits dense graphs where nearly every pair is linked.</li>
  <li><em>"Why use Union-Find instead of BFS for connected components?"</em> When links keep being <em>added</em> and you keep being asked "are these two connected now?" in between. BFS would re-explore after every new link. Union-find handles each link and each question in practically constant time. For a single count on a fixed graph, a BFS/DFS sweep is just as good.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd add bidirectional BFS to the word ladder, searching from both ends, to cut the search on big dictionaries."</li>
  <li>"I'd swap my hand-written heap for a tested library heap, if the codebase allows one; it would make Dijkstra shorter and safer."</li>
  <li>"I'd handle the disconnected case explicitly and document what we return when the target is unreachable."</li>
  <li>"I'd write a small helper that prints the graph and highlights a found cycle, to make debugging easier."</li>
  <li>"I'd benchmark Tarjan against Kosaraju on a real strongly-connected-components workload before picking one."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. When do you use BFS, DFS or Dijkstra?</div>
  <div class="qa-answer">
    <p>It depends on what the question asks and whether edges have costs.</p>
    <ul>
      <li><strong>BFS</strong> (breadth-first search, ring by ring with a queue) for <strong>fewest steps when every edge costs the same</strong>: grids, mazes, and implicit graphs like Word Ladder. The first time BFS reaches a vertex is by the fewest edges. Time O(V + E), space O(V).</li>
      <li><strong>DFS</strong> (depth-first search, one route to the end, then back up) for <strong>structure</strong>: connected components, cycle detection, topological order, and listing every path. Time O(V + E), space O(V).</li>
      <li><strong>Dijkstra</strong> (always settle the closest unsettled vertex, using a min-heap) for <strong>cheapest paths when costs are never negative</strong>. Time O((V + E) log V), space O(V + E).</li>
      <li>With negative costs, use <strong>Bellman-Ford</strong> (re-check every edge V − 1 times), O(V × E). For the cheapest path between every pair, use <strong>Floyd-Warshall</strong>, O(V³).</li>
    </ul>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q2. Write the BFS and DFS templates for an adjacency list.</div>
  <div class="qa-answer">
    <p>The graph is a Map from each vertex to its list of neighbours.</p>
<pre><code class="language-js">function bfs(graph, start) {
  const distance = new Map(); // vertex -&gt; fewest edges from start; doubles as "visited"
  distance.set(start, 0);
  const queue = [start];
  let head = 0; // index of the next vertex to take out: O(1), unlike shift()
  while (head &lt; queue.length) {
    const vertex = queue[head];
    head = head + 1;
    const neighbours = graph.get(vertex) ?? []; // a vertex with no edges may have no entry
    for (const next of neighbours) {
      if (!distance.has(next)) {
        distance.set(next, distance.get(vertex) + 1); // mark on enqueue
        queue.push(next);
      }
    }
  }
  return distance;
}

function dfs(graph, vertex, visited) {
  visited.add(vertex);
  const neighbours = graph.get(vertex) ?? [];
  for (const next of neighbours) {
    if (!visited.has(next)) {
      dfs(graph, next, visited); // go deep before trying the next neighbour
    }
  }
  return visited;
}

const graph = new Map([
  ["A", ["B", "C"]],
  ["B", ["D"]],
  ["C", ["D"]],
  ["D", []],
]);
console.log(bfs(graph, "A")); // Map(4) { 'A' =&gt; 0, 'B' =&gt; 1, 'C' =&gt; 1, 'D' =&gt; 2 }
console.log(dfs(graph, "A", new Set())); // Set(4) { 'A', 'B', 'D', 'C' }</code></pre>
    <p>Both are O(V + E) time and O(V) space. Three things to say out loud:</p>
    <ul>
      <li><code>?? []</code> is there because <code>Map.get</code> returns <code>undefined</code> for a vertex with no entry.</li>
      <li>For a graph in several pieces, call them from every unvisited vertex (the sweep).</li>
      <li>Recursive DFS can overflow the call stack beyond a few thousand levels in Node, so for deep graphs use your own array as the stack.</li>
    </ul>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q3. How do you recognise a topological-sort problem?</div>
  <div class="qa-answer">
    <p>Look for <strong>dependencies</strong>: tasks that must happen before others, course prerequisites, build steps, package or module import order, or an order you have to work out from comparisons (Alien Dictionary). Turn each "a before b" into a one-way edge a → b. A valid order exists only if this graph is a <strong>DAG</strong> (no loops).</p>
    <p>Use Kahn's algorithm: start with every task that has no unmet prerequisites (in-degree 0), take them one at a time, and lower the count of the tasks that depend on each one. Then <strong>check the length</strong>: a shorter order means a cycle, which is exactly what Course Schedule asks you to detect. (Reversed DFS finish order works too.)</p>
<pre><code class="language-js">function topoSort(taskCount, rules) { // rules: [before, after] pairs
  const dependants = [];
  for (let task = 0; task &lt; taskCount; task++) {
    dependants.push([]);
  }
  const inDegree = new Array(taskCount).fill(0); // unmet prerequisites per task
  for (const [before, after] of rules) {
    dependants[before].push(after);
    inDegree[after] = inDegree[after] + 1;
  }
  const queue = [];
  for (let task = 0; task &lt; taskCount; task++) {
    if (inDegree[task] === 0) {
      queue.push(task); // ready from the start
    }
  }
  const order = [];
  let head = 0;
  while (head &lt; queue.length) {
    const task = queue[head];
    head = head + 1;
    order.push(task);
    for (const next of dependants[task]) {
      inDegree[next] = inDegree[next] - 1;
      if (inDegree[next] === 0) {
        queue.push(next); // its last prerequisite is done
      }
    }
  }
  if (order.length &lt; taskCount) {
    return []; // tasks left over are stuck on a cycle
  }
  return order;
}

console.log(topoSort(4, [[0, 1], [0, 2], [1, 3], [2, 3]])); // [0, 1, 2, 3]
console.log(topoSort(2, [[0, 1], [1, 0]])); // []</code></pre>
    <p>Time O(V + E), space O(V + E).</p>
  </div>
</div>

<div class="qa-block">
  <div class="qa-question">Q4. What visited-set mistakes cause infinite loops or wrong answers in graph traversal?</div>
  <div class="qa-answer">
    <ul>
      <li><strong>No visited set at all:</strong> on any graph with a cycle, BFS or DFS goes round the loop forever.</li>
      <li><strong>Marking on dequeue instead of enqueue in BFS:</strong> a vertex can be added to the queue once from every neighbour that finds it before it is processed. With a "skip if visited" check the answer stays right, but the queue can hold O(E) entries instead of O(V). Without that check, the vertex is processed again and again. In a 100-vertex graph where every pair is linked, marking late added 4,951 queue entries instead of 100.</li>
      <li><strong>Undirected cycle check without tracking the parent:</strong> the edge you just came along shows up from the other end and looks like a loop, so every graph with an edge "has a cycle".</li>
      <li><strong>Directed cycle check with a plain visited set:</strong> it can't tell "on my current path" (a real loop) from "finished earlier via another route" (not a loop). Use three states: white (unseen), grey (on the current path), black (done). Reaching grey means a cycle.</li>
    </ul>
<pre><code class="language-js">// The safe BFS habit: mark a vertex the moment it joins the queue.
function reachable(graph, start) {
  const visited = new Set([start]);
  const queue = [start];
  let head = 0;
  while (head &lt; queue.length) {
    const vertex = queue[head];
    head = head + 1;
    for (const next of graph[vertex]) {
      if (!visited.has(next)) {
        visited.add(next); // marked now, so no other neighbour can queue it again
        queue.push(next);
      }
    }
  }
  return visited.size;
}

const triangle = [[1, 2], [0, 2], [0, 1]]; // every pair linked: a loop
console.log(reachable(triangle, 0)); // 3  (and it stops)</code></pre>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>You state V, E, directed or not, weighted or not, before coding.</li>
    <li>You pick an adjacency list and say why.</li>
    <li>You mark visited on enqueue in BFS and use a head index instead of <code>shift()</code>.</li>
    <li>You choose BFS for equal costs, Dijkstra for non-negative costs, Bellman-Ford for negative ones, and say why.</li>
    <li>You handle disconnected pieces with a sweep.</li>
    <li>You check for cycles in topological sort (order length, or a grey node).</li>
    <li>You write union-find with both tricks and call it "practically constant" per operation.</li>
    <li>You switch to an explicit stack when recursion could get deep.</li>
  </ul>
</div>
` },


  ]
});
