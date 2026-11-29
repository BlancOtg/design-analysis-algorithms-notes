/**
 * Study content for Chapter 1 of Levitin, "Introduction to the Design &
 * Analysis of Algorithms" (3rd ed.). Written from the lecture notes supplied
 * with this project.
 */

export const SECTIONS = [
  /* ------------------------------------------------------------------ 01 */
  {
    id: "intro",
    num: "01",
    group: "Foundations",
    title: "What is an algorithm?",
    tagline:
      "A finite, unambiguous recipe that turns a legitimate input into the required output — and the four requirements that make a recipe an algorithm.",
    html: `
      <p class="lead">An <strong>algorithm</strong> is a sequence of unambiguous instructions for solving a problem — that is, for obtaining a required output for any legitimate input in a finite amount of time.</p>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;font-family:var(--mono);font-size:13px;">
          <span class="tag">problem</span>
          <span aria-hidden="true" style="color:var(--warm)">→</span>
          <span class="tag" style="background:var(--accent);color:#f7f4ec;border-color:var(--accent)">algorithm</span>
          <span aria-hidden="true" style="color:var(--warm)">→</span>
          <span class="tag">input</span>
          <span aria-hidden="true" style="color:var(--muted)">/</span>
          <span class="tag">output</span>
        </div>
        <p class="small muted center" style="margin:12px 0 0">The algorithm is the middle link: a procedure that a “computer” follows to map input to output.</p>
      </div>

      <h2>The four requirements</h2>
      <p>“Recipe”, “process”, “method”, “technique”, “procedure” and “routine” are near-synonyms, but a genuine algorithm must satisfy all of the following.</p>

      <div class="grid two">
        <div class="mini-card">
          <span class="badge-num">01</span>
          <h4>Finiteness</h4>
          <p>It terminates after a finite number of steps. An endless procedure is not an algorithm.</p>
        </div>
        <div class="mini-card">
          <span class="badge-num">02</span>
          <h4>Definiteness</h4>
          <p>Every step is rigorously and unambiguously specified — no “pick a good value” instructions.</p>
        </div>
        <div class="mini-card">
          <span class="badge-num">03</span>
          <h4>Specified input &amp; output</h4>
          <p>Valid inputs are clearly described, and the expected output is defined well enough that correctness can be proved.</p>
        </div>
        <div class="mini-card">
          <span class="badge-num">04</span>
          <h4>Effectiveness</h4>
          <p>Each step is simple and basic enough to be carried out exactly, in principle by hand.</p>
        </div>
      </div>

      <h2>Points worth internalising</h2>
      <ul>
        <li>Each step of an algorithm should be <strong>unambiguous</strong>.</li>
        <li>The <strong>range of inputs</strong> for which the algorithm works must be specified carefully.</li>
        <li>The <strong>same algorithm can be represented in several different ways</strong> — pseudocode, a flowchart, a step-by-step list, real code.</li>
        <li>There may exist <strong>several algorithms for the same problem</strong>.</li>
        <li>Algorithms for one problem can rest on <strong>very different ideas</strong> and solve it at <strong>dramatically different speeds</strong>.</li>
        <li><strong>Correctness:</strong> for each correct input, the algorithm must produce the correct output.</li>
      </ul>

      <div class="callout cool">
        <strong>Why this matters</strong>
        <p>Two correct algorithms for the same problem are not interchangeable. On the same machine, a brute-force method and a clever one can differ by factors that grow with the input size — which is precisely why the rest of the course studies efficiency, not just correctness.</p>
      </div>

      <h2>Check yourself</h2>
      <details class="acc">
        <summary>Is “sort the list by repeatedly swapping neighbouring out-of-order pairs until nothing changes” an algorithm?</summary>
        <div class="acc-body">
          <p>Yes. It is finite (each pass reduces the number of inversions), definite (the comparison and swap are exactly specified), has declared input and output, and each step is effective. Its worst case is slow, but slowness is not a violation of the definition.</p>
        </div>
      </details>
      <details class="acc">
        <summary>Why is “gcd(0, 0)” left undefined in the gcd problem statement?</summary>
        <div class="acc-body">
          <p>The problem restricts inputs to <em>nonnegative integers, not both zero</em>. Every positive integer divides 0, so no greatest common divisor exists for the pair (0, 0) — the input domain has to exclude it for the problem to be well posed.</p>
        </div>
      </details>
    `,
  },

  /* ------------------------------------------------------------------ 02 */
  {
    id: "gcd",
    num: "02",
    group: "Foundations",
    title: "Euclid's algorithm",
    tagline:
      "The oldest algorithm still in use, built on one equality: gcd(m, n) = gcd(n, m mod n). Trace it step by step below.",
    html: `
      <p class="lead">Problem: find <code>gcd(m, n)</code>, the greatest common divisor of two nonnegative integers that are not both zero.</p>

      <p>Examples from the notes: <code>gcd(60, 24) = 12</code>, <code>gcd(60, 0) = 60</code>, and <code>gcd(0, 0)</code> is undefined.</p>

      <p>Euclid's algorithm applies the equality</p>
      <pre><code>gcd(m, n) = gcd(n, m mod n)</code></pre>
      <p>repeatedly until the second number becomes 0, which makes the problem trivial: <code>gcd(m, 0) = m</code>. For 60 and 24:</p>
      <pre><code>gcd(60, 24) = gcd(24, 12) = gcd(12, 0) = 12</code></pre>

      <h2>Two descriptions of the same algorithm</h2>
      <p>The notes give both a step-form description and pseudocode. They differ in style only — the same algorithm is expressible in several ways.</p>

      <div class="grid two">
        <div>
          <h3>Step form</h3>
          <ol class="small">
            <li>If <code>n = 0</code>, return <code>m</code> and stop; otherwise go to step 2.</li>
            <li>Divide <code>m</code> by <code>n</code> and assign the remainder to <code>r</code>.</li>
            <li>Assign the value of <code>n</code> to <code>m</code> and the value of <code>r</code> to <code>n</code>. Go to step 1.</li>
          </ol>
        </div>
        <div>
          <h3>Pseudocode</h3>
<pre><code><span class="kw">ALGORITHM</span> Euclid(m, n)
<span class="cm">// gcd of two nonnegative,</span>
<span class="cm">// not-both-zero integers</span>
<span class="kw">while</span> n ≠ 0 <span class="kw">do</span>
    r ← m <span class="kw">mod</span> n
    m ← n
    n ← r
<span class="kw">return</span> m</code></pre>
        </div>
      </div>

      <div class="widget" id="gcd-widget">
        <div class="widget-head">
          <span class="dot"></span><h3>Trace Euclid's algorithm</h3>
          <span class="hint">each click performs one loop iteration</span>
        </div>
        <div class="widget-body">
          <div class="controls">
            <div class="field"><label for="gcd-m">m</label><input id="gcd-m" type="number" min="0" value="60" /></div>
            <div class="field"><label for="gcd-n">n</label><input id="gcd-n" type="number" min="0" value="24" /></div>
            <button class="btn" id="gcd-step">Step</button>
            <button class="btn secondary" id="gcd-run">Run to end</button>
            <button class="btn secondary" id="gcd-reset">Reset</button>
          </div>
          <div class="readout" id="gcd-readout">Press “Step” to begin.</div>
          <div class="trace" id="gcd-trace"></div>
        </div>
      </div>

      <h2>Other methods for gcd(m, n)</h2>

      <h3>Consecutive integer checking</h3>
      <ol class="small">
        <li>Assign the value of <code>min{m, n}</code> to <code>t</code>.</li>
        <li>Divide <code>m</code> by <code>t</code>. If the remainder is 0, go to step 3; otherwise go to step 4.</li>
        <li>Divide <code>n</code> by <code>t</code>. If the remainder is 0, return <code>t</code> and stop; otherwise go to step 4.</li>
        <li>Decrease <code>t</code> by 1 and go to step 2.</li>
      </ol>
      <p class="small muted">This is correct and perfectly definiteness-respecting, but it can take on the order of <code>min(m, n)</code> trials — dramatically slower than Euclid on inputs such as consecutive Fibonacci numbers.</p>

      <h3>Middle-school procedure</h3>
      <ol class="small">
        <li>Find the prime factorization of <code>m</code>.</li>
        <li>Find the prime factorization of <code>n</code>.</li>
        <li>Find all the common prime factors.</li>
        <li>Compute the product of all the common prime factors and return it as <code>gcd(m, n)</code>.</li>
      </ol>

      <div class="callout">
        <strong>Is this an algorithm?</strong>
        <p>Not as stated. “Find the prime factorization” is not a definite, effective step: no method is specified for producing it, so definiteness (and effectiveness) fail. Supply a concrete factorization method and the procedure becomes an algorithm — an extremely inefficient one.</p>
      </div>

      <h2>Comparing the three</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Method</th><th>Idea</th><th>Rough cost</th><th>Algorithm as stated?</th></tr></thead>
          <tbody>
            <tr><td>Euclid</td><td>Repeated <code>m mod n</code></td><td>Very fast; logarithmic in the inputs</td><td>Yes</td></tr>
            <tr><td>Consecutive integer checking</td><td>Count down from <code>min(m, n)</code></td><td>Up to <code>min(m, n)</code> trials</td><td>Yes</td></tr>
            <tr><td>Middle-school</td><td>Common prime factors</td><td>Depends on factoring</td><td>No — steps underspecified</td></tr>
          </tbody>
        </table>
      </div>
    `,
    mount: "gcd",
  },

  /* ------------------------------------------------------------------ 03 */
  {
    id: "sieve",
    num: "03",
    group: "Foundations",
    title: "Sieve of Eratosthenes",
    tagline:
      "Generate every prime up to n by crossing out multiples — and see why the passes stop at √n.",
    html: `
      <p class="lead">Start with the list 2, 3, 4, …, n. On the first pass eliminate every multiple of 2 (4, 6, 8, …), then move to the next surviving number, 3, and eliminate its multiples, then 5, and so on. Whatever survives is prime.</p>

      <p>In the straightforward version some numbers are eliminated more than once — 6 is crossed out by the pass for 2 and again by the pass for 3. No pass for 4 is needed at all: 4 and all its multiples are multiples of 2 and were already removed.</p>

      <div class="callout cool">
        <strong>The stopping rule</strong>
        <p>If <code>p</code> is the number whose multiples are being eliminated, the first multiple worth considering is <code>p · p</code>: all smaller multiples <code>2p, …, (p−1)p</code> were already eliminated on earlier passes. Since <code>p · p</code> must not exceed <code>n</code>, the largest useful <code>p</code> is <code>⌊√n⌋</code>. Equivalently, loop while <code>p · p ≤ n</code>.</p>
      </div>

      <div class="widget" id="sieve-widget">
        <div class="widget-head">
          <span class="dot"></span><h3>Sieve up to n</h3>
          <span class="hint">watch each pass cross out its multiples</span>
        </div>
        <div class="widget-body">
          <div class="controls">
            <div class="field"><label for="sieve-n">n</label><input id="sieve-n" type="number" min="4" max="200" value="25" /></div>
            <button class="btn" id="sieve-pass">Next pass</button>
            <button class="btn secondary" id="sieve-run">Run all passes</button>
            <button class="btn secondary" id="sieve-reset">Reset</button>
          </div>
          <div class="readout" id="sieve-readout">Grid reset.</div>
          <div class="sieve-grid" id="sieve-grid"></div>
          <div class="stat-strip">
            <span>survivors <b id="sieve-count">0</b></span>
            <span>crossed out <b id="sieve-left">0</b></span>
            <span>useful passes up to <b id="sieve-limit">⌊√n⌋</b></span>
          </div>
        </div>
      </div>

      <h2>Pseudocode</h2>
<pre><code><span class="kw">ALGORITHM</span> Sieve(n)
<span class="cm">// Input: integer n ≥ 2</span>
<span class="cm">// Output: list of primes ≤ n</span>
<span class="kw">for</span> p ← 2 <span class="kw">to</span> n <span class="kw">do</span>      <span class="cm">// build the list</span>
    A[p] ← p
<span class="kw">for</span> p ← 2 <span class="kw">to</span> ⌊√n⌋ <span class="kw">do</span>   <span class="cm">// p cannot exceed ⌊√n⌋</span>
    <span class="kw">if</span> A[p] ≠ 0              <span class="cm">// p not already eliminated</span>
        j ← p · p             <span class="cm">// first multiple to strike</span>
        <span class="kw">while</span> j ≤ n <span class="kw">do</span>
            A[j] ← 0          <span class="cm">// mark as eliminated</span>
            j ← j + p
<span class="cm">// copy the survivors into L</span>
i ← 0
<span class="kw">for</span> p ← 2 <span class="kw">to</span> n <span class="kw">do</span>
    <span class="kw">if</span> A[p] ≠ 0
        L[i] ← A[p]
        i ← i + 1</code></pre>

      <h2>The trace for n = 25</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Pass</th><th>Survivors</th></tr></thead>
          <tbody>
            <tr><td>start</td><td class="num">2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25</td></tr>
            <tr><td>strike 2s</td><td class="num">2 3 5 7 9 11 13 15 17 19 21 23 25</td></tr>
            <tr><td>strike 3s</td><td class="num">2 3 5 7 11 13 17 19 23 25</td></tr>
            <tr><td>strike 5s</td><td class="num">2 3 5 7 11 13 17 19 23</td></tr>
          </tbody>
        </table>
      </div>
      <p class="small muted">No further passes are needed: they would only eliminate numbers already gone. The survivors are exactly the primes ≤ 25.</p>

      <div class="callout">
        <strong>Exam-style prompt</strong>
        <p>Why can the outer loop stop at ⌊√n⌋ rather than at n? Because if <code>p &gt; √n</code> then <code>p · p &gt; n</code>, so every multiple of <code>p</code> that is ≤ n has a cofactor smaller than <code>p</code> and has therefore been struck already.</p>
      </div>
    `,
    mount: "sieve",
  },

  /* ------------------------------------------------------------------ 04 */
  {
    id: "process",
    num: "04",
    group: "Foundations",
    title: "Design process & strategies",
    tagline:
      "From understanding the problem to proving correctness and analysing efficiency — plus the ten classic design techniques.",
    html: `
      <h2>Why study algorithms?</h2>
      <div class="grid two">
        <div class="mini-card">
          <h4>Theoretical importance</h4>
          <p>Algorithms are the core of computer science: the object that the rest of the discipline reasons about.</p>
        </div>
        <div class="mini-card">
          <h4>Practical importance</h4>
          <p>A practitioner's toolkit of known algorithms, and a framework for designing and analysing algorithms for new problems.</p>
        </div>
      </div>

      <h2>The algorithm design process</h2>
      <ol>
        <li><strong>Understand the problem.</strong></li>
        <li><strong>Ascertain the capabilities of the computational device</strong> — sequential versus parallel algorithms.</li>
        <li><strong>Choose between exact and approximate problem solving.</strong></li>
        <li><strong>Consider algorithm design techniques</strong> — a general strategy applicable across problems and areas of computing.</li>
        <li><strong>Design an algorithm and the data structures</strong> it needs.</li>
        <li><strong>Choose a method of specifying the algorithm</strong> — pseudocode, flowchart, code.</li>
        <li><strong>Prove correctness.</strong></li>
        <li><strong>Analyse efficiency</strong> — time and space, theoretically and empirically.</li>
        <li><strong>Ask whether a better algorithm exists</strong> — lower bounds, optimality.</li>
        <li><strong>Code the algorithm.</strong></li>
      </ol>

      <div class="callout cool">
        <strong>Exact vs approximate</strong>
        <p>For some problems no efficient exact algorithm is known — or an exact answer is unnecessary. Approximation is then a deliberate design decision, not a failure, but the error bound becomes part of the problem statement.</p>
      </div>

      <h2>Ten design techniques</h2>
      <div class="grid three keep">
        <div class="mini-card"><h4>Brute force</h4><p>Straightforward, exhaustive, usually obvious — and usually the baseline to beat.</p></div>
        <div class="mini-card"><h4>Divide &amp; conquer</h4><p>Split into independent subproblems, solve recursively, combine the answers.</p></div>
        <div class="mini-card"><h4>Decrease &amp; conquer</h4><p>Reduce the instance by a constant factor or a constant amount each step.</p></div>
        <div class="mini-card"><h4>Transform &amp; conquer</h4><p>Change the representation of the problem, then solve the easier version.</p></div>
        <div class="mini-card"><h4>Space &amp; time tradeoffs</h4><p>Spend memory to save time (or the reverse) — e.g. precomputed tables.</p></div>
        <div class="mini-card"><h4>Greedy approach</h4><p>Take the locally best choice at each step and never revisit it.</p></div>
        <div class="mini-card"><h4>Dynamic programming</h4><p>Solve overlapping subproblems once, store the results, reuse them.</p></div>
        <div class="mini-card"><h4>Iterative improvement</h4><p>Start with a feasible solution and repeatedly improve it.</p></div>
        <div class="mini-card"><h4>Backtracking</h4><p>Build candidates incrementally and abandon a partial solution as soon as it cannot succeed.</p></div>
        <div class="mini-card"><h4>Branch &amp; bound</h4><p>Search a solution tree, pruning branches that cannot beat the best known bound.</p></div>
      </div>

      <h2>Check yourself</h2>
      <details class="acc">
        <summary>Euclid's algorithm uses which design technique?</summary>
        <div class="acc-body"><p>Decrease and conquer: each iteration replaces <code>(m, n)</code> by the strictly smaller pair <code>(n, m mod n)</code>, reducing the instance's size.</p></div>
      </details>
      <details class="acc">
        <summary>What is a lower bound, and why does it matter?</summary>
        <div class="acc-body"><p>A lower bound says no algorithm of a given kind can do better than some cost on this problem. If your algorithm meets the lower bound, it is <em>optimal</em> — so there is no point searching for a faster one, only for a cheaper constant.</p></div>
      </details>
    `,
  },

  /* ------------------------------------------------------------------ 05 */
  {
    id: "problems",
    num: "05",
    group: "Problem types",
    title: "Important problem types",
    tagline: "The recurring cast: sorting, searching, strings, graphs, combinatorial, geometric and numerical problems.",
    html: `
      <p class="lead">Most of the algorithms in this course attack one of a small number of problem types. Recognising the type is often the fastest route to the right design technique.</p>

      <div class="grid two">
        <div class="card">
          <h3>Sorting</h3>
          <p>Rearrange the items of a list in ascending order. Input: a sequence of <code>n</code> numbers <code>&lt;a₁, a₂, …, aₙ&gt;</code>. Output: a reordering <code>&lt;a′₁, a′₂, …, a′ₙ&gt;</code> with <code>a′₁ ≤ a′₂ ≤ … ≤ a′ₙ</code>.</p>
          <p class="small muted">Why it matters: sorting helps searching, and it is a key subroutine inside many other algorithms.</p>
        </div>
        <div class="card">
          <h3>Searching</h3>
          <p>Find a given value — the <strong>search key</strong> — in a given set. Examples: sequential search, binary search.</p>
        </div>
        <div class="card">
          <h3>String processing</h3>
          <p>A string is a sequence of characters from an alphabet. <strong>String matching</strong> searches for a word or pattern in a text: finding a phrase on the web, or a short read in a reference genome.</p>
        </div>
        <div class="card">
          <h3>Graph problems</h3>
          <p>A graph is a collection of points (vertices), some connected by line segments (edges). It models the web, communication networks, project schedules. Algorithms: traversal, shortest paths, topological sorting.</p>
        </div>
        <div class="card">
          <h3>Combinatorial problems</h3>
          <p>Find a permutation, combination or subset with a required property — the natural home of backtracking and branch &amp; bound.</p>
        </div>
        <div class="card">
          <h3>Geometric &amp; numerical</h3>
          <p>Geometric problems deal with points, lines, polygons and proximity. Numerical problems compute continuous quantities — roots, integrals, systems of equations — where approximation is often unavoidable.</p>
        </div>
      </div>

    `,
  },

  /* ------------------------------------------------------------------ 06 */
  {
    id: "sorting",
    num: "06",
    group: "Problem types",
    title: "Sorting & selection sort",
    tagline: "Keys, stability, in-place sorting — and a visual, counted run of selection sort.",
    html: `
      <p class="lead">Sorting rearranges the items of a given list in ascending order. Its cost is usually measured by the <strong>number of key comparisons</strong>.</p>

      <h2>Vocabulary</h2>
      <ul>
        <li><strong>Sorting key</strong> — a specially chosen piece of information used to guide the sorting, e.g. sorting student records by name.</li>
        <li><strong>Stability</strong> — a sorting algorithm is stable if it preserves the relative order of any two equal elements in the input.</li>
        <li><strong>In place</strong> — the algorithm needs no extra memory beyond a few units, so it sorts inside the array it was given.</li>
      </ul>

      <p class="small muted">Algorithms you will meet: selection sort, bubble sort, insertion sort, merge sort, heap sort.</p>

      <h2>Selection sort</h2>
<pre><code><span class="kw">ALGORITHM</span> SelectionSort(A[0..n-1])
<span class="cm">// Input: array of orderable elements</span>
<span class="cm">// Output: array sorted in ascending order</span>
<span class="kw">for</span> i ← 0 <span class="kw">to</span> n − 2 <span class="kw">do</span>
    min ← i
    <span class="kw">for</span> j ← i + 1 <span class="kw">to</span> n − 1 <span class="kw">do</span>
        <span class="kw">if</span> A[j] &lt; A[min]
            min ← j
    <span class="kw">swap</span> A[i] <span class="kw">and</span> A[min]</code></pre>

      <p>The outer loop fixes positions left to right. For each position <code>i</code> the inner loop scans the unsorted tail for the smallest remaining element, then one swap puts it in place. The number of key comparisons is</p>
      <pre><code>(n − 1) + (n − 2) + … + 1 = n(n − 1) / 2</code></pre>
      <p>for <em>every</em> input of size <code>n</code> — selection sort does not benefit from an already sorted array.</p>

      <div class="widget" id="sort-widget">
        <div class="widget-head">
          <span class="dot"></span><h3>Selection sort, step by step</h3>
          <span class="hint">green = final position</span>
        </div>
        <div class="widget-body">
          <div class="controls">
            <div class="field"><label for="sort-input">values</label><input id="sort-input" type="text" value="29, 10, 14, 37, 13" style="width:200px" /></div>
            <button class="btn" id="sort-play">Play</button>
            <button class="btn secondary" id="sort-next">One comparison</button>
            <button class="btn secondary" id="sort-shuffle">Shuffle</button>
          </div>
          <div class="array-row" id="sort-row"></div>
          <div class="readout" id="sort-readout">Press “Play” for the animation, or step one comparison at a time.</div>
          <div class="stat-strip">
            <span>comparisons <b id="sort-comps">0</b></span>
            <span>swaps <b id="sort-swaps">0</b></span>
            <span>expected n(n−1)/2 <b id="sort-expect">0</b></span>
          </div>
        </div>
      </div>

      <div class="callout">
        <strong>Stability warning</strong>
        <p>Plain selection sort is <em>not</em> stable: the long-distance swap can move an element past an equal one. It <em>is</em> in place — only a constant number of extra variables are used.</p>
      </div>
    `,
    mount: "sort",
  },

  /* ------------------------------------------------------------------ 07 */
  {
    id: "searching",
    num: "07",
    group: "Problem types",
    title: "Searching",
    tagline: "Sequential versus binary search — logarithmic speed from one sorted-array precondition.",
    html: `
      <p class="lead">Searching means finding a given value, the <strong>search key</strong>, in a given set. The notes name sequential search and binary search.</p>

      <h2>Sequential search</h2>
      <p>Compare the key with the first element, then the second, and so on until it is found or the list is exhausted. It works on any list, sorted or not, and costs up to <code>n</code> comparisons.</p>

      <h2>Binary search</h2>
      <p>Binary search is a very efficient algorithm for searching a <strong>sorted</strong> array. Compare the key <code>K</code> with the middle element <code>A[m]</code>: if they are equal, stop successfully; otherwise continue the same way in the left half if <code>K &lt; A[m]</code>, or in the right half if <code>K &gt; A[m]</code>.</p>

<pre><code><span class="kw">ALGORITHM</span> BinarySearch(A[0..n-1], K)
<span class="cm">// Input: sorted array, search key K</span>
<span class="cm">// Output: index of K, or −1</span>
l ← 0; r ← n − 1
<span class="kw">while</span> l ≤ r <span class="kw">do</span>
    m ← ⌊(l + r) / 2⌋
    <span class="kw">if</span> K = A[m] <span class="kw">return</span> m
    <span class="kw">else if</span> K &lt; A[m] r ← m − 1
    <span class="kw">else</span> l ← m + 1
<span class="kw">return</span> −1</code></pre>

      <div class="widget" id="search-widget">
        <div class="widget-head">
          <span class="dot"></span><h3>Binary search in a sorted array</h3>
          <span class="hint">the shaded block is the live search range</span>
        </div>
        <div class="widget-body">
          <div class="controls">
            <div class="field"><label for="bs-key">search key</label><input id="bs-key" type="number" value="44" /></div>
            <button class="btn" id="bs-step">Step</button>
            <button class="btn secondary" id="bs-run">Run</button>
            <button class="btn secondary" id="bs-reset">Reset</button>
          </div>
          <div class="bs-track" id="bs-track"></div>
          <div class="readout" id="bs-readout">Choose a key and step through the halving.</div>
          <div class="stat-strip">
            <span>comparisons <b id="bs-comps">0</b></span>
            <span>range <b id="bs-range">0 … 0</b></span>
          </div>
        </div>
      </div>

      <div class="callout cool">
        <strong>Why it is fast</strong>
        <p>The range at least halves each iteration, so at most about <code>⌈log₂ n⌉</code> comparisons are needed. For a million sorted records that is roughly 20 comparisons instead of a million. The price is the sorted-array precondition — and an array, since linked lists cannot be halved by index in constant time.</p>
      </div>
    `,
    mount: "search",
  },

  /* ------------------------------------------------------------------ 08 */
  {
    id: "structures",
    num: "08",
    group: "Data structures",
    title: "Fundamental data structures",
    tagline: "Lists, stacks, queues, heaps, graphs, trees, sets — the containers the algorithms stand on.",
    html: `
      <p class="lead">The notes list the fundamentals: list (array, linked list, string), stack, queue, priority queue / heap, graph, tree and binary tree, set and dictionary.</p>

      <h2>Arrays vs linked lists</h2>
      <p>An <strong>array</strong> is a sequence of <code>n</code> items of the same data type stored contiguously in memory and accessed by index. A <strong>linked list</strong> is a sequence of zero or more nodes, each holding data and one or more pointers: a singly linked list has a <em>next</em> pointer, a doubly linked list has <em>next</em> and <em>previous</em>.</p>

      <div class="table-wrap">
        <table>
          <thead><tr><th></th><th>Array</th><th>Linked list</th></tr></thead>
          <tbody>
            <tr><td>Length</td><td>Fixed — memory reserved in advance</td><td>Dynamic</td></tr>
            <tr><td>Memory</td><td>Contiguous locations</td><td>Arbitrary locations</td></tr>
            <tr><td>Access</td><td>Direct, by index</td><td>By following links</td></tr>
            <tr><td>Insert / delete</td><td>Shifting needed</td><td>Pointer surgery</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Stacks and queues</h2>
      <div class="grid two">
        <div class="mini-card">
          <h4>Stack — LIFO</h4>
          <p>Like a stack of plates: insertion and deletion happen only at the top. Two operations: <code>push</code> and <code>pop</code>.</p>
        </div>
        <div class="mini-card">
          <h4>Queue — FIFO</h4>
          <p>Like customers waiting for service: enqueue at the rear, dequeue from the front. Operations: <code>enqueue</code>, <code>dequeue</code>.</p>
        </div>
      </div>

      <h2>Priority queue and heap</h2>
      <p>A priority queue maintains a set of elements, each with a key or priority, supporting: finding the highest-priority element, deleting it, and inserting a new element. It is typically implemented with a <strong>heap</strong>, which keeps these operations fast. Classic use: scheduling jobs on a shared computer.</p>

      <h2>Sets, dictionaries, graphs, trees</h2>
      <p>A <strong>set</strong> is an unordered collection with no duplicates; a <strong>dictionary</strong> stores key–value pairs and looks values up by key. <strong>Graphs</strong> and <strong>trees</strong> are covered in the next two sections.</p>

      <div class="callout">
        <strong>Design point</strong>
        <p>Choosing the data structure is part of designing the algorithm. The same abstract operation — “find the largest remaining item” — is a linear scan on an unsorted array and near-constant work on a heap, which changes the algorithm's whole cost profile.</p>
      </div>
    `,
  },

  /* ------------------------------------------------------------------ 09 */
  {
    id: "graphs",
    num: "09",
    group: "Data structures",
    title: "Graphs",
    tagline: "Vertices, edges, matrices versus lists, paths, connectivity, cycles — and the DAG.",
    html: `
      <p class="lead">Informally, a graph is a collection of points called <strong>vertices</strong>, some of which are connected by line segments called <strong>edges</strong>. Formally, <code>G = &lt;V, E&gt;</code> is a finite set <code>V</code> of vertices together with a set <code>E</code> of vertex pairs, the edges.</p>

      <p>Graphs model the web, communication networks and project schedules. The classic algorithms on them are traversal, shortest paths and topological sorting.</p>

      <div class="grid two">
        <div class="mini-card"><h4>Undirected</h4><p>Edges are unordered pairs: <code>{u, v}</code> connects both ways.</p></div>
        <div class="mini-card"><h4>Directed (digraph)</h4><p>Edges are ordered pairs <code>(u, v)</code>: an arrow from u to v only.</p></div>
      </div>

      <h2>How many edges?</h2>
      <p>In an undirected graph with <code>|V|</code> vertices, every unordered pair contributes at most one edge, so the maximum is</p>
      <pre><code>|V| · (|V| − 1) / 2</code></pre>
      <p>A graph in which every pair of vertices is connected by an edge is <strong>complete</strong>, written <code>K<sub>|V|</sub></code>. Dense graphs have close to the maximum number of edges; sparse graphs have far fewer.</p>

      <h2>Representation</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th></th><th>Adjacency matrix</th><th>Adjacency linked lists</th></tr></thead>
          <tbody>
            <tr><td>Shape</td><td><code>n × n</code> boolean matrix</td><td>One list per vertex</td></tr>
            <tr><td>Entry</td><td>1 if an edge runs from vertex <code>i</code> to <code>j</code>, else 0</td><td>Every vertex adjacent to that list's vertex</td></tr>
            <tr><td>Note</td><td>Symmetric for undirected graphs</td><td>Space proportional to edges</td></tr>
          </tbody>
        </table>
      </div>

      <div class="callout">
        <strong>A question from the notes</strong>
        <p>Which structure would you use for a 100-node <em>star</em> graph? Adjacency lists: the matrix would waste 10,000 cells on 99 edges, while the lists store only the edges that exist. Matrices win when the graph is dense or when you need constant-time “is there an edge?” tests.</p>
      </div>

      <h2>Weighted graphs</h2>
      <p>Graphs or digraphs with numbers assigned to the edges — distances, costs, capacities. Shortest-path problems live here.</p>

      <h2>Paths and connectivity</h2>
      <ul>
        <li>A <strong>path</strong> from <code>u</code> to <code>v</code> is a sequence of adjacent vertices that starts at <code>u</code> and ends at <code>v</code>.</li>
        <li>A path is <strong>simple</strong> if all its edges are distinct.</li>
        <li><strong>Path length</strong> is the number of edges — equivalently, the number of vertices minus one.</li>
        <li>A graph is <strong>connected</strong> if for every pair of vertices <code>u, v</code> there is a path from <code>u</code> to <code>v</code>.</li>
        <li>A <strong>connected component</strong> is a maximum connected subgraph of a given graph.</li>
      </ul>

      <h2>Acyclicity</h2>
      <ul>
        <li>A <strong>cycle</strong> is a simple path of positive length that starts and ends at the same vertex.</li>
        <li>An <strong>acyclic</strong> graph has no cycles.</li>
        <li>A <strong>DAG</strong> is a directed acyclic graph — the structure behind dependency ordering and topological sort.</li>
      </ul>

      <details class="acc">
        <summary>Quick check: is a single vertex with a self-loop acyclic?</summary>
        <div class="acc-body"><p>No. A self-loop is a cycle of length 1, so the graph is not acyclic.</p></div>
      </details>
    `,
  },

  /* ------------------------------------------------------------------ 10 */
  {
    id: "trees",
    num: "10",
    group: "Data structures",
    title: "Trees",
    tagline: "Connected acyclic graphs, rooted-tree anatomy, binary search trees and their height bounds.",
    html: `
      <p class="lead">A <strong>tree</strong> (or free tree) is a connected acyclic graph. A <strong>forest</strong> is a graph with no cycles that need not be connected — in other words, a collection of trees.</p>

      <div class="callout cool">
        <strong>Why exactly one path?</strong>
        <p>Connectivity guarantees at least one path between any two vertices. If two distinct simple paths existed, their union would contain a cycle, contradicting acyclicity. With <code>|V|</code> vertices a tree always has <code>|E| = |V| − 1</code> edges.</p>
      </div>

      <p>Because there is exactly one simple path between any two vertices, you may pick any vertex and declare it the <strong>root</strong>, turning the free tree into a <strong>rooted tree</strong> with <strong>levels</strong>.</p>

      <h2>Anatomy of a rooted tree</h2>
      <div class="grid two">
        <div class="mini-card"><h4>Ancestors</h4><p>For a vertex <code>v</code>, all vertices on the simple path from the root to <code>v</code>.</p></div>
        <div class="mini-card"><h4>Descendants</h4><p>All vertices for which <code>v</code> is an ancestor.</p></div>
        <div class="mini-card"><h4>Parent, child, siblings</h4><p>If <code>(u, v)</code> is the last edge on the root-to-<code>v</code> path, <code>u</code> is the parent and <code>v</code> a child. Vertices sharing a parent are siblings.</p></div>
        <div class="mini-card"><h4>Leaf</h4><p>A vertex without children.</p></div>
        <div class="mini-card"><h4>Subtree</h4><p>A vertex <code>v</code> together with all its descendants is the subtree rooted at <code>v</code>.</p></div>
        <div class="mini-card"><h4>Depth and height</h4><p><strong>Depth</strong> of a vertex: length of the path from the root to it. <strong>Height</strong> of a tree: length of the longest root-to-leaf path.</p></div>
      </div>

      <h2>Ordered, binary and search trees</h2>
      <ul>
        <li>An <strong>ordered tree</strong> is a rooted tree in which the children of every vertex are ordered.</li>
        <li>A <strong>binary tree</strong> is an ordered tree where each vertex has at most two children, each designated as a left or a right child.</li>
        <li>A <strong>binary search tree</strong> assigns a number to each vertex such that the value at every vertex is larger than all values in its left subtree and smaller than all values in its right subtree.</li>
      </ul>

      <div class="table-wrap">
        <table>
          <thead><tr><th>Structure</th><th>Defining condition</th></tr></thead>
          <tbody>
            <tr><td>Free tree</td><td>Connected and acyclic</td></tr>
            <tr><td>Forest</td><td>Acyclic, possibly disconnected</td></tr>
            <tr><td>Rooted tree</td><td>A free tree with a chosen root and levels</td></tr>
            <tr><td>Ordered tree</td><td>Rooted tree with ordered children</td></tr>
            <tr><td>Binary tree</td><td>Ordered tree, at most two children each, left/right designated</td></tr>
            <tr><td>BST</td><td>Binary tree with the left &lt; parent &lt; right ordering property</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Height of a binary tree</h2>
      <p>For a binary tree with <code>h</code> the height and <code>n</code> the number of vertices,</p>
      <pre><code>⌊log₂ n⌋ ≤ h ≤ n − 1</code></pre>
      <p>The lower bound is the perfectly balanced case; the upper bound is the degenerate “chain” where every vertex has exactly one child. This is why a BST's height — and therefore its search cost — depends on insertion order, and why balanced trees exist.</p>

      <div class="callout">
        <strong>Worth remembering</strong>
        <p>Searching a BST costs <code>O(h)</code>. Balanced, that is logarithmic; degenerate, it degrades to the linear scan of a linked list.</p>
      </div>
    `,
  },

  /* ------------------------------------------------------------------ 11 */
  {
    id: "cards",
    num: "11",
    group: "Practice",
    title: "Flashcards",
    tagline: "Twenty terms from the chapter. Flip, shuffle, and mark the ones that need another pass.",
    html: `<p class="lead">Click a card to reveal the answer. Use <em>Got it</em> or <em>Review</em> to sort the deck — the counters keep score for this session only.</p>`,
    mount: "cards",
  },

  /* ------------------------------------------------------------------ 12 */
  {
    id: "quiz",
    num: "12",
    group: "Practice",
    title: "Chapter quiz",
    tagline: "Twelve questions with explanations. Your best score is saved in this browser.",
    html: `<p class="lead">One option per question; the answer is explained as soon as you choose. Your best score is remembered locally.</p>`,
    mount: "quiz",
  },

  /* ------------------------------------------------------------------ 13 */
  {
    id: "notes",
    num: "13",
    group: "Practice",
    title: "Your notes",
    tagline:
      "A place to extend the guide: worked examples, lecture asides, questions to chase up. Saved in this browser.",
    html: `<p class="lead">The sections above are fixed; this one grows with you. Add a titled note for anything the chapter does not spell out — a derivation you worked through, a counterexample you found, or a question worth asking next lecture.</p>
      <p class="small muted">Notes are kept in this browser's local storage, not on a server. Clearing site data or using another browser or device means starting over, so keep anything precious elsewhere too.</p>`,
    mount: "notes",
  },

  /* ------------------------------------------------------------------ 14 */
  {
    id: "library",
    num: "14",
    group: "Library",
    title: "Import a PDF",
    tagline:
      "Drop in any PDF: its text is extracted here, headings are detected, and the document is split into chapters automatically.",
    html: `<p class="lead">Bring your own material. The importer reads the PDF's text layer, groups the content into lines and paragraphs, then looks for chapter boundaries — explicit markers such as “Chapter 4” first, then top-level numbered headings, then the largest-font headings on the page.</p>
      <div class="grid three keep">
        <div class="mini-card"><h4>1 · Extract</h4><p>Every page is read with pdf.js on this device. Nothing is uploaded anywhere.</p></div>
        <div class="mini-card"><h4>2 · Split</h4><p>Chapter markers and heading size decide where one chapter ends and the next begins.</p></div>
        <div class="mini-card"><h4>3 · Read</h4><p>Chapters list their page range and word count; open one to read the assembled text.</p></div>
      </div>
      <p class="small muted">Automatic splitting is a heuristic, not a guarantee. A book with clear “Chapter N” headings splits cleanly; a slide deck usually falls back to page groups; a scanned PDF without a text layer has nothing to split.</p>
      <h2>Fixing a split</h2>
      <p>Open a chapter and use the toolbar above its text:</p>
      <ul>
        <li><strong>Rename</strong> — retitle a chapter; the text is rebuilt from the stored pages.</li>
        <li><strong>Starts at page</strong> — move the boundary. Pages shift from the previous chapter (or to the next one), and a chapter can never start before the one above it or after the one below it.</li>
        <li><strong>Merge</strong> — fold a neighbouring chapter in, joining their page ranges under one title.</li>
      </ul>
      <p class="small muted">Edits are saved to this browser immediately and survive a reload. Each PDF is fingerprinted with SHA-256 on import, so importing the same file twice is refused rather than listed twice.</p>`,
    mount: "library",
  },
];

export const FLASHCARDS = [
  { q: "Define an algorithm.", a: "A sequence of unambiguous instructions for solving a problem — obtaining a required output for any legitimate input in a finite amount of time." },
  { q: "Name the four requirements for an algorithm.", a: "Finiteness, definiteness, clearly specified input and output, and effectiveness." },
  { q: "What does definiteness mean?", a: "Every step is rigorously and unambiguously specified, so there is no room for interpretation." },
  { q: "What does effectiveness mean?", a: "Each step is sufficiently simple and basic to be carried out exactly." },
  { q: "State the equality behind Euclid's algorithm.", a: "gcd(m, n) = gcd(n, m mod n), applied until the second number is 0; then gcd(m, 0) = m." },
  { q: "Why is gcd(0, 0) undefined?", a: "Every positive integer divides 0, so no greatest common divisor exists. The problem domain excludes the pair." },
  { q: "Which gcd method counts down from min(m, n)?", a: "Consecutive integer checking: test t = min(m, n), then t − 1, and so on until both divide evenly." },
  { q: "Why is the middle-school gcd procedure not an algorithm as stated?", a: "It says “find the prime factorization” without specifying how — the step is neither definite nor effective." },
  { q: "In the Sieve of Eratosthenes, why start striking at p · p?", a: "All smaller multiples 2p, …, (p−1)p have already been eliminated on earlier passes." },
  { q: "Why can the sieve's outer loop stop at ⌊√n⌋?", a: "If p · p > n, every multiple of p up to n has a smaller cofactor and was already struck." },
  { q: "What is a sorting key?", a: "A specially chosen piece of information used to guide sorting, e.g. sorting student records by name." },
  { q: "Define stability in sorting.", a: "A stable sort preserves the relative order of any two equal elements from the input." },
  { q: "Define an in-place sorting algorithm.", a: "One that needs no extra memory beyond a few units — it rearranges elements within the given array." },
  { q: "How many key comparisons does selection sort always make?", a: "n(n − 1)/2, regardless of the input's initial order." },
  { q: "What precondition does binary search need, and what is its cost?", a: "A sorted array; about ⌈log₂ n⌉ comparisons because the live range halves each step." },
  { q: "Stack versus queue?", a: "Stack is LIFO with push/pop at the top; queue is FIFO with enqueue at the rear and dequeue at the front." },
  { q: "Which three operations define a priority queue?", a: "Find the highest-priority element, delete it, and insert a new element (typically implemented with a heap)." },
  { q: "Maximum number of edges in an undirected graph with |V| vertices?", a: "|V|(|V| − 1)/2, achieved by the complete graph K|V|." },
  { q: "How many edges does a tree with |V| vertices have?", a: "Exactly |V| − 1." },
  { q: "Give the height bounds for a binary tree of size n.", a: "⌊log₂ n⌋ ≤ h ≤ n − 1." },
];

export const QUIZ = [
  {
    q: "An algorithm must terminate after a finite number of steps. Which requirement is this?",
    options: ["Definiteness", "Effectiveness", "Finiteness", "Correctness"],
    answer: 2,
    why: "Finiteness is the termination requirement. Definiteness concerns unambiguous steps; effectiveness concerns how basic they are.",
  },
  {
    q: "gcd(60, 24) using Euclid's algorithm passes through which sequence?",
    options: ["gcd(60,24) → gcd(24,12) → gcd(12,0) = 12", "gcd(60,24) → gcd(36,24) → gcd(24,12) = 12", "gcd(60,24) → gcd(30,12) → gcd(6,0) = 6", "gcd(60,24) → gcd(24,36) → gcd(12,24) = 12"],
    answer: 0,
    why: "Euclid replaces (m, n) by (n, m mod n): 60 mod 24 = 12, then 24 mod 12 = 0, so gcd(12, 0) = 12.",
  },
  {
    q: "For n = 100, which passes does the Sieve of Eratosthenes actually need?",
    options: ["Multiples of 2 through 100", "Multiples of 2, 3, 5 and 7", "Multiples of 2 through 10", "Only multiples of 2"],
    answer: 1,
    why: "The loop runs while p ≤ ⌊√100⌋ = 10, but only for surviving p: 2, 3, 5, 7, 9 — and 9 is already eliminated, so the useful passes are 2, 3, 5, 7.",
  },
  {
    q: "Which pair is a genuine design technique pair from the chapter's list?",
    options: ["Divide and conquer, greedy approach", "Compilation and linking", "Encryption and hashing", "Recursion and iteration"],
    answer: 0,
    why: "The chapter lists brute force, divide and conquer, decrease and conquer, transform and conquer, space/time tradeoffs, greedy, dynamic programming, iterative improvement, backtracking and branch and bound.",
  },
  {
    q: "Selection sort's number of key comparisons on an already sorted array of 10 elements is:",
    options: ["9", "45", "10", "0"],
    answer: 1,
    why: "Selection sort always performs n(n−1)/2 comparisons: 10·9/2 = 45. It has no early exit.",
  },
  {
    q: "Which statement about selection sort is true?",
    options: ["It is stable and not in place", "It is in place but not stable", "It is both stable and in place", "It is neither in place nor stable"],
    answer: 1,
    why: "It uses only constant extra memory (in place), but the long-distance swap can reorder equal elements, so it is not stable.",
  },
  {
    q: "Binary search on a sorted array of 1,024 elements needs at most about:",
    options: ["512 comparisons", "32 comparisons", "10 comparisons", "1,024 comparisons"],
    answer: 2,
    why: "log₂ 1024 = 10, since the search range halves each iteration.",
  },
  {
    q: "Which graph representation is better for a 100-node star graph?",
    options: ["Adjacency matrix, because it is symmetric", "Adjacency lists, because the graph is sparse", "Adjacency matrix, because lookups are constant time", "They use exactly the same space"],
    answer: 1,
    why: "A star has 99 edges, so lists store ~99 entries while the matrix stores 10,000 cells — almost all zeros.",
  },
  {
    q: "A graph is connected if:",
    options: ["It has |V| − 1 edges", "Every pair of vertices is joined by a path", "It has no cycles", "Every vertex has the same degree"],
    answer: 1,
    why: "Connectivity is the existence of a path between every pair of vertices. “No cycles” is acyclicity, and |V| − 1 edges alone does not guarantee connectivity.",
  },
  {
    q: "In a rooted tree, the length of the longest simple path from the root to a leaf is the:",
    options: ["Depth of the tree", "Level of the root", "Height of the tree", "Degree of the root"],
    answer: 2,
    why: "That is the height. Depth is defined per vertex as the length of the path from the root to that vertex.",
  },
  {
    q: "Which condition defines a binary search tree?",
    options: [
      "Every vertex has exactly two children",
      "Each value is larger than all values in its left subtree and smaller than all in its right subtree",
      "The tree is complete and perfectly balanced",
      "In-order traversal visits the leaves first",
    ],
    answer: 1,
    why: "The BST property is the ordering condition. Height balance is a separate, optional property.",
  },
  {
    q: "A stack and a queue differ in that:",
    options: ["A stack is FIFO, a queue is LIFO", "A stack is LIFO, a queue is FIFO", "Both are LIFO but a queue allows deletion anywhere", "Both are FIFO but a stack allows insertion anywhere"],
    answer: 1,
    why: "Push/pop happen at the top of a stack (last in, first out); a queue enqueues at the rear and dequeues at the front (first in, first out).",
  },
];
