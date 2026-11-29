/**
 * Import a PDF, extract its text in the browser with pdf.js, split it into
 * chapters and keep the result in IndexedDB. Chapters can then be renamed,
 * re-started on a different page, or merged.
 */
import { pageLines, splitIntoChapters, rebuildChapters } from "./splitter.js";

const DB_NAME = "algorithm-study-library";
const DB_VERSION = 1;
const STORE = "docs";

let pdfjsPromise = null;
let memoryFallback = null;

function getPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("./vendor/pdfjs/pdf.min.mjs").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
      return mod;
    });
  }
  return pdfjsPromise;
}

/* --------------------------------------------------------------- storage */
function openDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Could not open local database"));
  });
}

async function withStore(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let result;
    try {
      result = fn(store);
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => {
      db.close();
      resolve(result && result.__req ? result.__req.result : result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error("Local database error"));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error || new Error("Local database aborted"));
    };
  });
}

const req = (r) => ({ __req: r });

async function listDocs() {
  try {
    const docs = await withStore("readonly", (s) => req(s.getAll()));
    return (docs || []).sort((a, b) => b.addedAt - a.addedAt);
  } catch {
    if (!memoryFallback) memoryFallback = [];
    return memoryFallback.slice().sort((a, b) => b.addedAt - a.addedAt);
  }
}

async function saveDoc(doc) {
  try {
    await withStore("readwrite", (s) => req(s.put(doc)));
    return { ok: true, persistent: true };
  } catch {
    if (!memoryFallback) memoryFallback = [];
    memoryFallback = memoryFallback.filter((d) => d.id !== doc.id).concat(doc);
    return { ok: true, persistent: false };
  }
}

async function removeDoc(id) {
  try {
    await withStore("readwrite", (s) => req(s.delete(id)));
  } catch {
    if (!memoryFallback) memoryFallback = [];
  }
}

/* ------------------------------------------------------------- extraction */
async function extractPages(buffer, onProgress) {
  const pdfjs = await getPdfjs();
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false });
  const pdf = await task.promise;

  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    pages.push({ page: n, lines: pageLines(content.items) });
    page.cleanup();
    onProgress(n, pdf.numPages);
    // Yield so the progress bar paints on long documents.
    if (n % 3 === 0) await new Promise((r) => setTimeout(r));
  }
  const pageCount = pdf.numPages;
  await pdf.destroy();
  return { pages, pageCount };
}

/** SHA-256 of the file bytes; falls back to a sampled hash if subtle crypto
 *  is unavailable (e.g. an insecure origin). */
async function hashBuffer(buffer) {
  if (typeof crypto !== "undefined" && crypto.subtle && crypto.subtle.digest) {
    try {
      const digest = await crypto.subtle.digest("SHA-256", buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    } catch {
      /* fall through */
    }
  }
  const view = new Uint8Array(buffer);
  let h = 0x811c9dc5;
  const step = Math.max(1, Math.floor(view.length / 262144));
  for (let i = 0; i < view.length; i += step) {
    h ^= view[i];
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `sampled-${view.length}-${h.toString(16)}`;
}

const fmtBytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const fmtWords = (n) => n.toLocaleString();

function newId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/* ---------------------------------------------------------------- markup */
const MARKUP = `
  <div class="widget">
    <div class="widget-head">
      <span class="dot"></span><h3>PDF → chapters</h3>
      <span class="hint">runs entirely in this browser</span>
    </div>
    <div class="widget-body">
      <label class="dropzone" id="dropzone" for="pdf-input">
        <span class="dz-badge">PDF</span>
        <strong>Drop a PDF here, or click to choose one</strong>
        <span class="small muted">The text layer is read on your device; the file is never uploaded. Scanned images without a text layer cannot be split. A PDF already in the library is not imported twice.</span>
        <input type="file" id="pdf-input" accept="application/pdf,.pdf" hidden />
      </label>
      <div class="import-progress" id="import-progress" hidden>
        <div class="progress-row"><span id="progress-label">Reading…</span><span id="progress-pct">0%</span></div>
        <div class="progress-track"><i id="progress-fill"></i></div>
      </div>
      <p class="import-status small" id="import-status" role="status"></p>
    </div>
  </div>

  <div class="library-head">
    <h2>Library</h2>
    <span class="library-count" id="library-count"></span>
  </div>
  <div id="doc-list"></div>
`;

/* Readability heuristics for imported text: PDF paragraphs arrive without
   structure, so short unpunctuated lines become sub-headings and marker-led
   lines are grouped into lists. */
const BULLET_RE = /^[•‣▪◦·∙●○–—-]\s+/;
const NUMBERED_RE = /^([0-9]{1,2})[.)]\s+/;
const LETTER_RE = /^[a-zA-Z][.)]\s+/;

function looksLikeSubhead(text, title) {
  const t = text.trim();
  if (t.length < 3 || t.length > 90) return false;
  if (t.split(/\s+/).length > 12) return false;
  if (/[.!?,;:]$/.test(t)) return false;
  if (BULLET_RE.test(t) || NUMBERED_RE.test(t) || LETTER_RE.test(t)) return false;
  if (title && t.toLowerCase() === String(title).toLowerCase()) return false;
  return true;
}

function appendReadableText(container, paragraphs, title) {
  let list = null;
  let listKind = null;
  let firstBody = true;

  const flushList = () => {
    if (!list) return;
    container.appendChild(list);
    list = null;
    listKind = null;
  };

  for (const raw of paragraphs || []) {
    const text = String(raw).replace(/\s+/g, " ").trim();
    if (!text) continue;

    const bullet = BULLET_RE.test(text);
    const numbered = !bullet && NUMBERED_RE.test(text);
    const letter = !bullet && !numbered && LETTER_RE.test(text);

    if (bullet || numbered || letter) {
      const kind = numbered ? "ol" : "ul";
      if (!list || listKind !== kind) {
        flushList();
        list = document.createElement(kind);
        list.className = "chapter-bullets";
        listKind = kind;
      }
      const li = document.createElement("li");
      li.textContent = text.replace(bullet ? BULLET_RE : numbered ? NUMBERED_RE : LETTER_RE, "").trim();
      list.appendChild(li);
      continue;
    }

    flushList();

    if (looksLikeSubhead(text, title)) {
      const h = document.createElement("h4");
      h.className = "chapter-subhead";
      h.textContent = text;
      container.appendChild(h);
      continue;
    }

    const p = document.createElement("p");
    if (firstBody) {
      p.className = "lead-para";
      firstBody = false;
    }
    p.textContent = text;
    container.appendChild(p);
  }
  flushList();
}

function chapterMeta(ch) {
  const pages = ch.startPage === ch.endPage ? `p. ${ch.startPage}` : `pp. ${ch.startPage}–${ch.endPage}`;
  return `${pages} · ${fmtWords(ch.words)} words`;
}

export async function mountLibrary(root) {
  root.innerHTML = MARKUP;

  const dropzone = root.querySelector("#dropzone");
  const input = root.querySelector("#pdf-input");
  const progress = root.querySelector("#import-progress");
  const progressFill = root.querySelector("#progress-fill");
  const progressLabel = root.querySelector("#progress-label");
  const progressPct = root.querySelector("#progress-pct");
  const statusEl = root.querySelector("#import-status");
  const docList = root.querySelector("#doc-list");
  const countEl = root.querySelector("#library-count");

  let busy = false;
  let docs = [];

  function status(message, tone = "") {
    statusEl.textContent = message;
    statusEl.className = "import-status small" + (tone ? ` ${tone}` : "");
  }

  function updateCount() {
    countEl.textContent = docs.length ? `${docs.length} document${docs.length === 1 ? "" : "s"}` : "empty";
  }

  /* ------------------------------------------------- chapter editing UI */
  async function applyChapters(doc, starts, focusIndex, message) {
    const rebuilt = rebuildChapters(doc.pages, starts);
    if (!rebuilt.length) {
      status("That edit left no readable text, so nothing was changed.", "bad");
      return false;
    }
    const before = doc.chapters.length;
    doc.chapters = rebuilt;
    const res = await saveDoc(doc);
    docs = docs.map((d) => (d.id === doc.id ? doc : d));
    renderLibrary(doc.id, Math.min(focusIndex, rebuilt.length - 1));
    status(`${message} Chapters: ${before} → ${rebuilt.length}.${res.persistent ? "" : " (Session only — browser storage unavailable.)"}`);
    return true;
  }

  function chapterTools(doc, ci) {
    const ch = doc.chapters[ci];
    const firstPage = doc.pages[0].page;
    const lastPage = doc.pages[doc.pages.length - 1].page;
    const prev = doc.chapters[ci - 1];
    const next = doc.chapters[ci + 1];
    const minStart = prev ? prev.startPage + 1 : ch.startPage;
    const maxStart = next ? next.startPage - 1 : lastPage;

    const wrap = document.createElement("div");
    wrap.className = "chapter-tools";

    const titleField = document.createElement("label");
    titleField.className = "tool-field tool-title";
    titleField.innerHTML = `<span>Title</span>`;
    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.maxLength = 110;
    titleInput.value = ch.title;
    titleInput.setAttribute("aria-label", "Chapter title");
    titleField.appendChild(titleInput);

    const startField = document.createElement("label");
    startField.className = "tool-field tool-start";
    startField.innerHTML = `<span>Starts at page</span>`;
    const startInput = document.createElement("input");
    startInput.type = "number";
    startInput.min = String(minStart);
    startInput.max = String(maxStart);
    startInput.value = String(ch.startPage);
    startInput.setAttribute("aria-label", "Chapter start page");
    if (!prev) {
      startInput.disabled = true;
      startInput.title = "The first chapter always starts on the first page.";
      startField.title = "The first chapter always starts on the first page.";
    }
    startField.appendChild(startInput);

    const actions = document.createElement("div");
    actions.className = "tool-actions";

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn tiny";
    saveBtn.textContent = "Save chapter";

    const mergeBtn = document.createElement("button");
    mergeBtn.type = "button";
    mergeBtn.className = "btn secondary tiny";
    mergeBtn.textContent = next ? "Merge with next" : "Merge with previous";
    mergeBtn.disabled = !next && !prev;

    const msg = document.createElement("span");
    msg.className = "tool-msg small";

    saveBtn.addEventListener("click", async () => {
      msg.textContent = "";
      msg.classList.remove("bad");
      const title = titleInput.value.trim();
      if (!title) {
        msg.textContent = "A chapter needs a title.";
        msg.classList.add("bad");
        titleInput.focus();
        return;
      }
      const start = parseInt(startInput.value, 10);
      if (Number.isFinite(start) && prev && (start < minStart || start > maxStart)) {
        msg.textContent = `Start page must be between ${minStart} and ${maxStart}.`;
        msg.classList.add("bad");
        startInput.focus();
        return;
      }
      const starts = doc.chapters.map((c, i) => ({
        title: i === ci ? title : c.title,
        startPage: i === ci ? start : c.startPage,
        heading: c.heading,
      }));
      saveBtn.disabled = true;
      await applyChapters(doc, starts, ci, `Updated “${title}”.`);
    });

    mergeBtn.addEventListener("click", async () => {
      const into = next ? ci : ci - 1;
      const keep = doc.chapters[into];
      const drop = doc.chapters[next ? ci + 1 : ci];
      const starts = doc.chapters
        .filter((_, i) => i !== (next ? ci + 1 : ci))
        .map((c) => ({ title: c.title, startPage: c.startPage, heading: c.heading }));
      mergeBtn.disabled = true;
      await applyChapters(doc, starts, into, `Merged “${drop.title}” into “${keep.title}” (${drop.startPage === drop.endPage ? `p. ${drop.startPage}` : `pp. ${drop.startPage}–${drop.endPage}`} joined).`);
    });

    actions.append(saveBtn, mergeBtn, msg);
    wrap.append(titleField, startField, actions);
    return wrap;
  }

  function fillChapter(bodyEl, doc, ci) {
    bodyEl.innerHTML = "";
    if (doc.pages) {
      bodyEl.appendChild(chapterTools(doc, ci));
    } else {
      const hint = document.createElement("p");
      hint.className = "small muted";
      hint.textContent =
        "This document was imported before chapter editing existed. Remove it and import the PDF again to rename, move or merge chapters.";
      bodyEl.appendChild(hint);
    }
    const ch = doc.chapters[ci];
    appendReadableText(bodyEl, ch.paragraphs, ch.title);
  }

  function docCard(doc) {
    const card = document.createElement("article");
    card.className = "doc-card";

    const head = document.createElement("div");
    head.className = "doc-head";

    const info = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "doc-title";
    title.textContent = doc.name;
    const meta = document.createElement("p");
    meta.className = "doc-meta";
    meta.textContent = `${doc.pageCount} pages · ${doc.chapters.length} chapter${doc.chapters.length === 1 ? "" : "s"} · ${fmtBytes(doc.size)} · added ${new Date(doc.addedAt).toLocaleDateString()}`;
    info.append(title, meta);

    const del = document.createElement("button");
    del.className = "btn secondary tiny";
    del.type = "button";
    del.textContent = "Remove";
    del.addEventListener("click", async () => {
      if (!confirm(`Remove “${doc.name}” and its chapters from this browser?`)) return;
      await removeDoc(doc.id);
      docs = docs.filter((d) => d.id !== doc.id);
      renderLibrary();
      status(`Removed “${doc.name}”.`);
    });

    head.append(info, del);

    const list = document.createElement("div");
    list.className = "chapter-list";

    doc.chapters.forEach((ch, ci) => {
      const details = document.createElement("details");
      details.className = "chapter";
      const summary = document.createElement("summary");
      const name = document.createElement("span");
      name.className = "chapter-name";
      name.textContent = ch.title;
      const metaSpan = document.createElement("span");
      metaSpan.className = "chapter-meta";
      metaSpan.textContent = chapterMeta(ch);
      summary.append(name, metaSpan);

      const body = document.createElement("div");
      body.className = "chapter-text";

      const ensure = () => {
        if (body.dataset.rendered === "1") return;
        body.dataset.rendered = "1";
        fillChapter(body, doc, ci);
      };
      details._ensure = ensure;

      details.addEventListener("toggle", () => {
        if (details.open) ensure();
      });

      details.append(summary, body);
      list.appendChild(details);
    });

    card.append(head, list);
    return card;
  }

  function renderLibrary(focusDocId, focusChapter) {
    docList.innerHTML = "";
    if (!docs.length) {
      const empty = document.createElement("div");
      empty.className = "note-empty";
      empty.innerHTML = `<p><strong>Nothing imported yet.</strong></p><p class="small muted">Chapters found in a PDF will be listed here, with their page ranges and word counts.</p>`;
      docList.appendChild(empty);
      updateCount();
      return;
    }

    for (const d of docs) {
      const card = docCard(d);
      docList.appendChild(card);
      if (d.id === focusDocId && Number.isInteger(focusChapter)) {
        const chapterEl = card.querySelectorAll(".chapter")[focusChapter];
        if (chapterEl) {
          chapterEl.open = true;
          if (typeof chapterEl._ensure === "function") chapterEl._ensure();
          chapterEl.scrollIntoView({ block: "nearest" });
        }
      }
    }
    updateCount();
  }

  /* -------------------------------------------------------------- import */
  async function handleFile(file) {
    if (busy) return;
    if (!file) return;
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      status("That does not look like a PDF. Choose a .pdf file.", "bad");
      return;
    }

    busy = true;
    input.value = "";
    progress.hidden = false;
    progressFill.style.width = "0%";
    progressLabel.textContent = "Checking the file…";
    progressPct.textContent = "0%";
    status("Reading the file…");

    try {
      const buffer = await file.arrayBuffer();
      const hash = await hashBuffer(buffer);
      const baseName = file.name.replace(/\.pdf$/i, "");

      // Refresh first so a duplicate from another tab is caught too.
      docs = await listDocs();
      const duplicate =
        docs.find((d) => d.hash === hash) ||
        docs.find((d) => !d.hash && d.size === file.size && d.name === baseName);

      if (duplicate) {
        progress.hidden = true;
        status(
          `“${duplicate.name}” is already in the library — this copy was not imported. Remove the existing one first if you want to replace it.`,
          "bad",
        );
        busy = false;
        return;
      }

      progressLabel.textContent = "Loading pdf.js…";
      const { pages, pageCount } = await extractPages(buffer, (n, total) => {
        const pct = Math.round((n / total) * 100);
        progressFill.style.width = `${pct}%`;
        progressLabel.textContent = `Reading page ${n} of ${total}`;
        progressPct.textContent = `${pct}%`;
      });

      progressLabel.textContent = "Detecting chapters…";
      await new Promise((r) => setTimeout(r));

      const hasText = pages.some((p) => p.lines.length);
      if (!hasText) throw new Error("no-text");

      const chapters = splitIntoChapters(pages);

      const doc = {
        id: newId(),
        hash,
        name: baseName,
        size: file.size,
        addedAt: Date.now(),
        pageCount,
        pages,
        chapters,
      };

      const saved = await saveDoc(doc);
      docs = await listDocs();
      renderLibrary();
      status(
        `Imported ${pageCount} pages as ${chapters.length} chapter${chapters.length === 1 ? "" : "s"}${
          chapters.length === 1 ? " — no headings found, kept as a single chapter" : ""
        }.${saved.persistent ? "" : " Stored for this session only: browser storage is unavailable."}`,
      );
      progressFill.style.width = "100%";
      progressLabel.textContent = "Done";
      progressPct.textContent = "100%";
      setTimeout(() => {
        progress.hidden = true;
      }, 900);
    } catch (err) {
      console.error(err);
      progress.hidden = true;
      const msg = String(err && err.message ? err.message : err);
      if (msg === "no-text") {
        status("No text layer found. This PDF is probably scanned images — run OCR first, then import again.", "bad");
      } else if (/password/i.test(msg)) {
        status("This PDF is password-protected. Remove the password, then import again.", "bad");
      } else if (/InvalidPDF|Invalid PDF|structure/i.test(msg)) {
        status("That file could not be read as a PDF — it may be damaged.", "bad");
      } else {
        status(`Import failed: ${msg}`, "bad");
      }
    } finally {
      busy = false;
    }
  }

  input.addEventListener("change", () => handleFile(input.files && input.files[0]));

  ["dragenter", "dragover"].forEach((ev) =>
    dropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      dropzone.classList.add("drag");
    }),
  );
  ["dragleave", "dragend"].forEach((ev) =>
    dropzone.addEventListener(ev, () => dropzone.classList.remove("drag")),
  );
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  docs = await listDocs();
  renderLibrary();
  if (!docs.length) status("Nothing stored yet. Import a PDF to begin.");
}
