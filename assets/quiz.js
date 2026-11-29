/** Flashcards and the chapter quiz. */
import { FLASHCARDS, QUIZ } from "./data.js";

/* ------------------------------------------------------------ flashcards */
let cardsKeyHandler = null;

export function mountCards(root, deck = FLASHCARDS) {
  const counter = root.querySelector("#fc-counter");
  const bar = root.querySelector("#fc-bar-fill");
  const knownEl = root.querySelector("#fc-known");
  const reviewEl = root.querySelector("#fc-review");
  const card = root.querySelector("#fc");
  const frontText = root.querySelector("#fc-front-text");
  const backText = root.querySelector("#fc-back-text");

  let order = deck.map((_, i) => i);
  let pos = 0;
  let flipped = false;
  let known = 0;
  let review = 0;

  function draw() {
    const item = deck[order[pos]];
    frontText.textContent = item.q;
    backText.textContent = item.a;
    counter.textContent = `Card ${pos + 1} of ${order.length}`;
    bar.style.width = `${((pos + 1) / order.length) * 100}%`;
    knownEl.textContent = known;
    reviewEl.textContent = review;
    card.classList.toggle("flipped", flipped);
    card.setAttribute("aria-pressed", String(flipped));
  }

  function move(delta) {
    flipped = false;
    pos = (pos + delta + order.length) % order.length;
    draw();
  }

  card.addEventListener("click", () => {
    flipped = !flipped;
    draw();
  });

  root.querySelector("#fc-prev").addEventListener("click", () => move(-1));
  root.querySelector("#fc-next").addEventListener("click", () => move(1));
  root.querySelector("#fc-flip").addEventListener("click", () => {
    flipped = !flipped;
    draw();
  });
  root.querySelector("#fc-shuffle").addEventListener("click", () => {
    for (let k = order.length - 1; k > 0; k--) {
      const r = Math.floor(Math.random() * (k + 1));
      [order[k], order[r]] = [order[r], order[k]];
    }
    pos = 0;
    flipped = false;
    known = 0;
    review = 0;
    draw();
  });
  root.querySelector("#fc-got").addEventListener("click", () => {
    known++;
    move(1);
  });
  root.querySelector("#fc-later").addEventListener("click", () => {
    review++;
    move(1);
  });

  if (cardsKeyHandler) document.removeEventListener("keydown", cardsKeyHandler);
  cardsKeyHandler = (e) => {
    if (!document.body.contains(card)) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
    if (e.key === " " && document.activeElement === document.body) {
      e.preventDefault();
      flipped = !flipped;
      draw();
    }
  };
  document.addEventListener("keydown", cardsKeyHandler);

  draw();
}

/* ------------------------------------------------------------------ quiz */
export function mountQuiz(root, store) {
  const list = root.querySelector("#quiz-list");
  const progressEl = root.querySelector("#quiz-progress");
  const scoreEl = root.querySelector("#quiz-score");
  const bestEl = root.querySelector("#quiz-best");
  const resetBtn = root.querySelector("#quiz-reset");

  let answered = 0;
  let correct = 0;

  bestEl.textContent = store.quizBest > 0 ? `${store.quizBest}/${QUIZ.length}` : "—";

  function build() {
    list.innerHTML = "";
    answered = 0;
    correct = 0;
    scoreEl.textContent = `0 answered`;
    progressEl.textContent = `0 / ${QUIZ.length}`;

    QUIZ.forEach((item, qi) => {
      const card = document.createElement("div");
      card.className = "q-card";

      const num = document.createElement("div");
      num.className = "q-num";
      num.textContent = `Question ${String(qi + 1).padStart(2, "0")}`;
      card.appendChild(num);

      const q = document.createElement("p");
      q.className = "q-text";
      q.textContent = item.q;
      card.appendChild(q);

      const explain = document.createElement("p");
      explain.className = "q-explain";
      explain.hidden = true;
      explain.innerHTML = `<b>${"Answer: " + item.options[item.answer]}.</b> ${item.why}`;

      const buttons = [];
      item.options.forEach((opt, oi) => {
        const b = document.createElement("button");
        b.className = "opt";
        b.type = "button";
        b.innerHTML = `<span class="key">${"ABCD"[oi]}</span><span>${opt}</span>`;
        b.addEventListener("click", () => {
          buttons.forEach((x) => {
            x.disabled = true;
          });
          if (oi === item.answer) {
            b.classList.add("correct");
            correct++;
          } else {
            b.classList.add("wrong");
            buttons[item.answer].classList.add("correct");
          }
          explain.hidden = false;
          answered++;
          scoreEl.textContent = `${correct} correct so far`;
          progressEl.textContent = `${answered} / ${QUIZ.length}`;
          if (answered === QUIZ.length) finish();
        });
        buttons.push(b);
        card.appendChild(b);
      });

      card.appendChild(explain);
      list.appendChild(card);
    });
  }

  function finish() {
    const pct = Math.round((correct / QUIZ.length) * 100);
    const verdict =
      pct === 100 ? "Flawless — you know Chapter 1."
      : pct >= 75 ? "Solid. Review the misses and you are done."
      : pct >= 50 ? "Halfway there. The sections on representations and cost are worth a second pass."
      : "Worth re-reading the notes, then trying again — the cards help first.";

    if (correct > store.quizBest) {
      store.quizBest = correct;
      store.save();
      bestEl.textContent = `${correct}/${QUIZ.length}`;
    }

    const box = document.createElement("div");
    box.className = "card results";
    box.innerHTML = `
      <div class="big">${correct}/${QUIZ.length}</div>
      <p class="verdict">${verdict}</p>
      <p class="small muted">${pct}% · best saved score ${Math.max(correct, store.quizBest)}/${QUIZ.length}</p>
      <button class="btn" type="button" id="quiz-again">Try again</button>
    `;
    box.querySelector("#quiz-again").addEventListener("click", () => {
      box.remove();
      build();
      list.scrollIntoView({ block: "start" });
    });
    list.appendChild(box);
  }

  resetBtn.addEventListener("click", () => {
    const results = list.querySelector(".results");
    if (results) results.remove();
    build();
  });

  build();
}
