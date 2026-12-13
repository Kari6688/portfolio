import { buildPricking, copies, fold, insideAnyCopy, RING_GAP, type Pricking } from "./lattice";

/**
 * The lace itself: what has been worked, and drawing it.
 *
 * Four canvases, stacked. The pricking at the bottom is the card of
 * pinholes, drawn once. Over it, in one layer with a soft shadow under
 * it so the threads sit a little above the ground:
 *
 *   net    the ground, baked a thread at a time as each one finishes
 *   motif  the cords you drew and the cloth stitch inside closed ones
 *   live   the stroke under your finger and the threads still being made
 *
 * A stroke is kept once, in doily units, and drawn as many times as the
 * doily has copies. What it has worked is worked out by folding: a pin
 * and a point both folded into the first wedge are as far apart as the
 * pin is from the nearest copy of the point.
 */

export type Pt = readonly [number, number];
export type Stroke = { pts: Pt[]; closed: boolean };

export const THREAD = "#f3ecdf";
const HOLE = "rgba(255, 255, 255, 0.16)";
const GUIDE = "rgba(255, 255, 255, 0.055)";

/** How far either side of a stroke the ground is worked, in doily units. */
const REACH = 0.095;
/** How long one thread takes to lay, in ms. */
const LAY = 300;
/** Furthest a stroke may go from the centre: the pins stop just inside 1. */
const LIMIT = 0.93;
/** Close a loop when the end comes back this near the start. */
const SNAP = 0.06;

type Layers = {
  prick: HTMLCanvasElement;
  net: HTMLCanvasElement;
  motif: HTMLCanvasElement;
  live: HTMLCanvasElement;
};

const ctxOf = (c: HTMLCanvasElement) => c.getContext("2d")!;

/** Deterministic noise for a pin or thread, so rebuilds look the same. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export class LaceEngine {
  private layers: Layers;
  private reduced: boolean;
  folds = 8;
  strokes: Stroke[] = [];
  private current: Pt[] | null = null;

  private p: Pricking;
  /** When each pin is worked (ms, performance.now), or Infinity. */
  private pinAt = new Float64Array(0);
  private pinKnotted = new Uint8Array(0);
  private covered = new Uint8Array(0);
  /** 0 not yet, 1 being laid, 2 baked. */
  private threadState = new Uint8Array(0);
  private threadAt = new Float64Array(0);
  /** Laid from b to a rather than a to b. */
  private threadBack = new Uint8Array(0);
  private laying = new Set<number>();
  private knotsDue: number[] = [];

  /** Each thread as px polylines: one per strand. */
  private shapes: Float32Array[][] = [];

  private w = 0;
  private h = 0;
  private dpr = 1;
  private cx = 0;
  private cy = 0;
  private R = 1;

  private raf = 0;
  onChange?: () => void;

  constructor(layers: Layers, reduced: boolean) {
    this.layers = layers;
    this.reduced = reduced;
    this.p = buildPricking(this.folds);
    this.reset();
  }

  get worked() {
    return this.strokes.length > 0;
  }

  /* ------------------------------------------------------------ layout */

  layout(w: number, h: number, dpr: number, cx: number, cy: number, R: number) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.cx = cx;
    this.cy = cy;
    this.R = R;
    for (const c of Object.values(this.layers)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    this.shape();
    this.drawPricking();
    this.rebuild(false);
  }

  private px(x: number, y: number): [number, number] {
    return [this.cx + x * this.R, this.cy + y * this.R];
  }

  private toUnits(x: number, y: number): Pt {
    let ux = (x - this.cx) / this.R;
    let uy = (y - this.cy) / this.R;
    const r = Math.hypot(ux, uy);
    if (r > LIMIT) {
      ux *= LIMIT / r;
      uy *= LIMIT / r;
    }
    return [ux, uy];
  }

  /** Every thread as polylines in px, ready to stroke whole or in part. */
  private shape() {
    const { pins, threads } = this.p;
    const amp = 0.0062;
    this.shapes = threads.map((t, i) => {
      const A = pins[t.a];
      const B = pins[t.b];
      if (t.kind === "edge") {
        /* A scallop: out past the last ring and back, as a cord. */
        const mx = (A.x + B.x) / 2;
        const my = (A.y + B.y) / 2;
        const mr = Math.hypot(mx, my) || 1;
        const bulge = RING_GAP * 0.95;
        const qx = mx + (mx / mr) * bulge;
        const qy = my + (my / mr) * bulge;
        const n = 18;
        const out = new Float32Array((n + 1) * 2);
        for (let k = 0; k <= n; k++) {
          const u = k / n;
          const x = (1 - u) * (1 - u) * A.x + 2 * (1 - u) * u * qx + u * u * B.x;
          const y = (1 - u) * (1 - u) * A.y + 2 * (1 - u) * u * qy + u * u * B.y;
          const [X, Y] = this.px(x, y);
          out[k * 2] = X;
          out[k * 2 + 1] = Y;
        }
        return [out];
      }
      /* A twisted pair: two strands crossing once or twice along the way. */
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const twists = len > RING_GAP * 1.25 ? 2 : 1;
      const n = 8 * twists;
      const lean = (hash(i) - 0.5) * 0.25;
      return [1, -1].map((side) => {
        const out = new Float32Array((n + 1) * 2);
        for (let k = 0; k <= n; k++) {
          const u = k / n;
          const off = side * amp * Math.sin(Math.PI * twists * u) * (1 + lean);
          const [X, Y] = this.px(A.x + dx * u + nx * off, A.y + dy * u + ny * off);
          out[k * 2] = X;
          out[k * 2 + 1] = Y;
        }
        return out;
      });
    });
  }

  /* ------------------------------------------------------------ state */

  private reset() {
    const nP = this.p.pins.length;
    const nT = this.p.threads.length;
    this.pinAt = new Float64Array(nP).fill(Infinity);
    this.pinKnotted = new Uint8Array(nP);
    this.covered = new Uint8Array(nP);
    this.threadState = new Uint8Array(nT);
    this.threadAt = new Float64Array(nT);
    this.threadBack = new Uint8Array(nT);
    this.laying.clear();
    this.knotsDue = [];
  }

  /** Work every pin near a point, laying from `t0` outwards. */
  private work(pt: Pt, t0: number, spread: number) {
    const [fx, fy] = fold(pt[0], pt[1], this.folds);
    const { pins } = this.p;
    for (let i = 0; i < pins.length; i++) {
      const d = Math.hypot(pins[i].fx - fx, pins[i].fy - fy);
      if (d > REACH) continue;
      const at = t0 + (spread ? (d / REACH) * spread + hash(i) * spread * 0.4 : 0);
      if (at < this.pinAt[i]) this.mark(i, at);
    }
  }

  private mark(i: number, at: number) {
    const fresh = this.pinAt[i] === Infinity;
    this.pinAt[i] = at;
    if (fresh) this.knotsDue.push(i);
    for (const ti of this.p.byPin[i]) {
      if (this.threadState[ti] === 2) continue;
      const t = this.p.threads[ti];
      const ta = this.pinAt[t.a];
      const tb = this.pinAt[t.b];
      if (ta === Infinity || tb === Infinity) continue;
      this.threadAt[ti] = Math.max(ta, tb) + hash(ti + 7) * 60;
      this.threadBack[ti] = tb < ta ? 1 : 0;
      this.threadState[ti] = 1;
      this.laying.add(ti);
    }
  }

  private cover(stroke: Stroke) {
    const { pins } = this.p;
    for (let i = 0; i < pins.length; i++) {
      if (!this.covered[i] && insideAnyCopy(pins[i].x, pins[i].y, stroke.pts, this.folds)) this.covered[i] = 1;
    }
  }

  /**
   * Start again from the strokes: everything off the canvases, every pin
   * worked again. `animate` lays it out from the centre, the way a new
   * fold redraws the piece; otherwise it is all there at once.
   */
  rebuild(animate: boolean) {
    this.reset();
    this.clear(this.layers.net);
    this.clear(this.layers.live);
    const now = performance.now();
    const slow = animate && !this.reduced;
    for (const s of this.strokes) {
      for (const pt of s.pts) {
        const t0 = slow ? now + Math.hypot(pt[0], pt[1]) * 650 : -Infinity;
        this.work(pt, t0, slow ? 120 : 0);
      }
      if (s.closed) this.cover(s);
    }
    this.drawMotif();
    if (slow) this.start();
    else this.flush();
  }

  setFolds(n: number) {
    if (n === this.folds) return;
    this.folds = n;
    this.p = buildPricking(n);
    this.shape();
    this.drawPricking();
    this.rebuild(true);
    this.onChange?.();
  }

  load(strokes: Stroke[]) {
    this.strokes = strokes.map((s) => ({ pts: s.pts.map((p) => [p[0], p[1]] as const), closed: s.closed }));
    this.rebuild(false);
    this.onChange?.();
  }

  undo() {
    if (!this.strokes.length) return;
    this.strokes.pop();
    this.rebuild(false);
    this.onChange?.();
  }

  wipe() {
    this.strokes = [];
    this.rebuild(false);
    this.onChange?.();
  }

  /* ------------------------------------------------------------ input */

  begin(x: number, y: number) {
    const pt = this.toUnits(x, y);
    this.current = [pt];
    this.work(pt, performance.now(), this.reduced ? 0 : 160);
    this.start();
  }

  extend(x: number, y: number) {
    if (!this.current) return;
    const pt = this.toUnits(x, y);
    const last = this.current[this.current.length - 1];
    const d = Math.hypot(pt[0] - last[0], pt[1] - last[1]);
    if (d < 0.006) return;
    /* Fill in a fast move so the worked band has no gaps. */
    const steps = Math.ceil(d / 0.02);
    const now = performance.now();
    for (let k = 1; k <= steps; k++) {
      const u = k / steps;
      const q: Pt = [last[0] + (pt[0] - last[0]) * u, last[1] + (pt[1] - last[1]) * u];
      this.current.push(q);
      this.work(q, now, this.reduced ? 0 : 160);
    }
    this.start();
  }

  end() {
    const pts = this.current;
    this.current = null;
    if (!pts) return;
    let closed = false;
    let length = 0;
    for (let k = 1; k < pts.length; k++) length += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const a = pts[0];
    const b = pts[pts.length - 1];
    if (pts.length > 6 && length > 0.22 && Math.hypot(a[0] - b[0], a[1] - b[1]) < SNAP) closed = true;
    const stroke: Stroke = { pts: closed ? [...pts.slice(0, -1), a] : pts, closed };
    this.strokes.push(stroke);
    if (closed) {
      this.cover(stroke);
      this.erasePolygons(this.layers.net);
    }
    this.drawMotif();
    this.start();
    this.onChange?.();
  }

  /* ------------------------------------------------------------ frames */

  private start() {
    if (this.raf) return;
    const tick = () => {
      this.raf = 0;
      const busy = this.frame(performance.now());
      if (busy) this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Lay everything that is due, with no animation. */
  private flush() {
    this.frame(Infinity);
  }

  /** One frame. Returns whether there is still something to do. */
  private frame(now: number) {
    const net = ctxOf(this.layers.net);
    const live = ctxOf(this.layers.live);
    const lw = this.threadWidth();
    let baked = false;

    net.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    net.strokeStyle = THREAD;
    net.fillStyle = THREAD;
    net.lineCap = "round";
    net.lineJoin = "round";

    this.clear(this.layers.live);
    live.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    live.strokeStyle = THREAD;
    live.fillStyle = THREAD;
    live.lineCap = "round";
    live.lineJoin = "round";

    for (const ti of this.laying) {
      const at = this.threadAt[ti];
      if (now < at) continue;
      const f = this.reduced || now === Infinity ? 1 : Math.min(1, (now - at) / LAY);
      const ease = 1 - (1 - f) * (1 - f) * (1 - f);
      if (f >= 1) {
        this.strokeThread(net, ti, 1, lw);
        this.threadState[ti] = 2;
        this.laying.delete(ti);
        baked = true;
      } else {
        this.strokeThread(live, ti, ease, lw);
      }
    }

    const due: number[] = [];
    for (const i of this.knotsDue) {
      if (now >= this.pinAt[i]) {
        if (!this.covered[i] && !this.pinKnotted[i]) {
          this.knot(net, i);
          this.pinKnotted[i] = 1;
          baked = true;
        }
      } else due.push(i);
    }
    this.knotsDue = due;

    if (baked) this.erasePolygons(this.layers.net);
    if (this.laying.size) this.erasePolygons(this.layers.live);

    if (this.current) this.drawStroke(live, { pts: this.current, closed: false }, true);

    return this.laying.size > 0 || this.knotsDue.length > 0 || this.current !== null;
  }

  /* ------------------------------------------------------------ drawing */

  private clear(c: HTMLCanvasElement) {
    const g = ctxOf(c);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
  }

  private threadWidth() {
    return Math.min(1.3, Math.max(0.6, this.R * 0.0032));
  }

  private strokeThread(g: CanvasRenderingContext2D, ti: number, f: number, lw: number) {
    const kind = this.p.threads[ti].kind;
    const back = this.threadBack[ti] === 1;
    g.lineWidth = kind === "edge" ? lw * 2.1 : lw;
    /* The ground a shade under the cords, as a finer thread would be. */
    g.globalAlpha = kind === "edge" ? 1 : 0.84;
    for (const line of this.shapes[ti]) {
      const n = line.length / 2 - 1;
      const upto = f * n;
      g.beginPath();
      for (let k = 0; k <= Math.ceil(upto); k++) {
        const idx = back ? n - k : k;
        let x = line[idx * 2];
        let y = line[idx * 2 + 1];
        if (k > upto) {
          /* The last piece only part of the way. */
          const pIdx = back ? idx + 1 : idx - 1;
          const u = upto - Math.floor(upto);
          x = line[pIdx * 2] + (x - line[pIdx * 2]) * u;
          y = line[pIdx * 2 + 1] + (y - line[pIdx * 2 + 1]) * u;
        }
        if (k === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    if (kind === "edge" && f >= 1) {
      /* A picot at the top of each scallop. */
      const line = this.shapes[ti][0];
      const mid = (line.length / 2 - 1) / 2;
      const x = line[mid * 2];
      const y = line[mid * 2 + 1];
      const r = Math.max(1.4, this.R * 0.0085);
      const ox = x - this.cx;
      const oy = y - this.cy;
      const o = Math.hypot(ox, oy) || 1;
      g.lineWidth = lw;
      g.beginPath();
      g.arc(x + (ox / o) * r, y + (oy / o) * r, r, 0, Math.PI * 2);
      g.stroke();
    }
  }

  private knot(g: CanvasRenderingContext2D, i: number) {
    const pin = this.p.pins[i];
    const [x, y] = this.px(pin.x, pin.y);
    const r = Math.max(1, this.R * 0.0058);
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }

  /** The card of pinholes, with the fold lines faint across it. */
  private drawPricking() {
    const c = this.layers.prick;
    const g = ctxOf(c);
    this.clear(c);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    g.strokeStyle = GUIDE;
    g.lineWidth = 1;
    g.setLineDash([2, 5]);
    for (let k = 0; k < this.folds * 2; k++) {
      const t = (k * Math.PI) / this.folds;
      const [x, y] = this.px(Math.cos(t) * 0.98, Math.sin(t) * 0.98);
      g.beginPath();
      g.moveTo(this.cx, this.cy);
      g.lineTo(x, y);
      g.stroke();
    }
    g.beginPath();
    g.arc(this.cx, this.cy, this.R * (this.p.rings * RING_GAP + RING_GAP), 0, Math.PI * 2);
    g.stroke();
    g.setLineDash([]);

    g.fillStyle = HOLE;
    const r = Math.max(0.8, this.R * 0.0045);
    for (const pin of this.p.pins) {
      const [x, y] = this.px(pin.x, pin.y);
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }

  /** Put the context in a copy's frame, in doily units. */
  private frameFor(g: CanvasRenderingContext2D, c: number, s: number, m: boolean) {
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.translate(this.cx, this.cy);
    g.scale(this.R, this.R);
    g.transform(c, s, -s, c, 0, 0);
    if (m) g.scale(1, -1);
  }

  private polygonPath(g: CanvasRenderingContext2D, pts: ReadonlyArray<Pt>) {
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]);
    g.closePath();
  }

  /** Cut the closed motifs out of a layer, so the net stops at their cords. */
  private erasePolygons(c: HTMLCanvasElement) {
    const closed = this.strokes.filter((s) => s.closed);
    if (!closed.length) return;
    const g = ctxOf(c);
    g.save();
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    for (const s of closed) {
      for (const [cs, sn, m] of copies(this.folds)) {
        this.frameFor(g, cs, sn, m);
        this.polygonPath(g, s.pts);
        g.fill();
      }
    }
    g.restore();
  }

  private drawMotif() {
    const c = this.layers.motif;
    const g = ctxOf(c);
    this.clear(c);
    for (const s of this.strokes) if (s.closed) this.drawCloth(g, s);
    for (const s of this.strokes) this.drawStroke(g, s, false);
  }

  /**
   * Cloth stitch: the passives running the length of the motif and the
   * worker going back and forth across them, close enough to read as
   * woven rather than as a grid.
   */
  private drawCloth(g: CanvasRenderingContext2D, s: Stroke) {
    const pts = s.pts;
    let mx = 0;
    let my = 0;
    for (const p of pts) {
      mx += p[0];
      my += p[1];
    }
    mx /= pts.length;
    my /= pts.length;
    /* The long way through the motif, for the passives to follow. */
    let far = pts[0];
    let fd = 0;
    for (const p of pts) {
      const d = Math.hypot(p[0] - mx, p[1] - my);
      if (d > fd) {
        fd = d;
        far = p;
      }
    }
    const ang = Math.atan2(far[1] - my, far[0] - mx);
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const gap = Math.max(2.6, this.R * 0.0115) / this.R;
    const lw = this.threadWidth() / this.R;
    const span = fd + gap * 2;

    for (const [cs, sn, m] of copies(this.folds)) {
      g.save();
      this.frameFor(g, cs, sn, m);
      this.polygonPath(g, pts);
      g.clip();
      g.strokeStyle = THREAD;
      g.lineWidth = lw * 0.9;
      g.globalAlpha = 0.9;
      g.beginPath();
      for (let o = -span; o <= span; o += gap) {
        /* Passives. */
        g.moveTo(mx + ux * -span - uy * o, my + uy * -span + ux * o);
        g.lineTo(mx + ux * span - uy * o, my + uy * span + ux * o);
      }
      g.stroke();
      g.globalAlpha = 0.7;
      g.beginPath();
      for (let o = -span; o <= span; o += gap) {
        /* The worker, crossing. */
        g.moveTo(mx + ux * o - uy * -span, my + uy * o + ux * -span);
        g.lineTo(mx + ux * o - uy * span, my + uy * o + ux * span);
      }
      g.stroke();
      g.restore();
    }
  }

  /** The gimp: the heavy cord a stroke becomes, with picots along it. */
  private drawStroke(g: CanvasRenderingContext2D, s: Stroke, liveOnly: boolean) {
    const pts = s.pts;
    if (pts.length < 2) return;
    const cord = Math.max(2, this.R * 0.0105) / this.R;
    const lw = this.threadWidth() / this.R;
    const pr = Math.max(1.4, this.R * 0.0085) / this.R;
    const smooth = (gg: CanvasRenderingContext2D) => {
      gg.beginPath();
      gg.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length - 1; k++) {
        const mxp = (pts[k][0] + pts[k + 1][0]) / 2;
        const myp = (pts[k][1] + pts[k + 1][1]) / 2;
        gg.quadraticCurveTo(pts[k][0], pts[k][1], mxp, myp);
      }
      const l = pts[pts.length - 1];
      gg.lineTo(l[0], l[1]);
    };

    /* Picots: a little loop every so often, alternating sides. */
    const picots: Array<[number, number]> = [];
    if (!liveOnly) {
      let cx = 0;
      let cy = 0;
      for (const p of pts) {
        cx += p[0];
        cy += p[1];
      }
      cx /= pts.length;
      cy /= pts.length;
      let acc = 0;
      let side = 1;
      const every = 0.075;
      for (let k = 1; k < pts.length; k++) {
        const dx = pts[k][0] - pts[k - 1][0];
        const dy = pts[k][1] - pts[k - 1][1];
        const d = Math.hypot(dx, dy);
        acc += d;
        if (acc >= every && d > 0) {
          acc = 0;
          const nx = -dy / d;
          const ny = dx / d;
          /* Round a closed motif, every picot goes on the outside. */
          let sd = side;
          if (s.closed) sd = nx * (pts[k][0] - cx) + ny * (pts[k][1] - cy) > 0 ? 1 : -1;
          picots.push([pts[k][0] + nx * sd * (cord + pr * 0.9), pts[k][1] + ny * sd * (cord + pr * 0.9)]);
          side = -side;
        }
      }
    }

    g.lineCap = "round";
    g.lineJoin = "round";
    for (const [cs, sn, m] of copies(this.folds)) {
      this.frameFor(g, cs, sn, m);
      smooth(g);
      g.strokeStyle = THREAD;
      g.lineWidth = cord;
      g.stroke();
      /* A darker line down the middle: two threads laid side by side. */
      g.strokeStyle = "rgba(120, 110, 95, 0.28)";
      g.lineWidth = cord * 0.18;
      g.stroke();
      if (picots.length) {
        g.strokeStyle = THREAD;
        g.lineWidth = lw;
        for (const [x, y] of picots) {
          g.beginPath();
          g.arc(x, y, pr, 0, Math.PI * 2);
          g.stroke();
        }
      }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** The piece on its ground, as a PNG. */
  async picture(background: string): Promise<Blob | null> {
    const out = document.createElement("canvas");
    out.width = this.layers.net.width;
    out.height = this.layers.net.height;
    const g = ctxOf(out);
    g.fillStyle = background;
    g.fillRect(0, 0, out.width, out.height);
    g.shadowColor = "rgba(0, 0, 0, 0.5)";
    g.shadowOffsetY = 1.5 * this.dpr;
    g.shadowBlur = 2 * this.dpr;
    g.drawImage(this.layers.net, 0, 0);
    g.drawImage(this.layers.motif, 0, 0);
    return new Promise((res) => out.toBlob(res, "image/png"));
  }
}
