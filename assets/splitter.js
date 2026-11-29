/**
 * Pure text-processing helpers for imported PDFs: turn pdf.js text items into
 * lines, then split a document into chapters using heading signals.
 *
 * `splitIntoChapters` does the automatic detection; `rebuildChapters` applies
 * user-chosen boundaries (rename / move start / merge) to the same pages.
 *
 * No DOM access here, so this module can be exercised from Node.
 */

const CHAPTER_RE =
  /^\s*(chapter|chap\.|part|unit|lecture|appendix|book)\s+([0-9]{1,3}|[ivxlcdm]{1,7}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/i;
const TOP_NUMBER_RE = /^\s*([0-9]{1,2})[.)]?\s+[A-Z]/;
const PAGE_NUMBER_RE = /^\s*[-–—]?\s*[0-9]{1,4}\s*[-–—]?\s*$/;

const norm = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

function median(values) {
  const v = values.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return 0;
  const mid = Math.floor(v.length / 2);
  return v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/** Weighted median: each size counts as many times as it has characters. */
function sizeMedian(lines) {
  const entries = lines
    .filter((l) => l.size > 0 && l.text.length > 0)
    .map((l) => [l.size, l.text.length])
    .sort((a, b) => a[0] - b[0]);
  const total = entries.reduce((s, e) => s + e[1], 0);
  if (!total) return 10;
  let acc = 0;
  for (const [size, chars] of entries) {
    acc += chars;
    if (acc >= total / 2) return size;
  }
  return entries[entries.length - 1][0];
}

/**
 * Convert one page's pdf.js text items into visual lines.
 * @param {Array} items - from page.getTextContent().items
 * @returns {{text: string, size: number, y: number}[]}
 */
export function pageLines(items) {
  const lines = [];
  let cur = null;

  const flush = () => {
    if (!cur) return;
    const text = cur.text.replace(/\s+/g, " ").trim();
    if (text) lines.push({ text, size: Math.round(cur.size * 10) / 10, y: cur.y });
    cur = null;
  };

  for (const item of items || []) {
    const str = typeof item.str === "string" ? item.str : "";
    if (!str) {
      if (item.hasEOL) flush();
      continue;
    }
    if (!str.trim()) {
      if (item.hasEOL) flush();
      else if (cur) cur.text += " ";
      continue;
    }

    const t = item.transform || [1, 0, 0, 10, 0, 0];
    const size = Math.hypot(t[2], t[3]) || item.height || 10;
    const x = t[4];
    const y = t[5];

    if (cur && Math.abs(cur.y - y) > Math.max(2, size * 0.45)) flush();

    if (!cur) {
      cur = { y, size, text: str, endX: x + (item.width || 0) };
    } else {
      const gap = x - cur.endX;
      const needsSpace = gap > size * 0.18 && !/\s$/.test(cur.text) && !/^\s/.test(str);
      cur.text += (needsSpace ? " " : "") + str;
      cur.endX = x + (item.width || 0);
      cur.size = Math.max(cur.size, size);
    }

    if (item.hasEOL) flush();
  }
  flush();
  return lines;
}

/** Join lines into paragraphs, using vertical gaps and page breaks. */
export function assembleParagraphs(entries, bodySize) {
  const gaps = [];
  for (let i = 1; i < entries.length; i++) {
    if (entries[i].page === entries[i - 1].page) gaps.push(entries[i - 1].y - entries[i].y);
  }
  const lead = median(gaps.filter((g) => g > 0.5)) || 0;

  const paragraphs = [];
  let buf = "";
  let prev = null;

  const breakHere = (line) => {
    if (!prev) return true;
    if (line.page !== prev.page) return true;
    const gap = prev.y - line.y;
    if (lead && gap > lead * 1.7) return true;
    if (line.size > bodySize * 1.18) return true;
    // A heading is its own paragraph; the line that follows starts a new one.
    if (prev.size > bodySize * 1.18) return true;
    return false;
  };

  const push = () => {
    const text = buf.replace(/\s+/g, " ").trim();
    if (text) paragraphs.push(text);
    buf = "";
  };

  for (const line of entries) {
    if (breakHere(line)) push();
    if (!buf) buf = line.text;
    else if (/[A-Za-z]-$/.test(buf) && /^[a-z]/.test(line.text)) buf = buf.slice(0, -1) + line.text;
    else buf += " " + line.text;
    prev = line;
  }
  push();
  return paragraphs;
}

/* ------------------------------------------------------------- detection */

function headingCandidates(pages, body, headerSet) {
  const out = [];
  for (const p of pages) {
    for (const line of p.lines) {
      const text = line.text.trim();
      if (text.length < 2 || text.length > 110) continue;
      if (!/[A-Za-z]/.test(text)) continue;
      if (headerSet.has(norm(text))) continue;
      if (PAGE_NUMBER_RE.test(text)) continue;

      const explicit = CHAPTER_RE.test(text);
      const words = text.split(/\s+/).length;
      const looksLikeProse = /[.;:,]$/.test(text) && text.length > 55;
      const big = line.size >= body * 1.3 && words <= 14 && !looksLikeProse;
      const numbered = TOP_NUMBER_RE.test(text) && line.size >= body * 1.05 && words <= 14;

      if (explicit || big || numbered) {
        out.push({ page: p.page, text, size: line.size, explicit, numbered });
      }
    }
  }
  return out;
}

function dedupeSamePage(cands) {
  const out = [];
  for (const c of cands) {
    if (out.length && out[out.length - 1].page === c.page) continue;
    out.push(c);
  }
  return out;
}

function chooseChapterStarts(cands, pageCount) {
  if (!cands.length) return [];

  const explicit = cands.filter((c) => c.explicit);
  if (explicit.length >= 2) return dedupeSamePage(explicit);

  const numbered = cands.filter((c) => c.numbered && /^\s*[0-9]{1,2}[.)]?\s/.test(c.text));
  const uniqueTop = new Set(numbered.map((c) => (c.text.match(TOP_NUMBER_RE) || [])[1]));
  if (uniqueTop.size >= 2 && numbered.length <= pageCount) return dedupeSamePage(numbered);

  const maxSize = Math.max(...cands.map((x) => x.size));
  const big = cands.filter((c) => c.size >= maxSize * 0.9);
  if (big.length >= 2 && big.length <= Math.max(2, Math.ceil(pageCount * 0.6))) {
    return dedupeSamePage(big);
  }

  if (explicit.length === 1) return explicit;
  return [];
}

function chunkStarts(pages) {
  const chunk = pages.length <= 24 ? 8 : 10;
  const out = [];
  for (let i = 0; i < pages.length; i += chunk) {
    const slice = pages.slice(i, i + chunk);
    out.push({
      title: `Pages ${slice[0].page}–${slice[slice.length - 1].page}`,
      startPage: slice[0].page,
    });
  }
  return out;
}

function analyse(pages) {
  const cleaned = (pages || [])
    .map((p, i) => ({
      page: Number.isFinite(p.page) ? p.page : i + 1,
      lines: (p.lines || []).filter((l) => l.text && !PAGE_NUMBER_RE.test(l.text)),
    }))
    .filter((p) => p.lines.length);

  // Running headers/footers: identical short lines on most pages.
  const counts = new Map();
  if (cleaned.length >= 4) {
    for (const p of cleaned) {
      const seen = new Set();
      for (const l of p.lines) {
        if (l.text.length < 6 || l.text.length > 120) continue;
        const k = norm(l.text);
        if (seen.has(k)) continue;
        seen.add(k);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
  }
  const headerThreshold = Math.max(3, Math.ceil(cleaned.length * 0.5));
  const headerSet = new Set([...counts].filter(([, n]) => n >= headerThreshold).map(([k]) => k));

  const body = sizeMedian(cleaned.flatMap((p) => p.lines));
  return { cleaned, headerSet, body };
}

/**
 * Build chapters from explicit boundaries. Each boundary is
 * `{title, startPage, heading?}` — `heading` names the line to drop from the
 * body when it sits on the chapter's first page.
 */
function buildChapters(ctx, starts) {
  const { cleaned, headerSet, body } = ctx;
  if (!cleaned.length) return [];
  const firstPage = cleaned[0].page;
  const lastPage = cleaned[cleaned.length - 1].page;

  const sorted = (starts || [])
    .map((s) => ({
      title: String(s.title || "").replace(/\s+/g, " ").trim(),
      startPage: Math.round(Number(s.startPage)),
      heading: typeof s.heading === "string" ? s.heading : null,
      synthetic: !!s.synthetic,
    }))
    .filter((s) => Number.isFinite(s.startPage))
    .sort((a, b) => a.startPage - b.startPage);

  const bounds = [];
  for (const s of sorted) {
    const start = Math.min(Math.max(s.startPage, firstPage), lastPage);
    if (bounds.length && start <= bounds[bounds.length - 1].startPage) continue;
    bounds.push({ ...s, startPage: start });
  }
  if (!bounds.length) return [];
  if (bounds[0].startPage > firstPage) {
    bounds.unshift({ title: "Front matter", startPage: firstPage, synthetic: true });
  }

  return bounds
    .map((b, i) => {
      const endPage = i + 1 < bounds.length ? bounds[i + 1].startPage - 1 : lastPage;
      const slice = cleaned.filter((p) => p.page >= b.startPage && p.page <= endPage);
      const entries = slice.flatMap((p) =>
        p.lines.filter((l) => !headerSet.has(norm(l.text))).map((l) => ({ ...l, page: p.page })),
      );

      // Drop the heading line itself, but only where it opens the chapter.
      if (b.heading) {
        const idx = entries.findIndex((l) => l.page === b.startPage && norm(l.text) === norm(b.heading));
        if (idx >= 0) entries.splice(idx, 1);
      }

      const paragraphs = assembleParagraphs(entries, body);
      const words = paragraphs.reduce((n, p) => n + p.split(/\s+/).filter(Boolean).length, 0);
      return {
        title: b.title.slice(0, 110) || "Untitled chapter",
        startPage: b.startPage,
        endPage,
        heading: b.heading || undefined,
        paragraphs,
        words,
      };
    })
    .filter((c) => c.paragraphs.length);
}

/**
 * Split extracted pages into chapters automatically.
 * @param {{page:number, lines:{text:string,size:number,y:number}[]}[]} pages
 */
export function splitIntoChapters(pages) {
  const ctx = analyse(pages);
  if (!ctx.cleaned.length) return [];

  const starts = chooseChapterStarts(headingCandidates(ctx.cleaned, ctx.body, ctx.headerSet), ctx.cleaned.length);
  const boundaries =
    starts.length >= 1
      ? starts.map((c) => ({ title: c.text, startPage: c.page, heading: c.text }))
      : chunkStarts(ctx.cleaned);

  return buildChapters(ctx, boundaries);
}

/**
 * Recompute chapters after the user edits boundaries (rename, move start,
 * merge). `starts` are `{title, startPage, heading?}` in reading order.
 */
export function rebuildChapters(pages, starts) {
  return buildChapters(analyse(pages), starts);
}
