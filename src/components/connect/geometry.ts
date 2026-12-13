/**
 * Where a line between two cards starts and ends, and how it bends.
 *
 * A line leaves a card from the middle of whichever side faces the
 * other card, and arrives the same way, so it never cuts across a card
 * it belongs to. Between the two it is a cubic curve whose handles
 * stick straight out of those sides, which is what makes a set of them
 * read as grown rather than ruled — closer to a dendrite than a wire.
 */

export type Rect = { x: number; y: number; w: number; h: number };
export type Pt = { x: number; y: number };
type Side = "l" | "r" | "t" | "b";

const normal: Record<Side, Pt> = {
  l: { x: -1, y: 0 },
  r: { x: 1, y: 0 },
  t: { x: 0, y: -1 },
  b: { x: 0, y: 1 },
};

function mid(r: Rect, s: Side): Pt {
  if (s === "l") return { x: r.x, y: r.y + r.h / 2 };
  if (s === "r") return { x: r.x + r.w, y: r.y + r.h / 2 };
  if (s === "t") return { x: r.x + r.w / 2, y: r.y };
  return { x: r.x + r.w / 2, y: r.y + r.h };
}

function sides(a: Rect, b: Rect): [Side, Side] {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2);
  const dy = b.y + b.h / 2 - (a.y + a.h / 2);
  // Measured against the cards' own size, so two tall cards side by
  // side still join left to right.
  const across = Math.abs(dx) / ((a.w + b.w) / 2 || 1);
  const down = Math.abs(dy) / ((a.h + b.h) / 2 || 1);
  if (across >= down) return dx >= 0 ? ["r", "l"] : ["l", "r"];
  return dy >= 0 ? ["b", "t"] : ["t", "b"];
}

export type Curve = { a: Pt; b: Pt; ca: Pt; cb: Pt; d: string };

function curve(a: Pt, na: Pt, b: Pt, nb: Pt): Curve {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const k = Math.min(140, Math.max(28, dist * 0.42));
  const ca = { x: a.x + na.x * k, y: a.y + na.y * k };
  const cb = { x: b.x + nb.x * k, y: b.y + nb.y * k };
  const f = (n: number) => n.toFixed(1);
  return {
    a,
    b,
    ca,
    cb,
    d: `M${f(a.x)} ${f(a.y)}C${f(ca.x)} ${f(ca.y)} ${f(cb.x)} ${f(cb.y)} ${f(b.x)} ${f(b.y)}`,
  };
}

/** The line between two cards. */
export function between(a: Rect, b: Rect): Curve {
  const [sa, sb] = sides(a, b);
  return curve(mid(a, sa), normal[sa], mid(b, sb), normal[sb]);
}

/** The thread while it is being pulled: from a card to a point. The
    loose end has no side, so it trails straight back toward the card. */
export function toPoint(a: Rect, p: Pt): Curve {
  const [sa] = sides(a, { x: p.x, y: p.y, w: 0, h: 0 });
  const from = mid(a, sa);
  const dx = from.x - p.x;
  const dy = from.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  return curve(from, normal[sa], p, { x: dx / len, y: dy / len });
}

/** The same curve run the other way, for a pulse travelling back. */
export function reverse(c: Curve): string {
  const f = (n: number) => n.toFixed(1);
  return `M${f(c.b.x)} ${f(c.b.y)}C${f(c.cb.x)} ${f(c.cb.y)} ${f(c.ca.x)} ${f(c.ca.y)} ${f(c.a.x)} ${f(c.a.y)}`;
}

export const inside = (r: Rect, p: Pt, pad = 0) =>
  p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
