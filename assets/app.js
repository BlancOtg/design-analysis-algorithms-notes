/** Router, navigation and progress tracking. */
import { SECTIONS } from "./data.js";
import { mountWidget } from "./widgets.js";
import { mountCards, mountQuiz } from "./quiz.js";
import { mountNotes } from "./notes.js";
import { mountLibrary } from "./import.js";

const STORE_KEY = "algorithms-ch1-study-v1";

const store = {
  studied: new Set(),
  quizBest: 0,
  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      if (Array.isArray(raw.studied)) this.studied = new Set(raw.studied);
      if (typeof raw.quizBest === "number") this.quizBest = raw.quizBest;
    } catch {
      /* ignore corrupt storage */
    }
  },
  save() {
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ studied: [...this.studied], quizBest: this.quizBest }),
      );
    } catch {
      /* storage may be unavailable */
    }
  },
  reset() {
    this.studied = new Set();
    this.quizBest = 0;
    try {
      localStorage.removeItem(STORE_KEY);
    } catch {
      /* ignore */
    }
  },
};

store.load();

const nav = document.getElementById("nav");
const view = document.getElementById("view");
const sidebar = document.getElementById("sidebar");
const menuBtn = document.getElementById("menuBtn");
const progressLabel = document.getElementById("progressLabel");
const ringFg = document.getElementById("ringFg");
const resetBtn = document.getElementById("resetBtn");

const RING_LEN = 97.4;

/* ------------------------------------------------------------------ nav */
function buildNav() {
  nav.innerHTML = "";
  let lastGroup = null;
  SECTIONS.forEach((s, idx) => {
    if (s.group !== lastGroup) {
      const label = document.createElement("div");
      label.className = "nav-group-label";
      label.textContent = s.group;
      nav.appendChild(label);
      lastGroup = s.group;
    }
    const a = document.createElement("a");
    a.className = "nav-link";
    a.href = `#${s.id}`;
    a.dataset.id = s.id;
    a.innerHTML = `<span class="num">${s.num}</span><span>${s.title}</span><span class="tick" aria-label="studied">✓</span>`;
    a.addEventListener("click", () => closeMenu());
    nav.appendChild(a);
  });
  markNav();
}

function markNav() {
  const current = currentId();
  nav.querySelectorAll(".nav-link").forEach((a) => {
    a.classList.toggle("done", store.studied.has(a.dataset.id));
    if (a.dataset.id === current) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

function updateProgress() {
  const total = SECTIONS.length;
  const done = SECTIONS.filter((s) => store.studied.has(s.id)).length;
  const pct = Math.round((done / total) * 100);
  progressLabel.textContent = `${pct}%`;
  ringFg.style.strokeDashoffset = String(RING_LEN - (RING_LEN * pct) / 100);
  ringFg.parentElement.setAttribute("aria-label", `${done} of ${total} sections studied`);
  progressLabel.title = `${done} of ${total} sections studied`;
}

/* --------------------------------------------------------------- router */
function currentId() {
  const id = location.hash.replace(/^#/, "").split("?")[0];
  return SECTIONS.some((s) => s.id === id) ? id : SECTIONS[0].id;
}

function render() {
  const id = currentId();
  const idx = SECTIONS.findIndex((s) => s.id === id);
  const s = SECTIONS[idx];

  const prev = SECTIONS[idx - 1];
  const next = SECTIONS[idx + 1];
  const studied = store.studied.has(s.id);

  view.innerHTML = `
    <header class="sec-header">
      <div class="eyebrow">${s.group} · section ${s.num} of ${SECTIONS.length}</div>
      <h1 class="sec-title">${s.title}</h1>
      <p class="sec-tagline">${s.tagline}</p>
    </header>
    <article class="sec-body">
      ${s.html}
      <div id="mount"></div>
    </article>
    <footer class="sec-footer">
      <button class="btn ${studied ? "secondary" : ""}" id="studyBtn" type="button">
        ${studied ? "Marked as studied ✓" : "Mark as studied"}
      </button>
      <span class="study-state" id="studyState">${studied ? "Saved in this browser." : "Progress is saved locally."}</span>
      <span class="spacer"></span>
      ${s.id === "quiz" || idx === SECTIONS.length - 1 ? "" : `<a class="btn secondary" href="#quiz" style="text-decoration:none">Skip to quiz →</a>`}
    </footer>
    <nav class="pager" aria-label="Section navigation">
      ${prev ? `<a href="#${prev.id}"><span>Previous</span>← ${prev.title}</a>` : "<span></span>"}
      ${next ? `<a class="next" href="#${next.id}"><span>Next</span>${next.title} →</a>` : "<span></span>"}
    </nav>
  `;

  const mountPoint = document.getElementById("mount");
  if (s.mount === "cards") {
    mountPoint.innerHTML = cardsMarkup();
    mountCards(mountPoint);
  } else if (s.mount === "quiz") {
    mountPoint.innerHTML = quizMarkup();
    mountQuiz(mountPoint, store);
    updateProgress();
  } else if (s.mount === "notes") {
    mountNotes(mountPoint);
  } else if (s.mount === "library") {
    mountLibrary(mountPoint);
  } else if (s.mount) {
    mountWidget(s.mount, document);
  }

  const studyBtn = document.getElementById("studyBtn");
  const studyState = document.getElementById("studyState");
  studyBtn.addEventListener("click", () => {
    if (store.studied.has(s.id)) {
      store.studied.delete(s.id);
      studyBtn.textContent = "Mark as studied";
      studyBtn.classList.remove("secondary");
      studyState.textContent = "Progress is saved locally.";
    } else {
      store.studied.add(s.id);
      studyBtn.textContent = "Marked as studied ✓";
      studyBtn.classList.add("secondary");
      studyState.textContent = "Saved in this browser.";
    }
    store.save();
    updateProgress();
    markNav();
  });

  document.title = `${s.title} · Algorithms Ch. 1`;
  markNav();
  window.scrollTo(0, 0);
}

function cardsMarkup() {
  return `
    <div class="widget">
      <div class="widget-head">
        <span class="dot"></span><h3>Deck · 20 cards</h3>
        <span class="hint">space flips · ← → move</span>
      </div>
      <div class="widget-body">
        <div class="fc-stage">
          <button class="fc" id="fc" type="button" aria-label="Flashcard, activate to flip">
            <div class="fc-face front">
              <span class="fc-kicker">Question</span>
              <span class="fc-text" id="fc-front-text"></span>
              <span class="fc-hintline">Click the card to reveal the answer</span>
            </div>
            <div class="fc-face back">
              <span class="fc-kicker">Answer</span>
              <span class="fc-text" id="fc-back-text"></span>
            </div>
          </button>
        </div>
        <div class="fc-progress">
          <span id="fc-counter">Card 1 of 20</span>
          <span class="fc-bar"><i id="fc-bar-fill" style="width:5%"></i></span>
        </div>
        <div class="controls" style="margin:16px 0 8px">
          <button class="btn secondary tiny" id="fc-prev" type="button">← Prev</button>
          <button class="btn tiny" id="fc-flip" type="button">Flip</button>
          <button class="btn secondary tiny" id="fc-next" type="button">Next →</button>
          <button class="btn secondary tiny" id="fc-shuffle" type="button">Shuffle</button>
        </div>
        <div class="controls" style="margin-bottom:0">
          <button class="btn tiny" id="fc-got" type="button">Got it</button>
          <button class="btn secondary tiny" id="fc-later" type="button">Review later</button>
          <span class="small muted" style="margin-left:auto">known <b id="fc-known">0</b> · to review <b id="fc-review">0</b></span>
        </div>
      </div>
    </div>
  `;
}

function quizMarkup() {
  return `
    <div class="widget">
      <div class="widget-head">
        <span class="dot"></span><h3>12 questions</h3>
        <span class="hint">best score is saved locally</span>
      </div>
      <div class="widget-body">
        <div class="quiz-head">
          <div class="quiz-score" id="quiz-score">0 answered</div>
          <div class="quiz-score" id="quiz-progress">0 / 12</div>
          <div class="quiz-score">best <span id="quiz-best">—</span></div>
          <button class="btn secondary tiny" id="quiz-reset" type="button">Restart quiz</button>
        </div>
      </div>
    </div>
    <div id="quiz-list"></div>
  `;
}

/* ------------------------------------------------------------ mobile nav */
function closeMenu() {
  sidebar.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false");
}

menuBtn.addEventListener("click", () => {
  const open = sidebar.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", String(open));
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

resetBtn.addEventListener("click", () => {
  if (!store.studied.size && !store.quizBest) return;
  if (!confirm("Clear studied sections and your best quiz score?")) return;
  store.reset();
  updateProgress();
  markNav();
  render();
});

window.addEventListener("hashchange", () => {
  closeMenu();
  render();
});

buildNav();
updateProgress();
render();
