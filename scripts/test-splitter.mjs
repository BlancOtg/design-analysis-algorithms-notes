/**
 * End-to-end check for the PDF chapter splitter.
 *
 * 1. Builds a small multi-chapter PDF by hand (no dependencies).
 * 2. Extracts text with pdf.js (legacy build, Node-compatible).
 * 3. Runs assets/splitter.js and asserts the detected chapters.
 *
 * Run: node scripts/test-splitter.mjs
 */
import { writeFileSync } from "node:fs";
import { splitIntoChapters, rebuildChapters, pageLines } from "../assets/splitter.js";

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

/** lines: [{text, size, x?, y?}] rendered top to bottom on one page. */
function contentStream(lines) {
  let y = 720;
  const ops = [];
  for (const l of lines) {
    const size = l.size || 10;
    ops.push("BT", `/F1 ${size} Tf`, `1 0 0 1 ${l.x || 72} ${l.y ?? y} Tm`, `(${esc(l.text)}) Tj`, "ET");
    y -= (l.y ?? y) === y ? size + 8 : 0;
  }
  return ops.join("\n");
}

function buildPdf(pages) {
  const objs = [];
  // 1 catalog, 2 pages, 3 font, then page/content pairs
  const pageObjNums = pages.map((_, i) => 4 + i * 2);
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  pages.forEach((lines, i) => {
    const stream = contentStream(lines);
    const contentNum = pageObjNums[i] + 1;
    objs[pageObjNums[i]] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentNum} 0 R >>`;
    objs[contentNum] = `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}\nendstream`;
  });

  const chunks = [];
  let offset = 0;
  const offsets = [];
  const add = (s) => {
    const b = Buffer.from(s, "latin1");
    chunks.push(b);
    offset += b.length;
  };

  add("%PDF-1.4\n");
  for (let i = 1; i < objs.length; i++) {
    if (!objs[i]) continue;
    offsets[i] = offset;
    add(`${i} 0 obj\n${objs[i]}\nendobj\n`);
  }
  const xref = offset;
  add(`xref\n0 ${objs.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < objs.length; i++) {
    add(`${String(offsets[i] || 0).padStart(10, "0")} 00000 n \n`);
  }
  add(`trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(chunks);
}

const sentence = (n, k) =>
  `Body line ${n}.${k}: algorithms transform input into output using finite, unambiguous steps that a machine can follow exactly.`;

/** Two paragraphs of three lines, normal leading, a real paragraph gap. */
function bodyPage(n, startY = 700) {
  const lines = [];
  let y = startY;
  for (let para = 0; para < 2; para++) {
    for (let i = 0; i < 3; i++) {
      lines.push({ text: sentence(n, para * 3 + i + 1), size: 10, y });
      y -= 14;
    }
    y -= 16;
  }
  return lines;
}

const pages = [
  [{ text: "A Short Book of Algorithms", size: 26, y: 680 }, { text: "Lecture notes, 2026 edition", size: 12, y: 650 }],
  [{ text: "Chapter 1  Foundations", size: 22, y: 750 }, ...bodyPage(1, 712)],
  [
    { text: "What an algorithm is", size: 14, y: 750 },
    { text: "The four requirements decide whether a procedure deserves the name.", size: 10, y: 726 },
    { text: "- Finiteness: it always terminates", size: 10, y: 700 },
    { text: "- Definiteness: every step is exact", size: 10, y: 674 },
    { text: "- Effectiveness: each step is basic", size: 10, y: 648 },
    ...bodyPage(2, 612),
  ],
  [{ text: "Chapter 2  Sorting", size: 22, y: 750 }, ...bodyPage(3, 712)],
  bodyPage(4, 750),
  [{ text: "Chapter 3  Graphs", size: 22, y: 750 }, ...bodyPage(5, 712)],
  bodyPage(6, 750),
];

const buf = buildPdf(pages);
writeFileSync("/tmp/chapter-test.pdf", buf);
console.log(`built /tmp/chapter-test.pdf (${buf.length} bytes, ${pages.length} pages)`);

const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
console.log("pdf.js read pages:", doc.numPages);

const extracted = [];
for (let p = 1; p <= doc.numPages; p++) {
  const page = await doc.getPage(p);
  const content = await page.getTextContent();
  extracted.push({ page: p, lines: pageLines(content.items) });
}

const chapters = splitIntoChapters(extracted);
console.log("\nDetected chapters:");
for (const c of chapters) {
  console.log(` - "${c.title}"  pages ${c.startPage}–${c.endPage}, ${c.words} words`);
  console.log(`   first: ${c.paragraphs[0].slice(0, 90)}…`);
}

const titles = chapters.map((c) => c.title.replace(/\s+/g, " "));
const fail = [];
if (chapters.length !== 4) fail.push(`expected 4 chapters (front matter + 3), got ${chapters.length}`);
if (!titles.includes("Chapter 1 Foundations")) fail.push("missing Chapter 1 heading");
if (!titles.includes("Chapter 3 Graphs")) fail.push("missing Chapter 3 heading");
const ch2 = chapters.find((c) => c.title.startsWith("Chapter 2"));
if (ch2 && (ch2.startPage !== 4 || ch2.endPage !== 5)) fail.push(`Chapter 2 pages ${ch2.startPage}-${ch2.endPage}, expected 4-5`);
if (chapters.slice(1).some((c) => c.words < 150)) fail.push("a chapter has suspiciously little text");
if (!chapters[0].title.startsWith("Front matter")) fail.push("front matter chapter missing");
if (chapters.some((c) => c.paragraphs.some((p) => /\bBT\b|\/F1/.test(p)))) fail.push("raw PDF operators leaked into text");

// Headings should not repeat inside the body text
if (ch2 && ch2.paragraphs[0].includes("Chapter 2")) fail.push("chapter heading duplicated in body");

if (fail.length) {
  console.error("\nFAIL");
  fail.forEach((f) => console.error("  ✗ " + f));
  process.exit(1);
}

/* ------------------------------------------------ user-edited boundaries */
const starts = chapters.map((c) => ({ title: c.title, startPage: c.startPage, heading: c.heading }));
const same = rebuildChapters(extracted, starts);
const editFail = [];
if (JSON.stringify(same.map((c) => [c.title, c.startPage, c.endPage, c.words])) !==
    JSON.stringify(chapters.map((c) => [c.title, c.startPage, c.endPage, c.words]))) {
  editFail.push("rebuilding with unchanged boundaries altered the split");
}

// Rename: title changes, the old heading still does not appear in the body.
const renamed = starts.map((s, i) => (i === 2 ? { ...s, title: "Sorting, renamed" } : s));
const renamedChapters = rebuildChapters(extracted, renamed);
if (renamedChapters[2].title !== "Sorting, renamed") editFail.push("rename did not apply");
if (renamedChapters[2].paragraphs[0].includes("Chapter 2")) editFail.push("rename left the old heading in the body");

// Move: chapter 3 starts on page 5 instead of 6.
const moved = starts.map((s) => (s.startPage === 6 ? { ...s, startPage: 5 } : s));
const movedChapters = rebuildChapters(extracted, moved);
const m2 = movedChapters.find((c) => c.startPage === 4);
const m3 = movedChapters.find((c) => c.title.startsWith("Chapter 3"));
if (!m2 || m2.endPage !== 4) editFail.push(`after moving, chapter 2 should end on page 4 (got ${m2 && m2.endPage})`);
if (!m3 || m3.startPage !== 5 || m3.endPage !== 7) editFail.push(`after moving, chapter 3 should be pages 5-7 (got ${m3 && m3.startPage}-${m3 && m3.endPage})`);
if (m3 && !m3.paragraphs.some((p) => p.includes("Body line 4"))) editFail.push("moved chapter lost the page it gained");
// The printed "Chapter 3" heading now sits mid-chapter, so it is legitimate body text.
if (m3 && !m3.paragraphs.some((p) => p.includes("Chapter 3 Graphs"))) editFail.push("moved chapter dropped text it should keep");

// Merge: fold chapter 2 into chapter 1.
const mergedStarts = starts.filter((_, i) => i !== 2);
const mergedChapters = rebuildChapters(extracted, mergedStarts);
if (mergedChapters.length !== 3) editFail.push(`merge should leave 3 chapters, got ${mergedChapters.length}`);
const merged = mergedChapters[1];
if (merged && (merged.title !== "Chapter 1 Foundations" || merged.startPage !== 2 || merged.endPage !== 5)) {
  editFail.push(`merged chapter is "${merged && merged.title}" pages ${merged && merged.startPage}-${merged && merged.endPage}, expected 2-5`);
}
if (merged && merged.words < 300) editFail.push("merged chapter did not collect both halves of the text");

// Out-of-range starts are clamped instead of producing broken ranges.
const clamped = rebuildChapters(extracted, starts.map((s) => ({ ...s, startPage: 1 })));
if (clamped.length !== 1) editFail.push(`all-same start pages should collapse to one chapter, got ${clamped.length}`);

if (editFail.length) {
  console.error("\nFAIL (editing)");
  editFail.forEach((f) => console.error("  ✗ " + f));
  process.exit(1);
}

console.log("\nPASS: extraction, heading detection, page ranges, text assembly,");
console.log("      and chapter rename / move / merge all check out.");
