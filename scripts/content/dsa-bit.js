// Bit Manipulation, rewritten in plain English (Nov 2026). Main picture: a row of light
// switches. Each bit of a number is one switch (off = 0, on = 1); switch i is worth 2^i.
// DSA words link to the glossary at #/topic/dsa-words#w-<slug>.
window.PREP_SITE.registerTopic({
  id: "dsa-bit",
  module: "dsa",
  title: "Bit Manipulation",
  estimatedReadTime: "60 min",
  tags: ["bits","bitwise","xor","masking","population-count","subset-iteration","bit-tricks"],
  sections: [

// ─────────────────────────────────────────────────────────────
{ id: "revision", title: "⚡ Revision — Points to Remember", collapsible: false, html: `
<div class="interview-say">
  <div class="interview-say-label">🎤 Say this in the interview</div>
  <p class="interview-say-def">Bit manipulation works directly on the <strong>binary form of numbers</strong>, which is a row of on and off switches. Operators like AND, OR, XOR and shifts let you test, set or flip those switches in a single step. For example, XOR cancels matching pairs, so XOR-ing a whole list leaves the one number that has no pair.</p>
  <p class="interview-say-why"><span>Why it matters</span> It gives very fast and memory-light solutions for single-number, power-of-two and subset-enumeration problems.</p>
  <p class="interview-say-stop"><span>Stop here</span> "That's the core idea. I can go into the handy tricks, like n and n minus 1, if that's useful."</p>
</div>
<div class="revision-card">
  <h4>In one line</h4>
  <div class="revision-oneline">Every whole number is a <strong>row of light switches</strong>: its <a href="#/topic/dsa-words#w-bit">bits</a>, each 0 (off) or 1 (on). Bit operators flip, test and combine those switches <strong>all at once</strong>, so problems like "find the one item without a pair", "is this a power of two?" and "try every combination of 20 items" become a few cheap steps per item.</div>
  <h4>Key points</h4>
  <ul>
    <li><strong>The operators:</strong> AND <code>&amp;</code> (1 only where <em>both</em> are 1: test or clear a switch), OR <code>|</code> (1 where <em>either</em> is 1: turn a switch on), <a href="#/topic/dsa-words#w-xor">XOR</a> <code>^</code> (1 where they <em>differ</em>: flip a switch, cancel pairs), NOT <code>~</code> (flip every switch), and the shifts <code>&lt;&lt;</code>, <code>&gt;&gt;</code>, <code>&gt;&gt;&gt;</code> (slide the whole row left or right).</li>
    <li><strong>One-switch recipes</strong> (switch number i, counted from 0 on the right): read <code>(n &gt;&gt; i) &amp; 1</code>, turn on <code>n | (1 &lt;&lt; i)</code>, turn off <code>n &amp; ~(1 &lt;&lt; i)</code>, flip <code>n ^ (1 &lt;&lt; i)</code>.</li>
    <li><strong>Two famous tricks:</strong> <code>n &amp; (n - 1)</code> turns off the lowest switch that is on (the lowest <a href="#/topic/dsa-words#w-set-bit">set bit</a>). Repeat it to count the ones (Brian Kernighan's method). If one use already gives 0 and <code>n &gt; 0</code>, n is a power of two. <code>n &amp; -n</code> keeps <em>only</em> that lowest set bit.</li>
    <li><strong>XOR rules:</strong> <code>a ^ a = 0</code>, <code>a ^ 0 = a</code>, and order doesn't matter. So XOR-ing a whole list cancels every pair. That solves Single Number, Missing Number, and swapping two variables without a spare one.</li>
    <li><strong>A <a href="#/topic/dsa-words#w-subset">subset</a> as a number:</strong> for N items (N up to about 20), each number from 0 to 2<sup>N</sup> − 1 is one choice of items. Bit i = 1 means "item i is in". This is a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>. To walk through only the smaller choices inside one mask, use <code>sub = (sub - 1) &amp; mask</code>.</li>
    <li><strong>Bitmask <a href="#/topic/dsa-words#w-dp">DP</a></strong> (travelling salesman, smallest sufficient team): the <a href="#/topic/dsa-words#w-state">state</a> is "which items are done so far" as a mask. There are 2<sup>N</sup> states: fine at N = 20 (about 1 million), borderline at 25 (about 33 million), too big at 30 (about 1 billion).</li>
    <li><strong>JavaScript's 32-bit rule:</strong> every bit operator first squashes the number into a <strong>32-bit signed</strong> integer (the range −2,147,483,648 to 2,147,483,647). Anything bigger wraps around: <code>1 &lt;&lt; 31</code> is −2147483648 and <code>0xFFFFFFFF | 0</code> is −1.</li>
    <li><strong>Shifts in JS:</strong> <code>&gt;&gt;</code> keeps the sign; <code>&gt;&gt;&gt;</code> fills with zeros and reads the result as unsigned. Shift counts only use their last 5 bits, so <code>1 &lt;&lt; 32</code> is 1.</li>
    <li><strong>Past 32 bits:</strong> use <strong>BigInt</strong> (<code>1n &lt;&lt; 50n</code>). It has no <code>&gt;&gt;&gt;</code> and can't mix with normal numbers.</li>
    <li><strong>Where it pays off:</strong> Single Number, Counting Bits, Maximum XOR, Power of Two, Sum of Two Integers, Subsets. In real apps: permission flags, feature toggles, colour packing (RGB565), Bloom filters, network packet headers.</li>
    <li><strong>XOR is adding without the carry.</strong> <code>a ^ b</code> gives the sum bits, <code>(a &amp; b) &lt;&lt; 1</code> gives the carries. Loop until no carry is left, and you have added without <code>+</code>.</li>
    <li><strong>Mantra:</strong> "AND to test or clear, OR to set, XOR to flip or find the odd one out, shift to multiply or divide by 2. A subset of 20 items is a 20-bit number."</li>
  </ul>
  <h4>Common trap</h4>
  <div class="revision-trap"><strong>The power-of-two check without <code>n &gt; 0</code>, and shifts past 31.</strong> <code>(n &amp; (n - 1)) === 0</code> is also true for <code>n = 0</code>, so always write <code>n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0</code>. <code>1 &lt;&lt; 32</code> is 1, not the next bit, because JS uses only the last 5 bits of the shift count. Any mask wider than 31 bits breaks the 32-bit signed range, so switch to BigInt. And add brackets: <code>n &amp; 2 == 2</code> means <code>n &amp; (2 == 2)</code>, which is <code>n &amp; 1</code>, because <code>==</code> is worked out before <code>&amp;</code>.</div>
  <h4>Say this in the interview</h4>
  <div class="revision-say">"To find the one without a pair, I'll XOR every element. Pairs cancel to zero and the lone one is left. That's <a href="#/topic/dsa-words#w-o-n">O(n)</a> time and <a href="#/topic/dsa-words#w-o-1">O(1)</a> extra space."</div>
  <div class="revision-say">"<code>n &amp; (n - 1)</code> clears the lowest set bit. Repeating it counts the ones in one step per set bit, and one use gives a power-of-two check, with an <code>n &gt; 0</code> guard."</div>
  <div class="revision-say">"For subsets of up to about 20 items, I'll treat each subset as a bitmask and loop from 0 to 2^N − 1. In JS, bit operators work on 32-bit signed integers, so past 31 bits I'd switch to BigInt."</div>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "what-why", title: "🧠 What & Why", collapsible: true, html: `
<h3>The picture: a row of light switches</h3>
<p>Picture a panel of light switches on a wall. Each switch is either off or on. Now give each switch a value. Reading from the right, the switches are worth 1, 2, 4, 8, 16 and so on: each one is worth double the one to its right.</p>
<p>To show a number on the panel, turn on the switches that add up to it. To show 13, turn on 8, 4 and 1 (8 + 4 + 1 = 13), and leave 2 off.</p>
<div class="diagram"><pre>switch number:   3   2   1   0      (count from 0, starting on the right)
worth:           8   4   2   1
13:              1   1   0   1      8 + 4 + 0 + 1 = 13</pre></div>
<p>That is exactly how a computer stores a whole number. Each switch is a <a href="#/topic/dsa-words#w-bit">bit</a>: a single 0 (off) or 1 (on). Writing a number as its row of bits is called <strong>binary</strong>. So 13 in binary is <code>1101</code>.</p>
<ul>
  <li>The switch number is the bit's <strong>position</strong>. Position 0 is the right-most bit, worth 1. People call it the <em>lowest</em> bit (or "least significant bit", LSB).</li>
  <li>The left-most bit that is on is the <em>highest</em> bit (or "most significant bit", MSB).</li>
  <li>Bit i is worth 2<sup>i</sup> (2 multiplied by itself i times): bit 3 is worth 2 × 2 × 2 = 8.</li>
</ul>
<p>Counting in binary works like a car's odometer that only has the digits 0 and 1. When the right-most digit can't go higher, it rolls back to 0 and carries 1 to the left:</p>
<div class="diagram"><pre>number   binary   switches that are on
0        0000     none
1        0001     1
2        0010     2              (bit 0 rolled over, carried into bit 1)
3        0011     2 + 1
4        0100     4              (two roll-overs in a row)
5        0101     4 + 1
6        0110     4 + 2
7        0111     4 + 2 + 1
8        1000     8</pre></div>
<p>Notice two things you will use all the time. <strong>Powers of two</strong> (1, 2, 4, 8, …) have exactly one switch on. And a number one less than a power of two (1, 3, 7, 15, …) has all the switches below it on.</p>
<p>In JavaScript you can see and type binary directly:</p>
<pre><code class="language-js">const thirteen = 13;
console.log(thirteen.toString(2)); // 1101: the number written in binary
console.log(parseInt("1101", 2)); // 13: read binary text back into a number
console.log(0b1101); // 13: "0b" lets you type a number in binary
console.log((5).toString(2).padStart(8, "0")); // 00000101: padded to 8 bits</code></pre>

<h3>Why bit manipulation matters</h3>
<p><strong>Bit manipulation</strong> means working on a number's switches directly, instead of treating it as one big value. Special operators (next section) flip, test and combine switches. Each one is a single, very cheap processor instruction, and it works on all the switches at once.</p>
<p>That gives three real benefits:</p>
<ul>
  <li><strong>Less memory.</strong> One number can hold 32 yes/no flags; an array of 32 booleans takes far more space. And some problems that normally need a whole Map can be solved with one variable (the parcel example below).</li>
  <li><strong>Fewer steps.</strong> Some tricks replace a loop with one or two operators: checking for a power of two, or clearing the lowest on-switch.</li>
  <li><strong>Real product code lives here.</strong> Image formats, hashing, compression, network headers and permission systems all pack data into bits.</li>
</ul>
<p>Don't expect a magic speed-up from swapping <code>*</code> for a shift in everyday JavaScript, though. The engine already makes normal arithmetic fast. The win comes from smarter algorithms, not from tiny swaps.</p>

<h3>A real problem: the parcel that never left</h3>
<p>A warehouse scanner logs a parcel's ID when it comes in and again when it goes out. Every parcel left, except one. Today's log is <code>[12, 7, 5, 7, 12]</code>. Which parcel is still inside?</p>
<p>Every ID appears twice, except one that appears once. Here the answer is <strong>5</strong>. Interviewers call this <em>Single Number</em>.</p>

<h3>The slow way, counted in steps</h3>
<p>The first idea: for each ID, count how many times it is in the log by scanning the whole log again.</p>
<pre><code class="language-js">function parcelStillInsideSlow(log) {
  for (let i = 0; i &lt; log.length; i++) {
    let timesSeen = 0;
    for (let j = 0; j &lt; log.length; j++) {
      if (log[j] === log[i]) {
        timesSeen++; // scan the whole log again for this one ID
      }
    }
    if (timesSeen === 1) {
      return log[i]; // seen once: it came in but never went out
    }
  }
  return null; // every parcel left
}
console.log(parcelStillInsideSlow([12, 7, 5, 7, 12])); // 5</code></pre>
<p>Count the work. For each of the n entries, it scans all n entries again: about n × n checks. This is <a href="#/topic/dsa-words#w-o-n-squared">O(n²)</a>: twice the entries, four times the work.</p>
<ul>
  <li>5 entries: about 25 checks. Fine.</li>
  <li>100,001 entries (50,000 parcels in and out, plus the one): about <strong>10 billion checks</strong>.</li>
</ul>
<p>The usual fix is a <a href="#/topic/dsa-words#w-hash-map">hash map</a> (a JavaScript <code>Map</code>) that counts each ID in one pass. That is <a href="#/topic/dsa-words#w-o-n">O(n)</a> time: twice the entries, twice the work. But the map holds about 50,000 entries, so it needs O(n) extra memory. Can we do it with almost no memory?</p>

<h3>What bits fix</h3>
<p>The <a href="#/topic/dsa-words#w-xor">XOR</a> operator, written <code>^</code>, compares two numbers switch by switch. Where the two switches are <strong>different</strong>, the result switch is on. Where they are the same, it is off. Two facts follow:</p>
<ul>
  <li><code>x ^ x</code> is 0. Every switch matches itself, so every switch ends up off.</li>
  <li><code>x ^ 0</code> is x. Comparing with all-off just copies x.</li>
</ul>
<p>And XOR doesn't care about order. So if you XOR the whole log together, each ID that appears twice cancels itself out, and only the lonely ID survives:</p>
<div class="diagram"><pre>answer (bits)  answer  read   working
0000           0       -      start with 0
1100           12      12     0000 ^ 1100 = 1100
1011           11      7      1100 ^ 0111 = 1011
1110           14      5      1011 ^ 0101 = 1110
1001           9       7      1110 ^ 0111 = 1001   (the first 7 is undone)
0101           5       12     1001 ^ 1100 = 0101   (the first 12 is undone)

Answer: 5. One pass, one variable.</pre></div>
<p>One pass is O(n) time, and one variable is <a href="#/topic/dsa-words#w-o-1">O(1)</a> extra space: the memory doesn't grow with the input. For the 100,001-entry log, that is about 100,000 cheap steps, with no map at all. <strong>That is what this topic is about:</strong> knowing a few switch-level rules so well that problems like this collapse into a short loop.</p>

<h3>The 6 operators</h3>
<p>Each operator works on the switches one position at a time (except the shifts, which slide the whole row). The examples use a = 12 (<code>1100</code>) and b = 10 (<code>1010</code>).</p>
<table>
  <thead><tr><th>Op</th><th>Symbol</th><th>Rule for each switch</th><th>Example</th><th>Used for</th></tr></thead>
  <tbody>
    <tr><td>AND</td><td><code>&amp;</code></td><td>on only if <strong>both</strong> are on</td><td><code>1100 &amp; 1010</code> = <code>1000</code> (8)</td><td>testing a switch, turning switches off</td></tr>
    <tr><td>OR</td><td><code>|</code></td><td>on if <strong>either</strong> is on</td><td><code>1100 | 1010</code> = <code>1110</code> (14)</td><td>turning switches on</td></tr>
    <tr><td>XOR</td><td><code>^</code></td><td>on if they are <strong>different</strong></td><td><code>1100 ^ 1010</code> = <code>0110</code> (6)</td><td>flipping switches, cancelling pairs</td></tr>
    <tr><td>NOT</td><td><code>~</code></td><td>flip <strong>every</strong> switch (one number only)</td><td><code>~12</code> = −13 (see "negative numbers" below)</td><td>building masks (numbers with only chosen switches on), like "every switch except i"</td></tr>
    <tr><td>LEFT shift</td><td><code>&lt;&lt;</code></td><td>slide every switch left by k; new switches on the right are off</td><td><code>12 &lt;&lt; 1</code> = <code>11000</code> (24)</td><td>multiply by 2<sup>k</sup>; <code>1 &lt;&lt; i</code> makes "only switch i on"</td></tr>
    <tr><td>RIGHT shift (signed)</td><td><code>&gt;&gt;</code></td><td>slide right by k; switches falling off the right are lost; new switches on the left <strong>copy the sign switch</strong></td><td><code>12 &gt;&gt; 2</code> = <code>11</code> (3); <code>-12 &gt;&gt; 1</code> = −6</td><td>divide by 2<sup>k</sup>, rounding down; keeps negatives negative</td></tr>
    <tr><td>RIGHT shift (unsigned)</td><td><code>&gt;&gt;&gt;</code></td><td>slide right by k; new switches on the left are <strong>always off</strong></td><td><code>12 &gt;&gt;&gt; 2</code> = 3; <code>-12 &gt;&gt;&gt; 1</code> = 2147483642</td><td>reading a number as unsigned (no sign). JavaScript has it; C does not.</td></tr>
  </tbody>
</table>
<p>That is six kinds of operation: AND, OR, XOR, NOT, left shift and right shift. Right shift comes in two flavours, so there are seven symbols. Careful: <code>^</code> is XOR, <strong>not</strong> "to the power of". In JavaScript, powers are <code>**</code>, so <code>2 ^ 3</code> is 1 but <code>2 ** 3</code> is 8.</p>
<pre><code class="language-js">const a = 12; // 1100
const b = 10; // 1010
console.log(a &amp; b); // 8: 1000, on only where both are on
console.log(a | b); // 14: 1110, on where either is on
console.log(a ^ b); // 6: 0110, on where they differ
console.log(~a); // -13: every switch flipped (explained below)
console.log(a &lt;&lt; 1); // 24: 11000, slid left = times 2
console.log(a &gt;&gt; 2); // 3: 11, slid right twice = divided by 4
console.log(-12 &gt;&gt; 1); // -6: &gt;&gt; keeps the sign
console.log(-12 &gt;&gt;&gt; 1); // 2147483642: &gt;&gt;&gt; fills with 0, so the sign is lost
console.log(2 ^ 3); // 1: XOR, not power
console.log(2 ** 3); // 8: this is power</code></pre>

<h3>Negative numbers: the sign switch</h3>
<p>For bit operators, JavaScript uses a panel of exactly <strong>32 switches</strong> (positions 0 to 31). To store negative numbers, it uses a scheme called <strong>two's complement</strong>. The idea is simple: the top switch, number 31, is worth <strong>minus</strong> 2,147,483,648 (−2<sup>31</sup>) instead of plus. All the other switches keep their normal positive values.</p>
<p>So the top switch is the <strong>sign switch</strong>: if it is on, the number is negative. A 4-switch toy version shows the idea (there, the top switch is worth −8):</p>
<div class="diagram"><pre>toy 4-bit panel     worth:  -8   4   2   1
 7  = 0111                   0   1   1   1     0 + 4 + 2 + 1
-8  = 1000                   1   0   0   0    -8
-1  = 1111                   1   1   1   1    -8 + 4 + 2 + 1
-6  = 1010                   1   0   1   0    -8 + 2</pre></div>
<p>Three facts fall out of this, and the famous tricks depend on them:</p>
<ul>
  <li><strong>−1 is "every switch on".</strong> In 32 bits: −2<sup>31</sup> + (2<sup>31</sup> − 1) = −1.</li>
  <li><strong><code>~n</code> equals <code>-n - 1</code>.</strong> Flipping every switch of 12 gives −13. That is why <code>~a</code> printed −13 above.</li>
  <li><strong>So <code>-n</code> equals <code>~n + 1</code>.</strong> To negate: flip every switch, then add 1. The "add 1" ripples up through the low zeros and stops at n's lowest switch that is on. Below and at that switch, <code>-n</code> matches n; above it, every switch is flipped. That is why <code>n &amp; -n</code> keeps only n's lowest on-switch (mental model, below).</li>
</ul>

<h3>JavaScript bitwise quirks</h3>
<p>Normal JavaScript numbers are 64-bit floating-point values (they can hold decimals, and whole numbers are exact up to 2<sup>53</sup> − 1). But <strong>every bit operator first converts its numbers into 32-bit signed integers</strong>. The conversion has three steps:</p>
<ol>
  <li><strong>Drop the fraction</strong>, toward zero: 5.7 becomes 5 and −5.7 becomes −5. <code>NaN</code> and <code>Infinity</code> become 0.</li>
  <li><strong>Keep only the lowest 32 switches.</strong> Everything above switch 31 is thrown away. It is like a 32-digit odometer rolling over: 2<sup>32</sup> + 5 becomes 5.</li>
  <li><strong>Read switch 31 as the sign.</strong> So any value from 2<sup>31</sup> (2,147,483,648) up to 2<sup>32</sup> − 1 comes out negative. This is the 2<sup>31</sup> wrap.</li>
</ol>
<p>Then the result is a normal number again. <code>&gt;&gt;&gt;</code> is the one exception at the end: it reads its result as <strong>unsigned</strong> (all 32 switches positive, so 0 to 4,294,967,295). That is why <code>x &gt;&gt;&gt; 0</code> is the standard way to "view x as unsigned".</p>
<p>Shift counts are converted too, and only their lowest 5 bits are used (a count from 0 to 31). So <code>1 &lt;&lt; 32</code> is the same as <code>1 &lt;&lt; 0</code>, which is 1.</p>
<p>When you need more than 32 bits, use <strong>BigInt</strong>. A BigInt is a whole number of any size, written with an <code>n</code> on the end (<code>50n</code>). All the bit operators except <code>&gt;&gt;&gt;</code> work on BigInts, and they never wrap. You can't mix BigInt and normal numbers in one expression.</p>
<pre><code class="language-js">console.log(5.7 | 0); // 5: fraction dropped
console.log(-5.7 | 0); // -5: dropped toward zero, not rounded down
console.log(NaN | 0); // 0
console.log((2 ** 32 + 5) | 0); // 5: switches above 31 thrown away
console.log((2 ** 31) | 0); // -2147483648: switch 31 is the sign
console.log(0xFFFFFFFF | 0); // -1: all 32 switches on
console.log(0xFFFFFFFF); // 4294967295: no bit operator, so no squashing
console.log((-1) &gt;&gt;&gt; 0); // 4294967295: the same switches, read unsigned
console.log(1 &lt;&lt; 31); // -2147483648: the 2^31 wrap
console.log(1 &lt;&lt; 32); // 1: shift count 32 uses its last 5 bits, which are 0
console.log(1n &lt;&lt; 50n); // 1125899906842624n: BigInt goes past 32 bits</code></pre>

<h3>The mental model</h3>
<p>Think of every integer as its row of switches: <code>13 = 0b1101</code>. Positions count from 0 on the right. AND, OR and XOR work on each position separately: switch 3 of the answer depends only on switch 3 of the inputs. Unlike normal adding, nothing ever carries over to the next position. Shifts are the only operators that move switches sideways.</p>

<h3>Why interviewers ask</h3>
<ol>
  <li>For some problems (Single Number, Power of Two), bits give the cleanest answer by far.</li>
  <li>It shows you understand how computers actually store numbers, including negatives.</li>
  <li>It shows you know <a href="#/topic/dsa-words#w-o-1">O(1)</a> tricks (a fixed number of steps, however big the input) that replace a whole loop.</li>
  <li>Real-world code packs colours, flags and sets into bits: graphics, networking, embedded devices, mobile permission APIs.</li>
</ol>

<h3>What "good" looks like</h3>
<ul>
  <li>You spot "try every subset of up to 20 items" and reach for a bitmask (one number whose switches say which items are in).</li>
  <li>You write the XOR "find the unique one" loop without thinking.</li>
  <li>You use <code>n &amp; (n - 1)</code> to count set bits or to check for a power of two.</li>
  <li>You know JavaScript squashes to 32-bit signed, and you switch to BigInt when you need more.</li>
  <li>You can trace bit operations by hand, writing out the switches.</li>
</ul>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mental-model", title: "🗺️ Mental Model", collapsible: true, html: `
<p>A <strong>trace</strong> is a table of what every variable holds after each step. In this topic, the traces also write out the switches, because that is where the action is. The answer column comes first. Most traces use 4 switches to stay readable; the real numbers have 28 more switches on the left, all off for small positive numbers.</p>

<h3>The fundamental bit operations</h3>
<p>Almost everything starts with a <strong>mask</strong>: a number with only the switches you care about turned on. <code>1 &lt;&lt; i</code> is the mask for switch i alone: start with 1 (only switch 0 on) and slide it left i places.</p>
<table>
  <thead><tr><th>Operation</th><th>Recipe</th><th>In plain words</th></tr></thead>
  <tbody>
    <tr><td>Get bit at position i</td><td><code>(n &gt;&gt; i) &amp; 1</code></td><td>Slide switch i down to position 0, then keep only position 0. The answer is 0 or 1.</td></tr>
    <tr><td>Set bit at position i</td><td><code>n |= (1 &lt;&lt; i)</code></td><td>OR with the mask turns switch i on and leaves the rest alone.</td></tr>
    <tr><td>Clear bit at position i</td><td><code>n &amp;= ~(1 &lt;&lt; i)</code></td><td><code>~mask</code> is "every switch on except i". AND with it turns switch i off and keeps the rest.</td></tr>
    <tr><td>Toggle bit at position i</td><td><code>n ^= (1 &lt;&lt; i)</code></td><td>XOR with the mask flips switch i: on becomes off, off becomes on.</td></tr>
    <tr><td>Update bit at position i to v (0 or 1)</td><td><code>n = (n &amp; ~(1 &lt;&lt; i)) | (v &lt;&lt; i)</code></td><td>First clear switch i, then OR in the new value.</td></tr>
    <tr><td>Test if bit i is set</td><td><code>(n &amp; (1 &lt;&lt; i)) !== 0</code></td><td>AND with the mask leaves either 0 (off) or the mask itself (on). Compare with 0, not with 1.</td></tr>
  </tbody>
</table>
<p>(<code>n |= x</code> is short for <code>n = n | x</code>, the same way <code>+=</code> works.)</p>
<p>Here they are on n = 13 (<code>1101</code>). Each row starts again from 13:</p>
<div class="diagram"><pre>result      operation          working (4 switches shown)
1           get bit 2          1101 &gt;&gt; 2 = 0011;   0011 &amp; 0001 = 0001
0           get bit 1          1101 &gt;&gt; 1 = 0110;   0110 &amp; 0001 = 0000
15 (1111)   set bit 1          1101 | 0010 = 1111
9  (1001)   clear bit 2        1101 &amp; ~0100 = 1101 &amp; 1011 = 1001
12 (1100)   toggle bit 0       1101 ^ 0001 = 1100
15 (1111)   update bit 1 to 1  (1101 &amp; 1101) | 0010 = 1111
true        test bit 3         1101 &amp; 1000 = 1000, not 0</pre></div>
<pre><code class="language-js">function getBit(n, i) {
  return (n &gt;&gt; i) &amp; 1; // slide switch i down to position 0, keep only it
}
function setBit(n, i) {
  return n | (1 &lt;&lt; i); // turn switch i on
}
function clearBit(n, i) {
  return n &amp; ~(1 &lt;&lt; i); // ~mask = every switch on except i
}
function toggleBit(n, i) {
  return n ^ (1 &lt;&lt; i); // flip switch i
}
function updateBit(n, i, value) {
  const cleared = n &amp; ~(1 &lt;&lt; i); // switch i forced off
  return cleared | (value &lt;&lt; i); // then switched on only if value is 1
}
function isBitSet(n, i) {
  return (n &amp; (1 &lt;&lt; i)) !== 0; // the result is 0 or the mask itself
}
console.log(getBit(13, 2)); // 1
console.log(getBit(13, 1)); // 0
console.log(setBit(13, 1)); // 15
console.log(clearBit(13, 2)); // 9
console.log(toggleBit(13, 0)); // 12
console.log(updateBit(13, 1, 1)); // 15
console.log(isBitSet(13, 3)); // true</code></pre>

<h3>Magic bit tricks</h3>
<table>
  <thead><tr><th>Trick</th><th>What it does</th><th>Why, in plain words</th></tr></thead>
  <tbody>
    <tr><td><code>n &amp; (n - 1)</code></td><td>Clears the lowest set bit</td><td>Subtracting 1 turns the lowest on-switch off and every switch below it on. AND with n keeps only the switches that are on in both, so the lowest one (and the new ones below it) vanish.</td></tr>
    <tr><td><code>n &amp; -n</code></td><td>Isolates the lowest set bit</td><td><code>-n</code> is <code>~n + 1</code>: it matches n up to and including the lowest on-switch, and is flipped above it. AND keeps just that one switch.</td></tr>
    <tr><td><code>n | (n + 1)</code></td><td>Sets the lowest unset bit</td><td>Adding 1 turns the lowest off-switch on (and the on-switches below it off). OR with n puts those back.</td></tr>
    <tr><td><code>n &amp; (n + 1)</code></td><td>Tests if all-ones below highest bit (e.g., 7 = 0b111)</td><td>It clears the run of on-switches at the bottom of n. So the result is 0 exactly when n is all ones from the bottom up: 0, 1, 3, 7, 15, …</td></tr>
    <tr><td><code>(n &amp; -n) === n</code></td><td>True iff exactly one bit set (power of 2 + n > 0)</td><td>"Iff" means "if and only if". Keeping only the lowest switch changes nothing exactly when it was the only switch. You still need <code>n &gt; 0</code>: 0 passes (<code>0 &amp; 0</code> is 0), and so does −2147483648 (only the sign switch is on).</td></tr>
    <tr><td><code>(n &amp; (n - 1)) === 0 &amp;&amp; n &gt; 0</code></td><td>Same: n is a power of 2</td><td>Clearing the lowest switch leaves nothing, so there was only one.</td></tr>
  </tbody>
</table>
<p>Watch <code>n &amp; (n - 1)</code> and <code>n &amp; -n</code> on two numbers:</p>
<div class="diagram"><pre>n &amp; (n - 1): turn off the lowest on-switch
answer       n            n - 1        what happened
1000 (8)     1100 (12)    1011 (11)    switch 2 off; 8 is left
0000 (0)     1000 (8)     0111 (7)     only one switch was on: 8 = 2^3

n &amp; -n: keep only the lowest on-switch   (8 of the 32 switches shown)
answer       n            -n = ~n + 1
00000100     00001100     11110100     -n matches n up to switch 2
00001000     00001000     11111000     a power of 2 keeps itself</pre></div>
<pre><code class="language-js">const twelve = 12; // 1100
console.log(twelve &amp; (twelve - 1)); // 8: 1000, lowest on-switch cleared
console.log(twelve &amp; -twelve); // 4: 0100, only the lowest on-switch kept
console.log(9 | (9 + 1)); // 11: 1001 becomes 1011, lowest off-switch set
console.log(7 &amp; (7 + 1)); // 0: 7 is 0111, all ones from the bottom
console.log(11 &amp; (11 + 1)); // 8: 1011 is not all ones, so not 0
const zero = 0;
console.log((zero &amp; -zero) === zero); // true: 0 fools the check, so add n &gt; 0</code></pre>

<h3>XOR's algebraic properties</h3>
<table>
  <thead><tr><th>Identity</th><th>Useful for</th><th>In plain words</th></tr></thead>
  <tbody>
    <tr><td><code>a ^ a = 0</code></td><td>Cancels duplicates</td><td>Every switch matches itself, so all switch off.</td></tr>
    <tr><td><code>a ^ 0 = a</code></td><td>Identity element</td><td>XOR with "all off" changes nothing, so 0 is a safe starting value.</td></tr>
    <tr><td>commutative</td><td>Order doesn't matter</td><td><code>a ^ b</code> equals <code>b ^ a</code>.</td></tr>
    <tr><td>associative</td><td>Group however convenient</td><td><code>(a ^ b) ^ c</code> equals <code>a ^ (b ^ c)</code>. Together with the row above: you can XOR a list in any order and get the same answer.</td></tr>
    <tr><td><code>a ^ b = c → a ^ c = b → b ^ c = a</code></td><td>Recover any from the other two</td><td>Know any two of the three, and XOR gives you the third. Example: XOR-ing c with a cancels a's switches and leaves b.</td></tr>
  </tbody>
</table>
<p>"Single Number" problem: XOR every element. Pairs cancel; the unique remains. You saw the trace in What &amp; Why with the parcel log <code>[12, 7, 5, 7, 12]</code>.</p>
<pre><code class="language-js">const a = 6; // 0110
const b = 3; // 0011
const c = a ^ b; // 0101 = 5
console.log(c); // 5
console.log(a ^ c); // 3: recovers b
console.log(b ^ c); // 6: recovers a
console.log(a ^ a); // 0: cancels itself
console.log(a ^ 0); // 6: XOR with 0 changes nothing
let total = 0;
for (const value of [9, 4, 9]) {
  total = total ^ value; // the two 9s cancel, in any order
}
console.log(total); // 4</code></pre>

<h3>Population count (popcount)</h3>
<p><strong>Popcount</strong> means "how many switches are on": the number of <a href="#/topic/dsa-words#w-set-bit">set bits</a>. 13 (<code>1101</code>) has popcount 3. JavaScript has no built-in popcount, so there are three common ways to write it:</p>
<ul>
  <li><strong>Clear the lowest set bit until nothing is left</strong> (Brian Kernighan's method, next heading). It loops once per on-switch.</li>
  <li><strong>Look at one switch at a time.</strong> Read switch 0, slide everything right, repeat. It loops once per switch up to the highest one that is on.</li>
  <li><strong>Turn the number into binary text and count the "1" characters.</strong> Easy to read, but it builds a string, so it does more work.</li>
</ul>
<pre><code class="language-js">// 1. Brian Kernighan: one round per set bit
function popcount(n) {
  let count = 0;
  while (n !== 0) {
    n = n &amp; (n - 1); // turn off the lowest on-switch
    count++;
  }
  return count;
}

// 2. One switch at a time
function popcountSlow(n) {
  let count = 0;
  while (n !== 0) {
    count += n &amp; 1; // add 1 if switch 0 is on
    n = n &gt;&gt;&gt; 1; // slide right; &gt;&gt;&gt; brings in 0s, so negatives also finish
  }
  return count;
}

// 3. Through text (not a built-in: it makes a string of 0s and 1s)
function popcountByText(n) {
  const binaryText = (n &gt;&gt;&gt; 0).toString(2); // &gt;&gt;&gt; 0 shows all 32 switches of negatives
  let count = 0;
  for (const digit of binaryText) {
    if (digit === "1") {
      count++;
    }
  }
  return count;
}

console.log(popcount(13)); // 3
console.log(popcountSlow(13)); // 3
console.log(popcountByText(13)); // 3
console.log(popcount(-1)); // 32: -1 has every switch on</code></pre>

<h3>Bit-counting with Brian Kernighan's algorithm</h3>
<p>The trick <code>n &amp; (n - 1)</code> clears exactly the lowest set bit. So repeating it until n is 0 takes exactly popcount(n) rounds. That beats looking at every switch:</p>
<div class="diagram"><pre>count  n before     n - 1       n after = n &amp; (n - 1)
1      1101 (13)    1100 (12)   1100 (12)
2      1100 (12)    1011 (11)   1000 (8)
3      1000 (8)     0111 (7)    0000 (0)    n is 0: stop

Answer: 3 set bits, in 3 rounds.
One switch at a time would need 4 rounds for 13 (switches 0 to 3).
For 2^30 (one switch on, at position 30): Kernighan 1 round, the other 31.</pre></div>
<p>Both are tiny next to the 32-switch limit, so both count as <a href="#/topic/dsa-words#w-o-1">O(1)</a> for 32-bit numbers. More exactly, Kernighan's is O(number of set bits), and the switch-by-switch loop is O(position of the highest set bit).</p>

<h3>The "subset bitmask" pattern</h3>
<p>For N ≤ 20: represent any <a href="#/topic/dsa-words#w-subset">subset</a> (a choice of some of the items, in any amount from none to all) of items 0 to N − 1 as a number from 0 to 2<sup>N</sup> − 1. Bit i = 1 means item i is in the subset. This number is a <a href="#/topic/dsa-words#w-bitmask">bitmask</a>.</p>
<p>Picture a pizza with 3 possible toppings: cheese (item 0), olives (item 1), corn (item 2). Each topping is one switch. Counting from 0 to 7 walks through every switch pattern, which is every possible pizza, exactly once:</p>
<div class="diagram"><pre>subset                   mask   switches: corn olives cheese
[]                       0      0  0  0
[cheese]                 1      0  0  1
[olives]                 2      0  1  0
[cheese, olives]         3      0  1  1
[corn]                   4      1  0  0
[cheese, corn]           5      1  0  1
[olives, corn]           6      1  1  0
[cheese, olives, corn]   7      1  1  1

3 items -&gt; 2^3 = 8 masks, from 0 to 7. Every pizza exactly once.</pre></div>
<pre><code class="language-js">const toppings = ["cheese", "olives", "corn"];
const itemCount = toppings.length;
const maskCount = 1 &lt;&lt; itemCount; // 2^3 = 8 possible subsets
const allPizzas = [];
for (let mask = 0; mask &lt; maskCount; mask++) {
  const pizza = [];
  for (let i = 0; i &lt; itemCount; i++) {
    if ((mask &amp; (1 &lt;&lt; i)) !== 0) {
      pizza.push(toppings[i]); // switch i is on: topping i is in
    }
  }
  allPizzas.push(pizza);
}
console.log(allPizzas.length); // 8
console.log(allPizzas[5]); // [ 'cheese', 'corn' ]: mask 5 is 101</code></pre>
<p>The cost: 2<sup>N</sup> masks, and N checks for each, so <a href="#/topic/dsa-words#w-o-2-n">O(N · 2<sup>N</sup>)</a> steps. 2<sup>N</sup> doubles with every extra item. That is why the limit is about N = 20 (about 1 million masks).</p>

<h3>Iterate submasks of a mask</h3>
<p>Sometimes you have one mask, and you want every subset <em>inside</em> it: every way to turn off some of its on-switches. These are its <strong>submasks</strong>. Counting down from mask to 0 and skipping the bad ones works, but wastes time. This loop jumps straight from one submask to the next smaller one:</p>
<pre><code class="language-js">const mask = 13; // 1101: items 0, 2 and 3 are available
const submasks = [];
let sub = mask;
while (sub &gt; 0) {
  submasks.push(sub);
  sub = (sub - 1) &amp; mask; // next smaller submask
}
submasks.push(0); // the loop stops before 0, the empty choice, so add it
console.log(submasks); // [ 13, 12, 9, 8, 5, 4, 1, 0 ]</code></pre>
<div class="diagram"><pre>submask      sub   next = (sub - 1) &amp; mask       mask = 1101 (13)
1101         13    1100 &amp; 1101 = 1100
1100         12    1011 &amp; 1101 = 1001
1001         9     1000 &amp; 1101 = 1000
1000         8     0111 &amp; 1101 = 0101
0101         5     0100 &amp; 1101 = 0100
0100         4     0011 &amp; 1101 = 0001
0001         1     0000 &amp; 1101 = 0000    loop stops
0000         0     added after the loop

3 on-switches in the mask -&gt; 2^3 = 8 submasks, and no wasted steps.</pre></div>
<p>Why it works: <code>sub - 1</code> turns off sub's lowest on-switch and turns on every switch below it. <code>&amp; mask</code> then turns off any switch the mask doesn't allow. The result is the next smaller number whose switches are all inside the mask. This is useful in <a href="#/topic/dsa-words#w-dp">DP</a> problems where the state is "which subset have I covered".</p>

<h3>JS-specific gotchas</h3>
<table>
  <thead><tr><th>Gotcha</th><th>Detail</th></tr></thead>
  <tbody>
    <tr><td>32-bit signed coercion ("coercion" = automatic conversion)</td><td><code>1 &lt;&lt; 31</code> = −2147483648, not 2147483648. Switch 31 is the sign switch.</td></tr>
    <tr><td>Negative shifting</td><td><code>-5 &gt;&gt; 1</code> = −3: the sign switch is copied in, and the result rounds <em>down</em> (−2.5 becomes −3). <code>-5 &gt;&gt;&gt; 1</code> = 2147483645: zeros come in, so it turns into a large positive number.</td></tr>
    <tr><td>NaN / Infinity</td><td>Any bit operator turns them into 0.</td></tr>
    <tr><td>1n vs 1</td><td>BigInt and Number can't be mixed in one expression. <code>1n + 1</code> throws a <code>TypeError</code>.</td></tr>
  </tbody>
</table>
<pre><code class="language-js">console.log(1 &lt;&lt; 31); // -2147483648
console.log(-5 &gt;&gt; 1); // -3: sign kept, rounds down
console.log(-5 &gt;&gt;&gt; 1); // 2147483645: zeros shifted in
console.log(Infinity | 0); // 0
try {
  console.log(1n + 1);
} catch (error) {
  console.log(error.name); // TypeError: BigInt and Number don't mix
}
console.log(1n + BigInt(1)); // 2n: convert first</code></pre>

<h3>The "boolean array as bitmask"</h3>
<p>For up to 32 yes/no values, one integer can replace an array of booleans. Each switch is one boolean. It takes far less memory, and you can combine whole sets in one step: <code>a | b</code> is "in either" (union), <code>a &amp; b</code> is "in both" (intersection). It is used in graph algorithms (which nodes are <a href="#/topic/dsa-words#w-visited">visited</a>), game state, and feature flags.</p>
<pre><code class="language-js">// Which of 5 days are you free? As an array, and as one number.
const freeArray = [true, false, true, true, false]; // Mon..Fri
let freeMask = 0;
for (let day = 0; day &lt; freeArray.length; day++) {
  if (freeArray[day]) {
    freeMask = freeMask | (1 &lt;&lt; day); // turn on this day's switch
  }
}
console.log(freeMask); // 13: 01101 (Mon, Wed, Thu)
const friendMask = 0b10110; // friend is free Tue, Wed, Fri
console.log(freeMask &amp; friendMask); // 4: 00100, both free only on Wed</code></pre>

<h3>BigInt for &gt; 32 bits</h3>
<p>Normal numbers are squashed to 32 bits for bit operators. BigInt is the way past that. A BigInt has no size limit, and every bit operator works on it except <code>&gt;&gt;&gt;</code>. You write BigInt values with an <code>n</code> on the end, and both sides of an operator must be BigInts.</p>
<pre><code class="language-js">const bit50 = 1n &lt;&lt; 50n; // 2^50, exact
console.log(bit50); // 1125899906842624n
const noFlags = 0n;
const flag40 = 1n &lt;&lt; 40n; // a flag stored at switch 40
const withFlag = noFlags | flag40;
console.log((withFlag &amp; flag40) !== 0n); // true: switch 40 is on
console.log(withFlag &gt;&gt; 40n); // 1n: &gt;&gt; works on BigInt
console.log(BigInt.asUintN(64, -1n)); // 18446744073709551615n: -1 as 64 unsigned bits
console.log(Number(bit50)); // 1125899906842624: back to a normal number (safe below 2^53)
// All operators work on BigInt: &amp;, |, ^, ~, &lt;&lt;, &gt;&gt; (signed only, no &gt;&gt;&gt;)</code></pre>
<p><code>BigInt.asUintN(64, x)</code> and <code>BigInt.asIntN(64, x)</code> wrap a BigInt to a fixed width, which is handy for copying 64-bit tricks from other languages.</p>

<h3>How to recognise a bit-manipulation question</h3>
<p>Look for these signals in the question:</p>
<table>
  <thead><tr><th>The question says…</th><th>Reach for…</th></tr></thead>
  <tbody>
    <tr><td>"every element appears twice except one"</td><td>XOR everything</td></tr>
    <tr><td>"appears three times except one", "two numbers appear once"</td><td>Count bits by position, or XOR plus "split by one switch"</td></tr>
    <tr><td>"power of two", "number of 1 bits", "Hamming distance" (how many switches differ)</td><td><code>n &amp; (n - 1)</code></td></tr>
    <tr><td>"all subsets", "every combination", and N ≤ 20</td><td>Loop masks from 0 to 2<sup>N</sup> − 1</td></tr>
    <tr><td>"visit all nodes / cover all skills" and N ≤ 20</td><td>Bitmask DP, or <a href="#/topic/dsa-words#w-bfs">BFS</a> (search outward one step at a time) with a mask in the state</td></tr>
    <tr><td>"maximum XOR"</td><td>Greedy from the highest bit, with a set or a bit <a href="#/topic/dsa-words#w-trie">trie</a></td></tr>
    <tr><td>"without using + or −", "without extra memory"</td><td>XOR and AND tricks</td></tr>
    <tr><td>"flags", "permissions", "pack into one integer"</td><td>Masks with <code>|</code>, <code>&amp;</code>, <code>~</code></td></tr>
  </tbody>
</table>
<p><strong>Red flag:</strong> if N can be in the thousands or millions and you're tempted to loop over 2<sup>N</sup> masks, stop. Bitmask enumeration only works for small N.</p>

<div class="callout warn">
  <div class="callout-title">Common misconception</div>
  <p>"Bit tricks are always faster, so use them everywhere." In JavaScript the engine already makes normal arithmetic fast, so swapping <code>x * 2</code> for <code>x &lt;&lt; 1</code> gains almost nothing. Worse, <code>&lt;&lt;</code> silently breaks once the value passes 2<sup>31</sup>. Use bits when they change the <em>algorithm</em> (XOR cancelling, subset masks) or the memory, not as a reflex.</p>
</div>
` },

// ─────────────────────────────────────────────────────────────
{ id: "mechanics", title: "⚙️ Mechanics", collapsible: true, html: `
<p>The core recipes, one at a time, as real code you can run. Each has a short walkthrough and its cost: time (how the steps grow) and extra space (how the memory grows). "32-bit" loops that always run 32 times count as <a href="#/topic/dsa-words#w-o-1">O(1)</a>, because 32 never changes with the input.</p>

<h3>Single Number — find the one without a pair</h3>
<p>Every number appears twice except one. XOR them all: pairs cancel (<code>a ^ a = 0</code>), and the lone number is left (<code>0 ^ x = x</code>). The parcel trace in What &amp; Why shows it step by step.</p>
<pre><code class="language-js">function singleNumber(nums) {
  let result = 0; // 0 is safe to start: x ^ 0 = x
  for (const num of nums) {
    result = result ^ num; // a pair cancels, wherever its two copies are
  }
  return result;
}
console.log(singleNumber([12, 7, 5, 7, 12])); // 5
console.log(singleNumber([-3, 4, 4])); // -3: negatives work too</code></pre>
<p><strong>Cost:</strong> O(n) time (one pass), O(1) extra space (one variable). It beats sorting first, which takes <a href="#/topic/dsa-words#w-o-n-log-n">O(n log n)</a> time, and a <a href="#/topic/dsa-words#w-hash-set">hash set</a>, which needs O(n) memory.</p>

<h3>Single Number II — every element appears 3 times except one</h3>
<p>Now pairs don't cancel, because each number appears three times. Switch to counting, <strong>one switch position at a time</strong>. For switch 0, count how many numbers have it on. Copies of the repeated numbers add 3 each time, so the count left over after dividing by 3 (<code>% 3</code>) is the lone number's switch. Do that for all 32 positions.</p>
<pre><code class="language-js">function singleNumberII(nums) {
  let result = 0;
  for (let bit = 0; bit &lt; 32; bit++) {
    let onCount = 0;
    for (const num of nums) {
      onCount += (num &gt;&gt; bit) &amp; 1; // is switch "bit" on in this number?
    }
    if (onCount % 3 !== 0) {
      result = result | (1 &lt;&lt; bit); // the lone number has this switch on
    }
  }
  return result; // bit 31 lands on the sign switch, so negatives come out right
}
console.log(singleNumberII([2, 2, 3, 2])); // 3
console.log(singleNumberII([0, 1, 0, 1, 0, 1, 99])); // 99
console.log(singleNumberII([-4, -4, -4, 7])); // 7</code></pre>
<p><strong>Cost:</strong> 32 × n steps, so O(n) time; O(1) extra space.</p>
<p>The famous one-pass version keeps two masks. <code>ones</code> holds the switches seen once so far (counting in threes), and <code>twos</code> holds the switches seen twice. On the third sighting a switch is wiped from both.</p>
<pre><code class="language-js">function singleNumberIIFast(nums) {
  let ones = 0; // switches seen 1 time (mod 3)
  let twos = 0; // switches seen 2 times (mod 3)
  for (const num of nums) {
    ones = (ones ^ num) &amp; ~twos; // add num to "ones", unless it is already in "twos"
    twos = (twos ^ num) &amp; ~ones; // add num to "twos", unless it just went into "ones"
  }
  return ones; // the lone number's switches were seen once
}
console.log(singleNumberIIFast([2, 2, 3, 2])); // 3</code></pre>
<div class="diagram"><pre>ones (answer)  twos   read       what happened
00             00     -
10             00     2 (10)     switch 1 seen once
00             10     2 (10)     switch 1 seen twice: moves to twos
01             00     3 (11)     switch 1 third time: wiped. switch 0 once
11             00     2 (10)     switch 1 seen a 4th time = once again

Answer: ones = 11 = 3.</pre></div>
<p>Tracks bits seen 1 mod 3 vs 2 mod 3 times. ("1 mod 3" means "the count leaves 1 after dividing by 3".) It is also O(n) time and O(1) space, with one pass instead of 32. In an interview, the counting version is easier to explain and still optimal.</p>

<h3>Single Number III — two elements appear once; rest twice</h3>
<p>XOR everything and you get <code>a ^ b</code>, the two loners mixed together. Since a and b are different, at least one switch is on in <code>a ^ b</code>: a switch where a and b differ. Pick the lowest one with <code>x &amp; -x</code>. Then split the numbers into two groups by that switch. a and b land in different groups, and each pair lands together in one group. XOR each group separately.</p>
<pre><code class="language-js">function singleNumberIII(nums) {
  let bothMixed = 0;
  for (const num of nums) {
    bothMixed = bothMixed ^ num; // pairs cancel: what's left is a ^ b
  }
  const splitBit = bothMixed &amp; -bothMixed; // lowest switch where a and b differ
  let groupOn = 0;
  let groupOff = 0;
  for (const num of nums) {
    if ((num &amp; splitBit) !== 0) {
      groupOn = groupOn ^ num; // numbers with that switch on
    } else {
      groupOff = groupOff ^ num; // numbers with it off
    }
  }
  return [groupOn, groupOff];
}
console.log(singleNumberIII([1, 2, 1, 3, 2, 5])); // [ 3, 5 ]</code></pre>
<div class="diagram"><pre>nums = [1, 2, 1, 3, 2, 5]
XOR of all = 3 ^ 5 = 011 ^ 101 = 110 (6)
splitBit   = 110 &amp; -110 = 010     (switch 1: on in 3, off in 5)

answer   group                  members
3        switch 1 on   (x1x)    2, 3, 2     -&gt; 2 ^ 3 ^ 2 = 3
5        switch 1 off  (x0x)    1, 1, 5     -&gt; 1 ^ 1 ^ 5 = 5</pre></div>
<p><strong>Cost:</strong> two passes, O(n) time; O(1) extra space.</p>

<h3>Counting Bits (LeetCode 338)</h3>
<p>Return the popcount (number of on-switches) of every number from 0 to n. Reuse earlier answers. <code>i &gt;&gt; 1</code> is i with its lowest switch dropped, and it is smaller than i, so its count is already known. Add back the dropped switch, <code>i &amp; 1</code>. This is <a href="#/topic/dsa-words#w-dp">DP</a>: build each answer from a smaller one you already stored.</p>
<pre><code class="language-js">// For each i in 0..n, return number of 1 bits
function countBits(n) {
  const bitCounts = new Array(n + 1).fill(0); // bitCounts[0] = 0
  for (let i = 1; i &lt;= n; i++) {
    const withoutLowest = bitCounts[i &gt;&gt; 1]; // i without its lowest switch
    bitCounts[i] = withoutLowest + (i &amp; 1); // add the lowest switch back
  }
  return bitCounts;
}
console.log(countBits(5)); // [ 0, 1, 1, 2, 1, 2 ]</code></pre>
<div class="diagram"><pre>count   i   binary   i &gt;&gt; 1   i &amp; 1   working
0       0   000      -        -       start
1       1   001      0        1       count[0] + 1
1       2   010      1        0       count[1] + 0
2       3   011      1        1       count[1] + 1
1       4   100      2        0       count[2] + 0
2       5   101      2        1       count[2] + 1</pre></div>
<p>Another rule works too: <code>count[i] = count[i &amp; (i - 1)] + 1</code>. <code>i &amp; (i - 1)</code> is i with its lowest on-switch removed, so it has one fewer.</p>
<p><strong>Cost:</strong> O(n) time, one step per number; O(n) space for the answer array (nothing extra beyond the output).</p>

<h3>Power of Two</h3>
<p>A power of two has exactly one on-switch. <code>n &amp; (n - 1)</code> removes the lowest one, so the result is 0 only if there was just one. Guard with <code>n &gt; 0</code>, because 0 also gives 0 and negatives are never powers of two.</p>
<pre><code class="language-js">function isPowerOfTwo(n) {
  return n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0; // brackets matter: === binds before &amp;
}
console.log(isPowerOfTwo(16)); // true: 10000
console.log(isPowerOfTwo(12)); // false: 1100 has two switches on
console.log(isPowerOfTwo(0)); // false: the n &gt; 0 guard
console.log(isPowerOfTwo(-2147483648)); // false: only the sign switch is on</code></pre>
<p><strong>Cost:</strong> O(1) time and space. It is correct for whole numbers below 2<sup>32</sup>, because squashing to 32 bits keeps all their switches. Above that, the higher switches are thrown away: <code>isPowerOfTwo(2 ** 32 + 2 ** 33)</code> wrongly says true. Use BigInt for big inputs.</p>

<h3>Power of Four</h3>
<p>Powers of four (1, 4, 16, 64, …) are powers of two whose one switch sits at an <em>even</em> position: 0, 2, 4, … <code>0x55555555</code> is the mask with every even switch on (<code>0101 0101 …</code> in binary: hex digit 5 is <code>0101</code>). So: power of two, and its switch is inside that mask.</p>
<pre><code class="language-js">function isPowerOfFour(n) {
  const evenSwitches = 0x55555555; // 0101...0101: switches 0, 2, 4, ... 30
  const isPowerOfTwo = n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0;
  return isPowerOfTwo &amp;&amp; (n &amp; evenSwitches) !== 0; // the one switch is at an even spot
}
console.log(isPowerOfFour(16)); // true: 10000, switch 4
console.log(isPowerOfFour(8)); // false: 1000, switch 3 is odd
console.log(isPowerOfFour(1)); // true: 4^0, switch 0</code></pre>
<p><strong>Cost:</strong> O(1) time and space.</p>

<h3>Reverse Bits</h3>
<p>Mirror all 32 switches: switch 0 goes to 31, switch 1 to 30, and so on. Read n's lowest switch, push it onto the right end of the result, and slide n right. After 32 rounds, the first switch read has been pushed all the way to the top.</p>
<pre><code class="language-js">function reverseBits(n) {
  let result = 0;
  for (let i = 0; i &lt; 32; i++) {
    const lowest = n &amp; 1; // read n's lowest switch
    result = (result &lt;&lt; 1) | lowest; // make room on the right, drop it in
    n = n &gt;&gt;&gt; 1; // move on to n's next switch
  }
  return result &gt;&gt;&gt; 0; // read as unsigned, so switch 31 isn't shown as a minus sign
}
console.log(reverseBits(43261596)); // 964176192
console.log(reverseBits(1)); // 2147483648: switch 0 moved to switch 31</code></pre>
<div class="diagram"><pre>toy version with 4 switches, n = 1011 (11):
result   n      lowest   working
0000     1011   -        start
0001     0101   1        (0000 &lt;&lt; 1) | 1
0011     0010   1        (0001 &lt;&lt; 1) | 1
0110     0001   0        (0011 &lt;&lt; 1) | 0
1101     0000   1        (0110 &lt;&lt; 1) | 1     1011 mirrored = 1101</pre></div>
<p><strong>Cost:</strong> always 32 rounds: O(1) time and space.</p>

<h3>Number of 1 Bits (Hamming Weight)</h3>
<p>"Hamming weight" is another name for popcount. Brian Kernighan's loop: clear the lowest on-switch until nothing is left, counting the rounds.</p>
<pre><code class="language-js">function hammingWeight(n) {
  let count = 0;
  while (n !== 0) {
    n = n &amp; (n - 1); // turn off the lowest on-switch
    count++;
  }
  return count;
}
console.log(hammingWeight(11)); // 3: 1011
console.log(hammingWeight(4294967293)); // 31: an unsigned 32-bit input works too</code></pre>
<p>The second call passes a number above 2<sup>31</sup>. The first <code>&amp;</code> squashes it to 32-bit signed (−3), which has the same 32 switches, so the count is still right. The loop always ends: each round removes one switch, and there are at most 32.</p>
<p><strong>Cost:</strong> O(number of set bits) time, at most 32, so O(1); O(1) space.</p>

<h3>Sum of Two Integers without + or -</h3>
<p>Think about adding by hand in binary. In each column, the sum digit is 1 when exactly one of the two bits is 1: that is XOR. A carry happens when both bits are 1: that is AND, and the carry moves one column left: <code>&lt;&lt; 1</code>. Add the carries in the same way, and repeat until there are none.</p>
<pre><code class="language-js">function getSum(a, b) {
  while (b !== 0) {
    const carry = (a &amp; b) &lt;&lt; 1; // columns where both are 1 carry into the next column
    a = a ^ b; // add without carrying
    b = carry; // the carries still need adding
  }
  return a;
}
console.log(getSum(5, 3)); // 8
console.log(getSum(-5, -7)); // -12: works for negatives too
console.log(getSum(2147483647, 1)); // -2147483648: wraps, like 32-bit hardware
// XOR adds without carry; AND finds carry; shift carry left, repeat.</code></pre>
<div class="diagram"><pre>answer a    b (carries)   carry = (a &amp; b) &lt;&lt; 1     working
0101 (5)    0011 (3)      (0001) &lt;&lt; 1 = 0010       start
0110        0010          (0010) &lt;&lt; 1 = 0100       a = 0101 ^ 0011
0100        0100          (0100) &lt;&lt; 1 = 1000       a = 0110 ^ 0010
0000        1000          (0000) &lt;&lt; 1 = 0000       a = 0100 ^ 0100
1000 (8)    0000          -                        a = 0000 ^ 1000; b = 0

5 + 3 = 8 with no + sign.</pre></div>
<p>Why it ends for negative numbers: the carry moves one column left each round. In JS's 32-switch panel, a carry pushed past switch 31 falls off, so after at most 32 rounds <code>b</code> is 0.</p>
<p><strong>Cost:</strong> at most 32 rounds: O(1) time and space.</p>

<h3>Missing Number (XOR trick)</h3>
<p>The array holds every number from 0 to n except one. XOR all the numbers 0 to n together with every array element. Each number that is present appears twice and cancels; the missing one appears once and remains. The loop gets "0 to n − 1" from the indexes and starts with n.</p>
<pre><code class="language-js">// nums contains 0..n with one missing
function missingNumber(nums) {
  let leftover = nums.length; // n itself (the indexes below only go up to n - 1)
  for (let i = 0; i &lt; nums.length; i++) {
    leftover = leftover ^ i; // every number that should be there
    leftover = leftover ^ nums[i]; // every number that is there
  }
  return leftover;
}
console.log(missingNumber([3, 0, 1])); // 2
// XOR all 0..n with all elements; pairs cancel; missing remains.</code></pre>
<div class="diagram"><pre>leftover (answer)   i    nums[i]   working
3                   -    -         start with n = 3
0                   0    3         3 ^ 0 ^ 3
1                   1    0         0 ^ 1 ^ 0
2                   2    1         1 ^ 2 ^ 1      -&gt; 2 is missing</pre></div>
<p><strong>Cost:</strong> O(n) time, O(1) space. (Adding 0..n and subtracting the sum of the array also works, but in other languages the sum can overflow.)</p>

<h3>Generate all subsets via bitmask</h3>
<p>The pizza-toppings loop from the Mental Model, as a function: every mask from 0 to 2<sup>n</sup> − 1 is one <a href="#/topic/dsa-words#w-subset">subset</a>.</p>
<pre><code class="language-js">function subsets(nums) {
  const itemCount = nums.length;
  const maskCount = 1 &lt;&lt; itemCount; // 2^n subsets; keep n at 30 or less
  const result = [];
  for (let mask = 0; mask &lt; maskCount; mask++) {
    const subset = [];
    for (let i = 0; i &lt; itemCount; i++) {
      if ((mask &amp; (1 &lt;&lt; i)) !== 0) {
        subset.push(nums[i]); // switch i on: item i is in
      }
    }
    result.push(subset);
  }
  return result;
}
console.log(subsets([1, 2, 3]).length); // 8
console.log(subsets([1, 2])); // [ [], [ 1 ], [ 2 ], [ 1, 2 ] ]
// O(N · 2^N) time and space.</code></pre>
<p><strong>Cost:</strong> 2<sup>N</sup> masks × N checks: O(N · 2<sup>N</sup>) time. The output holds 2<sup>N</sup> subsets of up to N items, so O(N · 2<sup>N</sup>) space too.</p>

<h3>Bitmask DP — Traveling Salesman Problem</h3>
<p><strong>The problem:</strong> a delivery driver starts at city 0, must visit every city once, and return to city 0. Find the shortest total trip. <code>dist[i][j]</code> is the distance from city i to city j.</p>
<p>Trying every order is n! (n factorial: n × (n − 1) × … × 1) routes. Bitmask <a href="#/topic/dsa-words#w-dp">DP</a> is much faster. The <a href="#/topic/dsa-words#w-state">state</a> is a pair: <strong>which cities are visited</strong> (a mask) and <strong>where you are now</strong>. <code>best[mask][city]</code> is the shortest way to start at 0, visit exactly the cities in mask, and stand at city. From each state, try every unvisited next city.</p>
<pre><code class="language-js">function tsp(dist) {
  const cityCount = dist.length;
  if (cityCount === 1) {
    return 0; // one city: you are already home
  }
  const allVisited = (1 &lt;&lt; cityCount) - 1; // every switch on
  const best = []; // best[mask][city] = shortest route so far
  for (let mask = 0; mask &lt;= allVisited; mask++) {
    best.push(new Array(cityCount).fill(Infinity)); // Infinity = not reached yet
  }
  best[1][0] = 0; // visited only city 0, currently at city 0

  for (let mask = 1; mask &lt;= allVisited; mask++) {
    for (let here = 0; here &lt; cityCount; here++) {
      if ((mask &amp; (1 &lt;&lt; here)) === 0) continue; // "here" must be in the visited set
      const soFar = best[mask][here];
      if (soFar === Infinity) continue; // this state can't happen
      for (let next = 0; next &lt; cityCount; next++) {
        if ((mask &amp; (1 &lt;&lt; next)) !== 0) continue; // already visited
        const nextMask = mask | (1 &lt;&lt; next); // add "next" to the visited set
        const candidate = soFar + dist[here][next];
        if (candidate &lt; best[nextMask][next]) {
          best[nextMask][next] = candidate; // found a shorter way to this state
        }
      }
    }
  }

  let shortest = Infinity;
  for (let last = 1; last &lt; cityCount; last++) {
    const tripHome = best[allVisited][last] + dist[last][0]; // close the loop
    shortest = Math.min(shortest, tripHome);
  }
  return shortest;
}
const distances = [
  [0, 10, 15, 20],
  [10, 0, 35, 25],
  [15, 35, 0, 30],
  [20, 25, 30, 0],
];
console.log(tsp(distances)); // 80: 0 -&gt; 1 -&gt; 3 -&gt; 2 -&gt; 0
console.log(tsp([[0]])); // 0</code></pre>
<p>Masks only grow (adding a city turns a switch on, so the number gets bigger). So when the loop reaches a mask, every smaller state that leads to it is already final.</p>
<p><strong>Cost:</strong> 2<sup>n</sup> masks × n current cities × n next cities: O(2<sup>n</sup> · n²) time. The table is 2<sup>n</sup> × n: O(2<sup>n</sup> · n) space. For n = 16 that is about 16 million steps, while 15! routes is over a trillion.</p>

<h3>Maximum XOR of two numbers in array</h3>
<p>Find the largest <code>a ^ b</code> over all pairs. Checking every pair is O(n²). The fast way is <strong><a href="#/topic/dsa-words#w-greedy">greedy</a></strong> (take the best choice at each step and never go back), from the highest switch down. A high switch is worth more than all lower switches together, so first ask: "can the answer have switch 30 on?" Keep it if yes. Then try switch 29, and so on.</p>
<p>How to test "can some pair reach this candidate?" Keep only the top switches of each number (its <strong>prefix</strong>) in a <a href="#/topic/dsa-words#w-hash-set">Set</a>. Some pair reaches the candidate if two prefixes XOR to it. Using the XOR rule <code>a ^ b = c → a ^ c = b</code>: for each prefix p, check whether <code>p ^ candidate</code> is also in the Set.</p>
<pre><code class="language-js">function findMaximumXOR(nums) {
  let best = 0;
  let topSwitches = 0; // mask of the switches looked at so far
  for (let bit = 30; bit &gt;= 0; bit--) { // inputs are 0..2^31 - 1, so switch 31 is always 0
    topSwitches = topSwitches | (1 &lt;&lt; bit);
    const prefixes = new Set();
    for (const num of nums) {
      prefixes.add(num &amp; topSwitches); // keep only the top switches
    }
    const candidate = best | (1 &lt;&lt; bit); // try to turn this switch on too
    for (const prefix of prefixes) {
      if (prefixes.has(prefix ^ candidate)) {
        best = candidate; // two prefixes XOR to the candidate: keep the switch
        break;
      }
    }
  }
  return best;
}
console.log(findMaximumXOR([3, 10, 5, 25, 2, 8])); // 28: 5 ^ 25
// Greedy: try to set each bit from MSB; if some pair achieves it, keep.</code></pre>
<div class="diagram"><pre>nums: 3=00011 10=01010 5=00101 25=11001 2=00010 8=01000
(switches 30..5 are all 0 here, so best stays 0 until switch 4)

best    switch  candidate  prefixes          pair found?
10000   4       10000      {0, 16}           0 ^ 16: yes
11000   3       11000      {0, 8, 24}        0 ^ 24: yes
11100   2       11100      {0, 4, 8, 24}     4 ^ 24: yes
11100   1       11110      {2, 4, 8, 10, 24} none
11100   0       11101      all 6 numbers     none

Answer: 11100 = 28 (5 ^ 25 = 00101 ^ 11001).</pre></div>
<p><strong>Cost:</strong> 31 rounds, each building a Set of n prefixes: O(31 · n) = O(n) time, very fast. O(n) extra space for the Set. A bit <a href="#/topic/dsa-words#w-trie">trie</a> gives the same O(31 · n) (see Example 3).</p>

<h3>Bit-pack RGB565 color</h3>
<p>A colour normally needs 3 numbers from 0 to 255 (8 bits each, 24 bits). Small screens often store it in <strong>16 bits</strong> instead: 5 bits of red, 6 of green (eyes are most sensitive to green), 5 of blue. To pack, drop each channel's lowest bits with <code>&gt;&gt;</code>, then slide each into its own slot with <code>&lt;&lt;</code> and join with <code>|</code>. To unpack, slide back and keep the slot with a mask.</p>
<div class="diagram"><pre>16 switches:   R R R R R  G G G G G G  B B B B B
positions:     15 ... 11  10  ...   5  4 ... 0

0x1F = 11111 (5 ones: one red or blue slot)
0x3F = 111111 (6 ones: the green slot)</pre></div>
<pre><code class="language-js">// 5 bits R, 6 bits G, 5 bits B
function rgb565(red, green, blue) {
  const red5 = red &gt;&gt; 3; // 8 bits -&gt; 5 bits (drop the lowest 3)
  const green6 = green &gt;&gt; 2; // 8 bits -&gt; 6 bits
  const blue5 = blue &gt;&gt; 3; // 8 bits -&gt; 5 bits
  return (red5 &lt;&lt; 11) | (green6 &lt;&lt; 5) | blue5; // slide each into its slot
}

function rgb565ToRgb(packed) {
  const red5 = (packed &gt;&gt; 11) &amp; 0x1F; // slide red down, keep 5 switches
  const green6 = (packed &gt;&gt; 5) &amp; 0x3F; // keep 6 switches
  const blue5 = packed &amp; 0x1F; // already at the bottom
  return { red: red5 &lt;&lt; 3, green: green6 &lt;&lt; 2, blue: blue5 &lt;&lt; 3 }; // scale back up
}

const packed = rgb565(255, 128, 64);
console.log(packed); // 64520
console.log(rgb565ToRgb(packed)); // { red: 248, green: 128, blue: 64 }</code></pre>
<p>Red came back as 248, not 255: the 3 dropped bits are gone for good. Packing like this trades a little colour accuracy for a third less memory. <strong>Cost:</strong> O(1) time and space.</p>

<h3>Permission flags via bitmask</h3>
<p>Give each permission its own switch. A user's permissions are one number. Checking, adding, removing and flipping a permission are each one operator.</p>
<pre><code class="language-js">const READ = 1 &lt;&lt; 0; // 1    = 0001
const WRITE = 1 &lt;&lt; 1; // 2   = 0010
const EXECUTE = 1 &lt;&lt; 2; // 4 = 0100
const ADMIN = 1 &lt;&lt; 3; // 8   = 1000

let perms = READ | WRITE; // 0011: can read and write

// Check
const canRead = (perms &amp; READ) !== 0;
console.log(canRead); // true

// Add
perms = perms | ADMIN; // 1011
console.log(perms); // 11

// Remove
perms = perms &amp; ~WRITE; // ~WRITE is "every switch except WRITE": 1001
console.log(perms); // 9

// Toggle
perms = perms ^ EXECUTE; // EXECUTE was off, now on: 1101
console.log(perms); // 13</code></pre>
<p><strong>Cost:</strong> O(1) per operation; one number holds up to 31 flags safely (32 if you also handle the sign switch).</p>

<h3>Bit-twiddle Hamming Distance</h3>
<p>The <strong>Hamming distance</strong> of two numbers is how many switch positions differ. XOR turns on exactly the positions that differ, so count the on-switches of <code>x ^ y</code> with Kernighan's loop. ("Bit-twiddling" is slang for small bit tricks like this.)</p>
<pre><code class="language-js">function hammingDistance(x, y) {
  let differences = x ^ y; // on exactly where x and y differ
  let count = 0;
  while (differences !== 0) {
    differences = differences &amp; (differences - 1); // clear the lowest on-switch
    count++;
  }
  return count;
}
console.log(hammingDistance(1, 4)); // 2: 001 vs 100 differ in 2 places</code></pre>
<p><strong>Cost:</strong> O(1) time (at most 32 rounds) and space.</p>

<h3>Iterate all submasks of a mask</h3>
<p>The submask loop from the Mental Model, wrapped in a function that calls <code>visit</code> for each submask.</p>
<pre><code class="language-js">function eachSubmask(mask, visit) {
  let sub = mask;
  while (sub &gt; 0) {
    visit(sub);
    sub = (sub - 1) &amp; mask; // next smaller submask
  }
  visit(0); // the empty submask
}

const found = [];
eachSubmask(5, (sub) =&gt; found.push(sub)); // 5 = 101
console.log(found); // [ 5, 4, 1, 0 ]

// Count every (mask, submask) pair for all masks of 3 switches
let pairCount = 0;
for (let mask = 0; mask &lt; 8; mask++) {
  eachSubmask(mask, () =&gt; pairCount++);
}
console.log(pairCount); // 27: that is 3^3
// Total: 3^N over all masks of N bits — useful in subset DP</code></pre>
<p><strong>Cost:</strong> one step per submask. Over <em>all</em> masks of N switches, the total is 3<sup>N</sup>, not 4<sup>N</sup>. Why: each switch is in one of 3 situations: off in the mask, on in the mask but off in the submask, or on in both. That is why "loop over every mask, then every submask" is O(3<sup>N</sup>).</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "examples", title: "🧪 Examples", collapsible: true, html: `
<p>Twelve classic problems. Each one goes: the problem in plain words → the idea → a short trace → code you can run → the cost in words.</p>

<h3 id="ex-1">Example 1: Single Number (LeetCode 136)</h3>
<p><strong>Problem:</strong> every number in the list appears twice, except one. Find it, using O(1) extra memory.</p>
<p><strong>Idea:</strong> XOR all elements; pairs cancel. <code>x ^ x = 0</code> and <code>x ^ 0 = x</code>, and order doesn't matter.</p>
<div class="diagram"><pre>nums = [4, 1, 2, 1, 2]
answer (bits)  answer  read
000            0       -
100            4       4
101            5       1
111            7       2
110            6       1     the 1s cancel
100            4       2     the 2s cancel  -&gt; 4</pre></div>
<pre><code class="language-js">function singleNumber(nums) {
  let result = 0;
  for (const num of nums) {
    result = result ^ num; // pairs cancel each other out
  }
  return result;
}
console.log(singleNumber([4, 1, 2, 1, 2])); // 4</code></pre>
<p><strong>Cost:</strong> one pass, O(n) time; one variable, O(1) extra space.</p>

<h3 id="ex-2">Example 2: Counting Bits (LeetCode 338)</h3>
<p><strong>Problem:</strong> for every number i from 0 to n, return how many of its switches are on.</p>
<p><strong>Idea:</strong> DP: <code>count[i] = count[i &gt;&gt; 1] + (i &amp; 1)</code>. <code>i &gt;&gt; 1</code> is i without its lowest switch, a smaller number whose count is already stored. Add 1 back if the dropped switch was on.</p>
<div class="diagram"><pre>count   i   binary   = count[i &gt;&gt; 1] + (i &amp; 1)
0       0   0        start
1       1   1        count[0] + 1
1       2   10       count[1] + 0
2       3   11       count[1] + 1</pre></div>
<pre><code class="language-js">function countBits(n) {
  const bitCounts = new Array(n + 1).fill(0);
  for (let i = 1; i &lt;= n; i++) {
    const withoutLowest = bitCounts[i &gt;&gt; 1]; // already worked out: i &gt;&gt; 1 is smaller
    bitCounts[i] = withoutLowest + (i &amp; 1); // add the dropped switch back
  }
  return bitCounts;
}
console.log(countBits(3)); // [ 0, 1, 1, 2 ]</code></pre>
<p><strong>Cost:</strong> O(n) time; the answer array is the only memory, O(n).</p>

<h3 id="ex-3">Example 3: Maximum XOR Pair</h3>
<p><strong>Problem:</strong> pick two numbers from the list so that their XOR is as big as possible. Return that XOR.</p>
<p><strong>Idea:</strong> Build bit trie or use prefix-set greedy from MSB. Both O(32N). The prefix-set version is in Mechanics. Here is the <strong>bit <a href="#/topic/dsa-words#w-trie">trie</a></strong>: a tree where each number is stored as a path of its switches, from the highest down. Each step goes to child 0 or child 1. To get the biggest XOR with a number, walk the trie and at every level try to take the <em>opposite</em> switch, because a 1 high up beats everything below it.</p>
<div class="diagram"><pre>nums: 3=00011 10=01010 5=00101 25=11001 2=00010 8=01000 (5 switches shown)
Best partner for 5 (00101): want the opposite switch at every level.

xor so far  switch  5 has  want  in the trie on this path?
1           4       0      1     yes (only 25 starts with 1)
11          3       0      1     yes (25 = 11...)
111         2       1      0     yes (25 = 110..)
1110        1       0      1     no, take 0
11100       0       1      0     no, take 1          -&gt; partner 25

Answer: 11100 = 28. Doing this for every number and keeping the best
also gives 28.</pre></div>
<pre><code class="language-js">function findMaximumXORTrie(nums) {
  const root = { children: [null, null] }; // children[0], children[1]
  for (const num of nums) {
    let node = root;
    for (let bit = 30; bit &gt;= 0; bit--) { // inputs are 0..2^31 - 1
      const switchValue = (num &gt;&gt; bit) &amp; 1;
      if (node.children[switchValue] === null) {
        node.children[switchValue] = { children: [null, null] }; // new branch
      }
      node = node.children[switchValue];
    }
  }
  let best = 0;
  for (const num of nums) {
    let node = root;
    let xorSoFar = 0;
    for (let bit = 30; bit &gt;= 0; bit--) {
      const mySwitch = (num &gt;&gt; bit) &amp; 1;
      const wanted = 1 - mySwitch; // the opposite switch gives a 1 in the XOR
      if (node.children[wanted] !== null) {
        xorSoFar = xorSoFar | (1 &lt;&lt; bit); // got the 1 at this position
        node = node.children[wanted];
      } else {
        node = node.children[mySwitch]; // no choice: follow the same switch
      }
    }
    best = Math.max(best, xorSoFar);
  }
  return best;
}
console.log(findMaximumXORTrie([3, 10, 5, 25, 2, 8])); // 28</code></pre>
<p><strong>Cost:</strong> each number is inserted and then searched along 31 levels: O(31 · n) = O(n) time. The trie can hold up to 31 nodes per number: O(31 · n) = O(n) space, which in practice is more memory than the Set version.</p>

<h3 id="ex-4">Example 4: Subset enumeration</h3>
<p><strong>Problem:</strong> list every subset of <code>[1, 2, 3]</code>.</p>
<p><strong>Idea:</strong> count masks from 0 to 2<sup>3</sup> − 1 = 7. Switch i of the mask says whether <code>nums[i]</code> is in.</p>
<pre><code class="language-js">// Enumerate all subsets of [1, 2, 3]
const nums = [1, 2, 3];
const maskCount = 1 &lt;&lt; nums.length; // 8
for (let mask = 0; mask &lt; maskCount; mask++) {
  const subset = [];
  for (let i = 0; i &lt; nums.length; i++) {
    if ((mask &amp; (1 &lt;&lt; i)) !== 0) {
      subset.push(nums[i]); // switch i is on
    }
  }
  console.log(subset);
}
// []
// [1]
// [2]
// [1, 2]
// [3]
// [1, 3]
// [2, 3]
// [1, 2, 3]</code></pre>
<div class="diagram"><pre>subset       mask  bits      subset       mask  bits
[]           0     000       [3]          4     100
[1]          1     001       [1, 3]       5     101
[2]          2     010       [2, 3]       6     110
[1, 2]       3     011       [1, 2, 3]    7     111</pre></div>
<p><strong>Cost:</strong> O(n · 2<sup>n</sup>) time; each printed subset holds up to n items.</p>

<h3 id="ex-5">Example 5: Word abbreviation matching (bitmask)</h3>
<p><strong>Problem:</strong> an abbreviation replaces runs of letters with how many letters were skipped. "internationalization" has 20 letters, so it becomes "i18n": i, then 18 skipped letters, then n. Two classic questions:</p>
<ol>
  <li><strong>List every abbreviation of a word</strong> (Generalized Abbreviation). This is where the bitmask comes in.</li>
  <li><strong>Does an abbreviation match a word?</strong> (Valid Word Abbreviation). A plain two-pointer walk.</li>
</ol>
<p><strong>Idea for part 1:</strong> each letter is either kept or skipped: one switch per letter. Encode each pattern as a bitmask of "kept" letters (switch i on = keep letter i). A word of n letters has 2<sup>n</sup> masks, so 2<sup>n</sup> abbreviations. Turn each mask into text by counting runs of skipped letters.</p>
<div class="diagram"><pre>word = "word"   (letter 0 = w is switch 0)
abbreviation  mask   switches (d r o w)
4             0      0 0 0 0      all skipped
w3            1      0 0 0 1      keep w
w2d           9      1 0 0 1      keep w and d
word          15     1 1 1 1      keep everything
... 16 masks in total, 16 abbreviations</pre></div>
<pre><code class="language-js">function abbreviationFromMask(word, mask) {
  let text = "";
  let skipped = 0; // letters skipped since the last kept letter
  for (let i = 0; i &lt; word.length; i++) {
    if ((mask &amp; (1 &lt;&lt; i)) !== 0) {
      if (skipped &gt; 0) {
        text += skipped; // write the run of skipped letters as a number
        skipped = 0;
      }
      text += word[i]; // keep this letter
    } else {
      skipped++;
    }
  }
  if (skipped &gt; 0) {
    text += skipped; // a run at the very end
  }
  return text;
}

function allAbbreviations(word) {
  const result = [];
  const maskCount = 1 &lt;&lt; word.length; // 2^n ways to keep or skip
  for (let mask = 0; mask &lt; maskCount; mask++) {
    result.push(abbreviationFromMask(word, mask));
  }
  return result;
}

console.log(abbreviationFromMask("word", 9)); // w2d
console.log(allAbbreviations("word").length); // 16
console.log(allAbbreviations("ab")); // [ '2', 'a1', '1b', 'ab' ]</code></pre>
<p><strong>Idea for part 2:</strong> walk the word and the abbreviation together. Letters must match. A number means "jump ahead that many letters". A number can't start with 0.</p>
<pre><code class="language-js">function isMatch(word, abbr) {
  let wordIndex = 0;
  let abbrIndex = 0;
  while (abbrIndex &lt; abbr.length) {
    const char = abbr[abbrIndex];
    if (char &gt;= "0" &amp;&amp; char &lt;= "9") {
      if (char === "0") {
        return false; // "i018n" is not allowed: no leading zero
      }
      let jump = 0;
      while (abbrIndex &lt; abbr.length &amp;&amp; abbr[abbrIndex] &gt;= "0" &amp;&amp; abbr[abbrIndex] &lt;= "9") {
        jump = jump * 10 + Number(abbr[abbrIndex]); // read the whole number
        abbrIndex++;
      }
      wordIndex += jump; // skip that many letters
    } else {
      if (wordIndex &gt;= word.length || word[wordIndex] !== char) {
        return false; // letters must line up exactly
      }
      wordIndex++;
      abbrIndex++;
    }
  }
  return wordIndex === word.length; // both must end together
}
console.log(isMatch("internationalization", "i18n")); // true
console.log(isMatch("internationalization", "i12n")); // false: 12 skips too few
console.log(isMatch("word", "w2d")); // true</code></pre>
<p><strong>Cost:</strong> listing is O(n · 2<sup>n</sup>) time and the output holds 2<sup>n</sup> strings. Matching is O(length of word + length of abbreviation) time and O(1) space.</p>

<h3 id="ex-6">Example 6: Bitmask DP — Smallest sufficient team</h3>
<p><strong>Problem:</strong> a project needs a list of skills (at most 16). Each person has some skills. Pick the smallest team that covers every needed skill.</p>
<p><strong>Idea:</strong> give each needed skill a switch. Each person becomes a mask of the skills they bring. The DP state is "which skills are covered so far" (a mask), and <code>bestTeam[mask]</code> is the smallest team found that covers exactly that mask. For each person, try adding them to every team found so far: the new coverage is <code>mask | personMask</code>.</p>
<div class="diagram"><pre>skills: java = switch 0, nodejs = switch 1, reactjs = switch 2  (target 111)
people: 0 = java (001), 1 = nodejs (010), 2 = nodejs + reactjs (110)

new best team      covered  from              person added
[]                 000      start             -
[0]                001      000 | 001         0
[1]                010      000 | 010         1
[0, 1]             011      001 | 010         1
[2]                110      000 | 110         2
[0, 2]             111      001 | 110         2      target reached
([0, 1, 2] also covers 111, but it is longer, so it is not kept.)

Answer: [0, 2].</pre></div>
<pre><code class="language-js">// Given required skills + people with skill sets, find min team
function smallestSufficientTeam(reqSkills, people) {
  const skillIndex = new Map(); // skill name -&gt; its switch number
  for (let i = 0; i &lt; reqSkills.length; i++) {
    skillIndex.set(reqSkills[i], i);
  }
  const target = (1 &lt;&lt; reqSkills.length) - 1; // every skill switch on

  const personMasks = [];
  for (const skills of people) {
    let mask = 0;
    for (const skill of skills) {
      if (skillIndex.has(skill)) {
        const position = skillIndex.get(skill);
        mask = mask | (1 &lt;&lt; position); // this person brings this skill
      }
    }
    personMasks.push(mask);
  }

  const bestTeam = new Array(target + 1).fill(null); // null = not reachable yet
  bestTeam[0] = []; // covering nothing needs nobody

  for (let person = 0; person &lt; people.length; person++) {
    const personMask = personMasks[person];
    for (let mask = 0; mask &lt;= target; mask++) {
      const team = bestTeam[mask];
      if (team === null) continue; // no team covers this mask yet
      const newMask = mask | personMask; // coverage after adding this person
      const current = bestTeam[newMask];
      if (current === null || current.length &gt; team.length + 1) {
        bestTeam[newMask] = [...team, person]; // smaller team for newMask
      }
    }
  }
  return bestTeam[target];
}
console.log(smallestSufficientTeam(
  ["java", "nodejs", "reactjs"],
  [["java"], ["nodejs"], ["nodejs", "reactjs"]]
)); // [ 0, 2 ]</code></pre>
<p>Updating the table while the loop for the same person is still running is safe. If a team already contains this person, adding them again changes nothing (<code>mask | personMask</code> equals mask), and the "shorter" check rejects it.</p>
<p><strong>Cost:</strong> people × 2<sup>skills</sup> states, and each update copies a team of up to "people" names: O(people² · 2<sup>skills</sup>) time in the worst case. The table stores up to 2<sup>skills</sup> teams: O(people · 2<sup>skills</sup>) space. With 16 skills that is 65,536 masks.</p>

<h3 id="ex-7">Example 7: Find unique twice in O(1) space</h3>
<p><strong>Problem:</strong> every number appears twice, except <strong>two</strong> numbers that appear once. Find both, with O(1) extra memory. This is Single Number III.</p>
<p><strong>Idea:</strong> XOR + bit-isolation trick. XOR everything to get <code>a ^ b</code>. Keep its lowest on-switch with <code>x &amp; -x</code>: a and b differ there. Split all numbers by that switch and XOR each group.</p>
<div class="diagram"><pre>nums = [4, 1, 4, 6]
XOR of all: 1 ^ 6 = 001 ^ 110 = 111;  lowest on-switch: 001

answer  group           members
1       switch 0 on     1          -&gt; 1
6       switch 0 off    4, 4, 6    -&gt; 4 ^ 4 ^ 6 = 6</pre></div>
<pre><code class="language-js">function singleNumberIII(nums) {
  let bothMixed = 0;
  for (const num of nums) {
    bothMixed = bothMixed ^ num; // what's left is a ^ b
  }
  const splitBit = bothMixed &amp; -bothMixed; // a switch where a and b differ
  let groupOn = 0;
  let groupOff = 0;
  for (const num of nums) {
    if ((num &amp; splitBit) !== 0) {
      groupOn = groupOn ^ num;
    } else {
      groupOff = groupOff ^ num;
    }
  }
  return [groupOn, groupOff];
}
console.log(singleNumberIII([4, 1, 4, 6])); // [ 1, 6 ]</code></pre>
<p><strong>Cost:</strong> two passes, O(n) time; O(1) extra space.</p>

<h3 id="ex-8">Example 8: Encode short strings as integers</h3>
<p><strong>Problem:</strong> store short lowercase words (up to 5 letters) as single numbers, for example as compact keys, and decode them back.</p>
<p><strong>Idea A (base 27):</strong> treat the word like a number in base 27. Letters a–z get digits 1–26; digit 0 is never used by a letter, so a word never starts with a "silent" 0 and decoding knows where to stop. 27<sup>5</sup> = 14,348,907, which fits in 24 bits.</p>
<p><strong>Idea B (5 bits per letter):</strong> 5 switches can hold 32 values, enough for 1–26. Slide the number left 5 places and drop the next letter in with <code>|</code>. 5 letters × 5 bits = 25 bits. Decoding reads 5 switches at a time with <code>&amp; 31</code> (<code>31</code> is <code>11111</code>).</p>
<div class="diagram"><pre>word = "cab"   letters: c = 3, b = 2, a = 1

base 27:   ((3) * 27 + 1) * 27 + 2 = 2216
5 bits:    00011 00001 00010   = 000110000100010 = 3106
           c     a     b</pre></div>
<pre><code class="language-js">// A: base 27 (0 is reserved, so letters are 1..26)
function encode(word) {
  let code = 0;
  for (const char of word) {
    const letter = char.charCodeAt(0) - 96; // "a" is 97, so a = 1 ... z = 26
    code = code * 27 + letter;
  }
  return code;
}
function decode(code) {
  let word = "";
  while (code &gt; 0) {
    const letter = code % 27; // the last base-27 digit
    word = String.fromCharCode(96 + letter) + word;
    code = Math.floor(code / 27);
  }
  return word;
}

// B: 5 bits per letter, using shifts
function encodeBits(word) {
  let code = 0;
  for (const char of word) {
    const letter = char.charCodeAt(0) - 96; // 1..26 fits in 5 switches
    code = (code &lt;&lt; 5) | letter; // make room, drop the letter in
  }
  return code; // up to 6 letters fit safely in 30 switches
}
function decodeBits(code) {
  let word = "";
  while (code &gt; 0) {
    const letter = code &amp; 31; // read the lowest 5 switches
    word = String.fromCharCode(96 + letter) + word;
    code = code &gt;&gt;&gt; 5; // move on to the next letter
  }
  return word;
}

console.log(encode("cab")); // 2216
console.log(decode(2216)); // cab
console.log(encodeBits("cab")); // 3106
console.log(decodeBits(3106)); // cab</code></pre>
<p><strong>Cost:</strong> O(length of word) time for each direction; O(1) space beyond the output.</p>

<h3 id="ex-9">Example 9: Bit manipulation in graph problems</h3>
<p><strong>Problem (Shortest Path Visiting All Nodes, LeetCode 847):</strong> a small <a href="#/topic/dsa-words#w-graph">graph</a> (places joined by roads) has up to 12 nodes. You may start anywhere, reuse roads and revisit nodes. What is the fewest moves needed to visit every node?</p>
<p><strong>Idea:</strong> plain <a href="#/topic/dsa-words#w-bfs">BFS</a> (breadth-first search: explore everything 1 move away, then 2 moves, and so on) finds fewest moves, but "where am I" is not enough as a state. Being at node 0 having seen {1} is different from being at node 0 having seen {1, 2}. So the state is <strong>(node, visited mask)</strong>. Use a bitmask to track the visited set in BFS. The first time any state has every switch on, its distance is the answer.</p>
<div class="diagram"><pre>graph: node 0 is joined to 1, 2 and 3 (a star)
one shortest route found by the BFS:

moves  node  visited mask (3 2 1 0)
0      1     0010
1      0     0011
2      2     0111
3      0     0111
4      3     1111      every switch on -&gt; answer 4</pre></div>
<pre><code class="language-js">// Use bitmask to track visited set in BFS over the (node, visited) states
function shortestPathLength(graph) {
  const nodeCount = graph.length;
  const allVisited = (1 &lt;&lt; nodeCount) - 1;
  const seen = []; // seen[node][mask]: has this state been queued?
  for (let node = 0; node &lt; nodeCount; node++) {
    seen.push(new Array(1 &lt;&lt; nodeCount).fill(false));
  }
  const queue = [];
  for (let node = 0; node &lt; nodeCount; node++) {
    const startMask = 1 &lt;&lt; node; // start anywhere: only that node visited
    queue.push({ node: node, mask: startMask, moves: 0 });
    seen[node][startMask] = true;
  }
  let head = 0; // read position, so we never call queue.shift()
  while (head &lt; queue.length) {
    const state = queue[head];
    head++;
    if (state.mask === allVisited) {
      return state.moves; // BFS reaches the fewest moves first
    }
    for (const neighbour of graph[state.node]) {
      const nextMask = state.mask | (1 &lt;&lt; neighbour); // mark it visited
      if (!seen[neighbour][nextMask]) {
        seen[neighbour][nextMask] = true;
        queue.push({ node: neighbour, mask: nextMask, moves: state.moves + 1 });
      }
    }
  }
  return 0; // only reached for an empty graph
}
console.log(shortestPathLength([[1, 2, 3], [0], [0], [0]])); // 4
console.log(shortestPathLength([[1], [0, 2], [1]])); // 2: 0 -&gt; 1 -&gt; 2</code></pre>
<p>Word Ladder, another BFS classic, does <em>not</em> need a mask: its state is just the current word. Reach for the mask when the state must remember "which of a small set of things are done".</p>
<p><strong>Cost:</strong> n × 2<sup>n</sup> states, and each one looks at up to n neighbours: O(n² · 2<sup>n</sup>) time. The <code>seen</code> table and the queue hold up to n × 2<sup>n</sup> states: O(n · 2<sup>n</sup>) space. For n = 12 that is 49,152 states.</p>

<h3 id="ex-10">Example 10: Hash bloom filter (simplified)</h3>
<p><strong>Problem:</strong> a <strong>Bloom filter</strong> answers "have I seen this before?" using very little memory. It can say "maybe yes" for something it never saw (a false positive), but it never says "no" for something it did see. Browsers have used them to check URLs against a block list, and databases use them to skip disk reads.</p>
<p><strong>Idea:</strong> keep a long row of switches, all off. To add a word, run it through 3 different <a href="#/topic/dsa-words#w-hash-function">hash functions</a> (each turns text into a number) and turn on those 3 switches. To check a word, look at its 3 switches: if any is off, the word was never added. The switches live in a <code>Uint32Array</code> (an array of 32-bit unsigned numbers). Switch number i lives in word <code>i &gt;&gt; 5</code> (i divided by 32, rounded down), at position <code>i &amp; 31</code> (the remainder).</p>
<div class="diagram"><pre>add "apple":    hashes -&gt; switches 3, 17, 40     (made-up numbers)
check "apple":  3 on, 17 on, 40 on         -&gt; maybe yes
check "pear":   hashes -&gt; 5, 17, 40; 5 off -&gt; definitely no

where switch 40 lives: word 40 &gt;&gt; 5 = 1, position 40 &amp; 31 = 8</pre></div>
<pre><code class="language-js">// A simple string hash (FNV-1a). The seed gives a different hash each time.
function hashWithSeed(text, seed) {
  let hash = 2166136261 ^ seed;
  for (let i = 0; i &lt; text.length; i++) {
    hash = hash ^ text.charCodeAt(i); // mix in one character
    hash = Math.imul(hash, 16777619); // 32-bit multiply (plain * loses precision)
  }
  return hash &gt;&gt;&gt; 0; // unsigned: never negative, so % gives a valid index
}

class BloomFilter {
  constructor(bitCount = 1024) {
    this.size = bitCount;
    this.words = new Uint32Array(Math.ceil(bitCount / 32)); // 32 switches per word
  }
  positions(text) {
    const result = [];
    for (let seed = 1; seed &lt;= 3; seed++) {
      result.push(hashWithSeed(text, seed) % this.size); // 3 switch numbers
    }
    return result;
  }
  add(text) {
    for (const index of this.positions(text)) {
      this.setBit(index);
    }
  }
  mightContain(text) {
    for (const index of this.positions(text)) {
      if (!this.getBit(index)) {
        return false; // one switch off: definitely never added
      }
    }
    return true; // all on: probably added
  }
  setBit(index) {
    this.words[index &gt;&gt; 5] |= 1 &lt;&lt; (index &amp; 31); // word index / 32, position index % 32
  }
  getBit(index) {
    return (this.words[index &gt;&gt; 5] &amp; (1 &lt;&lt; (index &amp; 31))) !== 0;
  }
}

const filter = new BloomFilter(1024);
filter.add("apple");
filter.add("banana");
console.log(filter.mightContain("apple")); // true
console.log(filter.mightContain("cherry")); // false</code></pre>
<p>The <code>&gt;&gt;&gt; 0</code> matters. Without it, the hash could be negative, and in JavaScript <code>-7 % 1024</code> is −7: a negative index that silently reads <code>undefined</code>.</p>
<p><strong>Cost:</strong> add and check are each 3 hashes, O(length of the text) time. Space is fixed: m switches take m / 8 bytes (1,024 switches = 128 bytes), however many words you add. More words means more false positives, so real filters size m and the number of hashes for the expected load.</p>

<h3 id="ex-11">Example 11: Find first set bit (trailing zeros)</h3>
<p><strong>Problem:</strong> how many off-switches are there at the bottom of n, before the first on-switch? For 12 (<code>1100</code>) the answer is 2. This is the position of the lowest set bit.</p>
<p><strong>Idea:</strong> slide right until switch 0 is on, counting the slides. Or, faster: isolate the lowest switch with <code>n &amp; -n</code>, then ask where it is with <code>Math.clz32</code>. <code>Math.clz32(x)</code> is a real built-in: it counts the off-switches above the highest on-switch of a 32-bit number ("count leading zeros"). A lone switch at position p has 31 − p switches above it.</p>
<div class="diagram"><pre>n = 12 = 1100
count   n      switch 0
0       1100   off -&gt; slide
1       0110   off -&gt; slide
2       0011   on  -&gt; stop, answer 2

fast way: 12 &amp; -12 = 0100; Math.clz32(4) = 29; 31 - 29 = 2</pre></div>
<pre><code class="language-js">function trailingZeros(n) {
  if (n === 0) {
    return 32; // no on-switch at all: all 32 are zeros
  }
  let count = 0;
  while ((n &amp; 1) === 0) {
    count++;
    n = n &gt;&gt;&gt; 1; // slide right
  }
  return count;
}

function trailingZerosFast(n) {
  if (n === 0) {
    return 32;
  }
  const lowest = n &amp; -n; // only the lowest on-switch
  return 31 - Math.clz32(lowest); // clz32 counts the off-switches above it
}

console.log(trailingZeros(12)); // 2
console.log(trailingZerosFast(12)); // 2
console.log(trailingZerosFast(-2147483648)); // 31: only the sign switch
console.log(Math.log2(-2147483648 &amp; 2147483648)); // NaN: log2 fails on the sign switch</code></pre>
<p>You may also see <code>Math.log2(n &amp; -n)</code>. It works for switches 0 to 30, but if the lowest on-switch is switch 31, <code>n &amp; -n</code> is negative and <code>Math.log2</code> gives <code>NaN</code> (last line above). <code>Math.clz32</code> handles all 32.</p>
<p><strong>Cost:</strong> O(1) time and space (at most 32 slides).</p>

<h3 id="ex-12">Example 12: Brian Kernighan demo</h3>
<p><strong>Problem:</strong> list the positions of the on-switches of n.</p>
<p><strong>Idea:</strong> repeat two moves. <code>n &amp; -n</code> isolates the lowest on-switch, so record its position. <code>n &amp; (n - 1)</code> clears it. Stop when n is 0. The loop runs once per on-switch.</p>
<div class="diagram"><pre>positions   n            lowest = n &amp; -n   n after n &amp; (n - 1)
[0]         1101 (13)    0001  (pos 0)     1100
[0, 2]      1100         0100  (pos 2)     1000
[0, 2, 3]   1000         1000  (pos 3)     0000    -&gt; stop</pre></div>
<pre><code class="language-js">// List which bits are set in n
function setBitPositions(n) {
  const positions = [];
  while (n !== 0) {
    const lowest = n &amp; -n; // isolate lowest set bit
    positions.push(31 - Math.clz32(lowest)); // its position, 0..31
    n = n &amp; (n - 1); // clear it
  }
  return positions;
}
console.log(setBitPositions(13)); // [ 0, 2, 3 ]
console.log(setBitPositions(-2147483648)); // [ 31 ]</code></pre>
<p><strong>Cost:</strong> O(number of set bits) time; the output array holds one entry per set bit.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "pitfalls", title: "🕳️ Pitfalls", collapsible: true, html: `
<div class="pitfalls-part">🕳️ Edge cases</div>

<h3>JS 32-bit signed coercion</h3>
<p><strong>What goes wrong:</strong> every bit operator squashes its numbers to 32-bit signed first ("coercion" means automatic conversion). Anything from 2<sup>31</sup> upward wraps to a negative number or loses its high switches.</p>
<pre><code class="language-js">console.log(1 &lt;&lt; 31); // -2147483648 (negative!)
console.log(2147483648 | 0); // -2147483648 (negative!)
console.log(0xFFFFFFFF); // 4294967295 as Number
console.log(0xFFFFFFFF | 0); // -1 (32-bit signed)
console.log((2 ** 32 + 7) &amp; 0xFF); // 7: switches 32 and up were thrown away</code></pre>
<p><strong>Fix:</strong> use <code>n &gt;&gt;&gt; 0</code> to view the same 32 switches as unsigned (0 to 4,294,967,295). For more than 32 bits, use BigInt.</p>

<h3>Negative right shift</h3>
<p><strong>What goes wrong:</strong> <code>&gt;&gt;</code> and <code>&gt;&gt;&gt;</code> agree on positive numbers but not on negative ones. <code>&gt;&gt;</code> copies the sign switch into the new left switches, so negatives stay negative (and round <em>down</em>). <code>&gt;&gt;&gt;</code> brings in zeros, so a negative turns into a huge positive.</p>
<pre><code class="language-js">console.log(-5 &gt;&gt; 1); // -3 (arithmetic shift; sign-extends)
console.log(-5 &gt;&gt;&gt; 1); // 2147483645 (logical shift; fills 0)
console.log(Math.trunc(-5 / 2)); // -2: plain division rounds toward zero instead</code></pre>
<p><strong>Fix:</strong> use <code>&gt;&gt;</code> when you mean "divide a signed number by 2<sup>k</sup>, rounding down". Use <code>&gt;&gt;&gt;</code> when you are treating the number as raw switches (hashes, bit reversal, reading switches one by one).</p>

<h3>BigInt and Number don't mix</h3>
<p><strong>What goes wrong:</strong> any operator with a BigInt on one side and a normal number on the other throws.</p>
<pre><code class="language-js">try {
  console.log(1n + 1);
} catch (error) {
  console.log(error.name); // TypeError
}
console.log(1n + BigInt(1)); // 2n
console.log(Number(5n) + 1); // 6: or convert the BigInt back (exact below 2^53)</code></pre>
<p><strong>Fix:</strong> convert one side explicitly with <code>BigInt(x)</code> or <code>Number(x)</code>.</p>

<h3>Subset bitmask requires N ≤ 30</h3>
<p><strong>What goes wrong:</strong> <code>1 &lt;&lt; N</code> is only correct up to N = 30. At N = 31 it is negative, so a loop like <code>mask &lt; (1 &lt;&lt; N)</code> runs zero times. At N = 32 it wraps to 1. And long before that, the work explodes: 2<sup>30</sup> ≈ 1 billion masks; 2<sup>32</sup> ≈ 4 billion, past the 32-bit signed range.</p>
<pre><code class="language-js">let loops = 0;
for (let mask = 0; mask &lt; (1 &lt;&lt; 31); mask++) {
  loops++; // never runs: 1 &lt;&lt; 31 is negative
}
console.log(loops); // 0
console.log(1 &lt;&lt; 20); // 1048576: N = 20 gives about a million subsets</code></pre>
<p><strong>Fix:</strong> for N ≤ 20 you have about 10<sup>6</sup> subsets, easily done. Between 20 and 30, check the time limit. For N well above 20, look for a different algorithm (meet in the middle, <a href="#/topic/dsa-words#w-dp">DP</a> on sums, <a href="#/topic/dsa-words#w-greedy">greedy</a> or <a href="#/topic/dsa-words#w-backtracking">backtracking</a> with <a href="#/topic/dsa-words#w-pruning">pruning</a>).</p>

<h3>Bit operations on NaN / Infinity give 0</h3>
<p><strong>What goes wrong:</strong> bit operators never complain about bad input. <code>NaN</code>, <code>Infinity</code>, <code>undefined</code> and text that isn't a number are silently turned into 0.</p>
<pre><code class="language-js">console.log(NaN | 0); // 0
console.log(Infinity | 0); // 0
console.log(undefined | 0); // 0
console.log("abc" &amp; 1); // 0</code></pre>
<p><strong>Fix:</strong> check that the input is a whole number first, for example with <code>Number.isInteger(n)</code>.</p>

<h3>Floating-point won't go through bitwise correctly</h3>
<p><strong>What goes wrong:</strong> the fraction is dropped <em>toward zero</em>. That is not the same as <code>Math.floor</code> for negative numbers.</p>
<pre><code class="language-js">console.log(1.5 | 0); // 1
console.log(-1.5 | 0); // -1: toward zero
console.log(Math.floor(-1.5)); // -2: floor goes down</code></pre>
<p><strong>Fix:</strong> for non-integer math, don't use bitwise. Say what you mean with <code>Math.trunc</code> or <code>Math.floor</code>.</p>

<h3>Large array / set bitmasks</h3>
<p><strong>What goes wrong:</strong> one number only has 32 switches. You need more for, say, 1,000 flags.</p>
<p><strong>Fix:</strong> for N &gt; 32, use a <code>Uint32Array</code> (an array of 32-bit unsigned numbers) with two operations: <code>arr[i &gt;&gt; 5]</code> picks the word (i divided by 32), and <code>i &amp; 31</code> picks the switch inside it (i remainder 32).</p>
<pre><code class="language-js">const flags = new Uint32Array(Math.ceil(1000 / 32)); // 1,000 switches in 32 words
function setFlag(i) {
  flags[i &gt;&gt; 5] |= 1 &lt;&lt; (i &amp; 31); // word i / 32, switch i % 32
}
function hasFlag(i) {
  return (flags[i &gt;&gt; 5] &amp; (1 &lt;&lt; (i &amp; 31))) !== 0;
}
setFlag(700);
console.log(hasFlag(700)); // true
console.log(hasFlag(701)); // false</code></pre>

<h3>BigInt has no &gt;&gt;&gt; (unsigned right shift)</h3>
<p><strong>What goes wrong:</strong> <code>&gt;&gt;&gt;</code> on a BigInt throws a <code>TypeError</code>. A BigInt has no fixed width, so "fill the top with zeros" has no meaning.</p>
<pre><code class="language-js">const big = 1n &lt;&lt; 40n;
try {
  console.log(big &gt;&gt;&gt; 1n);
} catch (error) {
  console.log(error.name); // TypeError
}
// Read 8 switches starting at switch 36: shift down, then mask
const shift = 36n;
const width = 8n;
const window8 = (big &gt;&gt; shift) &amp; ((1n &lt;&lt; width) - 1n);
console.log(window8); // 16n: switch 40 is switch 4 of the window
console.log(BigInt.asUintN(64, -1n) &gt;&gt; 60n); // 15n: wrap to 64 bits first, then shift</code></pre>
<p><strong>Fix:</strong> use <code>(n &gt;&gt; shift) &amp; ((1n &lt;&lt; bits) - 1n)</code> to cut out a window of bits, or <code>BigInt.asUintN(width, n)</code> to get an unsigned value of a fixed width first.</p>

<h3>Sign extension in negative numbers</h3>
<p><strong>What goes wrong:</strong> <code>toString(2)</code> on a negative number prints a minus sign and the positive switches, not the 32 real switches.</p>
<pre><code class="language-js">console.log((-1).toString(2)); // -1
console.log((-1 &gt;&gt;&gt; 0).toString(2)); // 11111111111111111111111111111111
console.log((-6 &gt;&gt;&gt; 0).toString(2)); // 11111111111111111111111111111010</code></pre>
<p><strong>Fix:</strong> use <code>(n &gt;&gt;&gt; 0).toString(2)</code> to see the full 32-switch pattern.</p>

<h3>Performance: bitwise vs arithmetic in JS</h3>
<p><strong>What goes wrong:</strong> people swap <code>Math.floor(x / 2)</code> for <code>x &gt;&gt; 1</code> "for speed". Bitwise is sometimes faster than equivalent arithmetic in V8 / Node, but margins are small: the JIT (the engine's just-in-time compiler) optimizes both. And the bit version breaks on values past 2<sup>31</sup>.</p>
<p><strong>Fix:</strong> don't micro-optimize without profiling. Write the clear version first.</p>

<h3>The 0 case</h3>
<p>Many bit tricks fail for n = 0:</p>
<ul>
  <li><code>0 &amp; -0 = 0</code> (correct: no lowest bit)</li>
  <li><code>(0 &amp; (0-1)) === 0</code> → would say "0 is power of 2" without <code>n &gt; 0</code> guard</li>
</ul>
<pre><code class="language-js">const n = 0;
console.log(n &amp; -n); // 0: there is no lowest on-switch to keep
console.log((n &amp; (n - 1)) === 0); // true: wrongly looks like a power of two
console.log(n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0); // false: the guard fixes it</code></pre>
<p>Always check <code>n &gt; 0</code> explicitly. Also decide what your function returns for 0: trailing zeros of 0 is usually defined as 32, and popcount of 0 is 0.</p>

<h3>Bit patterns and printing</h3>
<p><strong>What goes wrong:</strong> <code>toString(2)</code> drops leading zeros, so 13 prints as <code>1101</code>, and switch positions are hard to line up when comparing numbers.</p>
<pre><code class="language-js">// Standard: pad to known width
function bin(n, width = 32) {
  return (n &gt;&gt;&gt; 0).toString(2).padStart(width, "0"); // &gt;&gt;&gt; 0 also handles negatives
}
console.log(bin(13)); // 00000000000000000000000000001101
console.log(bin(13, 8)); // 00001101</code></pre>
<p><strong>Fix:</strong> pad to a known width when debugging.</p>

<h3>Bit count in V8</h3>
<p><strong>What goes wrong:</strong> there is no standard JavaScript <code>popcount</code>. Modern engines may use the CPU's popcount instruction internally, but no API exposes it. (The closest built-in is <code>Math.clz32</code>, which counts leading zeros, not ones.)</p>
<p><strong>Fix:</strong> Brian Kernighan's algorithm is the portable choice.</p>
<pre><code class="language-js">function popcount(n) {
  let count = 0;
  while (n !== 0) {
    n = n &amp; (n - 1); // clear the lowest on-switch
    count++;
  }
  return count;
}
console.log(popcount(255)); // 8
console.log(Math.clz32(1)); // 31: leading zeros, a different question</code></pre>

<h3>Cross-platform bit width</h3>
<p><strong>What goes wrong:</strong> JS bitwise = 32-bit. Other languages may default to 64-bit (Java <code>long</code>, Python's unlimited integers, C's <code>uint64_t</code>). A trick copied from a 64-bit solution, like <code>1L &lt;&lt; 40</code>, silently becomes <code>1 &lt;&lt; 8</code> in JavaScript.</p>
<p><strong>Fix:</strong> when translating bit tricks across languages, be explicit about width. Use BigInt with <code>BigInt.asUintN(64, x)</code> when you need 64 bits.</p>

<h3>bigint serialization</h3>
<p><strong>What goes wrong:</strong> <code>JSON.stringify</code> can't serialize a BigInt directly: it throws.</p>
<pre><code class="language-js">const payload = { mask: 1n &lt;&lt; 40n };
try {
  console.log(JSON.stringify(payload));
} catch (error) {
  console.log(error.name); // TypeError
}
function bigIntToText(key, value) {
  if (typeof value === "bigint") {
    return value.toString(); // send it as text
  }
  return value;
}
console.log(JSON.stringify(payload, bigIntToText)); // {"mask":"1099511627776"}</code></pre>
<p><strong>Fix:</strong> convert to a string with a replacer function (above), and turn it back with <code>BigInt(text)</code> on the other side.</p>

<h3>Subtle bug: shift count modulo 32</h3>
<p><strong>What goes wrong:</strong> JavaScript keeps only the lowest 5 bits of the shift count, that is, the count modulo 32 (the remainder after dividing by 32).</p>
<pre><code class="language-js">console.log(1 &lt;&lt; 32); // 1, not 0! shift count is mod 32
console.log(1 &lt;&lt; 33); // 2
console.log(~0); // -1: every switch on
console.log(0xFFFFFFFF | 0); // -1: the same pattern
console.log((1 &lt;&lt; 32) - 1); // 0: not "all ones"</code></pre>
<p><strong>Fix:</strong> for an "all ones" pattern, use <code>~0</code> or <code>0xFFFFFFFF | 0</code>, not <code>(1 &lt;&lt; 32) - 1</code>. Keep shift counts between 0 and 31.</p>

<h3>ESM strict mode and bitwise</h3>
<p>No issue: bitwise operators behave exactly the same in strict mode, in ES modules and in old-style scripts. (Strict mode only changes things like undeclared variables.)</p>

<h3>Mobile JS engines (Hermes / JSC)</h3>
<p>The 32-bit rules are part of the JavaScript standard, so Hermes (React Native's engine) and JavaScriptCore (Safari's engine) behave exactly like V8. BigInt is different. Hermes added BigInt in the version bundled with React Native 0.70 (2022); older RN/Hermes builds don't have it, and early 0.70.x had Babel-transform issues with <code>1n</code> literals, so test BigInt on your exact RN version before relying on it.</p>

<div class="pitfalls-part">🐛 Bugs &amp; anti-patterns</div>

<h3>Bug 1: 32-bit overflow surprise</h3>
<p><strong>What goes wrong:</strong> building a mask with more than 32 switches. Shift counts wrap at 32, so switch 32 lands on switch 0 again, and the result is nonsense.</p>
<pre><code class="language-js">// BAD — for n &gt; 32 bits
let badMask = 0;
for (let i = 0; i &lt; 50; i++) {
  badMask = badMask | (1 &lt;&lt; i); // from i = 32, 1 &lt;&lt; i wraps back to 1 &lt;&lt; (i - 32)
}
console.log(badMask); // -1: just 32 switches on, not 50

// FIX — use BigInt
let goodMask = 0n;
for (let i = 0n; i &lt; 50n; i++) {
  goodMask = goodMask | (1n &lt;&lt; i);
}
console.log(goodMask === (1n &lt;&lt; 50n) - 1n); // true: exactly 50 switches on</code></pre>

<h3>Bug 2: Forgetting parentheses</h3>
<p><strong>What goes wrong:</strong> in JavaScript, <code>==</code>, <code>===</code> and <code>!==</code> are worked out <em>before</em> <code>&amp;</code>, <code>^</code> and <code>|</code>. So <code>n &amp; x == y</code> means <code>n &amp; (x == y)</code>.</p>
<pre><code class="language-js">const n = 6; // 110
// BAD — comparison binds tighter than &amp;
console.log(n &amp; 2 == 2); // 0: parses as n &amp; (2 == 2) = 6 &amp; true = 6 &amp; 1 = 0
// EXPLICIT
console.log((n &amp; 2) == 2); // true: switch 1 of 6 is on</code></pre>
<p><strong>Fix:</strong> always wrap the bit operation in brackets before comparing.</p>

<h3>Bug 3: Comparing bitwise result to truthy</h3>
<p><strong>What goes wrong:</strong> the result of <code>n &amp; mask</code> is either 0 or the mask itself, not 1 or true. That breaks two common checks. For the sign switch, <code>n &amp; 0x80000000</code> is −2147483648, which is negative. A plain <code>if (n &amp; mask)</code> still works (any non-zero number counts as true), but <code>&gt; 0</code> and <code>=== mask</code> give the wrong answer.</p>
<pre><code class="language-js">const n = -1; // every switch on, including switch 31
const signMask = 0x80000000;
console.log(n &amp; signMask); // -2147483648: not 2147483648
console.log((n &amp; signMask) &gt; 0); // false: wrong, the switch IS on
console.log((n &amp; signMask) === signMask); // false: wrong again
console.log((n &amp; signMask) !== 0); // true: the reliable test
console.log((5 &amp; 4) === 1); // false: 5 &amp; 4 is 4, not 1</code></pre>
<p><strong>Fix:</strong> always compare with <code>!== 0</code>. Or use <code>((n &gt;&gt; i) &amp; 1) === 1</code> when you want a 0 or 1.</p>

<h3>Bug 4: Power-of-2 check without n &gt; 0</h3>
<pre><code class="language-js">// BAD
function isPow2Bad(n) {
  return (n &amp; (n - 1)) === 0; // true for n = 0!
}

// FIX
function isPow2(n) {
  return n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0;
}
console.log(isPow2Bad(0)); // true: wrong
console.log(isPow2(0)); // false
console.log(isPow2(64)); // true</code></pre>
<p><strong>What goes wrong:</strong> 0 has no switches on, so clearing "the lowest one" still leaves 0. <strong>Fix:</strong> the <code>n &gt; 0</code> guard also rejects every negative number.</p>

<h3>Bug 5: Shift overflow (count &gt; 31)</h3>
<pre><code class="language-js">// BAD — shift mod 32
const allOnesBad = (1 &lt;&lt; 32) - 1;
console.log(allOnesBad); // 0: 1 &lt;&lt; 32 is 1

// FIX
const allOnes = ~0 &gt;&gt;&gt; 0;
console.log(allOnes); // 4294967295 = 0xFFFFFFFF
// or
const allOnesLiteral = 0xFFFFFFFF;
console.log(allOnesLiteral); // 4294967295</code></pre>
<p><strong>What goes wrong:</strong> the shift count 32 becomes 0. <strong>Fix:</strong> write all-ones directly, or use <code>~0</code> (−1, all 32 switches on) and <code>&gt;&gt;&gt; 0</code> to read it as unsigned.</p>

<h3>Bug 6: Negative shift</h3>
<p><strong>What goes wrong:</strong> in C and C++, shifting by a negative count is undefined behaviour (anything can happen). Java (for <code>int</code>) and JavaScript instead keep the lowest 5 bits of the count (Java <code>long</code> keeps 6). −1 in binary ends in <code>11111</code>, so <code>n &lt;&lt; -1</code> is the same as <code>n &lt;&lt; 31</code>: probably not what you wanted.</p>
<pre><code class="language-js">console.log(1 &lt;&lt; -1); // -2147483648: same as 1 &lt;&lt; 31
console.log(8 &gt;&gt; -1); // 0: same as 8 &gt;&gt; 31</code></pre>
<p><strong>Fix:</strong> make sure shift counts are between 0 and 31 before shifting.</p>

<h3>Bug 7: Float bitwise unintentional</h3>
<pre><code class="language-js">// BAD — bitwise truncates to int
const half = 0.5 | 0;
console.log(half); // 0
// If you wanted Math.floor — say so
console.log(Math.floor(0.5)); // 0
console.log(Math.round(0.5)); // 1</code></pre>
<p><strong>What goes wrong:</strong> <code>| 0</code> is a common "make it an integer" shortcut, but it drops the fraction toward zero, and it also wraps anything past 2<sup>31</sup>. <strong>Fix:</strong> use the <code>Math</code> function that says what you mean.</p>

<h3>Bug 8: Off-by-one in masks</h3>
<pre><code class="language-js">// "Lower 5 bits"
const lowFive = (1 &lt;&lt; 5) - 1; // = 31, correct: 11111
console.log(lowFive); // 31
// NOT (1 &lt;&lt; 5) = 32 (the bit ABOVE the 5 lower bits)
console.log(1 &lt;&lt; 5); // 32: 100000, one switch, in the wrong place
console.log(0b1101101 &amp; lowFive); // 13: keeps 01101, the low 5 switches</code></pre>
<p><strong>What goes wrong:</strong> <code>1 &lt;&lt; k</code> is the single switch <em>at</em> position k. <strong>Fix:</strong> <code>(1 &lt;&lt; k) - 1</code> is the k switches <em>below</em> it, all on. This is the <a href="#/topic/dsa-words#w-off-by-one">off-by-one</a> of bit masks.</p>

<h3>Bug 9: Mistaking ^ for power</h3>
<p>In JS, <code>^</code> is XOR, not exponentiation. <code>2 ^ 3</code> = 1 (XOR), not 8. For exponent, use <code>**</code> or <code>Math.pow</code>.</p>
<pre><code class="language-js">console.log(2 ^ 3); // 1: 10 ^ 11 = 01
console.log(2 ** 3); // 8
console.log(Math.pow(2, 3)); // 8</code></pre>

<h3>Bug 10: Bit-pack overflow</h3>
<p><strong>What goes wrong:</strong> you pack a value into an 8-switch slot, but the value needs 9 switches. The extra switch leaks into the slot next door and corrupts it.</p>
<pre><code class="language-js">// Trying to pack a 9-bit value into 8-bit slot
const red = 256; // 1 0000 0000: doesn't fit in 8 bits
const packedBad = red &lt;&lt; 16; // meant for switches 16..23
console.log(packedBad &gt;&gt; 24); // 1: switch 24 belongs to the next slot!

// Always mask before packing
const packedSafe = (red &amp; 0xFF) &lt;&lt; 16; // keep only 8 switches
console.log(packedSafe &gt;&gt; 24); // 0: nothing leaked</code></pre>
<p><strong>Fix:</strong> mask with <code>&amp; 0xFF</code> (8 ones) before shifting. Masking stops the leak, but it also changes 256 into 0. So check or clamp out-of-range values first (for example <code>Math.min(value, 255)</code>) if you need them to stay sensible.</p>

<h3>Anti-pattern 1: Bit tricks where readability matters</h3>
<p>"Cleverly" using XOR to swap variables in production code is a smell. Readability matters more than the tiny speed win, and the XOR swap breaks if both names point to the same thing (an array slot swapped with itself becomes 0).</p>
<pre><code class="language-js">const values = [5, 9];
// XOR swap of a slot with itself wipes it
values[0] = values[0] ^ values[0];
console.log(values[0]); // 0: the 5 is gone
let first = 5;
let second = 9;
[first, second] = [second, first]; // the clear way to swap
console.log(first, second); // 9 5</code></pre>

<h3>Anti-pattern 2: Bit manipulation when sets work</h3>
<p>For N &gt; 32 items, a <code>Set</code> is simpler and fast enough for typical use. A bitmask shines for small N with frequent "union / intersection" operations, where one <code>|</code> or <code>&amp;</code> does the whole job.</p>

<h3>Anti-pattern 3: Reaching for bit tricks first</h3>
<p>Many problems are clearer without bits. Use bitwise when it is the normal, expected tool (Single Number, subset enumeration, flags), not to show off. If a teammate needs a comment to decode it, the plain version is probably better.</p>

<h3>Anti-pattern 4: Ignoring JS specifics in interview</h3>
<p>If the problem allows numbers past 2<sup>31</sup>, or asks for 64-bit behaviour, say "JS coerces bit operators to 32-bit signed, so I'll use BigInt here" or "I'll use <code>&gt;&gt;&gt; 0</code> to read the result as unsigned". Interviewers notice when you know this.</p>

<h3>Anti-pattern 5: Hand-rolling popcount in a tight loop</h3>
<p>For hot paths, measure before optimising. Brian Kernighan's loop is fine for most cases. If profiling shows popcount really is the bottleneck, a 256-entry lookup table (count the ones of each byte once, then add 4 table reads) is the usual next step.</p>

<h3>Anti-pattern 6: Using bitmask DP without checking N</h3>
<p>2<sup>N</sup> DP for N = 20 is fine (about 1 million states); for N = 25 it is about 33 million, borderline; for N = 30 it is about 1 billion, too much. Multiply by the extra per-state factor too (TSP stores N values per mask). Know the limit before you start coding.</p>

<h3>Anti-pattern 7: Mixing NaN / non-integers in bitwise</h3>
<p>Bitwise coerces silently: <code>NaN</code> becomes 0 and 2.9 becomes 2, with no error. Pass an integer, and say so in your function's comment or check it with <code>Number.isInteger</code>.</p>

<h3>Anti-pattern 8: Reading "&amp;" as "and" in code review</h3>
<p>It is easy to mix up <code>&amp;</code> (bitwise AND, gives a number) with <code>&amp;&amp;</code> (logical AND, gives one of its two values).</p>
<pre><code class="language-js">console.log(2 &amp; 1); // 0: 10 &amp; 01 share no switches
console.log(2 &amp;&amp; 1); // 1: both are truthy, so it returns the second</code></pre>
<p>Use a linter rule (for example ESLint's <code>no-bitwise</code> outside files that need bits), and double-check the operator before submitting.</p>

<h3>Anti-pattern 9: Encoding bitmask as string for serialization</h3>
<p>Storing a mask as text of 0s and 1s (<code>"101101"</code>) uses one character per switch: 32 characters for what fits in 4 bytes. For storage, use the raw integer, or a Base64-encoded byte array for long masks.</p>

<h3>Anti-pattern 10: Premature bit packing</h3>
<p>Packing fields into bits saves memory. For 1,000 records, the saving is tiny and readability suffers. Use bit-packing for hot data structures (graphics, network packets, huge in-memory tables) where memory or cache locality (keeping data close together so the CPU reads it fast) really matters.</p>
` },

// ─────────────────────────────────────────────────────────────
{ id: "interview-qa", title: "🎤 Interview Q&A", collapsible: true, html: `
<h3>The 14 problems worth memorizing patterns for</h3>
<table>
  <thead><tr><th>Problem</th><th>Pattern</th></tr></thead>
  <tbody>
    <tr><td>Single Number</td><td>XOR all elements: pairs cancel</td></tr>
    <tr><td>Single Number II / III</td><td>II: count each switch position, keep what's left after <code>% 3</code>. III: XOR all, split by one differing switch (<code>x &amp; -x</code>)</td></tr>
    <tr><td>Counting Bits</td><td>DP: <code>count[i] = count[i &gt;&gt; 1] + (i &amp; 1)</code></td></tr>
    <tr><td>Number of 1 Bits</td><td>Brian Kernighan's: <code>n &amp; (n - 1)</code> clears the lowest set bit; count the rounds</td></tr>
    <tr><td>Power of Two / Four</td><td><code>n &gt; 0 &amp;&amp; (n &amp; (n - 1)) === 0</code>; for 4, also <code>(n &amp; 0x55555555) !== 0</code></td></tr>
    <tr><td>Reverse Bits</td><td>Loop 32 times: shift the result left, OR in n's lowest switch, shift n right</td></tr>
    <tr><td>Sum of Two Integers</td><td>XOR gives the sum bits, AND shifted left gives the carry; loop until no carry</td></tr>
    <tr><td>Missing Number</td><td>XOR all of 0..n with all elements</td></tr>
    <tr><td>Subsets / Subsets II</td><td>Loop masks 0..2<sup>N</sup> − 1. (Subsets II has duplicates: sort first and skip repeated subsets, or use backtracking.)</td></tr>
    <tr><td>Maximum XOR Pair</td><td>Bit trie, or greedy from the highest switch with a prefix Set</td></tr>
    <tr><td>Bitmask DP (TSP, Smallest Sufficient Team)</td><td>State = bitmask of visited / covered</td></tr>
    <tr><td>Hamming Distance</td><td>popcount(<code>a ^ b</code>)</td></tr>
    <tr><td>UTF-8 Validation</td><td>Match the top switches of each byte against the UTF-8 patterns (Q7)</td></tr>
    <tr><td>Bitwise AND of Range</td><td>Find the common top switches (common prefix) of left and right (Q6)</td></tr>
  </tbody>
</table>

<h3>Pattern recognition cheatsheet</h3>
<table>
  <thead><tr><th>Problem says...</th><th>Likely bits?</th></tr></thead>
  <tbody>
    <tr><td>"Find the unique element"</td><td>YES (XOR)</td></tr>
    <tr><td>"All other elements appear N times"</td><td>YES (Single Number variants)</td></tr>
    <tr><td>"Power of K"</td><td>YES if K is 2; also 4 and 8 with an extra mask check</td></tr>
    <tr><td>"Subsets of N items, N ≤ 20"</td><td>YES (bitmask iteration)</td></tr>
    <tr><td>"Maximum / minimum XOR"</td><td>YES (greedy from the top switch + Set or trie)</td></tr>
    <tr><td>"State is which subset of items is covered"</td><td>YES (bitmask DP)</td></tr>
    <tr><td>"Encode boolean flags"</td><td>YES (bitmask as int)</td></tr>
    <tr><td>"N can be very large (10^9+)"</td><td>Not bitmask DP: 2<sup>N</sup> states is impossible. Look for another approach.</td></tr>
  </tbody>
</table>

<h3>Live coding warmups</h3>
<ol>
  <li>Single Number: XOR all elements.</li>
  <li>Number of 1 Bits: Brian Kernighan's loop.</li>
  <li>Power of Two: a one-line check, with <code>n &gt; 0</code>.</li>
  <li>Counting Bits: DP from bits already counted.</li>
  <li>Subsets: bitmask iteration.</li>
  <li>Sum without +: XOR + carry loop.</li>
  <li>Maximum XOR Pair: bit trie or prefix-set greedy.</li>
</ol>
<p>The full code for each is in <a href="#/topic/dsa-bit#mechanics">Mechanics</a> and <a href="#/topic/dsa-bit#examples">Examples</a>; practise writing them from memory.</p>

<h3>Spot the issue</h3>
<ul>
  <li><code>(1 &lt;&lt; 32)</code> = 1 in JS, not the next bit position. The shift count is taken mod 32.</li>
  <li><code>n &amp; -n</code> for n = 0 returns 0, and <code>(n &amp; -n) === n</code> is then true. Guard with <code>n &gt; 0</code> in power-of-two checks.</li>
  <li>Bitwise on a decimal silently drops the fraction. Don't pass non-integers.</li>
  <li>Operator precedence: <code>n &amp; 2 == 2</code> = <code>n &amp; (2 == 2)</code> = <code>n &amp; true</code> = <code>n &amp; 1</code>. Always add brackets.</li>
  <li>JS XOR is <code>^</code>; don't confuse it with the power operator <code>**</code>.</li>
  <li>BigInt + Number is a TypeError: convert one side explicitly.</li>
</ul>

<h3>What FAANG / mid-size shops grade</h3>
<table>
  <thead><tr><th>Signal</th><th>What they want</th></tr></thead>
  <tbody>
    <tr><td>Pattern recognition</td><td>You name "XOR" or "bitmask DP" before coding.</td></tr>
    <tr><td>Trick fluency</td><td>You know <code>n &amp; (n - 1)</code>, <code>n &amp; -n</code>, <code>(n &amp; (n - 1)) === 0</code>, and can say why they work.</td></tr>
    <tr><td>JS specifics awareness</td><td>You volunteer "32-bit signed coercion" when the numbers can be large.</td></tr>
    <tr><td>Subset bitmask</td><td>For N ≤ 20, you reach for bitmask iteration.</td></tr>
    <tr><td>BigInt awareness</td><td>You switch to BigInt when you need more than 32 bits.</td></tr>
    <tr><td>Restraint</td><td>You don't use bit tricks where readability suffers.</td></tr>
    <tr><td>Brian Kernighan's algo</td><td>You write it on demand.</td></tr>
  </tbody>
</table>

<h3>Mobile / RN angle</h3>
<ul>
  <li>Bit manipulation in mobile apps: feature flags packed into integers, colour packing (RGB565 for low-memory devices), bitmask permission systems.</li>
  <li>BigInt on Hermes: Hermes added BigInt in the version bundled with React Native 0.70 (2022); older RN/Hermes builds don't have it, and early 0.70.x had Babel-transform issues with <code>1n</code> literals, so test BigInt on your exact RN version before relying on it.</li>
  <li>React Native turns colour strings like <code>"#ff8800"</code> into one 32-bit integer (alpha, red, green, blue, 8 switches each) before sending them to native code. That is bit packing in the framework you already use.</li>
  <li>Native modules (iOS / Android) often expose bit-flag options, for example notification options (alert | sound | badge) and Android intent flags.</li>
</ul>

<h3>Deep questions</h3>
<ul>
  <li><em>"Why does <code>n &amp; (n - 1)</code> clear the lowest set bit?"</em> Subtracting 1 borrows from the lowest on-switch: that switch turns off and every switch below it turns on. Switches above it don't change. AND-ing with n keeps only the switches on in both: everything above stays, the lowest on-switch is now off, and the switches below were off in n, so they stay off.</li>
  <li><em>"Why is XOR 'addition without carry'?"</em> In one column, adding two bits gives 0+0 = 0, 0+1 = 1, 1+0 = 1, 1+1 = 10 (a 0 with a carry). The sum digit is exactly XOR, and the carry is exactly AND, moved one column left. So <code>a ^ b</code> is the sum ignoring carries, and <code>(a &amp; b) &lt;&lt; 1</code> is the carries.</li>
  <li><em>"Why does Brian Kernighan's algorithm beat bit-by-bit popcount?"</em> It runs once per <em>on</em>-switch, O(set bits), instead of once per switch up to the highest one. For numbers with few switches on, it is much faster: 2<sup>30</sup> takes 1 round instead of 31.</li>
  <li><em>"What's the largest N for bitmask DP?"</em> 2<sup>N</sup> states must fit in memory and time. N = 20 gives about 1 million states: comfortable. N = 25 gives about 33 million: borderline. N = 30 or more is too large.</li>
  <li><em>"Why do CPUs have a POPCNT instruction?"</em> Counting set bits is common (databases, chess engines, error-correcting codes, Hamming distance), so hardware does it in a single instruction, O(1). JS engines may use it internally, but standard JavaScript doesn't expose it.</li>
</ul>

<h3>"What I'd do day one prepping for bit problems"</h3>
<ul>
  <li>Memorize the 6 essential operators plus the JS rules (32-bit signed, <code>&gt;&gt;</code> vs <code>&gt;&gt;&gt;</code>, shift counts mod 32, BigInt).</li>
  <li>Master <code>n &amp; (n - 1)</code>, <code>n &amp; -n</code>, <code>(n &amp; (n - 1)) === 0</code>.</li>
  <li>Practise subset bitmask iteration.</li>
  <li>Solve Single Number I / II / III.</li>
  <li>Implement XOR-based "missing number" and "max XOR pair".</li>
  <li>Write Sum of Two Integers without + or −.</li>
</ul>

<h3>"If I had more time" closers</h3>
<ul>
  <li>"I'd benchmark bit-packed feature flags against a Set for our flag system."</li>
  <li>"I'd write a fast popcount with a 256-entry lookup table, since JS has no built-in."</li>
  <li>"I'd build a small subset-bitmask DP utility for the combinatorial problems we keep meeting."</li>
  <li>"I'd add BigInt support to our hash-mask functions for 64-bit hashes."</li>
</ul>

<h3>DSA module summary</h3>
<p>The complete DSA module covers:</p>
<ul>
  <li><strong>DSA Words in Plain English</strong>: the glossary every topic links to.</li>
  <li><strong>Complexity Analysis</strong>: Big-O fundamentals.</li>
  <li><strong>Arrays &amp; Strings</strong>: basic manipulation.</li>
  <li><strong>Two Pointers, Sliding Window, Hashing, Stack &amp; Queue, Linked List</strong>: core patterns.</li>
  <li><strong>Trees, Graphs, Heaps</strong>: non-linear structures.</li>
  <li><strong>Trie</strong> (prefix lookups), <strong>Backtracking</strong>, <strong>DP</strong>, <strong>Greedy</strong>, <strong>Binary Search</strong>, <strong>Bit Manipulation</strong> (this topic).</li>
</ul>
<p>16 pattern topics plus the glossary. Together they cover most FAANG-style interview questions. Recognise the pattern → reach for the right tool → write it cleanly.</p>

<div class="qa-block">
  <div class="qa-question">Q1. List the bitwise operators and what each is used for.</div>
  <div class="qa-answer">
    <p>Think of a number as a row of 32 switches.</p>
    <ul>
      <li><strong>AND <code>&amp;</code></strong>: a switch is on only if it is on in <em>both</em> numbers. Used to test a switch, or to turn switches off (AND with a mask that has those switches off).</li>
      <li><strong>OR <code>|</code></strong>: on if on in <em>either</em>. Used to turn switches on.</li>
      <li><strong>XOR <code>^</code></strong>: on if the two are <em>different</em>. Used to flip switches, and to find the unique element, because equal values cancel.</li>
      <li><strong>NOT <code>~</code></strong>: flips every switch. Used to build "everything except" masks like <code>~(1 &lt;&lt; i)</code>.</li>
      <li><strong>Left shift <code>&lt;&lt;</code></strong>: slides the switches left, multiplying by 2 per step. <code>1 &lt;&lt; i</code> builds a one-switch mask.</li>
      <li><strong>Signed right shift <code>&gt;&gt;</code></strong>: slides right and copies the sign switch in, so <code>-5 &gt;&gt; 1</code> is −3.</li>
      <li><strong>Unsigned right shift <code>&gt;&gt;&gt;</code></strong>: slides right and brings in zeros, so <code>-5 &gt;&gt;&gt; 1</code> is 2147483645. <code>n &gt;&gt;&gt; 0</code> reads a value as unsigned.</li>
    </ul>
<pre><code class="language-js">const a = 12; // 1100
const b = 10; // 1010
console.log(a &amp; b); // 8: 1000
console.log(a | b); // 14: 1110
console.log(a ^ b); // 6: 0110
console.log(~a); // -13: every switch flipped
console.log(a &lt;&lt; 1); // 24
console.log(-5 &gt;&gt; 1); // -3
console.log(-5 &gt;&gt;&gt; 1); // 2147483645
console.log((-1) &gt;&gt;&gt; 0); // 4294967295: -1 read as unsigned</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q2. How do you use XOR to find the single non-duplicated number?</div>
  <div class="qa-answer">
    <p>XOR every element into a variable that starts at 0. Three rules make it work: <code>a ^ a = 0</code> (a pair cancels), <code>a ^ 0 = a</code> (0 changes nothing), and XOR doesn't care about order or grouping. So every pair cancels wherever its two copies are, and only the lone element remains. That is O(n) time and O(1) extra space, beating sorting (O(n log n)) or a hash set (O(n) memory).</p>
<pre><code class="language-js">function singleNumber(nums) {
  let result = 0;
  for (const num of nums) {
    result = result ^ num; // pairs cancel
  }
  return result;
}
console.log(singleNumber([4, 1, 2, 1, 2])); // 4</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q3. How do you get, set, clear, and toggle bit i?</div>
  <div class="qa-answer">
    <p>Build the mask <code>1 &lt;&lt; i</code> (only switch i on), then: get <code>(n &gt;&gt; i) &amp; 1</code>; set <code>n | (1 &lt;&lt; i)</code>; clear <code>n &amp; ~(1 &lt;&lt; i)</code>; toggle <code>n ^ (1 &lt;&lt; i)</code>. Two related tricks: <code>n &amp; (n - 1)</code> clears the lowest set bit, and <code>n &amp; -n</code> keeps only it. Always use brackets, because <code>==</code> and <code>===</code> are worked out before <code>&amp;</code>.</p>
<pre><code class="language-js">function getBit(n, i) {
  return (n &gt;&gt; i) &amp; 1; // 0 or 1
}
function setBit(n, i) {
  return n | (1 &lt;&lt; i);
}
function clearBit(n, i) {
  return n &amp; ~(1 &lt;&lt; i); // ~mask: every switch on except i
}
function toggleBit(n, i) {
  return n ^ (1 &lt;&lt; i);
}
const n = 13; // 1101
console.log(getBit(n, 2)); // 1
console.log(setBit(n, 1)); // 15: 1111
console.log(clearBit(n, 2)); // 9: 1001
console.log(toggleBit(n, 0)); // 12: 1100
console.log(n &amp; (n - 1)); // 12: lowest set bit cleared
console.log(n &amp; -n); // 1: only the lowest set bit kept</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q4. How do you use a bitmask to represent and enumerate subsets?</div>
  <div class="qa-answer">
    <p>For N items (practical up to about 20), each integer <code>mask</code> from 0 to 2<sup>N</sup> − 1 is one subset: switch i is on when item i is included. Loop over every mask, and inside, add <code>nums[i]</code> whenever <code>mask &amp; (1 &lt;&lt; i)</code> is non-zero. That gives 2<sup>N</sup> subsets in O(N · 2<sup>N</sup>) total time. To walk only the submasks of one mask, repeat <code>sub = (sub - 1) &amp; mask</code>. The same encoding is the state in bitmask DP (like TSP), where 2<sup>N</sup> states must fit in memory: about 1 million at N = 20.</p>
<pre><code class="language-js">function subsets(nums) {
  const maskCount = 1 &lt;&lt; nums.length; // 2^N
  const result = [];
  for (let mask = 0; mask &lt; maskCount; mask++) {
    const subset = [];
    for (let i = 0; i &lt; nums.length; i++) {
      if ((mask &amp; (1 &lt;&lt; i)) !== 0) {
        subset.push(nums[i]); // switch i on: item i is in
      }
    }
    result.push(subset);
  }
  return result;
}
console.log(subsets(["a", "b"])); // [ [], [ 'a' ], [ 'b' ], [ 'a', 'b' ] ]

function submasksOf(mask) {
  const found = [];
  let sub = mask;
  while (sub &gt; 0) {
    found.push(sub);
    sub = (sub - 1) &amp; mask; // next smaller submask
  }
  found.push(0); // the empty submask
  return found;
}
console.log(submasksOf(5)); // [ 5, 4, 1, 0 ]</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q5. What is the JavaScript 32-bit signed coercion trap with bitwise operators?</div>
  <div class="qa-answer">
    <p>Every JS bitwise operator first converts its operands to 32-bit signed integers. It drops the fraction toward zero, keeps only the lowest 32 switches, and reads switch 31 as the sign. So values from 2<sup>31</sup> up wrap: <code>1 &lt;&lt; 31</code> is −2147483648, <code>0xFFFFFFFF | 0</code> is −1, and NaN or Infinity become 0. Shift counts keep only their last 5 bits, so <code>1 &lt;&lt; 32</code> is 1. <code>&gt;&gt;</code> keeps the sign; <code>&gt;&gt;&gt;</code> fills with zeros and reads the result as unsigned, so <code>x &gt;&gt;&gt; 0</code> views a value as unsigned. For more than 32 bits, use BigInt (<code>1n &lt;&lt; 50n</code>). BigInt has no <code>&gt;&gt;&gt;</code> and can't be mixed with Number in one expression.</p>
<pre><code class="language-js">console.log(1 &lt;&lt; 31); // -2147483648
console.log(0xFFFFFFFF | 0); // -1
console.log((2 ** 32 + 5) | 0); // 5: high switches thrown away
console.log(NaN | 0); // 0
console.log(1 &lt;&lt; 32); // 1: shift count 32 acts as 0
console.log(-8 &gt;&gt; 1); // -4: sign kept
console.log(-8 &gt;&gt;&gt; 1); // 2147483644: zeros brought in
console.log((-8) &gt;&gt;&gt; 0); // 4294967288: unsigned view
console.log(1n &lt;&lt; 50n); // 1125899906842624n
try {
  console.log(1n &gt;&gt;&gt; 1n);
} catch (error) {
  console.log(error.name); // TypeError: BigInt has no &gt;&gt;&gt;
}</code></pre>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q6. Bitwise AND of a range: what is left &amp; (left + 1) &amp; … &amp; right?</div>
  <div class="qa-answer">
    <p><code>left &amp; (left + 1) &amp; … &amp; right</code>: AND every number from left to right. A switch survives only if it is on in <em>all</em> of them. Only the <strong>top switches that left and right share</strong> (their common prefix, call it P) never change across the range. Every switch below P gets wiped: left and right first differ at some switch, where left has 0 and right has 1, so the range contains both P0111… (all ones below) and P1000… (all zeros below), and those two alone AND to P followed by zeros. So slide both right until they are equal, then slide the result back.</p>
<pre><code class="language-js">function rangeBitwiseAnd(left, right) {
  let shifts = 0;
  while (left !== right) {
    left = left &gt;&gt; 1; // drop the lowest switch from both
    right = right &gt;&gt; 1;
    shifts++;
  }
  return left &lt;&lt; shifts; // the shared top switches, zeros below
}
console.log(rangeBitwiseAnd(5, 7)); // 4: 101 &amp; 110 &amp; 111 = 100
console.log(rangeBitwiseAnd(1, 2147483647)); // 0: nothing shared</code></pre>
<div class="diagram"><pre>answer  left   right   shifts
-       101    111     0
-       10     11      1
1       1      1       2      equal: shared prefix is 1
100     put back 2 zeros: 1 &lt;&lt; 2 = 100 = 4</pre></div>
    <p>Cost: at most 31 rounds, O(1) time and space. Checking every number would be O(right − left).</p>
  </div>
</div>
<div class="qa-block">
  <div class="qa-question">Q7. UTF-8 Validation: is this list of bytes valid UTF-8?</div>
  <div class="qa-answer">
    <p>UTF-8 stores each character in 1 to 4 bytes (a byte is 8 switches). The top switches of the first byte say how long the character is, and every following byte must start with <code>10</code>:</p>
<div class="diagram"><pre>bytes  first byte   following bytes
1      0xxxxxxx     -
2      110xxxxx     10xxxxxx
3      1110xxxx     10xxxxxx 10xxxxxx
4      11110xxx     10xxxxxx 10xxxxxx 10xxxxxx</pre></div>
    <p>Check each byte's top switches by shifting the rest away: <code>byte &gt;&gt; 5</code> leaves the top 3 switches, which must equal <code>0b110</code> for a 2-byte start.</p>
<pre><code class="language-js">function validUtf8(data) {
  let bytesStillNeeded = 0; // following bytes the current character still needs
  for (const value of data) {
    const byte = value &amp; 0xFF; // only the lowest 8 switches are the byte
    if (bytesStillNeeded === 0) {
      if ((byte &gt;&gt; 7) === 0) {
        bytesStillNeeded = 0; // 0xxxxxxx: a 1-byte character
      } else if ((byte &gt;&gt; 5) === 0b110) {
        bytesStillNeeded = 1; // 110xxxxx
      } else if ((byte &gt;&gt; 4) === 0b1110) {
        bytesStillNeeded = 2; // 1110xxxx
      } else if ((byte &gt;&gt; 3) === 0b11110) {
        bytesStillNeeded = 3; // 11110xxx
      } else {
        return false; // not a valid first byte
      }
    } else {
      if ((byte &gt;&gt; 6) !== 0b10) {
        return false; // a following byte must start with 10
      }
      bytesStillNeeded--;
    }
  }
  return bytesStillNeeded === 0; // the last character must be complete
}
console.log(validUtf8([197, 130, 1])); // true: 11000101 10000010, then 00000001
console.log(validUtf8([235, 140, 4])); // false: 3-byte start, but 4 is 00000100</code></pre>
    <p>This checks the byte <em>shape</em> only, which is what LeetCode 393 asks. A full UTF-8 validator also rejects overlong forms (first bytes C0 and C1), bytes F5–FF, and encoded surrogates (U+D800 to U+DFFF).</p>
    <p>Cost: O(n) time, one step per byte; O(1) space.</p>
  </div>
</div>
` },

  ]
});
