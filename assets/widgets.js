/** Interactive widgets for the chapter sections. */

const $ = (sel, root = document) => root.querySelector(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function readout(el, html) {
  el.innerHTML = html;
}

function cell(text, cls = "", index, indexLabel) {
  const d = document.createElement("div");
  d.className = "cell " + cls;
  d.textContent = text;
  if (index !== undefined) {
    const s = document.createElement("span");
    s.className = "idx";
    s.textContent = indexLabel || index;
    d.appendChild(s);
  }
  return d;
}

/* ------------------------------------------------------------------ GCD */
function mountGcd(root) {
  const mInput = $("#gcd-m", root);
  const nInput = $("#gcd-n", root);
  const out = $("#gcd-readout", root);
  const traceEl = $("#gcd-trace", root);
  const stepBtn = $("#gcd-step", root);
  const runBtn = $("#gcd-run", root);
  const resetBtn = $("#gcd-reset", root);

  let m = 0, n = 0, running = false, done = false;

  function reset() {
    const a = Math.abs(parseInt(mInput.value, 10));
    const b = Math.abs(parseInt(nInput.value, 10));
    const okA = Number.isFinite(a) ? a : NaN;
    const okB = Number.isFinite(b) ? b : NaN;
    m = okA; n = okB;
    traceEl.innerHTML = "";
    done = false;
    running = false;
    stepBtn.disabled = runBtn.disabled = false;
    if (!Number.isFinite(m) || !Number.isFinite(n)) {
      readout(out, "Enter two nonnegative integers.");
      done = true;
      return;
    }
    if (m === 0 && n === 0) {
      readout(out, "<b>gcd(0, 0)</b> is undefined — every positive integer divides 0, so no greatest divisor exists. Try another pair.");
      done = true;
      return;
    }
    out.innerHTML = `Start: <b>gcd(${m}, ${n})</b>. Press “Step”.`;
  }

  function step() {
    if (done) return false;
    if (n === 0) {
      readout(out, `n = 0, and <b>gcd(${m}, 0) = ${m}</b>. Done — the answer is <b>${m}</b>.`);
      done = true;
      stepBtn.disabled = runBtn.disabled = true;
      return false;
    }
    const r = m % n;
    const line = document.createElement("div");
    line.className = "trace-step";
    line.innerHTML = `gcd(${m}, ${n}) &nbsp;=&nbsp; gcd(${n}, ${m} mod ${n}) = gcd(${n}, ${r})`;
    traceEl.appendChild(line);
    readout(out, `<b>${m} mod ${n} = ${r}</b> &nbsp;→&nbsp; m ← ${n}, n ← ${r}`);
    m = n;
    n = r;
    if (n === 0) {
      const fin = document.createElement("div");
      fin.className = "trace-step final";
      fin.textContent = `gcd = ${m}`;
      traceEl.appendChild(fin);
      done = true;
      stepBtn.disabled = runBtn.disabled = true;
    }
    return true;
  }

  stepBtn.addEventListener("click", step);
  runBtn.addEventListener("click", async () => {
    if (running) return;
    running = true;
    let guard = 0;
    while (!done && guard++ < 500) {
      step();
      await sleep(320);
    }
    running = false;
  });
  resetBtn.addEventListener("click", reset);
  mInput.addEventListener("change", reset);
  nInput.addEventListener("change", reset);

  reset();
}

/* ---------------------------------------------------------------- SIEVE */
function mountSieve(root) {
  const nInput = $("#sieve-n", root);
  const grid = $("#sieve-grid", root);
  const out = $("#sieve-readout", root);
  const countEl = $("#sieve-count", root);
  const leftEl = $("#sieve-left", root);
  const limitEl = $("#sieve-limit", root);
  const passBtn = $("#sieve-pass", root);
  const runBtn = $("#sieve-run", root);
  const resetBtn = $("#sieve-reset", root);

  let n = 25;
  let eliminated = new Set();
  let nextP = 2;
  let running = false;

  const limit = () => Math.floor(Math.sqrt(n));

  function paint(showPrimes = false) {
    grid.querySelectorAll(".sieve-cell").forEach((c) => {
      const v = Number(c.dataset.v);
      c.className = "sieve-cell";
      if (eliminated.has(v)) c.classList.add("out");
      else if (showPrimes) c.classList.add("prime");
    });
    countEl.textContent = n - 1 - eliminated.size;
    leftEl.textContent = eliminated.size;
    limitEl.textContent = `⌊√${n}⌋ = ${limit()}`;
  }

  function reset() {
    n = Math.min(200, Math.max(4, parseInt(nInput.value, 10) || 25));
    nInput.value = n;
    eliminated = new Set();
    nextP = 2;
    running = false;
    passBtn.disabled = runBtn.disabled = false;
    grid.innerHTML = "";
    grid.style.gridTemplateColumns = `repeat(auto-fill, minmax(${n > 120 ? 30 : 38}px, 1fr))`;
    for (let v = 2; v <= n; v++) {
      const d = document.createElement("div");
      d.className = "sieve-cell";
      d.dataset.v = v;
      d.textContent = v;
      grid.appendChild(d);
    }
    out.innerHTML = `List built from 2 to ${n}. Next pass would strike multiples of <b>2</b>.`;
    paint();
  }

  async function pass() {
    if (nextP > limit()) {
      out.innerHTML = `No more useful passes: the next candidate exceeds <b>⌊√${n}⌋</b>. Survivors are the primes ≤ ${n}.`;
      passBtn.disabled = true;
      paint(true);
      return false;
    }
    // advance to the next p that has not been eliminated
    while (nextP <= limit() && eliminated.has(nextP)) nextP++;
    if (nextP > limit()) {
      out.innerHTML = `All passes up to <b>⌊√${n}⌋</b> are done. Survivors are the primes ≤ ${n}.`;
      passBtn.disabled = true;
      paint(true);
      return false;
    }

    const p = nextP;
    const struck = [];
    const start = p * p;
    for (let j = start; j <= n; j += p) {
      if (!eliminated.has(j)) struck.push(j);
    }

    // highlight the base prime
    const baseCell = grid.querySelector(`[data-v="${p}"]`);
    if (baseCell) baseCell.classList.add("base");

    out.innerHTML = `Pass <b>p = ${p}</b>: start at ${p}·${p} = <b>${start}</b>${start > n ? " (already beyond n — nothing to strike)" : `, strike multiples of ${p}`}.`;

    for (const v of struck) {
      const c = grid.querySelector(`[data-v="${v}"]`);
      if (c) c.classList.add("strike");
      eliminated.add(v);
      if (struck.length <= 120) await sleep(16);
    }
    if (baseCell) baseCell.classList.remove("base");
    paint();
    if (struck.length) {
      out.innerHTML = `Pass <b>p = ${p}</b> struck ${struck.length} number${struck.length === 1 ? "" : "s"}: <span class="muted">${struck.slice(0, 12).join(", ")}${struck.length > 12 ? " …" : ""}</span>`;
    }
    nextP = p + 1;
    while (nextP <= limit() && eliminated.has(nextP)) nextP++;
    paint(nextP > limit());
    return true;
  }

  passBtn.addEventListener("click", () => pass());
  runBtn.addEventListener("click", async () => {
    if (running) return;
    running = true;
    passBtn.disabled = true;
    let guard = 0;
    while (guard++ < 60) {
      const more = await pass();
      if (!more) break;
      await sleep(260);
    }
    running = false;
    passBtn.disabled = true;
  });
  resetBtn.addEventListener("click", reset);
  nInput.addEventListener("change", reset);

  reset();
}

/* ------------------------------------------------------------ SELECTION */
function mountSort(root) {
  const input = $("#sort-input", root);
  const row = $("#sort-row", root);
  const out = $("#sort-readout", root);
  const compsEl = $("#sort-comps", root);
  const swapsEl = $("#sort-swaps", root);
  const expectEl = $("#sort-expect", root);
  const playBtn = $("#sort-play", root);
  const nextBtn = $("#sort-next", root);
  const shuffleBtn = $("#sort-shuffle", root);

  let arr = [];
  let i = 0, j = 0, minIdx = 0, comps = 0, swaps = 0;
  let done = false, playing = false;

  function parse() {
    const nums = input.value
      .split(/[,\s]+/)
      .map((s) => parseInt(s, 10))
      .filter((v) => Number.isFinite(v))
      .slice(0, 12);
    return nums.length ? nums : [29, 10, 14, 37, 13];
  }

  function init(values) {
    arr = values.slice();
    i = 0; j = arr.length > 1 ? 1 : 0; minIdx = 0;
    comps = 0; swaps = 0;
    done = arr.length < 2;
    playing = false;
    expectEl.textContent = (arr.length * (arr.length - 1)) / 2;
    render();
    out.innerHTML = done
      ? "Add at least two numbers to sort."
      : `Array of ${arr.length} elements. Expected comparisons: <b>${(arr.length * (arr.length - 1)) / 2}</b>.`;
  }

  function render() {
    row.innerHTML = "";
    arr.forEach((v, idx) => {
      let cls = "";
      if (idx < i) cls = "sorted";
      if (idx === i) cls = "active";
      if (idx === minIdx && !done) cls = "minimum";
      if (idx === j && !done) cls = "cursor";
      if (done) cls = "sorted";
      row.appendChild(cell(v, cls, idx));
    });
    compsEl.textContent = comps;
    swapsEl.textContent = swaps;
  }

  function step() {
    if (done) return false;
    const n = arr.length;

    // one comparison at the current j
    comps++;
    let note = `compare A[${j}] = ${arr[j]} with current minimum A[${minIdx}] = ${arr[minIdx]}`;
    if (arr[j] < arr[minIdx]) {
      minIdx = j;
      note += ` → new minimum at index ${minIdx}`;
    }
    j++;

    if (j >= n) {
      if (minIdx !== i) {
        const t = arr[i]; arr[i] = arr[minIdx]; arr[minIdx] = t;
        swaps++;
        note += `. Pass ${i} ends: swap A[${i}] ↔ A[${minIdx}]`;
      } else {
        note += `. Pass ${i} ends: A[${i}] is already the smallest, no swap`;
      }
      i++;
      if (i > n - 2) {
        done = true;
        render();
        out.innerHTML = `Sorted: <b>${arr.join(", ")}</b> — ${comps} comparisons, ${swaps} swaps.`;
        return false;
      }
      minIdx = i;
      j = i + 1;
    }
    render();
    out.innerHTML = `Pass ${i} · ${note}.`;
    return true;
  }

  playBtn.addEventListener("click", async () => {
    if (playing || done) return;
    playing = true;
    playBtn.disabled = nextBtn.disabled = true;
    let guard = 0;
    while (!done && guard++ < 4000) {
      step();
      await sleep(240);
    }
    playing = false;
    playBtn.disabled = nextBtn.disabled = false;
  });
  nextBtn.addEventListener("click", step);
  shuffleBtn.addEventListener("click", () => {
    const vals = arr.slice();
    for (let k = vals.length - 1; k > 0; k--) {
      const r = Math.floor(Math.random() * (k + 1));
      [vals[k], vals[r]] = [vals[r], vals[k]];
    }
    input.value = vals.join(", ");
    init(vals);
  });
  input.addEventListener("change", () => init(parse()));

  init(parse());
}

/* ---------------------------------------------------------- BINARY SEARCH */
function mountSearch(root) {
  const ARRAY = [3, 8, 12, 17, 21, 26, 31, 35, 40, 44, 49, 53, 58, 62, 67, 71, 76, 80, 85, 91];
  const keyInput = $("#bs-key", root);
  const track = $("#bs-track", root);
  const out = $("#bs-readout", root);
  const compsEl = $("#bs-comps", root);
  const rangeEl = $("#bs-range", root);
  const stepBtn = $("#bs-step", root);
  const runBtn = $("#bs-run", root);
  const resetBtn = $("#bs-reset", root);

  let l = 0, r = ARRAY.length - 1, mid = -1, comps = 0, state = "ready", hit = -1;

  function render() {
    track.innerHTML = "";
    ARRAY.forEach((v, idx) => {
      const d = document.createElement("div");
      d.className = "bs-slot";
      d.textContent = v;
      const inRange = state !== "done" && idx >= l && idx <= r;
      if (state === "done") {
        if (idx === hit) d.classList.add("hit");
        else if (idx >= l && idx <= r) d.classList.add("in-range");
        else d.classList.add("dead");
      } else {
        d.classList.add(inRange ? "in-range" : "dead");
      }
      if (idx === mid && state !== "done") d.classList.add("mid");
      track.appendChild(d);
    });
    compsEl.textContent = comps;
    rangeEl.textContent = `${l} … ${r}`;
  }

  function key() {
    const v = parseInt(keyInput.value, 10);
    return Number.isFinite(v) ? v : NaN;
  }

  function reset() {
    l = 0; r = ARRAY.length - 1; mid = -1; comps = 0; state = "ready"; hit = -1;
    stepBtn.disabled = runBtn.disabled = false;
    render();
    out.innerHTML = `Key <b>${keyInput.value}</b> in a sorted array of ${ARRAY.length} values. Press “Step”.`;
  }

  function step() {
    if (state === "done") return false;
    if (l > r) {
      state = "done";
      hit = -1;
      stepBtn.disabled = runBtn.disabled = true;
      render();
      out.innerHTML = `l = ${l} &gt; r = ${r}: the range is empty, so <b>${keyInput.value}</b> is not in the array. ${comps} comparisons.`;
      return false;
    }
    const k = key();
    mid = Math.floor((l + r) / 2);
    comps++;
    state = "running";
    if (k === ARRAY[mid]) {
      hit = mid;
      state = "done";
      stepBtn.disabled = runBtn.disabled = true;
      render();
      out.innerHTML = `A[${mid}] = ${ARRAY[mid]} = key. <b>Found at index ${mid}</b> in ${comps} comparison${comps === 1 ? "" : "s"}.`;
      return false;
    }
    if (k < ARRAY[mid]) {
      out.innerHTML = `A[${mid}] = <b>${ARRAY[mid]}</b> &gt; ${k} → search left: r ← ${mid - 1}.`;
      r = mid - 1;
    } else {
      out.innerHTML = `A[${mid}] = <b>${ARRAY[mid]}</b> &lt; ${k} → search right: l ← ${mid + 1}.`;
      l = mid + 1;
    }
    render();
    return true;
  }

  stepBtn.addEventListener("click", step);
  runBtn.addEventListener("click", async () => {
    let guard = 0;
    while (state !== "done" && guard++ < 40) {
      step();
      await sleep(520);
    }
  });
  resetBtn.addEventListener("click", reset);
  keyInput.addEventListener("change", reset);

  reset();
}

export function mountWidget(name, root) {
  if (!root) return;
  if (name === "gcd") mountGcd(root);
  if (name === "sieve") mountSieve(root);
  if (name === "sort") mountSort(root);
  if (name === "search") mountSearch(root);
}
