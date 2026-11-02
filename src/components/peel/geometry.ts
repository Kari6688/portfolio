/**
 * Geometry for the top-right page peel.
 *
 * The fold is modelled as a real fold rather than an image effect. A corner
 * of the sheet is lifted to some point P; the crease is the perpendicular
 * bisector of the line from the corner to P, and everything on the corner
 * side of that crease is *reflected* across it. Reflection across a line is
 * an exact 2D transform, so the flap can be drawn by re-rendering the same
 * sheet under a `transform` and a `clip-path` — no canvas, no WebGL, and
 * the result is pixel-correct at any size.
 *
 *          C = (w, 0)
 *      .____·
 *      |   /·.          P is where the corner has been pulled to.
 *      |  /   ·.        The crease bisects C→P, so its angle follows
 *      | /crease ·.     the pull: straight down gives a shallow crease,
 *      |/          · P  straight across gives a steep one.
 *
 * This used to take a single scalar `t` and hold the crease at 45° —
 * `x - y = w - t` — so the fold angle never changed however you dragged.
 * That model is the special case of this one where P is pinned to the
 * anti-diagonal through the corner: reflecting C across `x - y = w - t`
 * lands exactly on `(w - t, t)`. `cornerAt` is that mapping, which is why
 * every number tuned against the old model still means what it meant.
 */

export type Pt = { x: number; y: number };

/** The corner that lifts. */
export const CORNER = (w: number): Pt => ({ x: w, y: 0 });

/**
 * Where the old scalar fold put the corner: straight down the diagonal.
 *
 * Rest, hover and the committed turn all still travel this line, so
 * anything that is not a drag looks exactly as it did.
 */
export const cornerAt = (w: number, t: number): Pt => ({ x: w - t, y: t });

/**
 * The scalar the old model would have used for a given corner position —
 * the pull distance converted back to a top-edge distance.
 *
 * Only the ramps read this (shadow strength, depth of field, the commit
 * threshold), and they were all tuned in these units.
 */
export function foldScalar(w: number, p: Pt): number {
  const c = CORNER(w);
  return Math.hypot(c.x - p.x, c.y - p.y) / Math.SQRT2;
}

/**
 * Paper does not stretch.
 *
 * The sheet is still attached along its left edge, so the lifted corner
 * cannot get further from that edge than the paper itself reaches: no
 * further than the width from the hinge beside it, and no further than the
 * diagonal from the far end of the hinge. Without this the corner follows
 * the pointer anywhere and the fold quietly becomes a sheet of elastic.
 *
 * Applied to what the pointer asks for, not to the scripted turn — see the
 * note on the committed turn in PeelStage.
 */
export function constrainCorner(w: number, h: number, p: Pt, amount = 1): Pt {
  if (amount <= 0) return p;
  let { x, y } = p;

  const clampTo = (ax: number, ay: number, max: number) => {
    const dx = x - ax;
    const dy = y - ay;
    const dist = Math.hypot(dx, dy);
    if (dist > max && dist > 0) {
      x = ax + (dx * max) / dist;
      y = ay + (dy * max) / dist;
    }
  };

  /* The hinge is the left edge: its near end is level with the corner. */
  clampTo(0, 0, w);
  clampTo(0, h, Math.hypot(w, h));

  /* Eased off rather than switched off, so the dial has something to say
     between paper and the old free corner that could go anywhere. */
  if (amount >= 1) return { x, y };
  return {
    x: p.x + (x - p.x) * amount,
    y: p.y + (y - p.y) * amount,
  };
}

/** Shoelace, for a polygon given in order. */
function area(poly: Pt[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i];
    const p2 = poly[(i + 1) % poly.length];
    a += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(a) / 2;
}

/**
 * Clip a polygon against the half-plane through M with normal d.
 *
 * Sutherland–Hodgman, which stays correct for every crease position —
 * including once the crease has run off an edge of the sheet entirely.
 */
function clipHalf(poly: Pt[], M: Pt, d: Pt, keepPositive: boolean): Pt[] {
  const sign = keepPositive ? 1 : -1;
  const side = (p: Pt) => ((p.x - M.x) * d.x + (p.y - M.y) * d.y) * sign;

  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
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
 * under tension, so the fold bows slightly towards the corner being
 * lifted. Replaces the straight crease edge of a polygon with a shallow
 * arc, bulging along the crease normal.
 */
function bowCrease(poly: Pt[], M: Pt, d: Pt, bow: number, toward: number): Pt[] {
  if (bow <= 0.01 || poly.length < 2) return poly;

  const onCrease = (p: Pt) =>
    Math.abs((p.x - M.x) * d.x + (p.y - M.y) * d.y) < 0.5;

  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    out.push(a);

    if (!onCrease(a) || !onCrease(b)) continue;

    const segs = 14;
    for (let s = 1; s < segs; s++) {
      const u = s / segs;
      const t = Math.sin(u * Math.PI); // 0 at both ends, 1 at the middle
      const off = bow * t * toward;
      out.push({
        x: a.x + (b.x - a.x) * u + d.x * off,
        y: a.y + (b.y - a.y) * u + d.y * off,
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
  /** Midpoint of the crease, where the lighting strips are anchored. */
  creaseMid: Pt;
  /** Angle of the crease normal, pointing from the crease at the lifted
   *  corner. Radians, for `rotate()`. */
  normalAngle: number;
  /** How far past the crease the flap reaches, in px. Sets how wide the
   *  shading across it has to be. */
  flapSpan: number;
  /** True once the corner has moved far enough to be worth drawing. */
  lifted: boolean;
  /**
   * How much of the sheet has gone over, 0–1.
   *
   * What a release is judged on. The old test was `w - x + y` against a
   * fraction of `w + h` — a projection onto the diagonal, which is the
   * only thing a one-dimensional fold could be asked. With the corner
   * free that measure rewards pulling down and pulling left unequally and
   * for no reason anyone could point at. How much paper you have actually
   * turned over does not care which way you pulled, and it comes out
   * dimensionless, so one number holds at every viewport.
   */
  folded: number;
};

const FLAT: PeelFrame = {
  staticClip: "none",
  flapClip: "polygon(0 0, 0 0, 0 0)",
  flapTransform: "",
  progress: 0,
  creaseMid: { x: 0, y: 0 },
  normalAngle: 0,
  flapSpan: 0,
  lifted: false,
  folded: 0,
};

/**
 * Build every value the peel layers need for a lifted corner at `p`.
 */
export function peelFrame(w: number, h: number, p: Pt): PeelFrame {
  if (!w || !h) return FLAT;

  const c = CORNER(w);
  const vx = c.x - p.x;
  const vy = c.y - p.y;
  const len = Math.hypot(vx, vy);
  if (len < 0.5) return FLAT;

  /* Normal points from the crease towards the corner being lifted. */
  const d: Pt = { x: vx / len, y: vy / len };
  const M: Pt = { x: (c.x + p.x) / 2, y: (c.y + p.y) / 2 };

  const span = w + h;
  const progress = Math.max(0, Math.min(1, len / Math.SQRT2 / span));

  /* The bow peaks mid-turn: a small dog-ear and a nearly-finished turn are
     both close to flat, the middle of the motion is where paper bends most. */
  const bow =
    Math.sin(Math.min(1, progress * 1.35) * Math.PI) *
    Math.min(26, (len / Math.SQRT2) * 0.14);

  const rect: Pt[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];

  const staticPoly = bowCrease(clipHalf(rect, M, d, false), M, d, bow, 1);
  const foldPoly = clipHalf(rect, M, d, true);
  const flapPoly = bowCrease(foldPoly, M, d, bow, -1);

  /*
    Reflection across the line through M with normal d:
      X' = (I − 2ddᵀ)X + 2(M·d)d
    written straight as a CSS matrix. One matrix rather than the old
    translate/rotate/scaleY/rotate/translate chain, which could only ever
    express a 45° mirror.
  */
  const k = 2 * (M.x * d.x + M.y * d.y);
  const flapTransform =
    `matrix(${round(1 - 2 * d.x * d.x)}, ${round(-2 * d.x * d.y)}, ` +
    `${round(-2 * d.x * d.y)}, ${round(1 - 2 * d.y * d.y)}, ` +
    `${round(k * d.x)}, ${round(k * d.y)})`;

  /* How far the flap reaches past the crease — the furthest the folded
     region projects along the normal. The shading has to span exactly
     this, or the light stops short of the paper's free edge. */
  let flapSpan = 0;
  for (const q of foldPoly) {
    const proj = (q.x - M.x) * d.x + (q.y - M.y) * d.y;
    if (proj > flapSpan) flapSpan = proj;
  }

  return {
    staticClip: toPolygon(staticPoly),
    flapClip: toPolygon(flapPoly),
    flapTransform,
    progress,
    creaseMid: M,
    normalAngle: Math.atan2(d.y, d.x),
    flapSpan,
    lifted: true,
    folded: area(foldPoly) / (w * h),
  };
}

/**
 * How much of the sheet has to be over for a release to finish the turn.
 *
 * Calibrated against the test this replaces rather than chosen: the old
 * one fired at `w - x + y > 0.42 * (w + h)`, and at 0.12 the two agree on
 * every gesture worth naming — resting, hovering, a nudge, a third of the
 * way across, half way, most of the way, straight down, straight across —
 * at 1280x860 and at 390x844 alike.
 *
 * It is worth saying why the obvious calibration is wrong. On the pure
 * diagonal the old threshold works out to 37% of the page, steady across
 * every viewport, which looks like the number to use. It is not: `w - x +
 * y` is a projection, its level sets are lines of slope 1, and a real
 * drag towards the content runs well below that line, where the old test
 * was far more lenient than 37% would be. Matching the diagonal would
 * have made every actual drag about twice as hard as it used to be.
 */
export const COMMIT_AREA = 0.12;

/** Fold distance for the resting dog-ear shown in the corner. */
export const RESTING_FOLD = 92;
/** Fold distance the corner grows to on hover — a lift, not a turn. */
export const HOVER_FOLD = 138;
