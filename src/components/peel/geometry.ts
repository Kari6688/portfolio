/**
 * Geometry for the top-right page peel.
 *
 * The fold is modelled as a real fold rather than an image effect: a crease
 * line at 45° sweeps down-left from the top-right corner, and the corner
 * side of that line is *reflected* across it. Reflection across a line is an
 * exact 2D transform, so the flap can be drawn by re-rendering the same
 * sheet under a `transform` and a `clip-path` — no canvas, no WebGL, and the
 * result is pixel-correct at any size.
 *
 *      (W-t,0) ._____. (W,0)              the triangle on the corner side
 *              |    /                     of the crease is reflected onto
 *              |   /                      (W-t,0) — (W-t,t) — (W,t)
 *              |  /
 *              | /
 *              ./ (W,t)
 *
 * `t` is the fold distance measured along the top edge. At t = 0 the sheet
 * is flat; at t = W + H the whole sheet has been turned over and the page
 * beneath is fully exposed.
 */

export type Pt = { x: number; y: number };

/** The crease is the line `x - y = k`. */
export function creaseK(w: number, t: number): number {
  return w - t;
}

/**
 * Clip a rectangle against the half-plane `x - y <= k` (keepBelow, the part
 * of the sheet that stays put) or `x - y >= k` (the part that folds over).
 * Sutherland–Hodgman, which stays correct for every value of k — including
 * once the crease has run off the left or bottom edge.
 */
function clipRect(w: number, h: number, k: number, keepFolded: boolean): Pt[] {
  const rect: Pt[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  // Signed distance to the crease; positive means "on the folded side".
  const side = (p: Pt) => (keepFolded ? p.x - p.y - k : k - (p.x - p.y));

  const out: Pt[] = [];
  for (let i = 0; i < rect.length; i++) {
    const cur = rect[i];
    const prev = rect[(i + rect.length - 1) % rect.length];
    const dCur = side(cur);
    const dPrev = side(prev);

    if (dCur >= 0) {
      if (dPrev < 0) out.push(lerpAt(prev, cur, dPrev, dCur));
      out.push(cur);
    } else if (dPrev >= 0) {
      out.push(lerpAt(prev, cur, dPrev, dCur));
    }
  }
  return out;
}

function lerpAt(a: Pt, b: Pt, da: number, db: number): Pt {
  const f = da / (da - db);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/**
 * Real paper does not crease on a perfectly straight line — the sheet is
 * under tension, so the fold bows slightly towards the corner being lifted.
 * Replaces the straight crease edge of a polygon with a shallow arc.
 */
function bowCrease(poly: Pt[], k: number, bow: number, keepFolded: boolean): Pt[] {
  if (bow <= 0.01 || poly.length < 2) return poly;

  const onCrease = (p: Pt) => Math.abs(p.x - p.y - k) < 0.5;
  const out: Pt[] = [];

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    out.push(a);

    if (!onCrease(a) || !onCrease(b)) continue;

    // Subdivide this edge into an arc bulging perpendicular to the crease.
    // The crease runs along (1,1)/√2, so the normal is (1,-1)/√2.
    const segs = 14;
    const dir = keepFolded ? -1 : 1;
    for (let s = 1; s < segs; s++) {
      const u = s / segs;
      const t = Math.sin(u * Math.PI); // 0 at both ends, 1 at the middle
      const off = (bow * t * dir) / Math.SQRT2;
      out.push({
        x: a.x + (b.x - a.x) * u + off,
        y: a.y + (b.y - a.y) * u - off,
      });
    }
  }
  return out;
}

const toPolygon = (pts: Pt[]) =>
  pts.length < 3
    ? "polygon(0 0, 0 0, 0 0)"
    : `polygon(${pts.map((p) => `${round(p.x)}px ${round(p.y)}px`).join(", ")})`;

const round = (n: number) => Math.round(n * 100) / 100;

export type PeelFrame = {
  /** Clip for the part of the sheet that has not folded yet. */
  staticClip: string;
  /** Clip for the flap, expressed in the *unfolded* coordinate space. */
  flapClip: string;
  /** Reflection that maps the folded region onto the front of the sheet. */
  flapTransform: string;
  /** 0–1, how far the fold has travelled. Drives shadow strength etc. */
  progress: number;
  /** Angle of the light raking across the flap. */
  sheenAngle: number;
  /** Length of the crease currently on the page, in px. */
  creaseLength: number;
  /** Midpoint of the crease, for positioning the specular highlight. */
  creaseMid: Pt;
};

/**
 * Build every value the peel layers need for a given fold distance.
 *
 * @param w  sheet width
 * @param h  sheet height
 * @param t  fold distance along the top edge (0 → w + h)
 */
export function peelFrame(w: number, h: number, t: number): PeelFrame {
  const span = w + h;
  const tt = Math.max(0, Math.min(span, t));
  const k = creaseK(w, tt);
  const progress = span > 0 ? tt / span : 0;

  // The bow peaks mid-turn: a small dog-ear and a nearly-finished turn are
  // both close to flat, the middle of the motion is where paper bends most.
  const bow = Math.sin(Math.min(1, progress * 1.35) * Math.PI) * Math.min(26, tt * 0.14);

  const staticPoly = bowCrease(clipRect(w, h, k, false), k, bow, false);
  const flapPoly = bowCrease(clipRect(w, h, k, true), k, bow, true);

  // Reflection across the line through (w - t, 0) at 45°:
  //   T(P) · R(45°) · scaleY(-1) · R(-45°) · T(-P)
  const px = round(w - tt);
  const flapTransform =
    `translate(${px}px, 0px) rotate(45deg) scaleY(-1) rotate(-45deg) translate(${-px}px, 0px)`;

  // Where the crease currently crosses the sheet, for the sheen + shadow.
  const creasePts = clipRect(w, h, k, true).filter(
    (p) => Math.abs(p.x - p.y - k) < 0.5,
  );
  const creaseMid =
    creasePts.length >= 2
      ? {
          x: (creasePts[0].x + creasePts[1].x) / 2,
          y: (creasePts[0].y + creasePts[1].y) / 2,
        }
      : { x: w, y: 0 };
  const creaseLength =
    creasePts.length >= 2
      ? Math.hypot(creasePts[0].x - creasePts[1].x, creasePts[0].y - creasePts[1].y)
      : 0;

  return {
    staticClip: toPolygon(staticPoly),
    flapClip: toPolygon(flapPoly),
    flapTransform,
    progress,
    sheenAngle: 135,
    creaseLength,
    creaseMid,
  };
}

/**
 * Map a pointer position to a fold distance. The corner is dragged along the
 * page diagonal, so project the pointer onto that axis.
 */
export function foldFromPointer(w: number, x: number, y: number): number {
  // Distance the corner (w, 0) has been pulled towards (0, h), measured on
  // the (-1, 1)/√2 axis and converted back to a top-edge distance.
  return Math.max(0, (w - x + y) / 1);
}

/** Fold distance for the resting dog-ear shown in the corner. */
export const RESTING_FOLD = 92;
/** Fold distance the corner grows to on hover — a lift, not a turn. */
export const HOVER_FOLD = 138;

/**
 * Distance along a 45° CSS gradient axis, measured from the box corner the
 * gradient starts at, to the point where the crease crosses. Lets a shadow
 * be anchored to the fold instead of to the viewport.
 */
export function creaseGradientOffset(h: number, k: number): number {
  return Math.max(0, (k + h) / Math.SQRT2);
}
