// Greedy, rewritten in plain English (Nov 2026). Main picture: a film-festival day.
// You want to watch as many shows as possible, and the greedy rule is
// "always pick the show that ends earliest". Shows are [start, end] intervals.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-greedy",
  module: "dsa",
  title: "Greedy",
  estimatedReadTime: "45 min",
  tags: ["greedy","optimization","intervals","scheduling","sorting","huffman","gas-station","jump-game"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">A greedy algorithm <strong>picks the best-looking option at each step</strong> and never goes back to change it. For example, to attend the most shows in a day, you always pick the show that finishes earliest. It's fast, but only correct when the local best choice can be shown to never hurt the final answer.</p>
  <p class="interview-say-why"><span>Why it matters</span> When it applies, it gives simple solutions that run in O of n log n, usually from one sort and one pass.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the idea. I can go into how to check that a greedy choice is actually safe, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline"><a href="#/topic/dsa-words#w-greedy">Greedy</a> means: at every step, take the choice that looks best <strong>right now</strong> and never go back to change it. It is fast, but it is only right when you can show that the "best right now" choice never spoils the final answer. You show that with an <strong>exchange argument</strong> or a <strong>"stays ahead"</strong> argument. If you can't, look for a tiny input that breaks it.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>Greedy is safe when two things are true.</strong> (1) The <em>greedy-choice property</em>: some best answer starts with the "best right now" pick. (2) <a href="#/topic/dsa-words#w-subproblem">Optimal substructure</a>: after that pick, what is left is the same kind of problem, only smaller. Without both, greedy quietly returns wrong answers.</li>
    <li><strong>The usual recipe:</strong> <a href="#/topic/dsa-words#w-sorted">sort</a> by the right key, then walk through once and take each item that fits. The sort costs <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a>: about n × log₂ n steps, where log₂ n is how many times you can halve n before reaching 1 (about 17 for 100,000); the walk is <a href="#/topic/dsa-words#w-o-n">O(n)</a>.</li>
    <li><strong>The sort key is the whole skill.</strong> Most shows (most non-overlapping <a href="#/topic/dsa-words#w-interval">intervals</a>) → sort by <em>end</em> time. Fewest meeting rooms → sort by <em>start</em>, plus a <a href="#/topic/dsa-words#w-heap">heap</a> of end times. Fractional knapsack (you may cut items) → value ÷ weight, highest first. Jobs with deadlines → profit, highest first.</li>
    <li><strong>Four code shapes:</strong> interval scheduling (<code>if (start &gt;= lastEnd)</code> take it); <a href="#/topic/dsa-words#w-two-pointers">two pointers</a> over two sorted lists (cookies and children); a running tally in one pass (Gas Station, Jump Game's "furthest I can reach"); and a heap that always hands you the smallest or biggest (Huffman coding, connect sticks, reorganize string).</li>
    <li><strong>Famous greedy algorithms:</strong> activity selection, Huffman coding (short codes for common letters), Dijkstra's <a href="#/topic/dsa-words#w-shortest-path">shortest path</a>, Prim's and Kruskal's <a href="#/topic/dsa-words#w-mst">minimum spanning tree</a>, fractional knapsack, Jump Game, Gas Station.</li>
    <li><strong>Exchange argument:</strong> take any best answer and swap its first choice for the greedy choice. If the answer is still valid and no worse, greedy is safe. <strong>Stays ahead:</strong> after every step, greedy is at least as well placed as any other plan, so it can never finish behind.</li>
    <li><strong>Greedy vs <a href="#/topic/dsa-words#w-dp">DP</a>:</strong> greedy commits at once and is faster. DP (save the answers to smaller questions and combine them) looks at every option, so it is right in more cases. When you are unsure, DP is the safe fallback.</li>
    <li><strong>Where greedy fails → use DP:</strong> 0/1 knapsack (items can't be cut), coin change with odd coin sets like {1, 3, 4}, longest increasing <a href="#/topic/dsa-words#w-subsequence">subsequence</a> (numbers picked in order, gaps allowed), edit distance (fewest letter changes to turn one word into another).</li>
    <li><strong>Practical care:</strong> sorting changes the caller's array (copy first if they need it), decide what to do with ties on purpose, and ask whether touching intervals count as overlapping (<code>start &gt;= lastEnd</code> or <code>start &gt; lastEnd</code>).</li>
    <li><strong>Mantra:</strong> "Sort by the right key. Take the best choice now. Prove it, or break it with a tiny example and switch to DP."</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>Sorting by the wrong key, or using greedy where it simply doesn't hold.</strong> Picking shows by earliest <em>start</em> instead of earliest <em>end</em> gives wrong answers. Greedy by value ÷ weight fails for 0/1 knapsack, because you can't take part of an item. Biggest-coin-first works for coins {1, 5, 10, 25} but not for {1, 3, 4}: to make 6 it takes 4 + 1 + 1 (3 coins), but 3 + 3 (2 coins) is better. Fix: choose the key with an exchange argument, and before you commit, try to break greedy with a 2–3 item example. If it breaks, use DP.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"Greedy is only correct when taking the best choice now can't spoil the final answer. I'll back it with an exchange argument, or fall back to DP if I can't."</div>
  <div class="revision-say">"The whole game here is the sort key. For the most non-overlapping intervals I sort by end time and keep each interval that starts after the last one I kept ended."</div>
  <div class="revision-say">"This looks greedy, but let me try a tiny counterexample first. For 0/1 knapsack or coins like {1, 3, 4} greedy breaks, and I'd use DP instead."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>What greedy means</h3>
<p>Picture a <strong>film festival</strong>. One screen, one day, and a printed list of shows, each with a start time and an end time. You want to watch <strong>as many whole shows as possible</strong>. You can't be in two shows at once, but you can walk out of one show and straight into another that starts at that exact minute.</p>
<p>A sensible person does this: <em>"Of the shows I can still make, pick the one that <strong>finishes first</strong>. That frees me up as early as possible for the next one."</em> They never sit down later and re-plan the morning. Each pick is locked in.</p>
<p>That is a <a href="#/topic/dsa-words#w-greedy">greedy</a> strategy: at each step, take the option that looks best <strong>right now</strong>, and never go back to change it. In code, each show is an <a href="#/topic/dsa-words#w-interval">interval</a>: a pair <code>[start, end]</code> stored in an <a href="#/topic/dsa-words#w-array">array</a>.</p>
<p>Greedy is fast because it never looks back. That is also its danger: sometimes the best-looking step now leads to a worse result later. Knowing <strong>when it is safe</strong> is the real skill, and most of this page is about that.</p>

<h3>A real problem: the most shows in one day</h3>
<p>Here are six shows. <code>[10, 11]</code> means it starts at 10:00 and ends at 11:00.</p>
<div class="diagram"><pre>show:   A        B        C        D        E        F
time:   [9, 12]  [10, 11] [11, 13] [12, 14] [13, 16] [14, 15]

9    10    11    12    13    14    15    16
|-----A-----------|
      |--B--|
            |--C--------|
                  |--D--------|
                        |--E--------------|
                              |--F--|</pre></div>
<p>What is the largest number of shows you can watch? The answer is <strong>3</strong>, for example B, C and F (or A, D and F).</p>

<h3>The slow way, counted in steps</h3>
<p>The first idea most people have: try <strong>every possible plan</strong> (every group of shows), throw away the plans with a clash, and keep the biggest one left. Each show is either in the plan or not, so 6 shows give 2 × 2 × 2 × 2 × 2 × 2 = 64 plans. Such a group is a <a href="#/topic/dsa-words#w-subset">subset</a>, and checking all of them is the <a href="#/topic/dsa-words#w-brute-force">brute force</a> answer.</p>
<pre><code class="language-js">function mostShowsSlow(shows) {
  let bestCount = 0;
  let plansChecked = 0;
  const chosen = []; // the plan being built right now

  function tryShow(i) {
    if (i === shows.length) { // every show has been decided: check this plan
      plansChecked++;
      if (hasNoClash(chosen)) {
        bestCount = Math.max(bestCount, chosen.length);
      }
      return;
    }
    tryShow(i + 1); // plan without show i
    chosen.push(shows[i]);
    tryShow(i + 1); // plan with show i
    chosen.pop(); // undo, so the next plan starts clean
  }

  tryShow(0);
  console.log("plans checked:", plansChecked);
  return bestCount;
}

function hasNoClash(plan) {
  const byStart = [...plan].sort((a, b) =&gt; a[0] - b[0]); // copy, then order by start time
  for (let i = 1; i &lt; byStart.length; i++) {
    const previousEnd = byStart[i - 1][1];
    const thisStart = byStart[i][0];
    if (thisStart &lt; previousEnd) {
      return false; // this show starts before the previous one is over
    }
  }
  return true;
}

const shows = [[9, 12], [10, 11], [11, 13], [12, 14], [13, 16], [14, 15]];
console.log(mostShowsSlow(shows)); // plans checked: 64, then 3</code></pre>
<p>It is correct, but count the plans. With n shows there are 2<sup>n</sup> plans. That is <a href="#/topic/dsa-words#w-o-2-n">O(2ⁿ)</a>: <strong>each extra show doubles the work</strong>.</p>
<ul>
  <li>6 shows: 64 plans. Instant.</li>
  <li>20 shows: about 1 million plans.</li>
  <li>50 shows: about 1,000,000,000,000,000 (10<sup>15</sup>) plans. Even at a billion plans a second, that is about two weeks.</li>
</ul>

<h3>What greedy fixes</h3>
<p>Greedy throws away the whole search. It does two things:</p>
<ol>
  <li><a href="#/topic/dsa-words#w-sorted">Sort</a> the shows by end time.</li>
  <li>Walk through them once. Keep a show if it starts at or after the end of the last show you kept. Otherwise skip it.</li>
</ol>
<p>Sorting n items takes about n × log₂ n steps, written <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a>. log₂ n is "how many times you can halve n before reaching 1": about 10 for 1,000 and about 17 for 100,000. The walk is n more steps, <a href="#/topic/dsa-words#w-o-n">O(n)</a>. For 50 shows that is a few hundred steps, not 10<sup>15</sup>. The <a href="#/topic/dsa-words#w-big-o">Big-O</a> name for the total is O(n log n), because the sort is the biggest part.</p>
<p>The <a href="#/topic/dsa-greedy#mental-model">Mental Model</a> traces this exact walk on the six shows.</p>

<h3>Two preconditions for greedy correctness</h3>
<p>Greedy gives the right answer only when both of these are true:</p>
<table>
  <thead><tr><th>Property</th><th>In plain words</th><th>Festival example</th></tr></thead>
  <tbody>
    <tr><td><strong>Greedy-choice property</strong></td><td>There is at least one best answer that starts with the "best right now" pick. So taking it can't hurt.</td><td>Some best plan starts with the show that ends earliest.</td></tr>
    <tr><td><strong><a href="#/topic/dsa-words#w-subproblem">Optimal substructure</a></strong></td><td>After that pick, what is left is the same kind of problem, only smaller, and the best answer to it finishes the best overall answer.</td><td>After you pick B (ends 11:00), the rest is "the most shows starting at 11:00 or later". Same question, fewer shows.</td></tr>
  </tbody>
</table>
<p>Without both, greedy can return a wrong answer, with no error and no warning. Knowing when each one holds is the entire skill.</p>

<h3>Greedy vs Dynamic Programming</h3>
<p><a href="#/topic/dsa-words#w-dp">Dynamic programming (DP)</a> is the other big way to solve "best answer" problems. It breaks the problem into smaller versions, solves each smaller version once, saves the answer, and combines them. Unlike greedy, it keeps every option open until it has compared them.</p>
<table>
  <thead><tr><th>Property</th><th>Greedy</th><th>DP</th></tr></thead>
  <tbody>
    <tr><td>Decisions</td><td>Locked in at each step, never revisited</td><td>Every option is compared before choosing</td></tr>
    <tr><td>Time</td><td>Often O(n log n): one sort plus one walk</td><td>(number of smaller questions) × (choices per question)</td></tr>
    <tr><td>Extra memory</td><td>Often <a href="#/topic/dsa-words#w-o-1">O(1)</a>: a few variables, besides the sort</td><td>One saved answer per smaller question</td></tr>
    <tr><td>Correctness</td><td>Needs a reason (a proof) that it works</td><td>Correct whenever the "combine smaller answers" rule is right</td></tr>
    <tr><td>Cost of a mistake</td><td>A wrong answer, silently</td><td>Slower, but still correct</td></tr>
  </tbody>
</table>

<h3>The "exchange argument"</h3>
<p>This is the main way to show greedy is safe. In plain words: <strong>"Take any best answer. Swap its first choice for the greedy choice. If it is still valid and no worse, then greedy's first choice is safe."</strong> Then do the same for the second choice, the third, and so on. Step by step, the best answer turns into greedy's answer without ever getting worse. So greedy's answer is a best answer too.</p>
<p>Festival example (pick the most shows):</p>
<ul>
  <li><strong>Greedy:</strong> sort by end time; take each show that starts after the last kept show ended.</li>
  <li><strong>The swap:</strong> take any best plan. Its first show ends at some time. Greedy's first show (B) ends at the earliest time of all, so no later. Replace the plan's first show with B. B ends no later, so it can't clash with the plan's second show. The plan is still clash-free and still has the same number of shows. So a best plan starting with B exists. Now repeat on the shows after B.</li>
</ul>
<p>The <a href="#/topic/dsa-greedy#mental-model">Mental Model</a> draws this swap as a picture.</p>

<h3>The "stays ahead" argument</h3>
<p>The second common proof. In plain words: <strong>"After every step, greedy is at least as well placed as any other plan. So it can never finish behind."</strong></p>
<p>Festival example. Compare greedy with any other clash-free plan, show by show:</p>
<ul>
  <li>Greedy's 1st show ends no later than the other plan's 1st show. True: greedy picked the earliest ending show of all.</li>
  <li>Say greedy's k-th show ends no later than the other plan's k-th show. The other plan's next show starts at or after its k-th show ends, so also at or after greedy's k-th show ends. So that show is still available to greedy. Greedy takes the earliest-ending show still available, so its (k + 1)-th show ends no later either.</li>
  <li>So greedy is never "behind in time". If the other plan fits in another show, greedy still has room for one too. Greedy ends up with at least as many shows.</li>
</ul>
<p>Both arguments say the same thing in different ways. Use whichever feels more natural for the problem. In an interview, two or three sentences of either one is enough.</p>

<h3>Why interviewers ask</h3>
<ol>
  <li>Greedy-plus-sort problems come up often. Spotting them quickly is a sign of experience.</li>
  <li>They test intuition and reasoning together: you have to say <em>why</em> the shortcut is safe.</li>
  <li>They separate people who use DP for everything from people who pick the simpler tool when it works.</li>
  <li>Many real problems have this shape: scheduling, routing, sharing out limited resources.</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You recognise greedy shapes: intervals, scheduling, "take it or leave it" with a value and a cost.</li>
  <li>You sort by the right key (end time, start time, or a ratio) and can say why.</li>
  <li>You sketch an exchange argument, or try a small counterexample, before you commit.</li>
  <li>You can tell a greedy problem from one that needs DP.</li>
  <li>You give the cost correctly: O(n log n) for sort + walk.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>A <strong>trace</strong> is a table of what every variable holds after each step. The first trace runs the greedy festival rule on the six shows from What &amp; Why. The answer so far (<code>kept</code>) is the first column.</p>

<h3>The greedy walk, step by step</h3>
<div class="diagram"><pre>Shows sorted by END time:
  B [10,11]  A [9,12]  C [11,13]  D [12,14]  F [14,15]  E [13,16]
Rule: take a show if start &gt;= lastEnd (it starts once the last is over)

kept  show  [start,end]  lastEnd  fits?               action
0     -     -            -inf     -                   (nothing kept yet)
1     B     [10, 11]     -inf     yes                 take, lastEnd = 11
1     A     [9, 12]      11       no:  9 &lt; 11         skip
2     C     [11, 13]     11       yes: 11 &gt;= 11       take, lastEnd = 13
2     D     [12, 14]     13       no:  12 &lt; 13        skip
3     F     [14, 15]     13       yes: 14 &gt;= 13       take, lastEnd = 15
3     E     [13, 16]     15       no:  13 &lt; 15        skip

Answer: 3 shows (B, C, F). One look at each show after the sort.</pre></div>
<p><code>lastEnd</code> starts at <code>-Infinity</code>, which means "nothing kept yet": every start time is at least that, so the first show always fits. Notice that greedy never went back. Once A was skipped, it stayed skipped.</p>

<h3>Why it is safe: the exchange argument as a picture</h3>
<div class="diagram"><pre>Some best plan:   A [9,12]    D [12,14]   F [14,15]    = 3 shows
Greedy's pick:    B [10,11]   (ends at 11: the earliest end of all)

Swap A for B:     B [10,11]   D [12,14]   F [14,15]    = 3 shows

B ends at 11, A ended at 12. B ends EARLIER, so it ends before D
starts too. Nothing new clashes and the count did not drop.
So "start with B" is part of some best plan. Repeat after B.</pre></div>
<p>The <strong>"stays ahead"</strong> view of the same walk: after each pick, greedy's <code>lastEnd</code> is never later than the end of any other plan's show with the same number. Greedy is always free earliest, so it can always fit at least as many shows.</p>
<div class="diagram"><pre>Greedy plan: B, C, F.   Other best plan: A, D, F.

show #  greedy ends  other plan (A, D, F) ends  greedy ahead?
1       11 (B)       12 (A)                     yes: 11 &lt;= 12
2       13 (C)       14 (D)                     yes: 13 &lt;= 14
3       15 (F)       15 (F)                     yes: 15 &lt;= 15</pre></div>

<h3>Sort key — the entire art</h3>
<p>The sort key is the rule for "what do I prefer first?". Pick the wrong one and greedy returns a wrong answer. Two tempting wrong keys for the festival, each broken by a 3-show example:</p>
<div class="diagram"><pre>Shows: P [1,10]   Q [2,3]   R [4,5]

kept  rule                   picks   what happened
2     earliest END first     Q, R    Q ends at 3, R starts at 4: fits
1     earliest START first   P       P starts first and blocks Q and R

Shows: S [1,5]    T [4,7]   U [6,10]

kept  rule                   picks   what happened
2     earliest END first     S, U    S ends at 5, U starts at 6: fits
1     SHORTEST first         T       T is shortest but clashes with both</pre></div>
<p>The usual keys for the classic problems:</p>
<table>
  <thead><tr><th>Problem</th><th>Sort by</th></tr></thead>
  <tbody>
    <tr><td>Activity Selection (most non-overlapping intervals)</td><td>End time, smallest first</td></tr>
    <tr><td>Min Meeting Rooms</td><td>Start time, smallest first (plus a heap of end times)</td></tr>
    <tr><td>Fractional Knapsack (you may take part of an item)</td><td>Value ÷ weight, biggest first</td></tr>
    <tr><td>Job Scheduling with Deadlines</td><td>Profit, biggest first</td></tr>
    <tr><td>Huffman Coding</td><td>Frequency, smallest first (a <a href="#/topic/dsa-words#w-priority-queue">priority queue</a>)</td></tr>
    <tr><td>Min Cost to Connect Sticks</td><td>Length, smallest first (a priority queue)</td></tr>
    <tr><td>Gas Station</td><td>No sort: one pass with a running total</td></tr>
    <tr><td>Jump Game</td><td>No sort: track the furthest point you can reach</td></tr>
    <tr><td>Assign Cookies (greedy matching)</td><td>Both lists, smallest first</td></tr>
    <tr><td>Min Number of Arrows for Balloons</td><td>End coordinate, smallest first</td></tr>
  </tbody>
</table>

<h3>When greedy fails: the coin trace</h3>
<p>"Give change with the biggest coin that still fits" sounds greedy and safe. Watch it fail with coins {1, 3, 4}, making 6:</p>
<div class="diagram"><pre>Coins {1, 3, 4}. Make 6. Rule: biggest coin that still fits.

coins used  amount left  coin taken  why
1           2            4           4 is the biggest that fits in 6
2           1            1           4 and 3 are too big for 2
3           0            1           only 1 fits

Greedy: 3 coins (4 + 1 + 1).   Best: 2 coins (3 + 3).

Coins {1, 5, 10, 25}. Make 30.
coins used  amount left  coin taken
1           5            25
2           0            5
Greedy: 2 coins. Best: 2 coins. This coin set is "greedy-friendly".</pre></div>
<p>Why the exchange argument breaks for {1, 3, 4}: the best answer (3 + 3) does not start with greedy's pick (4). Force the answer to start with greedy's 4. Then 2 is left, and only 1 + 1 makes 2, so every answer that starts with 4 needs 3 coins. 3 + 3 needs 2. No best answer starts with 4, so the swap can't work. So greedy's first pick was not safe.</p>

<h3>The classic greedy structure</h3>
<div class="diagram"><pre>1. sort the items by the key that says "what I prefer first"
2. for each item, in that order:
     if taking it keeps the answer valid (no clash, under budget...):
       take it, and update what you remember (lastEnd, total...)
     else:
       skip it, for good
3. return what you took</pre></div>
<p>Some greedy problems skip step 1 and keep a running total instead (Gas Station, Jump Game). Others replace the sort with a <a href="#/topic/dsa-words#w-heap">heap</a>, because the "best right now" item changes as you go. The four code shapes below cover nearly all of them.</p>

<h3>The "interval scheduling" template</h3>
<p>The festival rule as code. This is the trace above.</p>
<pre><code class="language-js">function maxNonOverlap(intervals) {
  intervals.sort((a, b) =&gt; a[1] - b[1]); // sort by end time (changes the caller's array)
  let count = 0;
  let lastEnd = -Infinity; // "nothing kept yet": every start is at least this
  for (const [start, end] of intervals) {
    if (start &gt;= lastEnd) { // it starts once the last kept interval is over
      count++;
      lastEnd = end;
    }
  }
  return count;
}
console.log(maxNonOverlap([[9, 12], [10, 11], [11, 13], [12, 14], [13, 16], [14, 15]])); // 3</code></pre>
<p>Time O(n log n) for the sort, then O(n) for the walk. Space: O(1) of your own variables (JavaScript's built-in sort may borrow up to O(n) scratch memory behind the scenes).</p>

<h3>The "two-pointer greedy" template</h3>
<p>Two sorted lists, matched from the small end. Each child is happy with a cookie at least as big as their "greed" number. Give out cookies so the most children are happy.</p>
<pre><code class="language-js">function findContentChildren(children, cookies) {
  children.sort((a, b) =&gt; a - b); // least greedy child first
  cookies.sort((a, b) =&gt; a - b); // smallest cookie first
  let child = 0; // pointer: the next child waiting for a cookie
  let cookie = 0; // pointer: the next cookie to try
  let happy = 0;
  while (child &lt; children.length &amp;&amp; cookie &lt; cookies.length) {
    if (cookies[cookie] &gt;= children[child]) { // big enough for this child
      happy++;
      child++; // this child is done
    }
    cookie++; // this cookie is used or too small for anyone left
  }
  return happy;
}
console.log(findContentChildren([1, 2, 3], [1, 1])); // 1
console.log(findContentChildren([1, 2], [1, 2, 3])); // 2</code></pre>
<p>A <a href="#/topic/dsa-words#w-pointer">pointer</a> here is just a number variable holding a position. Why greedy is safe: giving the smallest cookie that works to the least greedy child never wastes a big cookie that a greedier child might need. Time O(n log n + m log m) for the two sorts (n children, m cookies), then O(n + m) for the walk. Space O(1) of your own.</p>

<h3>The "running tally" template</h3>
<p>Gas Station: stations sit on a circular road. At station i you get <code>gas[i]</code> fuel, and driving to the next station uses <code>cost[i]</code>. Find a station to start from so you can drive all the way round, or -1.</p>
<pre><code class="language-js">function canCompleteCircuit(gas, cost) {
  let total = 0; // fuel gained minus fuel used, over the whole loop
  let tank = 0; // fuel in the tank since the current start
  let start = 0;
  for (let i = 0; i &lt; gas.length; i++) {
    const gain = gas[i] - cost[i]; // net fuel from station i to the next one
    total += gain;
    tank += gain;
    if (tank &lt; 0) { // ran dry before station i + 1
      start = i + 1; // no station from start..i works, so try the next one
      tank = 0;
    }
  }
  if (total &lt; 0) {
    return -1; // not enough fuel on the whole road, from any start
  }
  return start;
}
console.log(canCompleteCircuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2])); // 3</code></pre>
<p>Time O(n), space O(1). The trace and the "why can I skip all of them" reason are in <a href="#/topic/dsa-greedy#mechanics">Mechanics → Gas Station</a>.</p>

<h3>Greedy with priority queue</h3>
<p>Sometimes the "best right now" item changes after every step. Then sorting once is not enough. You need a <a href="#/topic/dsa-words#w-priority-queue">priority queue</a>: a collection that always hands you the smallest (or biggest) item next. It is usually built as a <a href="#/topic/dsa-words#w-heap">heap</a>, where adding and removing each cost about log₂ n steps, <a href="#/topic/dsa-words#w-o-log-n">O(log n)</a>. JavaScript has no built-in heap, so every block on this page that needs one carries its own small <code>Heap</code> class. It takes a comparator just like <code>array.sort</code>: <code>(a, b) =&gt; a - b</code> puts the smallest on top, <code>(a, b) =&gt; b - a</code> the biggest.</p>
<p>Problem: join sticks into one. Joining two sticks costs their total length. Find the cheapest way. Greedy: always join the two shortest sticks, because a stick joined early gets "paid for" again in every later join.</p>
<pre><code class="language-js">function connectSticks(sticks) {
  const heap = new Heap((a, b) =&gt; a - b); // smallest stick comes out first
  for (const stick of sticks) {
    heap.push(stick);
  }
  let totalCost = 0;
  while (heap.size() &gt; 1) {
    const shortest = heap.pop();
    const nextShortest = heap.pop();
    const joined = shortest + nextShortest;
    totalCost += joined; // pay for this join
    heap.push(joined); // the new stick may be joined again later
  }
  return totalCost;
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

console.log(connectSticks([2, 4, 3])); // 14  (2 + 3 = 5, then 4 + 5 = 9; 5 + 9 = 14)</code></pre>
<p>Time O(n log n): about n joins, each with a few O(log n) heap steps. Space O(n) for the heap.</p>

<h3>When greedy fails — recognizing the trap</h3>
<table>
  <thead><tr><th>Problem</th><th>Why greedy fails</th><th>Use instead</th></tr></thead>
  <tbody>
    <tr><td>0/1 Knapsack (take a whole item or leave it)</td><td>Items can't be cut, so the best value-per-kilo item can crowd out a better pair</td><td><a href="#/topic/dsa-words#w-dp">DP</a></td></tr>
    <tr><td>Coin Change (any coin set)</td><td>Biggest-coin-first fails for some sets: {1, 3, 4} making 6 gives 4 + 1 + 1, but 3 + 3 is better</td><td>DP</td></tr>
    <tr><td>Longest Increasing Subsequence</td><td>Taking the next bigger number now can block a longer run later</td><td>DP, or the "patience sorting" trick with <a href="#/topic/dsa-words#w-binary-search">binary search</a></td></tr>
    <tr><td>Edit Distance (fewest edits to turn one word into another)</td><td>Many ways to line up the letters; a good-looking first edit can force more edits later</td><td>DP</td></tr>
  </tbody>
</table>
<p>A knapsack example with numbers. The bag holds 10 kg. Items: X weighs 6 kg, worth ₹30 (₹5 per kg); Y and Z each weigh 5 kg, worth ₹20 (₹4 per kg). Greedy by value per kg takes X first, then nothing else fits: ₹30. Taking Y and Z gives ₹40. If you <em>could</em> cut items (fractional knapsack), greedy would be right: X, then 4 kg of Y, for ₹46.</p>
<p>Coins {1, 5, 10, 25} happen to be greedy-friendly. {1, 3, 4} are not. Same rule, different coin set, different result. That is why "it worked on my example" proves nothing.</p>

<h3>Counterexample as proof of failure</h3>
<p>If you can't show that greedy works, try to break it. Build a small input where it gives the wrong answer. The quickest way: run greedy next to a slow-but-sure method on lots of tiny inputs, and stop at the first difference. Two minutes of this can save an hour of debugging.</p>
<pre><code class="language-js">function findCounterexample(coins, maxAmount) {
  for (let amount = 1; amount &lt;= maxAmount; amount++) {
    const greedy = greedyCoinCount(coins, amount);
    const best = fewestCoins(coins, amount);
    if (greedy !== best) {
      return "amount " + amount + ": greedy uses " + greedy + ", best is " + best;
    }
  }
  return "no counterexample up to " + maxAmount;
}

function greedyCoinCount(coins, amount) {
  const biggestFirst = [...coins].sort((a, b) =&gt; b - a); // copy, biggest coin first
  let amountLeft = amount;
  let coinsUsed = 0;
  for (const coin of biggestFirst) {
    while (amountLeft &gt;= coin) { // take this coin as long as it fits
      amountLeft -= coin;
      coinsUsed++;
    }
  }
  if (amountLeft !== 0) {
    return -1; // greedy got stuck (possible when there is no 1 coin)
  }
  return coinsUsed;
}

function fewestCoins(coins, amount) {
  // the slow-but-sure DP: fewest[x] = fewest coins that add up to exactly x
  const fewest = new Array(amount + 1).fill(Infinity);
  fewest[0] = 0; // zero coins make 0
  for (let x = 1; x &lt;= amount; x++) {
    for (const coin of coins) {
      if (coin &lt;= x &amp;&amp; fewest[x - coin] + 1 &lt; fewest[x]) {
        fewest[x] = fewest[x - coin] + 1; // use this coin last, on top of the best for x - coin
      }
    }
  }
  if (fewest[amount] === Infinity) {
    return -1; // this amount can't be made at all
  }
  return fewest[amount];
}

console.log(findCounterexample([1, 3, 4], 20)); // amount 6: greedy uses 3, best is 2
console.log(findCounterexample([1, 5, 10, 25], 100)); // no counterexample up to 100</code></pre>
<p>Finding no counterexample is not a proof. But finding one is: greedy is out.</p>

<h3>How to recognise a greedy question</h3>
<ul>
  <li><strong>"Maximum number of …" or "minimum number of …"</strong> things that must not clash: shows, meetings, arrows, boats, platforms.</li>
  <li><strong>Intervals</strong> with a start and an end.</li>
  <li><strong>A natural "best first" order</strong>: earliest deadline, cheapest, biggest profit, best value per kilo.</li>
  <li><strong>One pass with a running number</strong> feels enough: "furthest I can reach", "fuel in the tank", "profit so far".</li>
  <li><strong>"Always combine or take the smallest / biggest"</strong> → greedy with a heap.</li>
</ul>
<table>
  <thead><tr><th>The question says…</th><th>Try…</th></tr></thead>
  <tbody>
    <tr><td>"most intervals that don't overlap"</td><td>Sort by end, take each one that fits</td></tr>
    <tr><td>"fewest rooms / platforms at the same time"</td><td>Sort starts and ends, count how many are running</td></tr>
    <tr><td>"can you reach the end", "fewest jumps"</td><td>Track the furthest reachable point</td></tr>
    <tr><td>"always merge the two smallest"</td><td>Heap</td></tr>
    <tr><td>"pick items under a weight limit, can't split them"</td><td>Not greedy: DP</td></tr>
  </tbody>
</table>
<p><strong>Red flags that it is NOT greedy:</strong> you can build a 2–3 item counterexample; an early choice limits later choices in a way you can't measure yet (0/1 knapsack, coin change with odd coins); or the problem has more than one thing to balance (value, weight <em>and</em> a limit on the number of items).</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"If greedy gives the right answer on the examples, it's correct." It is not. Greedy is wrong <em>silently</em>: it returns a number, just not the best one. Biggest-coin-first is right for every amount with coins {1, 5, 10, 25} and wrong for 6 with {1, 3, 4}. Only an exchange argument, a "stays ahead" argument, or a counterexample settles it.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>Fifteen core greedy algorithms, one at a time. Each one has the problem in plain words, runnable code, a short walkthrough, and the cost. Each also says <strong>why the greedy choice is safe</strong>, because that is what an interviewer will ask next.</p>

<h3>Activity Selection / Erase Overlap Intervals</h3>
<p><strong>Problem:</strong> given some intervals, remove the fewest so that the rest don't overlap. This is the festival problem turned around: <em>fewest removed = total − most kept</em>.</p>
<pre><code class="language-js">function eraseOverlapIntervals(intervals) {
  intervals.sort((a, b) =&gt; a[1] - b[1]); // by end time (changes the caller's array)
  let kept = 0;
  let lastEnd = -Infinity; // "nothing kept yet"
  for (const [start, end] of intervals) {
    if (start &gt;= lastEnd) { // touching is fine: [1,2] then [2,3] don't overlap
      kept++;
      lastEnd = end;
    }
  }
  return intervals.length - kept; // everything not kept must be removed
}
console.log(eraseOverlapIntervals([[1, 2], [2, 3], [3, 4], [1, 3]])); // 1  (remove [1,3])</code></pre>
<p><strong>Walkthrough:</strong> sorted by end: [1,2], [2,3], [1,3], [3,4]. Keep [1,2] (lastEnd 2), keep [2,3] (lastEnd 3), skip [1,3] (1 &lt; 3), keep [3,4]. Kept 3 of 4, so remove 1. <strong>Why safe:</strong> the exchange argument from What &amp; Why. <strong>Cost:</strong> time O(n log n), space O(1) of your own.</p>

<h3>Min Number of Arrows to Burst Balloons</h3>
<p><strong>Problem:</strong> each balloon spans <code>[start, end]</code> along a wall. An arrow shot straight up at position x bursts every balloon with start ≤ x ≤ end. Find the fewest arrows to burst them all.</p>
<pre><code class="language-js">function findMinArrowShots(balloons) {
  if (balloons.length === 0) {
    return 0;
  }
  balloons.sort((a, b) =&gt; a[1] - b[1]); // by end (changes the caller's array)
  let arrows = 1;
  let arrowAt = balloons[0][1]; // shoot at the end of the first balloon to end
  for (const [start, end] of balloons) {
    if (start &gt; arrowAt) { // strictly after: this balloon is missed by the current arrow
      arrows++;
      arrowAt = end; // new arrow, again at the end of this balloon
    }
  }
  return arrows;
}
console.log(findMinArrowShots([[10, 16], [2, 8], [1, 6], [7, 12]])); // 2</code></pre>
<p><strong>Walkthrough:</strong> sorted by end: [1,6], [2,8], [7,12], [10,16]. Arrow at 6 bursts [1,6] and [2,8]. [7,12] starts after 6, so a new arrow at 12, which also bursts [10,16]. Two arrows. <strong>Why safe:</strong> shooting at the <em>end</em> of the first-ending balloon hits it as late as possible, so it catches every other balloon that has already started. <strong>Note:</strong> here the test is <code>&gt;</code>, not <code>&gt;=</code>: a balloon that <em>starts exactly at</em> the arrow is still burst. <strong>Cost:</strong> time O(n log n), space O(1) of your own.</p>

<h3>Jump Game</h3>
<p><strong>Problem:</strong> you stand on square 0. <code>nums[i]</code> is the longest jump you may take from square i. Can you reach the last square?</p>
<pre><code class="language-js">function canJump(nums) {
  let furthest = 0; // the furthest square reachable so far
  for (let i = 0; i &lt; nums.length; i++) {
    if (i &gt; furthest) {
      return false; // square i is beyond anything we can reach: stuck
    }
    furthest = Math.max(furthest, i + nums[i]); // from i we can get to i + nums[i]
  }
  return true;
}
console.log(canJump([2, 3, 1, 1, 4])); // true
console.log(canJump([3, 2, 1, 0, 4])); // false</code></pre>
<p><strong>Walkthrough:</strong> for <code>[3, 2, 1, 0, 4]</code>, furthest is 3 after square 0, and squares 1, 2, 3 can't push it past 3. At i = 4, 4 &gt; 3, so we are stuck. <strong>Why safe:</strong> you don't need to choose actual jumps. If you can reach square i, you can reach every square before it too, so one number (the furthest reachable square) says everything. <strong>Cost:</strong> time O(n), space O(1).</p>

<h3>Jump Game II — min jumps</h3>
<p><strong>Problem:</strong> same squares, but now find the <em>fewest</em> jumps to reach the last square.</p>
<pre><code class="language-js">function jump(nums) {
  let jumps = 0;
  let currentEnd = 0; // the last square reachable with "jumps" jumps
  let furthest = 0; // the furthest square reachable with one more jump
  for (let i = 0; i &lt; nums.length - 1; i++) { // no jump needed from the last square
    furthest = Math.max(furthest, i + nums[i]);
    if (i === currentEnd) { // we've looked at every square this many jumps can reach
      if (furthest === i) {
        return -1; // can't get past square i: the end is unreachable
      }
      jumps++;
      currentEnd = furthest;
    }
  }
  return jumps;
}
console.log(jump([2, 3, 1, 1, 4])); // 2  (0 → 1 → 4)
console.log(jump([0, 1])); // -1</code></pre>
<p><strong>Walkthrough:</strong> with 0 jumps you are on square 0. One jump reaches squares 1–2 (currentEnd 2). From squares 1–2 the furthest is 1 + 3 = 4, so two jumps reach the end. <strong>Why safe:</strong> think in "rings": all squares reachable in 1 jump, then in 2 jumps, and so on, like ripples in a pond. Each new ring is as wide as possible, so you reach the end in the fewest rings. (This is a <a href="#/topic/dsa-words#w-bfs">BFS</a> done in one pass; Example 3 traces it.) <strong>Cost:</strong> time O(n), space O(1). The <code>-1</code> guard is for inputs where the end can't be reached; the LeetCode version promises it always can.</p>

<h3>Gas Station</h3>
<p><strong>Problem:</strong> a circular road with stations. You get <code>gas[i]</code> at station i, and driving to the next station uses <code>cost[i]</code>. Return the starting station that lets you go all the way round, or -1.</p>
<pre><code class="language-js">function canCompleteCircuit(gas, cost) {
  let total = 0; // net fuel over the whole loop
  let tank = 0; // fuel in the tank since the current start
  let start = 0;
  for (let i = 0; i &lt; gas.length; i++) {
    const gain = gas[i] - cost[i];
    total += gain;
    tank += gain;
    if (tank &lt; 0) { // can't reach station i + 1 from start
      start = i + 1; // so no station from start to i can work either
      tank = 0;
    }
  }
  if (total &lt; 0) {
    return -1; // the whole road uses more fuel than it gives
  }
  return start;
}
console.log(canCompleteCircuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2])); // 3</code></pre>
<div class="diagram"><pre>gas  = [1, 2, 3, 4, 5]     cost = [3, 4, 5, 1, 2]
gain = [-2, -2, -2, 3, 3]

start  i  gain  tank        total  note
0      0  -2    -2 → 0      -2     ran dry: start = 1
1      1  -2    -2 → 0      -4     ran dry: start = 2
2      2  -2    -2 → 0      -6     ran dry: start = 3
3      3  +3    3           -3
3      4  +3    6           0
Answer: 3 (total 0 is not below 0, so the trip is possible)</pre></div>
<p><strong>Why it can skip ahead:</strong> if you start at s and run dry before reaching i + 1, then starting at any station between s and i is no better. You arrived at each of them with zero or more fuel in the tank, and starting there means starting with an empty tank. So jump the start straight to i + 1. <strong>Why the last start works:</strong> if the total over the whole loop is not negative, the fuel left over from <code>start</code> to the end covers the shortfall of the stations before <code>start</code>. <strong>Cost:</strong> time O(n), space O(1).</p>

<h3>Assign Cookies</h3>
<p>The two-pointer version from the Mental Model, written more compactly. The number of happy children is just how far the child pointer got.</p>
<pre><code class="language-js">function findContentChildren(greed, cookieSizes) {
  greed.sort((a, b) =&gt; a - b); // changes the caller's arrays
  cookieSizes.sort((a, b) =&gt; a - b);
  let child = 0; // also counts the happy children so far
  let cookie = 0;
  while (child &lt; greed.length &amp;&amp; cookie &lt; cookieSizes.length) {
    if (cookieSizes[cookie] &gt;= greed[child]) {
      child++; // this child gets this cookie
    }
    cookie++; // move on to the next cookie either way
  }
  return child;
}
console.log(findContentChildren([1, 2, 3], [1, 1])); // 1</code></pre>
<p><strong>Why safe:</strong> the smallest cookie that satisfies the least greedy child is never needed more by anyone else. <strong>Cost:</strong> time O(n log n + m log m) for the sorts, space O(1) of your own.</p>

<h3>Best Time to Buy/Sell Stock II (unlimited transactions)</h3>
<p><strong>Problem:</strong> you know a share's price for each day. You may buy and sell as many times as you like, but hold at most one share at a time. Find the biggest total profit.</p>
<pre><code class="language-js">function maxProfit(prices) {
  let profit = 0;
  for (let i = 1; i &lt; prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change &gt; 0) {
      profit += change; // "buy yesterday, sell today" whenever the price went up
    }
  }
  return profit;
}
console.log(maxProfit([7, 1, 5, 3, 6, 4])); // 7  (1 → 5 is +4, 3 → 6 is +3)</code></pre>
<p><strong>Why safe:</strong> a long climb from 1 to 6 gives the same profit as the sum of its daily up-steps. So taking every up-step, and no down-step, collects every rupee that any trading plan could. <strong>Cost:</strong> time O(n), space O(1).</p>

<h3>Min Number of Platforms (railway scheduling)</h3>
<p><strong>Problem:</strong> given train arrival and departure times at a station, find the fewest platforms so no train waits. Times are written like 950 for 9:50.</p>
<pre><code class="language-js">function minPlatforms(arrivals, departures) {
  arrivals.sort((a, b) =&gt; a - b); // changes the caller's arrays
  departures.sort((a, b) =&gt; a - b);
  let nextArrival = 0; // pointer into arrivals
  let nextDeparture = 0; // pointer into departures
  let trainsHere = 0;
  let mostAtOnce = 0;
  while (nextArrival &lt; arrivals.length) {
    if (arrivals[nextArrival] &lt;= departures[nextDeparture]) {
      trainsHere++; // a train arrives before (or as) the next one leaves
      mostAtOnce = Math.max(mostAtOnce, trainsHere);
      nextArrival++;
    } else {
      trainsHere--; // the next event is a departure: a platform frees up
      nextDeparture++;
    }
  }
  return mostAtOnce;
}
console.log(minPlatforms([900, 940, 950, 1100, 1500, 1800], [910, 1200, 1120, 1130, 1900, 2000])); // 3</code></pre>
<p><strong>Walkthrough:</strong> walk through all the events in time order, like a turnstile counter: +1 on each arrival, −1 on each departure. The highest count is the answer. Here 9:40, 9:50 and 11:00 trains are all in at 11:00, so 3. <strong>Note:</strong> <code>&lt;=</code> means a train arriving at the same minute another leaves still needs its own platform. <strong>Cost:</strong> time O(n log n) for the sorts, space O(1) of your own.</p>

<h3>Job Sequencing with Deadlines</h3>
<p><strong>Problem:</strong> each job takes 1 hour, has a deadline (finish by hour d) and a profit. Do at most one job per hour. Maximise the total profit.</p>
<pre><code class="language-js">function jobScheduling(jobs) {
  if (jobs.length === 0) {
    return 0; // Math.max() of nothing is -Infinity, which would break the slots array
  }
  jobs.sort((a, b) =&gt; b.profit - a.profit); // most profitable first (changes the caller's array)
  let maxDeadline = 0;
  for (const job of jobs) {
    maxDeadline = Math.max(maxDeadline, job.deadline);
  }
  const slots = new Array(maxDeadline + 1).fill(null); // slots[t] = job done in hour t (slot 0 unused)

  let totalProfit = 0;
  for (const job of jobs) {
    for (let t = job.deadline; t &gt; 0; t--) { // latest free hour on or before the deadline
      if (slots[t] === null) {
        slots[t] = job;
        totalProfit += job.profit;
        break; // placed: stop looking
      }
    }
  }
  return totalProfit;
}
const jobs = [
  { id: "a", deadline: 2, profit: 100 },
  { id: "b", deadline: 1, profit: 19 },
  { id: "c", deadline: 2, profit: 27 },
  { id: "d", deadline: 1, profit: 25 },
  { id: "e", deadline: 3, profit: 15 },
];
console.log(jobScheduling(jobs)); // 142  (c in hour 1, a in hour 2, e in hour 3)</code></pre>
<p><strong>Walkthrough:</strong> a (100) takes hour 2. c (27) wants hour 2, it's taken, so hour 1. d (25) wants hour 1: taken, and there is no earlier hour, so d is dropped. b (19) is dropped the same way. e (15) takes hour 3. <strong>Why the latest free hour:</strong> it keeps earlier hours free for jobs with tighter deadlines. <strong>Cost:</strong> time O(n log n) for the sort plus O(n × d) for the slot search, where d is the biggest deadline; that is O(n²) at worst. With <a href="#/topic/dsa-words#w-union-find">union-find</a> (a structure that jumps straight to "the latest free hour") it drops to about O(n log n). Space O(d) for the slots.</p>

<h3>Huffman Coding</h3>
<p><strong>Problem:</strong> compress text by giving each letter a code of 0s and 1s, with <strong>short codes for common letters</strong> and long codes for rare ones (like Morse code, where E is a single dot). Huffman coding builds the best such codes. It builds a <a href="#/topic/dsa-words#w-binary-tree">binary tree</a>: each letter is a <a href="#/topic/dsa-words#w-root-leaf">leaf</a>, "go left" adds a 0, "go right" adds a 1, and a letter's code length is its depth.</p>
<pre><code class="language-js">function huffman(letterCounts) {
  const heap = new Heap((a, b) =&gt; a.count - b.count); // rarest comes out first
  for (const [letter, count] of Object.entries(letterCounts)) {
    heap.push({ letter: letter, count: count, left: null, right: null });
  }
  while (heap.size() &gt; 1) {
    const rarest = heap.pop();
    const nextRarest = heap.pop();
    // join the two rarest under a new parent; they become siblings with the longest codes
    heap.push({ letter: null, count: rarest.count + nextRarest.count, left: rarest, right: nextRarest });
  }
  return heap.pop(); // the root of the Huffman tree
}

function codeLengths(node, depth, lengths) {
  if (node.letter !== null) {
    lengths[node.letter] = depth; // a leaf: its code is "depth" bits long
    return lengths;
  }
  codeLengths(node.left, depth + 1, lengths); // recursion: the same job on each half
  codeLengths(node.right, depth + 1, lengths);
  return lengths;
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

const root = huffman({ a: 5, b: 9, c: 12, d: 13, e: 16, f: 45 });
console.log(root.count); // 100  (all the letters)
console.log(codeLengths(root, 0, {})); // { f: 1, c: 3, d: 3, a: 4, b: 4, e: 3 }</code></pre>
<p><strong>Walkthrough:</strong> join a (5) + b (9) = 14; join c (12) + d (13) = 25; join 14 + e (16) = 30; join 25 + 30 = 55; join f (45) + 55 = 100. The most common letter, f, ends up 1 step from the top (a 1-bit code). The rarest, a and b, end up 4 steps down. <strong>Why safe:</strong> the two rarest letters should have the longest codes, so making them siblings at the bottom never hurts (an exchange argument). <strong>Cost:</strong> time O(k log k) for k different letters, space O(k).</p>

<h3>Min Cost to Hire K Workers</h3>
<p><strong>Problem:</strong> worker i has a quality and a minimum wage. Hire exactly k workers. Inside the group, pay must be in proportion to quality, and nobody may get less than their minimum. Find the cheapest group.</p>
<pre><code class="language-js">function mincostToHireWorkers(quality, wage, k) {
  const workers = [];
  for (let i = 0; i &lt; quality.length; i++) {
    workers.push({ ratio: wage[i] / quality[i], quality: quality[i] }); // rupees per unit of quality this worker needs
  }
  workers.sort((a, b) =&gt; a.ratio - b.ratio); // least demanding first

  const heap = new Heap((a, b) =&gt; b - a); // max-heap of qualities: the biggest comes out first
  let qualitySum = 0;
  let best = Infinity;
  for (const worker of workers) {
    heap.push(worker.quality);
    qualitySum += worker.quality;
    if (heap.size() &gt; k) {
      qualitySum -= heap.pop(); // too many: drop the biggest quality (the most expensive to pay)
    }
    if (heap.size() === k) {
      // this worker has the highest ratio so far, so the whole group is paid at this rate
      best = Math.min(best, qualitySum * worker.ratio);
    }
  }
  return best;
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

console.log(mincostToHireWorkers([10, 20, 5], [70, 50, 30], 2)); // 105</code></pre>
<p><strong>Walkthrough:</strong> ratios are 7 (quality 10), 2.5 (quality 20) and 6 (quality 5). Sorted: 2.5, 6, 7. At ratio 6 the group is {20, 5}: 25 × 6 = 150. At ratio 7 the group is {20, 5, 10}; drop 20 → {5, 10}: 15 × 7 = 105. <strong>Why safe:</strong> the group's rate is set by its most demanding member. Going through workers in ratio order, the current one sets the rate, and the cheapest group at that rate is the k smallest qualities seen so far. <strong>Cost:</strong> time O(n log n), space O(n).</p>

<h3>Largest Number (combine integers into largest string)</h3>
<p><strong>Problem:</strong> arrange numbers so that, written side by side, they form the biggest number. <code>[3, 30, 34, 5, 9]</code> → <code>"9534330"</code>.</p>
<pre><code class="language-js">function largestNumber(nums) {
  const strs = nums.map(String); // work with the digits as text
  strs.sort((a, b) =&gt; {
    const aThenB = a + b; // e.g. "3" + "30" = "330"
    const bThenA = b + a; // e.g. "30" + "3" = "303"
    if (aThenB &gt; bThenA) {
      return -1; // a should come first
    }
    if (aThenB &lt; bThenA) {
      return 1; // b should come first
    }
    return 0;
  });
  if (strs[0] === "0") {
    return "0"; // all zeros: "000" should be "0"
  }
  return strs.join("");
}
console.log(largestNumber([3, 30, 34, 5, 9])); // "9534330"
console.log(largestNumber([0, 0])); // "0"</code></pre>
<p><strong>Why this sort key:</strong> sorting "9" before "30" by plain text order would work here, but "3" vs "30" is tricky: 330 beats 303, so "3" must go first. Comparing the two joined orders asks exactly the right question for every pair. Because both joined strings have the same length, text order equals number order (this is <a href="#/topic/dsa-words#w-lexicographic">lexicographic</a>, dictionary-style, order). <strong>Cost:</strong> time O(n log n) comparisons, each joining two short strings; space O(n) for the strings.</p>

<h3>Min Number of Increments to Sorted</h3>
<p><strong>Problem:</strong> you may only add 1 to numbers. Make the array strictly increasing (each number bigger than the one before) with the fewest +1s, keeping the order.</p>
<pre><code class="language-js">function minIncrements(nums) {
  let count = 0;
  let prev = nums[0]; // the value we ended up with at the previous position
  for (let i = 1; i &lt; nums.length; i++) {
    if (nums[i] &lt;= prev) {
      const target = prev + 1; // the smallest value allowed here
      count += target - nums[i]; // that many +1s
      prev = target;
    } else {
      prev = nums[i]; // already bigger: leave it alone
    }
  }
  return count;
}
console.log(minIncrements([1, 5, 2, 2, 7])); // 10  (→ 1, 5, 6, 7, 8)</code></pre>
<p><strong>Why safe:</strong> raising each number only to "previous + 1" uses the fewest +1s now <em>and</em> leaves the lowest possible bar for the next number. <strong>Cost:</strong> time O(n), space O(1).</p>

<h3>Reorganize String</h3>
<p><strong>Problem:</strong> rearrange the letters so no two neighbours are the same, or return <code>""</code> if that can't be done. <code>"aab"</code> → <code>"aba"</code>.</p>
<pre><code class="language-js">function reorganizeString(text) {
  const counts = new Map(); // letter -&gt; how many times it appears
  for (const letter of text) {
    const soFar = counts.get(letter) ?? 0; // a missing letter counts as 0
    counts.set(letter, soFar + 1);
  }

  const heap = new Heap((a, b) =&gt; b.count - a.count); // most common letter comes out first
  for (const [letter, count] of counts) {
    if (count &gt; Math.ceil(text.length / 2)) {
      return ""; // more than half the slots: two of them must touch
    }
    heap.push({ letter: letter, count: count });
  }

  let held = null; // the letter just placed: it sits out one turn
  let result = "";
  while (heap.size() &gt; 0) {
    const current = heap.pop();
    result += current.letter;
    current.count--;
    if (held !== null &amp;&amp; held.count &gt; 0) {
      heap.push(held); // the letter that sat out may be used again now
    }
    held = current;
  }
  return result;
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

console.log(reorganizeString("aab")); // "aba"
console.log(reorganizeString("aaab")); // ""</code></pre>
<p><strong>Why safe:</strong> always placing the most common letter that isn't the one you just placed uses up the "dangerous" letters first, while there is still room to separate them. The up-front check catches the only impossible case. <strong>Cost:</strong> time O(n log k) for n letters with k different ones, space O(k).</p>

<h3>Greedy with stack (monotonic)</h3>
<p><strong>Problem:</strong> remove k digits from a number (given as text) to make it as small as possible. <code>"1432219"</code>, k = 3 → <code>"1219"</code>.</p>
<pre><code class="language-js">function removeKdigits(num, k) {
  const stack = []; // the digits kept so far; they never go down from bottom to top
  let toRemove = k;
  for (const digit of num) {
    // a bigger digit before a smaller one: removing it makes the number smaller
    while (toRemove &gt; 0 &amp;&amp; stack.length &gt; 0 &amp;&amp; stack[stack.length - 1] &gt; digit) {
      stack.pop();
      toRemove--;
    }
    stack.push(digit);
  }
  while (toRemove &gt; 0) {
    stack.pop(); // still owe removals: the end holds the biggest digits
    toRemove--;
  }
  const result = stack.join("").replace(/^0+/, ""); // strip leading zeros
  if (result === "") {
    return "0";
  }
  return result;
}
console.log(removeKdigits("1432219", 3)); // "1219"
console.log(removeKdigits("10200", 1)); // "200"
console.log(removeKdigits("10", 2)); // "0"</code></pre>
<p><strong>Walkthrough:</strong> 1 → [1]. 4 → [1,4]. 3 beats 4: pop 4 → [1,3]. 2 beats 3: pop 3 → [1,2]. 2 → [1,2,2]. 1 beats 2: pop 2 (third removal) → [1,2,1]. 9 → [1,2,1,9]. Answer "1219". The <a href="#/topic/dsa-words#w-stack">stack</a> (last in, first out) keeps its digits never decreasing from bottom to top; that is a <a href="#/topic/dsa-words#w-monotonic-stack">monotonic stack</a>. <strong>Why safe:</strong> the leftmost digits matter most, so whenever a smaller digit could move left by removing a bigger one, do it now. <strong>Cost:</strong> time O(n), because each digit is pushed once and popped at most once. Space O(n).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Ten classic interview problems. Each one has the problem in plain words, the idea (and why the greedy choice is safe), a short trace, code you can paste into a console, and its cost in words.</p>

<h3 id="ex-1">Example 1: Non-overlapping Intervals</h3>
<p><strong>The problem:</strong> your calendar has meetings <code>[[1, 2], [2, 3], [3, 4], [1, 3]]</code>. Cancel the fewest meetings so that none of the rest overlap. Meetings that only touch (one ends at 2, the next starts at 2) are fine.</p>
<p><strong>The idea:</strong> this is the festival problem. Keep as many as possible by always keeping the meeting that <em>ends</em> earliest; everything else gets cancelled. Safe by the exchange argument: the earliest-ending meeting can replace the first meeting of any best plan.</p>
<div class="diagram"><pre>sorted by end:  [1,2]  [2,3]  [1,3]  [3,4]

kept  meeting  lastEnd  fits? (start &gt;= lastEnd)  action
1     [1,2]    -inf     yes                       keep, lastEnd = 2
2     [2,3]    2        yes: 2 &gt;= 2               keep, lastEnd = 3
2     [1,3]    3        no:  1 &lt; 3                cancel
3     [3,4]    3        yes: 3 &gt;= 3               keep, lastEnd = 4
Answer: 4 meetings - 3 kept = 1 cancelled</pre></div>
<pre><code class="language-js">function eraseOverlapIntervals(meetings) {
  const byEnd = [...meetings].sort((a, b) =&gt; a[1] - b[1]); // copy, so the caller's calendar keeps its order
  let kept = 0;
  let lastEnd = -Infinity; // "nothing kept yet"
  for (const [start, end] of byEnd) {
    if (start &gt;= lastEnd) {
      kept++;
      lastEnd = end;
    }
  }
  return meetings.length - kept;
}
console.log(eraseOverlapIntervals([[1, 2], [2, 3], [3, 4], [1, 3]])); // 1
console.log(eraseOverlapIntervals([[1, 2], [1, 2], [1, 2]])); // 2</code></pre>
<p><strong>Cost:</strong> time O(n log n) for the sort, then one O(n) walk. Space O(n), because this version sorts a copy. Sort in place instead (as in Mechanics) if the caller doesn't mind, and the extra memory drops to O(1) of your own.</p>

<h3 id="ex-2">Example 2: Boats to Save People</h3>
<p><strong>The problem:</strong> each boat carries at most 2 people and has a weight limit. Given everyone's weight, find the fewest boats. Weights <code>[3, 2, 2, 1]</code>, limit 3 → 3 boats.</p>
<p><strong>The idea:</strong> sort by weight. The heaviest person needs a boat no matter what. Pair them with the lightest person if the two fit together; otherwise the heaviest goes alone. Safe because if the lightest person can't ride with the heaviest, nobody can.</p>
<div class="diagram"><pre>sorted: [1, 2, 2, 3]   limit 3   (light = lightest left, heavy = heaviest)

boats  light  heavy  pair weight  action
1      1      3      1 + 3 = 4    too heavy: 3 goes alone
2      1      2      1 + 2 = 3    fits: 1 and 2 share
3      2      2      same person  last one goes alone
Answer: 3</pre></div>
<pre><code class="language-js">function numRescueBoats(people, limit) {
  people.sort((a, b) =&gt; a - b); // lightest first (changes the caller's array)
  let boats = 0;
  let light = 0; // pointer to the lightest person still waiting
  let heavy = people.length - 1; // pointer to the heaviest person still waiting
  while (light &lt;= heavy) {
    if (people[light] + people[heavy] &lt;= limit) {
      light++; // the lightest rides along
    }
    heavy--; // the heaviest always leaves on this boat
    boats++;
  }
  return boats;
}
console.log(numRescueBoats([3, 2, 2, 1], 3)); // 3
console.log(numRescueBoats([3, 5, 3, 4], 5)); // 4</code></pre>
<p><strong>Cost:</strong> time O(n log n) for the sort, then O(n) for the two pointers. Space O(1) of your own.</p>

<h3 id="ex-3">Example 3: Min Jumps to Reach Last (variant)</h3>
<p><strong>The problem:</strong> the same as Jump Game II in Mechanics, seen as rings of a ripple. <code>[2, 3, 0, 1, 4]</code>: what is the fewest jumps from the first square to the last?</p>
<p><strong>The idea:</strong> squares reachable with 0 jumps form ring 0 (just square 0). Squares reachable with 1 jump form ring 1, and so on. Walking left to right, you look at every square in the current ring and note the furthest square any of them reaches. That is where the next ring ends. This is <a href="#/topic/dsa-words#w-bfs">BFS</a> (breadth-first search: explore everything 1 step away, then 2 steps, …) without a queue.</p>
<div class="diagram"><pre>nums = [2, 3, 0, 1, 4]
index:  0  1  2  3  4

jumps  i  i + nums[i]  nextMax  currentMax  note
1      0  2            2        0 → 2       end of ring 0: jump
1      1  4            4        2
2      2  2            4        2 → 4       end of ring 1: jump
2      3  4            4        4           (loop stops before i = 4)
Answer: 2   (0 → 1 → 4)</pre></div>
<pre><code class="language-js">function jump(nums) {
  let jumps = 0;
  let currentMax = 0; // the end of the current ring
  let nextMax = 0; // the furthest square the next ring reaches
  for (let i = 0; i &lt; nums.length - 1; i++) {
    nextMax = Math.max(nextMax, i + nums[i]);
    if (i === currentMax) { // finished looking at this ring
      if (nextMax === i) {
        return -1; // the next ring is empty: the end can't be reached
      }
      jumps++;
      currentMax = nextMax;
    }
  }
  return jumps;
}
console.log(jump([2, 3, 0, 1, 4])); // 2
console.log(jump([1])); // 0  (already on the last square)</code></pre>
<p><strong>Cost:</strong> time O(n), one pass. Space O(1).</p>

<h3 id="ex-4">Example 4: Maximum Number of Events Attended</h3>
<p><strong>The problem:</strong> each event runs over a range of days <code>[startDay, endDay]</code>. You can attend an event on any one day in its range, and only one event per day. Attend as many events as possible.</p>
<p><strong>The idea:</strong> go day by day. On each day, of the events that are open today, attend the one that <strong>ends soonest</strong>, because the others will still be open tomorrow. A min-<a href="#/topic/dsa-words#w-heap">heap</a> of end days gives you "ends soonest" in O(log n). Events whose end day has passed are thrown out when they reach the top.</p>
<div class="diagram"><pre>events (sorted by start): [1,2] [1,2] [2,3] [3,4]

count  day  added today   heap of end days  attend      heap after
1      1    [1,2] [1,2]   2, 2              one [1,2]   2
2      2    [2,3]         2, 3              [1,2]       3
3      3    [3,4]         3, 4              [2,3]       4
4      4    -             4                 [3,4]       empty
Answer: 4</pre></div>
<pre><code class="language-js">function maxEvents(events) {
  const byStart = [...events].sort((a, b) =&gt; a[0] - b[0]); // copy, by start day
  const endDays = new Heap((a, b) =&gt; a - b); // min-heap: soonest end day on top
  let next = 0; // the next event not yet added to the heap
  let day = 0;
  let attended = 0;
  while (next &lt; byStart.length || endDays.size() &gt; 0) {
    if (endDays.size() === 0) {
      day = byStart[next][0]; // nothing open: skip ahead to the next start day
    }
    while (next &lt; byStart.length &amp;&amp; byStart[next][0] &lt;= day) {
      endDays.push(byStart[next][1]); // this event has opened
      next++;
    }
    endDays.pop(); // attend the open event that ends soonest
    attended++;
    day++;
    while (endDays.size() &gt; 0 &amp;&amp; endDays.peek() &lt; day) {
      endDays.pop(); // these ended before today: too late now
    }
  }
  return attended;
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

console.log(maxEvents([[1, 2], [2, 3], [3, 4]])); // 3
console.log(maxEvents([[1, 2], [2, 3], [3, 4], [1, 2]])); // 4</code></pre>
<p><strong>Cost:</strong> time O(n log n): the sort, plus one push and at most one pop per event. The loop only visits days on which something is open, so a huge gap between days costs nothing. Space O(n) for the copy and the heap.</p>

<h3 id="ex-5">Example 5: Lemonade Change</h3>
<p><strong>The problem:</strong> lemonade costs $5. Customers pay with $5, $10 or $20 bills, one at a time, and you start with no change. Can you give everyone correct change?</p>
<p><strong>The idea:</strong> for a $20, give $10 + $5 if you can, and only otherwise $5 + $5 + $5. Safe because $5 bills are more useful: they can make change for both $10 and $20, while a $10 only helps with $20.</p>
<div class="diagram"><pre>bills = [5, 5, 5, 10, 20]

ok?   bill  change given   fives  tens
yes   5     none           1      0
yes   5     none           2      0
yes   5     none           3      0
yes   10    one 5          2      1
yes   20    10 + 5         1      0
Answer: true</pre></div>
<pre><code class="language-js">function lemonadeChange(bills) {
  let fives = 0;
  let tens = 0;
  for (const bill of bills) {
    if (bill === 5) {
      fives++;
    } else if (bill === 10) {
      if (fives === 0) {
        return false; // no $5 to give back
      }
      fives--;
      tens++;
    } else if (tens &gt; 0 &amp;&amp; fives &gt; 0) { // a $20: prefer $10 + $5
      tens--;
      fives--;
    } else if (fives &gt;= 3) { // a $20 without a $10: use three $5s
      fives -= 3;
    } else {
      return false;
    }
  }
  return true;
}
console.log(lemonadeChange([5, 5, 5, 10, 20])); // true
console.log(lemonadeChange([5, 5, 10, 10, 20])); // false</code></pre>
<p><strong>Cost:</strong> time O(n), space O(1): two counters (we never give out a $20, so it isn't counted).</p>

<h3 id="ex-6">Example 6: Score after Flipping Matrix</h3>
<p><strong>The problem:</strong> a grid (a <a href="#/topic/dsa-words#w-matrix">matrix</a>) of 0s and 1s. You may flip any whole row or column (every 0 becomes 1 and every 1 becomes 0) as many times as you like. Read each row as a binary number (like 1011 = 8 + 0 + 2 + 1 = 11). Make the total of the rows as big as possible.</p>
<p><strong>The idea:</strong> the leftmost digit of a row is worth more than all the other digits together (1000 = 8 beats 0111 = 7). So first flip every row that starts with 0. Then, for each other column, flip it if that gives more 1s than 0s. Each step is safe: step 1 wins the biggest digit for every row, and step 2 never touches the first column.</p>
<div class="diagram"><pre>grid             after row flips   column 1s (of 3)  best  worth  adds
0 0 1 1          1 1 0 0           col 0: 3          3     8      24
1 0 1 0    →     1 0 1 0           col 1: 2          2     4      8
1 1 0 0          1 1 0 0           col 2: 1 → flip   2     2      4
                                   col 3: 0 → flip   3     1      3
Answer: 24 + 8 + 4 + 3 = 39</pre></div>
<pre><code class="language-js">function matrixScore(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  // step 1: flip each row whose first digit is 0 (changes the caller's grid)
  for (let r = 0; r &lt; rows; r++) {
    if (grid[r][0] === 0) {
      for (let c = 0; c &lt; cols; c++) {
        grid[r][c] = 1 - grid[r][c]; // 0 becomes 1, 1 becomes 0
      }
    }
  }
  // step 2: for each column, count 1s; flipping it would give rows - ones instead
  let score = 0;
  for (let c = 0; c &lt; cols; c++) {
    let ones = 0;
    for (let r = 0; r &lt; rows; r++) {
      ones += grid[r][c];
    }
    const bestOnes = Math.max(ones, rows - ones); // flip only if that gives more 1s
    const digitWorth = 2 ** (cols - 1 - c); // leftmost column is worth the most
    score += bestOnes * digitWorth;
  }
  return score;
}
console.log(matrixScore([[0, 0, 1, 1], [1, 0, 1, 0], [1, 1, 0, 0]])); // 39</code></pre>
<p><strong>Cost:</strong> time O(rows × cols): every cell is visited a couple of times. Space O(1) of your own. It edits the grid in place; copy it first if the caller needs it unchanged.</p>

<h3 id="ex-7">Example 7: Maximize Distance to Closest Person</h3>
<p><strong>The problem:</strong> a row of seats, 1 = taken, 0 = empty (at least one is taken). Choose an empty seat that is as far as possible from the nearest person. Return that distance.</p>
<p><strong>The idea:</strong> there are three kinds of gaps. Inside a gap between two people, sitting in the middle gives half the gap (rounded down). At the start of the row, sitting in seat 0 gives the full gap. Same at the end. One pass, remembering where the previous person sits, finds the best.</p>
<div class="diagram"><pre>seats = [1, 0, 0, 0, 1, 0, 1]
index:   0  1  2  3  4  5  6

best  i  person?  prev  distance this gives
0     0  yes      -1    first person: leading gap is 0 seats
2     4  yes      0     middle gap: floor((4 - 0) / 2) = 2
2     6  yes      4     middle gap: floor((6 - 4) / 2) = 1
2     end         6     trailing gap: 7 - 1 - 6 = 0
Answer: 2 (sit in seat 2)</pre></div>
<pre><code class="language-js">function maxDistToClosest(seats) {
  const n = seats.length;
  let prev = -1; // index of the last person seen; -1 = none yet
  let best = 0;
  for (let i = 0; i &lt; n; i++) {
    if (seats[i] === 1) {
      if (prev === -1) {
        best = i; // empty seats before the first person: sit in seat 0
      } else {
        best = Math.max(best, Math.floor((i - prev) / 2)); // sit in the middle of the gap
      }
      prev = i;
    }
  }
  best = Math.max(best, n - 1 - prev); // empty seats after the last person: sit at the end
  return best;
}
console.log(maxDistToClosest([1, 0, 0, 0, 1, 0, 1])); // 2
console.log(maxDistToClosest([1, 0, 0, 0])); // 3</code></pre>
<p><strong>Cost:</strong> time O(n), space O(1). If the row could be completely empty, the function returns n, which is not a real distance; LeetCode promises at least one person.</p>

<h3 id="ex-8">Example 8: Two City Scheduling</h3>
<p><strong>The problem:</strong> 2n people must fly to an interview: exactly n to city A and n to city B. <code>costs[i] = [costToA, costToB]</code>. Minimise the total cost.</p>
<p><strong>The idea:</strong> for each person, look at <code>costToA − costToB</code>: how much cheaper (negative) or dearer (positive) A is for them. Sort by that number. The first half saves the most by going to A, so they go to A; the rest go to B. Safe because every split sends exactly n people to A, and this choice picks the n people with the biggest savings.</p>
<div class="diagram"><pre>costs: [10,20] [30,200] [400,50] [30,20]
A - B:  -10     -170      +350     +10

sorted by A - B:  [30,200] -170   [10,20] -10
                  [30,20]  +10    [400,50] +350

total  person     goes to  pays
30     [30,200]   A        30
40     [10,20]    A        10
60     [30,20]    B        20
110    [400,50]   B        50
Answer: 110</pre></div>
<pre><code class="language-js">function twoCitySchedCost(costs) {
  const byDifference = [...costs].sort((a, b) =&gt; (a[0] - a[1]) - (b[0] - b[1])); // copy; most "A-friendly" first
  const n = costs.length / 2;
  let total = 0;
  for (let i = 0; i &lt; n; i++) {
    total += byDifference[i][0]; // first half flies to A
  }
  for (let i = n; i &lt; 2 * n; i++) {
    total += byDifference[i][1]; // second half flies to B
  }
  return total;
}
console.log(twoCitySchedCost([[10, 20], [30, 200], [400, 50], [30, 20]])); // 110</code></pre>
<p><strong>Cost:</strong> time O(n log n) for the sort, space O(n) for the sorted copy.</p>

<h3 id="ex-9">Example 9: Candy Distribution</h3>
<p><strong>The problem:</strong> children stand in a line, each with a rating. Every child gets at least 1 candy, and a child with a higher rating than a neighbour must get more candy than that neighbour. Find the fewest candies in total.</p>
<p><strong>The idea:</strong> handle the two neighbours separately. Pass 1, left to right: if a child beats their left neighbour, give them one more than that neighbour. Pass 2, right to left: if a child beats their right neighbour, make sure they have at least one more than that neighbour (keep the bigger of the two passes' numbers). Each pass gives the fewest candies that satisfy its side.</p>
<div class="diagram"><pre>ratings = [1, 0, 2]

total  candies    step
3      [1, 1, 1]  start: everyone gets 1
4      [1, 1, 2]  pass 1: 2 &gt; 0, so child 2 gets 1 + 1 = 2
5      [2, 1, 2]  pass 2: 1 &gt; 0, so child 0 gets max(1, 1 + 1) = 2
Answer: 5</pre></div>
<pre><code class="language-js">function candy(ratings) {
  const n = ratings.length;
  const candies = new Array(n).fill(1); // everyone starts with 1
  for (let i = 1; i &lt; n; i++) { // pass 1: compare with the left neighbour
    if (ratings[i] &gt; ratings[i - 1]) {
      candies[i] = candies[i - 1] + 1;
    }
  }
  for (let i = n - 2; i &gt;= 0; i--) { // pass 2: compare with the right neighbour
    if (ratings[i] &gt; ratings[i + 1]) {
      candies[i] = Math.max(candies[i], candies[i + 1] + 1); // keep pass 1's rule true as well
    }
  }
  let total = 0;
  for (const count of candies) {
    total += count;
  }
  return total;
}
console.log(candy([1, 0, 2])); // 5
console.log(candy([1, 2, 2])); // 4  (equal ratings need not be equal candy)</code></pre>
<p><strong>Cost:</strong> time O(n), three simple passes. Space O(n) for the candy array.</p>

<h3 id="ex-10">Example 10: Partition Labels</h3>
<p><strong>The problem:</strong> cut a string into as many pieces as possible so that each letter appears in only one piece. Return the piece lengths.</p>
<p><strong>The idea:</strong> first record the last position of every letter. Then walk the string. Once the current piece contains a letter, the piece must stretch at least to that letter's last position. When you reach the furthest such position, nothing in the piece appears later, so cut there. Cutting as early as possible is safe because it gives the most pieces.</p>
<div class="diagram"><pre>s = "ababcbaca defegde hijhklij"   (spaces only show the answer)
last positions: a 8, b 5, c 7, d 14, e 15, f 11, g 13, h 19 ...

pieces  i   letter  end = max(end, last[letter])  cut?
-       0   a       8
-       5   b       8
[9]     8   a       8                              i = end: cut, length 9
[9]     9   d       14
[9]     10  e       15
[9,7]   15  e       15                             cut, length 7
[9,7,8] 23  j       23                             cut, length 8</pre></div>
<pre><code class="language-js">function partitionLabels(text) {
  const lastIndex = new Map(); // letter -&gt; last position it appears
  for (let i = 0; i &lt; text.length; i++) {
    lastIndex.set(text[i], i); // later positions overwrite earlier ones
  }

  const pieceLengths = [];
  let start = 0; // where the current piece began
  let end = 0; // the piece must reach at least this far
  for (let i = 0; i &lt; text.length; i++) {
    end = Math.max(end, lastIndex.get(text[i]));
    if (i === end) { // nothing in this piece appears later: cut here
      pieceLengths.push(end - start + 1);
      start = i + 1;
    }
  }
  return pieceLengths;
}
console.log(partitionLabels("ababcbacadefegdehijhklij")); // [9, 7, 8]</code></pre>
<p><strong>Cost:</strong> time O(n), two passes. Space O(k) for k different letters (at most 26 for a–z).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `<div class="pitfalls-part">🕳️ Edge cases</div>
<p>An <a href="#/topic/dsa-words#w-edge-case">edge case</a> is an unusual input at the limits: empty, one item, all the same, and so on. Each item below says what goes wrong, gives a tiny example, and gives the fix.</p>

<h3>Sort key matters</h3>
<p><strong>What goes wrong:</strong> the right steps with the wrong sort key give a wrong answer, with no error.</p>
<p><strong>Tiny example:</strong> shows <code>[1,10]</code>, <code>[2,3]</code>, <code>[4,5]</code>. Sorted by start, greedy takes [1,10] and gets 1 show. Sorted by end, it takes [2,3] and [4,5]: 2 shows. (For fewest meeting rooms, though, start time <em>is</em> the right key, together with a heap of end times; see Q5.)</p>
<p><strong>Fix:</strong> choose the key with an exchange argument, then try a 3-item example like this one against it.</p>

<h3>Tie-breaking in sort</h3>
<p><strong>What goes wrong:</strong> when two items have the same key, their order is left to chance (or to input order). Sometimes that matters.</p>
<p><strong>Tiny example:</strong> for the festival, two shows ending at the same time can go in either order: the count is the same. But in "Queue Reconstruction by Height" (each person is <code>[height, k]</code>, where k = how many people at least as tall stand in front), you sort tallest first and, <em>for equal heights, smaller k first</em>. Break the tie the other way and the queue comes out wrong:</p>
<pre><code class="language-js">function reconstructQueue(people, breakTiesWell) {
  const sorted = [...people].sort((a, b) =&gt; {
    if (a[0] !== b[0]) {
      return b[0] - a[0]; // taller first
    }
    if (breakTiesWell) {
      return a[1] - b[1]; // same height: smaller k first (correct)
    }
    return b[1] - a[1]; // same height: bigger k first (wrong)
  });
  const queue = [];
  for (const person of sorted) {
    queue.splice(person[1], 0, person); // stand at position k: exactly k taller people are in front
  }
  return queue;
}
const people = [[7, 0], [4, 4], [7, 1], [5, 0], [6, 1], [5, 2]];
console.log(JSON.stringify(reconstructQueue(people, true))); // [[5,0],[7,0],[5,2],[6,1],[4,4],[7,1]]
console.log(JSON.stringify(reconstructQueue(people, false))); // [[5,0],[7,0],[6,1],[5,2],[4,4],[7,1]]  wrong: [5,2] has 3 people at least as tall in front</code></pre>
<p><strong>Fix:</strong> decide on purpose what ties should do, and write the second key into the comparator.</p>

<h3>Floating-point comparisons</h3>
<p><strong>What goes wrong:</strong> sorting by a ratio (value ÷ weight, wage ÷ quality) uses division, and computer division rounds. Two different ratios can come out as the same number.</p>
<p><strong>Tiny example:</strong> 100000001 ÷ 100000000 and 100000002 ÷ 100000001 are different, but in JavaScript both divisions give the same number. See Bug 5 for the code.</p>
<p><strong>Fix:</strong> for normal sizes, division is fine. When the numbers are huge, or ties matter, compare by cross-multiplying (a.value × b.weight vs b.value × a.weight), using BigInt if the products could be bigger than about 9 × 10<sup>15</sup>.</p>

<h3>Empty input</h3>
<p><strong>What goes wrong:</strong> code that starts with <code>items[0]</code> reads <code>undefined</code>, or <code>Math.max(...[])</code> gives <code>-Infinity</code>.</p>
<p><strong>Tiny example:</strong> without its guard, Job Sequencing on <code>[]</code> computes a max deadline of <code>-Infinity</code>, and <code>new Array(-Infinity + 1)</code> throws "Invalid array length".</p>
<p><strong>Fix:</strong> decide what "nothing" returns (0, <code>[]</code>, -1) and check for empty input at the top.</p>

<h3>Single element</h3>
<p><strong>What goes wrong:</strong> loops that start at index 1, or compare neighbours, may never run. That is often fine, but check it.</p>
<p><strong>Tiny example:</strong> <code>jump([5])</code> should be 0 (you are already on the last square); <code>maxProfit([5])</code> should be 0; one interval gives a count of 1.</p>
<p><strong>Fix:</strong> trace the one-item input by hand before you finish.</p>

<h3>All elements identical</h3>
<p><strong>What goes wrong:</strong> a strict <code>&gt;</code> where you meant <code>&gt;=</code> (or the other way) shows up only when values are equal.</p>
<p><strong>Tiny example:</strong> <code>maxProfit([3, 3, 3])</code> is 0. Three identical intervals <code>[1, 2]</code> keep 1. <code>candy([2, 2, 2])</code> is 3: equal ratings don't need more candy.</p>
<p><strong>Fix:</strong> include an all-equal input in your test list.</p>

<h3>Greedy on coin change with non-canonical denominations</h3>
<p><strong>What goes wrong:</strong> "biggest coin first" is only right for some coin sets. A set where it always works is called <em>canonical</em> (like {1, 5, 10, 25} or ₹ coins). Others are non-canonical.</p>
<p><strong>Tiny example:</strong> coins {1, 3, 4}, make 6: greedy takes 4 + 1 + 1 (3 coins); 3 + 3 is 2 coins. The coin trace in the Mental Model shows each step.</p>
<p><strong>Fix:</strong> for any coin set you can't trust, use DP (the <code>fewestCoins</code> code in Q3).</p>

<h3>Negative numbers</h3>
<p><strong>What goes wrong:</strong> some greedy rules assume values are never negative. Others handle negatives fine. You need to know which one you have.</p>
<p><strong>Tiny example:</strong> Gas Station's <code>gas[i] - cost[i]</code> is often negative, and that is fine: the running tank handles it. Dijkstra's shortest path (a greedy) breaks with negative road lengths (Anti-pattern 6). Intervals with negative times can be fine (they are just numbers) but ask if they make sense.</p>
<p><strong>Fix:</strong> ask about negative values up front, and check that your "why it's safe" reason still holds with them.</p>

<h3>Stable sort matters</h3>
<p><strong>What goes wrong:</strong> a <a href="#/topic/dsa-words#w-stable-sort">stable sort</a> keeps items with equal keys in their original order. If your answer depends on that order, an unstable sort scrambles it.</p>
<p><strong>Tiny example:</strong> tasks sorted by priority, where equal-priority tasks must stay first-come, first-served. JavaScript's <code>Array.prototype.sort</code> has been stable since ES2019 (2019's JavaScript standard), so this works in modern JS. Some other languages' default sorts are not stable.</p>
<p><strong>Fix:</strong> in JS you can rely on it. Elsewhere, or to be explicit, add the original position as a second key.</p>

<h3>Greedy that requires global state</h3>
<p><strong>What goes wrong:</strong> some problems need more than "look at the current item": the best choice depends on everything seen so far.</p>
<p><strong>Tiny example:</strong> Min Cost to Hire K Workers can't decide from one worker; it needs the k smallest qualities seen so far, kept in a heap. Remove K Digits needs the stack of digits kept so far.</p>
<p><strong>Fix:</strong> keep the running state in the right structure (a heap, a stack, a count), and update it at every step.</p>

<h3>The "decrease and conquer" trap</h3>
<p><strong>What goes wrong:</strong> a problem that handles one item at a time <em>looks</em> greedy, but a cheap pick now can force an expensive pick next. That needs DP.</p>
<p><strong>Tiny example:</strong> Paint House: neighbouring houses can't share a colour. Costs <code>[[1, 5, 20], [1, 30, 30]]</code> (red, blue, green). Greedy paints house 0 red (1), then house 1 can't be red: 30. Total 31. Best: house 0 blue (5), house 1 red (1) = 6.</p>
<pre><code class="language-js">function paintGreedy(costs) {
  let total = 0;
  let lastColour = -1; // no house painted yet
  for (const houseCosts of costs) {
    let cheapest = -1;
    for (let colour = 0; colour &lt; houseCosts.length; colour++) {
      if (colour === lastColour) {
        continue; // same as the neighbour: not allowed
      }
      if (cheapest === -1 || houseCosts[colour] &lt; houseCosts[cheapest]) {
        cheapest = colour;
      }
    }
    total += houseCosts[cheapest];
    lastColour = cheapest;
  }
  return total;
}
console.log(paintGreedy([[1, 5, 20], [1, 30, 30]])); // 31, but blue then red costs 6</code></pre>
<p><strong>Fix:</strong> try a 2-item counterexample. If it breaks, use DP: for each house and each colour, the cheapest total so far.</p>

<h3>Greedy fails on small inputs</h3>
<p><strong>What goes wrong:</strong> a wrong greedy is usually broken by a <em>tiny</em> input: 2 or 3 items. Big random tests may miss it.</p>
<p><strong>Tiny example:</strong> the 3-show sort-by-start example, coins {1, 3, 4} with 6, the 2-house Paint House example.</p>
<p><strong>Fix:</strong> always trace your rule on small, awkward inputs first, or compare against a slow-but-sure version, as in the Mental Model's <code>findCounterexample</code>.</p>

<h3>Off-by-one in interval comparisons</h3>
<p><strong>What goes wrong:</strong> does <code>[1, 2]</code> overlap <code>[2, 3]</code>? It depends on the problem. Getting it wrong changes the count by one: an <a href="#/topic/dsa-words#w-off-by-one">off-by-one</a> error.</p>
<p><strong>Tiny example:</strong> "non-overlapping meetings" usually means touching is fine: <code>start &gt;= lastEnd</code>. Balloons that touch at a point burst together, so a new arrow is needed only when <code>start &gt; arrowAt</code>.</p>
<p><strong>Fix:</strong> ask "if one ends at 2 and the next starts at 2, do they clash?" and write the comparison to match.</p>

<h3>Mixed positive / negative — Kadane's</h3>
<p><strong>What goes wrong:</strong> <a href="#/topic/dsa-words#w-kadane">Kadane's algorithm</a> (the best total of any run of side-by-side numbers) is a greedy: drop the run so far as soon as it is a drag. If you start the best at 0, an all-negative array returns 0, which is not the sum of any real run.</p>
<pre><code class="language-js">function maxSubArray(nums) {
  let best = nums[0]; // start with a real run, not 0
  let current = nums[0]; // best run that ends at the current number
  for (let i = 1; i &lt; nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]); // start fresh here, or extend the run
    best = Math.max(best, current);
  }
  return best;
}
console.log(maxSubArray([-3, -1, -2])); // -1  (starting best at 0 would wrongly give 0)
console.log(maxSubArray([-2, 1, -3, 4, -1, 2, 1, -5, 4])); // 6  (4 - 1 + 2 + 1)</code></pre>
<p><strong>Fix:</strong> start <code>best</code> and <code>current</code> at <code>nums[0]</code>. Time O(n), space O(1).</p>

<h3>Greedy with priority queue + lazy deletion</h3>
<p><strong>What goes wrong:</strong> items in a heap can go out of date (an event that already ended, a task that was cancelled). Deleting from the middle of a heap is slow, so stale items are often left in.</p>
<p><strong>Tiny example:</strong> in <a href="#/topic/dsa-greedy#ex-4">Example 4</a>, an event ending on day 2 is still in the heap on day 3. If you attend whatever is on top without checking, you "attend" an event that is over.</p>
<p><strong>Fix:</strong> <a href="#/topic/dsa-words#w-lazy-deletion">lazy deletion</a>: when you look at the top, check it is still valid; if not, pop it and look again. Example 4's last <code>while</code> loop does exactly this.</p>

<h3>The "exchange argument" failure</h3>
<p><strong>What goes wrong:</strong> you try to swap the best answer's first choice for greedy's choice, and the swap makes things worse or breaks a rule.</p>
<p><strong>Tiny example:</strong> coins {1, 3, 4}, make 6. The best answer is 3 + 3. Force the answer to start with greedy's 4. Then 2 is left, and only 1 + 1 makes 2, so every answer that starts with 4 needs 3 coins. 3 + 3 needs 2. No best answer starts with 4, so the swap can't work. So greedy is not safe here. If the swap works for one key but not another (end time vs start time), the key is wrong, not greedy.</p>
<p><strong>Fix:</strong> no working swap → try another sort key → still none → use DP.</p>

<h3>Multi-dimensional optimization</h3>
<p><strong>What goes wrong:</strong> when the problem balances several things at once (maximise value, stay under a weight, use at most K items), one sort key can't respect all of them.</p>
<p><strong>Tiny example:</strong> bag holds 10 kg and at most 2 items. Items: [6 kg, ₹30], [5 kg, ₹20], [5 kg, ₹20], [1 kg, ₹9]. Sort by value per kg (₹9/kg first) and take what fits: ₹9 + ₹30 = ₹39. But ₹20 + ₹20 = ₹40 is better.</p>
<p><strong>Fix:</strong> DP with one dimension per limit (items considered × weight used × items used), or a greedy-plus-heap if a known pattern fits (like Hire K Workers).</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>
<p>An "anti-pattern" is a common way of writing it that looks fine but is wrong or slow.</p>

<h3>Bug 1: Sorting by wrong key</h3>
<p><strong>What goes wrong:</strong> the festival sorted by start time.</p>
<pre><code class="language-js">function maxShows(shows, sortKeyIndex) {
  const sorted = [...shows].sort((a, b) =&gt; a[sortKeyIndex] - b[sortKeyIndex]); // 0 = start, 1 = end
  let count = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of sorted) {
    if (start &gt;= lastEnd) {
      count++;
      lastEnd = end;
    }
  }
  return count;
}
const shows = [[1, 10], [2, 3], [4, 5]];
console.log(maxShows(shows, 0)); // 1  (BAD: by start)
console.log(maxShows(shows, 1)); // 2  (GOOD: by end)</code></pre>
<p><strong>Fix:</strong> by end time. Always check your key against a 3-item example like this one.</p>

<h3>Bug 2: Mutating input array</h3>
<p><strong>What goes wrong:</strong> <code>sort</code> changes the array it is called on. The caller's data is reordered behind their back.</p>
<pre><code class="language-js">function lowestPriceBad(prices) {
  prices.sort((a, b) =&gt; a - b); // BAD: reorders the caller's array
  return prices[0];
}

function lowestPriceGood(prices) {
  const sorted = [...prices].sort((a, b) =&gt; a - b); // GOOD: sort a copy (costs O(n) extra memory)
  return sorted[0];
}

const todaysPrices = [30, 10, 20];
lowestPriceBad(todaysPrices);
console.log(todaysPrices); // [10, 20, 30]  the caller's order is gone

const tomorrowsPrices = [30, 10, 20];
lowestPriceGood(tomorrowsPrices);
console.log(tomorrowsPrices); // [30, 10, 20]  unchanged</code></pre>
<p><strong>Fix:</strong> copy with <code>[...arr]</code> (or <code>arr.slice()</code>) before sorting, or say clearly that the function sorts <a href="#/topic/dsa-words#w-in-place">in place</a>. Another trap: <code>arr.sort()</code> with no comparator sorts as <em>text</em>, so <code>[10, 9, 1].sort()</code> gives <code>[1, 10, 9]</code>. Always pass <code>(a, b) =&gt; a - b</code> for numbers.</p>

<h3>Bug 3: Greedy with non-canonical coins</h3>
<p><strong>What goes wrong:</strong> using biggest-coin-first on an unknown coin set.</p>
<p><strong>Tiny example:</strong> {1, 3, 4} making 6 → 3 coins instead of 2. It gets worse without a 1 coin: {3, 4} making 6 — greedy takes 4, then can't make 2 at all, but 3 + 3 works.</p>
<p><strong>Fix:</strong> greedy only for coin sets you know are canonical; DP for general coin change.</p>

<h3>Bug 4: Off-by-one in interval comparison</h3>
<pre><code class="language-js">function countMeetings(meetings, touchingIsFine) {
  const byEnd = [...meetings].sort((a, b) =&gt; a[1] - b[1]);
  let count = 0;
  let lastEnd = -Infinity;
  for (const [start, end] of byEnd) {
    let fits = start &gt; lastEnd; // BAD for meetings: rejects [2,3] after [1,2]
    if (touchingIsFine) {
      fits = start &gt;= lastEnd; // GOOD when back-to-back is allowed
    }
    if (fits) {
      count++;
      lastEnd = end;
    }
  }
  return count;
}
console.log(countMeetings([[1, 2], [2, 3], [3, 4]], false)); // 2  (only [1,2] and [3,4])
console.log(countMeetings([[1, 2], [2, 3], [3, 4]], true)); // 3</code></pre>
<p><strong>Fix:</strong> agree on what "overlap" means for this problem before coding, then pick <code>&gt;</code> or <code>&gt;=</code> to match.</p>

<h3>Bug 5: Lossy floating-point sort</h3>
<p><strong>What goes wrong:</strong> division rounds. With very large numbers, two different ratios become the same number, and the sort can't tell them apart.</p>
<pre><code class="language-js">const a = { value: 100000001, weight: 100000000 };
const b = { value: 100000002, weight: 100000001 };

// division: the difference rounds away to 0
console.log(a.value / a.weight - b.value / b.weight); // 0

// cross-multiplying with normal numbers: the products (about 10^16) are too big to be exact
console.log(a.value * b.weight - b.value * a.weight); // 0

// cross-multiplying with BigInt (whole numbers of any size, written with an n)
const exactDifference = BigInt(a.value) * BigInt(b.weight) - BigInt(b.value) * BigInt(a.weight);
console.log(exactDifference); // 1n  (a's ratio is really the bigger one)

// a comparator that uses it: biggest ratio first
function byRatioDescending(x, y) {
  const left = BigInt(y.value) * BigInt(x.weight);
  const right = BigInt(x.value) * BigInt(y.weight);
  if (left &gt; right) {
    return 1; // y's ratio is bigger: y first
  }
  if (left &lt; right) {
    return -1; // x's ratio is bigger: x first
  }
  return 0;
}
console.log([b, a].sort(byRatioDescending)[0] === a); // true</code></pre>
<p><strong>Fix:</strong> cross-multiply instead of dividing (<code>a.value × b.weight</code> vs <code>b.value × a.weight</code>). That is exact as long as the products stay below <code>Number.MAX_SAFE_INTEGER</code> (about 9 × 10<sup>15</sup>); above that, use BigInt as shown. For everyday sizes (values under a few million), plain division sorts correctly.</p>

<h3>Bug 6: Not handling empty array</h3>
<pre><code class="language-js">function cheapestDayBad(prices) {
  let cheapest = prices[0]; // BAD: undefined when prices is empty
  for (const price of prices) {
    cheapest = Math.min(cheapest, price);
  }
  return cheapest;
}

function cheapestDayGood(prices) {
  if (prices.length === 0) {
    return null; // GOOD: say "no answer" on purpose
  }
  let cheapest = prices[0];
  for (const price of prices) {
    cheapest = Math.min(cheapest, price);
  }
  return cheapest;
}
console.log(cheapestDayBad([])); // undefined
console.log(cheapestDayGood([])); // null
console.log(cheapestDayGood([7, 1, 5])); // 1</code></pre>
<p><strong>Fix:</strong> guard the empty case at the top and return what the problem asks for.</p>

<h3>Bug 7: Greedy fails for K-of-N</h3>
<p><strong>What goes wrong:</strong> "pick K items to make something best" often can't be solved by one sort and "take the first K".</p>
<p><strong>Tiny example:</strong> Hire 2 workers, qualities [10, 20, 5], minimum wages [70, 50, 30]. Sorting by wage ÷ quality and taking the first 2 (ratios 2.5 and 6) costs (20 + 5) × 6 = 150. The real best is 105 ({10, 5} at ratio 7). The fix in Mechanics keeps a heap of the k smallest qualities while it walks.</p>
<p><strong>Fix:</strong> greedy + heap, or DP, depending on the problem.</p>

<h3>Bug 8: Forgetting tie-breaking</h3>
<p><strong>What goes wrong:</strong> sorting by one key leaves equal items in an order you didn't choose.</p>
<p><strong>Tiny example:</strong> the Queue Reconstruction code under "Tie-breaking in sort" above: same rule, ties broken the other way, wrong answer.</p>
<p><strong>Fix:</strong> write the second key into the comparator, even if you think ties can't happen.</p>

<h3>Bug 9: Greedy without proof</h3>
<p><strong>What goes wrong:</strong> "it looks like greedy should work" is a guess, not a reason.</p>
<p><strong>Tiny example:</strong> biggest-coin-first passes every test with {1, 5, 10, 25} and fails with {1, 3, 4}.</p>
<p><strong>Fix:</strong> try to break it with small inputs. If you can't break it in about 5 minutes and can't prove it in about 10, use DP.</p>

<h3>Bug 10: Mixing greedy with backtracking</h3>
<p><strong>What goes wrong:</strong> "pick greedily, and if that fails, undo and try another" is not greedy any more. It is <a href="#/topic/dsa-words#w-backtracking">backtracking</a> (try a choice, undo it if it leads nowhere), which can take exponential time.</p>
<p><strong>Tiny example:</strong> a coin-change "greedy" that backs off from the 4 when it gets stuck will find 3 + 3, but in the worst case it tries a huge number of combinations.</p>
<p><strong>Fix:</strong> be honest about which one you are writing. Pure greedy never reconsiders. If you need to reconsider, use DP or backtracking on purpose.</p>

<h3>Anti-pattern 1: Reaching for greedy reflexively</h3>
<p><strong>What goes wrong:</strong> greedy is quick to write, so it is tempting for every "best answer" question.</p>
<p><strong>Tiny example:</strong> 0/1 knapsack with a 10 kg bag: greedy by value per kg gets ₹30; the best is ₹40 (the What-fails table in the Mental Model).</p>
<p><strong>Fix:</strong> greedy only with a reason. When unsure, DP: slower, but correct.</p>

<h3>Anti-pattern 2: Skipping the proof step</h3>
<p><strong>What goes wrong:</strong> "it worked on a few examples" is not proof.</p>
<p><strong>Tiny example:</strong> sort-by-start works on <code>[[1, 2], [3, 4]]</code> and fails on <code>[[1, 10], [2, 3], [4, 5]]</code>.</p>
<p><strong>Fix:</strong> give an exchange argument or a "stays ahead" argument in two or three sentences, or produce a counterexample.</p>

<h3>Anti-pattern 3: Hand-rolling priority queue</h3>
<p><strong>What goes wrong:</strong> many greedy problems need a heap, and JavaScript has none built in. Two bad answers: re-sorting the whole array every time you need the smallest (O(n log n) each time, so about O(n² log n) in total), or writing a heap from scratch under pressure and getting the index maths wrong.</p>
<p><strong>Tiny example:</strong> connect sticks with 10,000 sticks: re-sorting each time is about 10,000 sorts of up to 10,000 items. A heap does about 10,000 joins of about 14 small steps each.</p>
<p><strong>Fix:</strong> have a short, tested heap ready (the <code>Heap</code> class on this page, or the <a href="#/topic/dsa-heaps">Heaps topic</a>), and say in the interview that you would normally use a library.</p>

<h3>Anti-pattern 4: Ignoring stable sort</h3>
<p><strong>What goes wrong:</strong> some greedy steps rely on equal items keeping their input order.</p>
<p><strong>Tiny example:</strong> "serve equal-priority customers in arrival order". Modern JS sort is stable, so it works; the same code in a language with an unstable default sort may not.</p>
<p><strong>Fix:</strong> if order among ties matters, make it part of the comparator (compare arrival time second). Then stability doesn't matter.</p>

<h3>Anti-pattern 5: Two-phase greedy</h3>
<p><strong>What goes wrong:</strong> "a greedy pass, then a fix-up pass" is sometimes right and sometimes a patch over a greedy that doesn't work.</p>
<p><strong>Tiny example:</strong> Candy (<a href="#/topic/dsa-greedy#ex-9">Example 9</a>) is a correct two-pass greedy: each pass handles one neighbour, and pass 2 keeps pass 1's rule true by taking the max. A fix-up pass that just "adds 1 wherever a rule is broken" may break the rule again further along.</p>
<p><strong>Fix:</strong> give each pass its own reason, and check that the second pass can't undo what the first one guaranteed.</p>

<h3>Anti-pattern 6: Greedy on graph problems naively</h3>
<p><strong>What goes wrong:</strong> Dijkstra's shortest path is greedy: it locks in the closest unfinished place each time. That is only safe when no road has a negative length.</p>
<div class="diagram"><pre>Roads: A → B costs 2,  A → C costs 3,  C → B costs -2

answer  step                           why
B = 2   lock in B (closest, at 2)      greedy: B looks finished
B = 2   then visit C (at 3)            too late: B is locked
Real shortest A → B: A → C → B = 3 + (-2) = 1</pre></div>
<p><strong>Fix:</strong> with negative road lengths, use Bellman-Ford (which re-checks every road n − 1 times instead of locking places in). See <a href="#/topic/dsa-words#w-shortest-path">shortest path</a>.</p>

<h3>Anti-pattern 7: Greedy by first-come-first-served</h3>
<p><strong>What goes wrong:</strong> processing items in the order they were given and deciding greedily is almost never the right rule.</p>
<p><strong>Tiny example:</strong> shows given as <code>[[1, 10], [2, 3], [4, 5]]</code>: taking each show if it fits, in that order, keeps only [1,10] → 1 show. Sorted by end, 2 shows.</p>
<p><strong>Fix:</strong> sort first, by the key your exchange argument supports.</p>

<h3>Anti-pattern 8: One-character-at-a-time greedy on strings</h3>
<p><strong>What goes wrong:</strong> some string problems need the whole picture: longest palindromic subsequence, edit distance, longest common subsequence. Choosing letter by letter can't see that a worse step now allows a much better match later.</p>
<p><strong>Tiny example:</strong> edit distance from "abc" to "bc". Greedily changing "a" to "b" (because the first letters differ) leads to 2 edits ("abc" → "bbc" → "bc"). Deleting "a" is 1 edit.</p>
<p><strong>Fix:</strong> DP on (position in word 1, position in word 2).</p>

<h3>Anti-pattern 9: Local optima only</h3>
<p><strong>What goes wrong:</strong> always taking the cheapest next step can lead into an expensive dead end. A "local optimum" is the best nearby choice, not the best overall.</p>
<p><strong>Tiny example:</strong> cheapest path from top-left to bottom-right, moving only right or down, in the grid below. Greedy steps to the cheaper neighbour each time.</p>
<div class="diagram"><pre>1  2   9
5  10  9
1  1   1

total  path                       rule
22     1 → 2 → 9 → 9 → 1          greedy: cheaper neighbour each time
9      1 → 5 → 1 → 1 → 1          best: pay 5 early to reach the 1s</pre></div>
<p><strong>Fix:</strong> DP (best total to reach each cell), or a full search such as BFS / <a href="#/topic/dsa-words#w-dfs">DFS</a> with saved state.</p>

<h3>Anti-pattern 10: Greedy on small inputs that look like big-O wins</h3>
<p><strong>What goes wrong:</strong> people sometimes force a clever O(n log n) greedy when the input is tiny and a simple, obviously-correct method would do. If the greedy turns out to be wrong, the "faster" code was never worth it.</p>
<p><strong>Tiny example:</strong> with at most 15 items, checking every subset is 2<sup>15</sup> = 32,768 plans, which is instant. With 50 items it is 10<sup>15</sup> plans, which is hopeless. The size limits (the <a href="#/topic/dsa-words#w-constraints">constraints</a>) tell you which world you are in.</p>
<p><strong>Fix:</strong> read the constraints first. If they are small, a correct brute force is a fine first answer; then offer the greedy with its proof.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 16 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern, in plain words</th></tr></thead>
  <tbody>
    <tr><td>Activity Selection / Erase Overlap Intervals</td><td>Sort by end; keep each one that starts after the last kept one ends</td></tr>
    <tr><td>Min Number of Arrows for Balloons</td><td>Sort by end; a new arrow only when a balloon starts after the current arrow</td></tr>
    <tr><td>Min Meeting Rooms</td><td>Sort by start; a min-heap of end times (Q5)</td></tr>
    <tr><td>Jump Game I / II</td><td>Track the furthest square you can reach</td></tr>
    <tr><td>Gas Station</td><td>One pass; restart after the tank goes negative</td></tr>
    <tr><td>Stock II (unlimited transactions)</td><td>Add up every day-to-day rise</td></tr>
    <tr><td>Assign Cookies</td><td>Two pointers over two sorted lists</td></tr>
    <tr><td>Job Sequencing with Deadlines</td><td>Most profit first; latest free hour before the deadline</td></tr>
    <tr><td>Huffman Coding</td><td>Heap: keep joining the two rarest</td></tr>
    <tr><td>Connect Sticks at Min Cost</td><td>Min-heap: pop two, push their sum</td></tr>
    <tr><td>Largest Number</td><td>Sort with "which joined order is bigger?"</td></tr>
    <tr><td>Reorganize String</td><td>Max-heap by count; the letter just used sits out one turn</td></tr>
    <tr><td>Min Number of Platforms</td><td>Sort arrivals and departures; count trains present</td></tr>
    <tr><td>Lemonade Change</td><td>Count $5s and $10s; give $10 + $5 before three $5s</td></tr>
    <tr><td>Two City Scheduling</td><td>Sort by (cost A − cost B); first half to A</td></tr>
    <tr><td>Candy Distribution</td><td>Two passes: left-to-right, then right-to-left</td></tr>
  </tbody>
</table>

<h3>Pattern recognition cheatsheet</h3>
<table>
  <thead><tr><th>Problem says...</th><th>Likely greedy?</th></tr></thead>
  <tbody>
    <tr><td>"Maximum number of non-overlapping intervals"</td><td>YES: sort by end</td></tr>
    <tr><td>"Min boats / arrows / platforms / rooms"</td><td>YES: sort, then sweep through in order</td></tr>
    <tr><td>"Sum of positive changes / max profit with unlimited trades"</td><td>YES</td></tr>
    <tr><td>"Make the biggest string by joining N words or numbers"</td><td>OFTEN: a custom comparator</td></tr>
    <tr><td>"K closest / K largest"</td><td>Greedy with a heap (<a href="#/topic/dsa-words#w-top-k">top-k</a>)</td></tr>
    <tr><td>"Best selection with several limits at once"</td><td>OFTEN DP, not greedy</td></tr>
    <tr><td>"Coin change with any coin set"</td><td>NO: DP</td></tr>
    <tr><td>"Edit distance / longest subsequence"</td><td>NO: DP</td></tr>
    <tr><td>"0/1 knapsack"</td><td>NO: DP</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Activity Selection: sort by end, walk, keep what fits (Q1 has the code).</li>
  <li>Jump Game: track the furthest square (Mechanics).</li>
  <li>Gas Station: one pass with a running tank (Mechanics).</li>
  <li>Min Meeting Rooms: sort by start + heap of end times (Q5 has the code).</li>
  <li>Reorganize String: max-heap, the last letter sits out a turn (Mechanics).</li>
  <li>Largest Number: the "a + b vs b + a" comparator (Mechanics).</li>
  <li>Two City Scheduling: sort by cost difference (<a href="#/topic/dsa-greedy#ex-8">Example 8</a>).</li>
</ol>

<h3>Spot the issue</h3>
<ul>
  <li>Activity selection sorted by start time. Wrong: sort by end time.</li>
  <li>Coin change with any coin set, solved greedily. Wrong: use DP.</li>
  <li>0/1 knapsack greedy by value ÷ weight. Wrong (it is right only for the fractional version, where items can be cut).</li>
  <li>Sorting by a ratio with huge numbers. Division can round two different ratios to the same value: cross-multiply (with BigInt if needed).</li>
  <li>Sorting the caller's input array. Copy it first, or say that you sort in place.</li>
  <li>Greedy with no reason given, on a case that might not be canonical. Look for a counterexample.</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Pattern recognition</td><td>You say "greedy" and name the right sort key.</td></tr>
    <tr><td>Proof intuition</td><td>You sketch an exchange argument or a "stays ahead" argument.</td></tr>
    <tr><td>Counterexample skill</td><td>You can break greedy with a tiny input when it fails.</td></tr>
    <tr><td>Sort + walk fluency</td><td>You write the interval template cleanly.</td></tr>
    <tr><td>Heap greedy</td><td>You add a priority queue when the "best now" item keeps changing.</td></tr>
    <tr><td>Knowing when NOT</td><td>You switch to DP when greedy fails.</td></tr>
    <tr><td>Complexity in words</td><td>You say O(n log n) for the sort, O(n) for the walk.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li>Greedy shows up in app work: scheduling background tasks, sharing out network bandwidth, deciding which images load first, and deciding what to throw out of a queue.</li>
  <li>Animation: when the frame budget (about 16 ms per frame at 60 fps) is tight, skip the least important animations first, a greedy by importance.</li>
  <li>Cache eviction: an <a href="#/topic/dsa-words#w-lru-cache">LRU cache</a> throws out the item used longest ago; LFU throws out the item used least often. Both are greedy rules: they decide from what is known now, never from the future.</li>
  <li>Battery-aware scheduling: put off high-power tasks until the phone is charging.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why does greedy work for activity selection?"</em> Exchange argument: in any best plan, swap the first activity for the one that ends earliest overall. It ends no later, so it can't clash with the rest. Same size, still valid. Repeat on what's left.</li>
  <li><em>"Why doesn't greedy work for 0/1 knapsack?"</em> Items can't be cut. The item with the best value per kilo can take space that two slightly worse items would have filled better. In a 10 kg bag, ₹30 for 6 kg wins on ratio, but two 5 kg items for ₹20 each make ₹40. DP compares the combinations.</li>
  <li><em>"What's the difference between greedy and DP?"</em> Greedy commits at each step and never looks back. DP keeps the best answer to every smaller question and compares them. Greedy is faster when the greedy-choice property holds; DP is correct in more cases.</li>
  <li><em>"How does Huffman coding show greedy works?"</em> In a best code, the two rarest letters can always be put as siblings at the very bottom (they should have the longest codes anyway). So joining them first is safe. Treat the joined pair as one new letter and repeat: the same argument works again.</li>
  <li><em>"When is greedy + DP needed?"</em> When there is a greedy first step and a DP inside. Example: weighted job scheduling with a capacity limit. Sort jobs by end time (greedy ordering), then use DP to decide which jobs to take.</li>
</ul>

<h3>"What I'd do day one prepping for greedy"</h3>
<ul>
  <li>Learn the common sort keys: end time, start time, profit (highest first), value ÷ weight, frequency.</li>
  <li>Practise the interval template until you can write it without thinking.</li>
  <li>Write down the "greedy fails" list: 0/1 knapsack, edit distance, longest increasing subsequence, general coin change.</li>
  <li>Practise building counterexamples for borderline problems.</li>
  <li>Have a heap ready for the greedy-plus-priority-queue problems.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd write the exchange-argument proof out properly as a check."</li>
  <li>"I'd add a test that compares the greedy with a brute-force version on many small random inputs."</li>
  <li>"I'd measure greedy against DP on medium-sized inputs to confirm the speed difference matters."</li>
  <li>"I'd document why greedy is correct for our case, so the next engineer doesn't have to work it out again."</li>
</ul>

<div class="qa-block">
  <div class="qa-question">Q1. What makes a greedy choice provably correct?</div>
  <div class="qa-answer">
    <p>Two properties must hold:</p>
    <ul>
      <li><strong>Greedy-choice property:</strong> the "best right now" choice is part of at least one best overall answer.</li>
      <li><strong>Optimal substructure:</strong> after making it, what is left is the same problem, only smaller.</li>
    </ul>
    <p>You show the first one with an <strong>exchange argument</strong>: take any best answer that is different from greedy's, and show you can swap its choice for the greedy choice without making it worse. Or with a <strong>"stays ahead"</strong> argument: after every step, greedy is at least as well placed as any other answer.</p>
    <p>For activity selection: the activity that ends earliest can always replace the first activity of a best schedule, because it ends no later, so it can't clash with the rest. Then repeat on the activities after it. The code that this argument backs up:</p>
<pre><code class="language-js">function maxActivities(activities) {
  const byEnd = [...activities].sort((a, b) =&gt; a[1] - b[1]); // copy, earliest end first
  let count = 0;
  let lastEnd = -Infinity; // "nothing kept yet"
  for (const [start, end] of byEnd) {
    if (start &gt;= lastEnd) { // starts once the last kept activity is over
      count++;
      lastEnd = end; // greedy's lastEnd is never later than any other plan's (stays ahead)
    }
  }
  return count;
}
console.log(maxActivities([[9, 12], [10, 11], [11, 13], [12, 14], [13, 16], [14, 15]])); // 3</code></pre>
    <p>Time O(n log n) for the sort, O(n) for the walk. Space O(n) for the sorted copy.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. How do you test whether greedy works before committing to it?</div>
  <div class="qa-answer">
    <p>Try to break it with a tiny counterexample. The smallest input that defeats a wrong greedy is usually only 2–3 items, so trace your rule on small, awkward inputs by hand. For coins {1, 3, 4} and amount 6, greedy picks 4 + 1 + 1 (3 coins) while 3 + 3 (2 coins) is best, so greedy is out.</p>
    <p>Faster still: run the greedy next to a slow-but-sure method on lots of small inputs, and stop at the first difference.</p>
<pre><code class="language-js">function findCounterexample(coins, maxAmount) {
  for (let amount = 1; amount &lt;= maxAmount; amount++) {
    const greedy = greedyCoinCount(coins, amount);
    const best = fewestCoins(coins, amount);
    if (greedy !== best) {
      return "amount " + amount + ": greedy uses " + greedy + ", best is " + best;
    }
  }
  return "no counterexample up to " + maxAmount;
}

function greedyCoinCount(coins, amount) {
  const biggestFirst = [...coins].sort((a, b) =&gt; b - a); // copy, biggest coin first
  let amountLeft = amount;
  let coinsUsed = 0;
  for (const coin of biggestFirst) {
    while (amountLeft &gt;= coin) { // take this coin as long as it fits
      amountLeft -= coin;
      coinsUsed++;
    }
  }
  if (amountLeft !== 0) {
    return -1; // greedy got stuck
  }
  return coinsUsed;
}

function fewestCoins(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity); // fewest[x] = fewest coins that make exactly x
  fewest[0] = 0;
  for (let x = 1; x &lt;= amount; x++) {
    for (const coin of coins) {
      if (coin &lt;= x &amp;&amp; fewest[x - coin] + 1 &lt; fewest[x]) {
        fewest[x] = fewest[x - coin] + 1; // this coin last, on top of the best way to make x - coin
      }
    }
  }
  if (fewest[amount] === Infinity) {
    return -1;
  }
  return fewest[amount];
}

console.log(findCounterexample([1, 3, 4], 20)); // amount 6: greedy uses 3, best is 2
console.log(findCounterexample([1, 5, 10, 25], 100)); // no counterexample up to 100</code></pre>
    <p>"It worked on a few examples" is not proof, and "no counterexample found" isn't either. But one counterexample <em>is</em> proof that greedy fails. If you can't break it in about 5 minutes and can't prove it in about 10, fall back to DP.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. When should you use DP instead of greedy, and where does greedy break?</div>
  <div class="qa-answer">
    <p>Use DP when committing early can lock you out of the best answer: when no exchange argument works and a counterexample exists. The standard failures:</p>
    <ul>
      <li><strong>0/1 knapsack:</strong> greedy by value ÷ weight fails because items can't be cut. (The fractional version, where you may cut items, <em>is</em> greedy.)</li>
      <li><strong>Coin change with non-canonical coins:</strong> {1, 5, 10, 25} is fine; {1, 3, 4} is not.</li>
      <li><strong>Longest increasing subsequence</strong> and <strong>edit distance</strong>: an early choice that looks good can block a better result later.</li>
      <li>Problems that go one item at a time but have rules linking neighbouring choices (Paint House) look greedy but need DP.</li>
    </ul>
    <p>The DP fix for coin change looks at every coin as the last coin, for every amount:</p>
<pre><code class="language-js">function fewestCoins(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity); // fewest[x] = fewest coins that make exactly x
  fewest[0] = 0; // zero coins make 0
  for (let x = 1; x &lt;= amount; x++) {
    for (const coin of coins) {
      if (coin &lt;= x &amp;&amp; fewest[x - coin] + 1 &lt; fewest[x]) {
        fewest[x] = fewest[x - coin] + 1; // try this coin as the last one
      }
    }
  }
  if (fewest[amount] === Infinity) {
    return -1; // the amount can't be made
  }
  return fewest[amount];
}
console.log(fewestCoins([1, 3, 4], 6)); // 2  (3 + 3)
console.log(fewestCoins([3, 4], 2)); // -1</code></pre>
    <p>Time O(amount × number of coins), space O(amount). When unsure, DP is the safe choice; greedy is the fast one.</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. What is the typical complexity of a greedy algorithm?</div>
  <div class="qa-answer">
    <p>Most greedy solutions are "sort by the right key, then walk through once":</p>
    <ul>
      <li><strong>Sort + walk:</strong> O(n log n) time, because the sort is the biggest part; the walk after it is only O(n). Extra space is O(1) of your own variables, plus whatever the built-in sort borrows (up to O(n) in JavaScript), plus O(n) if you sort a copy.</li>
      <li><strong>No sort, running tally</strong> (Gas Station, Jump Game, Stock II): O(n) time, O(1) space.</li>
      <li><strong>Heap-based</strong> (Huffman coding, connect sticks, reorganize string, meeting rooms): O(n log n) time, because each of about n heap operations costs O(log n). O(n) space for the heap.</li>
    </ul>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q5. Minimum meeting rooms: how many rooms do these meetings need?</div>
  <div class="qa-answer">
    <p>This one is in the warm-up list. Sort meetings by <strong>start</strong> time. Keep a min-heap of the end times of meetings currently using a room. For each meeting: if the room that frees up soonest is free by the time this meeting starts, reuse it (pop its end time). Then push this meeting's end time. Each meeting adds one room-in-use and frees at most one, so the heap never shrinks: its final size is the most rooms ever in use at once.</p>
<pre><code class="language-js">function minMeetingRooms(meetings) {
  const byStart = [...meetings].sort((a, b) =&gt; a[0] - b[0]); // copy, earliest start first
  const roomEnds = new Heap((a, b) =&gt; a - b); // min-heap: the room that frees up soonest is on top
  for (const [start, end] of byStart) {
    if (roomEnds.size() &gt; 0 &amp;&amp; roomEnds.peek() &lt;= start) {
      roomEnds.pop(); // that room is free again: reuse it
    }
    roomEnds.push(end); // this meeting now holds a room until "end"
  }
  return roomEnds.size();
}

class Heap {
  constructor(compare) {
    this.items = []; // a binary tree stored in an array: the children of i sit at 2i + 1 and 2i + 2
    this.compare = compare; // like array.sort: compare(a, b) &lt; 0 means a comes out before b
  }
  size() {
    return this.items.length;
  }
  peek() {
    return this.items[0]; // the item that comes out next
  }
  push(value) {
    this.items.push(value);
    let child = this.items.length - 1;
    while (child &gt; 0) { // sift up: move the new item up while it comes before its parent
      const parent = Math.floor((child - 1) / 2);
      if (this.compare(this.items[child], this.items[parent]) &gt;= 0) {
        break;
      }
      this.swap(child, parent);
      child = parent;
    }
  }
  pop() {
    const top = this.items[0];
    const last = this.items.pop();
    if (this.items.length &gt; 0) {
      this.items[0] = last; // move the last item to the top, then sift it down
      let parent = 0;
      while (true) {
        const left = 2 * parent + 1;
        const right = 2 * parent + 2;
        let winner = parent; // whichever of parent / left / right should come out first
        if (left &lt; this.items.length &amp;&amp; this.compare(this.items[left], this.items[winner]) &lt; 0) {
          winner = left;
        }
        if (right &lt; this.items.length &amp;&amp; this.compare(this.items[right], this.items[winner]) &lt; 0) {
          winner = right;
        }
        if (winner === parent) {
          break; // the parent already beats both children
        }
        this.swap(parent, winner);
        parent = winner;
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

console.log(minMeetingRooms([[0, 30], [5, 10], [15, 20]])); // 2
console.log(minMeetingRooms([[7, 10], [2, 4]])); // 1</code></pre>
    <p>Trace for <code>[[0, 30], [5, 10], [15, 20]]</code>: [0,30] → heap {30}. [5,10]: 30 &gt; 5, no room is free → heap {10, 30}. [15,20]: 10 ≤ 15, reuse that room → pop 10, push 20 → {20, 30}. Answer 2. Time O(n log n), space O(n).</p>
  </div>
</div>

<div class="callout success">
  <div class="callout-title">Interviewer's green-flag list for this topic</div>
  <ul>
    <li>You name the sort key and say why it's the right one.</li>
    <li>You back the greedy with an exchange argument or a "stays ahead" argument in two or three sentences.</li>
    <li>You try a tiny counterexample before committing, and switch to DP if one appears.</li>
    <li>You ask whether touching intervals count as overlapping.</li>
    <li>You add a heap when the "best now" item keeps changing.</li>
    <li>You give the cost correctly: O(n log n) for sort + walk, O(n) for a running tally.</li>
  </ul>
</div>
` },

  ]
});
