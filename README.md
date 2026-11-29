# Design & Analysis of Algorithms — Chapter 1 Study Guide

[![Checks](https://github.com/BlancOtg/design-analysis-algorithms-notes/actions/workflows/check.yml/badge.svg)](https://github.com/BlancOtg/design-analysis-algorithms-notes/actions/workflows/check.yml)

An interactive study site built from my Chapter 1 notes on Levitin's *Introduction to the Design & Analysis of Algorithms*. It is a plain static site — no build step, no frameworks, no server code — so it runs anywhere that can serve files.

**Live site:** https://blancotg.github.io/design-analysis-algorithms-notes/

## What it does

- **Guided sections** covering what an algorithm is, Euclid's algorithm, the sieve of Eratosthenes, the design-and-analysis process, problem types, sorting, searching, data structures, graphs and trees.
- **Interactive widgets** you can step through: Euclid's algorithm, the sieve, selection sort and binary search.
- **Flashcards** (20) and a **12-question quiz** with a saved best score.
- **Your notes** — add, edit and delete titled notes; they survive reloads.
- **PDF import** — drop in a lecture PDF and the site extracts its text, splits it into chapters automatically and stores it in the browser. You can then fix the split by renaming a chapter, moving where it starts, or merging two neighbouring chapters. The same PDF can't be imported twice.
- A progress ring and per-section "mark as studied" state, all kept in `localStorage`.

Imported PDFs and their extracted text live in **IndexedDB**, so they stay in the browser you imported them in and are never uploaded anywhere.

## Run it locally

```bash
git clone https://github.com/BlancOtg/design-analysis-algorithms-notes.git
cd design-analysis-algorithms-notes
npm start          # or: python3 -m http.server 3000 --bind 0.0.0.0
```

Then open <http://localhost:3000>.

Serve it over HTTP rather than opening `index.html` directly — the app uses ES modules and a pdf.js worker, and browsers block both on `file://` URLs.

## Checks

```bash
npm install        # only needed for the splitter test (pdfjs-dist)
npm run check      # syntax-check every module
npm test           # build a test PDF, extract it, assert chapter splitting and edits
```

## Layout

| Path | Purpose |
| --- | --- |
| `index.html` | App shell: top bar, sidebar, `#view` container |
| `assets/app.js` | Hash router, navigation, progress store |
| `assets/data.js` | Section content, flashcards, quiz questions |
| `assets/widgets.js` | Euclid, sieve, selection sort, binary search widgets |
| `assets/quiz.js` | Flashcard and quiz logic |
| `assets/notes.js` | Notes editor and storage |
| `assets/import.js` | PDF import, library UI, chapter editing |
| `assets/splitter.js` | Pure text-assembly and chapter-detection logic |
| `assets/styles.css` | Whole theme, including imported-chapter typography |
| `assets/vendor/pdfjs/` | Vendored pdf.js (Mozilla, Apache-2.0) |
| `scripts/test-splitter.mjs` | Splitter/edit test harness |

## Credits

Chapter content is my own summary of material from Anany Levitin, *Introduction to the Design & Analysis of Algorithms*. pdf.js is © Mozilla and contributors, licensed under Apache-2.0 (see `assets/vendor/pdfjs/LICENSE`).
