import type { Anchor, Box, Spot } from "./types";

/**
 * Finding words again.
 *
 * A note is kept against the words it was written on, not against a place
 * in the markup, so it survives the page being rebuilt around it. The text
 * of the page is read as one long string, and an offset in that string
 * leads back to a text node.
 */

export const OVERLAY = "data-margins";
const CONTEXT = 24;
const LONGEST = 400;

type Piece = { node: Text; start: number };
type Index = { text: string; pieces: Piece[] };

export function readText(root: HTMLElement): Index {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest(`[${OVERLAY}], .visually-hidden, script, style`)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const pieces: Piece[] = [];
  let text = "";
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    pieces.push({ node: n as Text, start: text.length });
    text += (n as Text).data;
  }
  return { text, pieces };
}

function textAnchor(text: string, from: number, to: number): Anchor | null {
  while (from < to && /\s/.test(text[from])) from++;
  while (to > from && /\s/.test(text[to - 1])) to--;
  to = Math.min(to, from + LONGEST);
  if (to <= from) return null;
  return {
    kind: "text",
    quote: text.slice(from, to),
    before: text.slice(Math.max(0, from - CONTEXT), from),
    after: text.slice(to, to + CONTEXT),
  };
}

export function anchorFromRange(root: HTMLElement, range: Range): Anchor | null {
  const { text, pieces } = readText(root);
  let from = -1;
  let to = -1;
  for (const { node, start } of pieces) {
    if (!range.intersectsNode(node)) continue;
    const a = node === range.startContainer ? range.startOffset : 0;
    const b = node === range.endContainer ? range.endOffset : node.length;
    if (b <= a) continue;
    if (from < 0) from = start + a;
    to = start + b;
  }
  return from < 0 ? null : textAnchor(text, from, to);
}

/** The sentence under a point, for a tap. */
export function sentenceAt(root: HTMLElement, x: number, y: number): Anchor | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | undefined;
  let offset = 0;
  const pos = doc.caretPositionFromPoint?.(x, y);
  if (pos) {
    node = pos.offsetNode;
    offset = pos.offset;
  } else {
    const r = doc.caretRangeFromPoint?.(x, y);
    node = r?.startContainer;
    offset = r?.startOffset ?? 0;
  }
  if (!(node instanceof Text) || !root.contains(node)) return null;

  /* The caret goes to the nearest text however far off the tap was. */
  const near = document.createRange();
  near.selectNodeContents(node);
  const hit = [...near.getClientRects()].some(
    (r) => x > r.left - 8 && x < r.right + 8 && y > r.top - 6 && y < r.bottom + 6,
  );
  const block = node.parentElement?.closest(
    "p, li, dd, dt, h1, h2, h3, blockquote, figcaption, td, th",
  );
  if (!hit || !block || !root.contains(block)) return null;

  const { text, pieces } = readText(root);
  const inside = pieces.filter((p) => block.contains(p.node));
  const here = inside.find((p) => p.node === node);
  if (!here) return null;
  const from = inside[0].start;
  const last = inside[inside.length - 1];
  const whole = text.slice(from, last.start + last.node.length);
  const target = here.start + offset - from;

  if ("Segmenter" in Intl) {
    for (const s of new Intl.Segmenter("en", { granularity: "sentence" }).segment(whole)) {
      const end = s.index + s.segment.length;
      if (target < end || end === whole.length)
        return textAnchor(text, from + s.index, from + end);
    }
  }
  return textAnchor(text, from, from + whole.length);
}

/* -------------------------------------------------------------- pictures */

/** A clip and the still that stands in for it are the same picture. */
function mediaKey(el: Element): string | null {
  if (el instanceof HTMLImageElement) return el.getAttribute("src");
  return (
    el.parentElement?.querySelector("img")?.getAttribute("src") ??
    el.querySelector("source")?.getAttribute("src") ??
    null
  );
}

function pictures(root: HTMLElement) {
  return [...root.querySelectorAll("img, video")].filter(
    (el) => el.getAttribute("aria-hidden") !== "true" && !el.closest(`[${OVERLAY}]`),
  );
}

export function pictureAt(root: HTMLElement, x: number, y: number): Anchor | null {
  for (const el of pictures(root)) {
    const r = el.getBoundingClientRect();
    if (!r.width || x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
    const src = mediaKey(el);
    if (src)
      return {
        kind: "image",
        src,
        x: (x - r.left) / r.width,
        y: (y - r.top) / r.height,
      };
  }
  return null;
}

/* ---------------------------------------------------------- and back again */

/** A block still waiting to scroll in sits lower than it will land. */
function waiting(el: Element | null | undefined) {
  const block = el?.closest(".reveal");
  if (!block) return { shown: true, dy: 0 };
  const t = getComputedStyle(block).transform;
  return {
    shown: block.classList.contains("revealIn"),
    dy: t && t !== "none" ? new DOMMatrixReadOnly(t).m42 : 0,
  };
}

/** The place in the text that best matches a quote and its surroundings. */
function locate(text: string, a: Extract<Anchor, { kind: "text" }>) {
  let best = -1;
  let bestScore = -1;
  for (let i = text.indexOf(a.quote); i >= 0; i = text.indexOf(a.quote, i + 1)) {
    let score = 0;
    const end = i + a.quote.length;
    while (score < a.before.length && text[i - 1 - score] === a.before[a.before.length - 1 - score])
      score++;
    let after = 0;
    while (after < a.after.length && text[end + after] === a.after[after]) after++;
    if (score + after > bestScore) {
      bestScore = score + after;
      best = i;
    }
  }
  return best;
}

export function findSpot(root: HTMLElement, index: Index, anchor: Anchor): Spot | null {
  const o = root.getBoundingClientRect();

  if (anchor.kind === "image") {
    const el = pictures(root).find((p) => mediaKey(p) === anchor.src);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const { shown, dy } = waiting(el);
    const at = {
      x: r.left - o.left + anchor.x * r.width,
      y: r.top - o.top - dy + anchor.y * r.height,
    };
    return { at, shown, lines: [{ x: at.x - 26, y: at.y - 26, w: 52, h: 52 }] };
  }

  const from = locate(index.text, anchor);
  if (from < 0) return null;
  const to = from + anchor.quote.length;
  const lines: Box[] = [];
  let state: ReturnType<typeof waiting> | null = null;
  for (const { node, start } of index.pieces) {
    const a = Math.max(0, from - start);
    const b = Math.min(node.length, to - start);
    if (b <= a || start >= to) continue;
    const w = waiting(node.parentElement);
    state ??= w;
    const range = document.createRange();
    range.setStart(node, a);
    range.setEnd(node, b);
    for (const r of range.getClientRects()) {
      if (r.width < 1) continue;
      const box = { x: r.left - o.left, y: r.top - o.top - w.dy, w: r.width, h: r.height };
      const prev = lines[lines.length - 1];
      /* Two runs on one line are one line. */
      if (prev && Math.abs(prev.y - box.y) < box.h / 2 && Math.abs(prev.x + prev.w - box.x) < 12)
        prev.w = box.x + box.w - prev.x;
      else lines.push(box);
    }
  }
  return lines.length ? { lines, shown: state?.shown ?? true } : null;
}
