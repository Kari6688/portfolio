import { design, type Design } from "./design";
import { canvas, ctx2d, noise2, range, rng, smooth, type Rand } from "./noise";

/**
 * The block, and everything that happens to it, as a stack of masks.
 *
 * The wood is painted once. What has been cut away is one mask, what
 * the brayer has left on the surface is another, and what the baren
 * has pressed through the paper a third. The block you see is the
 * wood, with ink where there is ink and is no cut, and fresh wood in
 * the cuts with a shadow down their upper walls; the print is the ink
 * that was on the surface times how hard the paper was rubbed over it,
 * broken by the grain the way a real print shows the board it came
 * off. Nothing is drawn twice to get there: all of it is compositing.
 */

export const BW = 600;
export const BH = 750;
/** The paper's margin round the block, on every side. */
export const M = 46;
export const PW = BW + 2 * M;
export const PH = BH + 2 * M;

export const GOUGE = { v: 5, u: 13, flat: 30 } as const;
export type Tool = keyof typeof GOUGE;

/** The brayer's width and the baren's radius, in block units. */
export const ROLLER = 270;
export const BAREN = 78;

export class Block {
  wood: HTMLCanvasElement;
  fresh: HTMLCanvasElement;
  freshBase: HTMLCanvasElement;
  grain: HTMLCanvasElement;
  cut: HTMLCanvasElement;
  ink: HTMLCanvasElement;
  press: HTMLCanvasElement;
  out: HTMLCanvasElement;
  print: HTMLCanvasElement;
  paper: HTMLCanvasElement;
  speck: HTMLCanvasElement;
  tmp: HTMLCanvasElement;
  rollers: HTMLCanvasElement[];
  puck: HTMLCanvasElement;
  d: Design;
  R: Rand;
  /** How far the carving-for-you has got, in rows. */
  auto = 0;
  rows: number;

  constructor(seed = 7) {
    this.R = rng(seed * 31 + 11);
    this.d = design();
    const [wood, freshBase, grain] = paintWood(seed, this.d);
    this.wood = wood;
    this.freshBase = freshBase;
    this.grain = grain;
    this.fresh = canvas(BW, BH);
    ctx2d(this.fresh).drawImage(freshBase, 0, 0);
    this.cut = canvas(BW, BH);
    this.ink = canvas(BW, BH);
    this.press = canvas(BW, BH);
    this.out = canvas(BW, BH);
    this.print = canvas(BW, BH);
    this.tmp = canvas(BW, BH);
    this.paper = paintPaper(seed + 3);
    this.speck = paintSpeck(seed + 5);
    this.rollers = [0, 1, 2, 3].map((k) => paintRoller(seed + 20 + k));
    this.puck = paintPuck();
    this.rows = Math.ceil((712 - 40) / 10) + 1;
  }

  /* --- Carving --------------------------------------------------- */

  /** One push of the gouge, from a to b, in block units. */
  carve(ax: number, ay: number, bx: number, by: number, w: number, tool: Tool) {
    const c = ctx2d(this.cut);
    const dx = bx - ax;
    const dy = by - ay;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = "#000";
    c.fillStyle = "#000";
    c.lineCap = "round";
    c.lineJoin = "round";
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();

    /* Across the grain the wood tears rather than cuts: a ragged edge,
       a fibre lifted here and there. The grain runs up the block. */
    const across = Math.abs(dx / d);
    if (across > 0.3 && this.R() < across * 0.7) {
      const side = this.R() < 0.5 ? -1 : 1;
      const t = this.R();
      const r = w * range(this.R, 0.08, 0.2);
      c.beginPath();
      c.arc(ax + dx * t + nx * side * w * 0.5, ay + dy * t + ny * side * w * 0.5, r, 0, Math.PI * 2);
      c.fill();
    }

    /* The marks the gouge leaves in the bottom of the cut. */
    const f = ctx2d(this.fresh);
    f.lineCap = "round";
    const line = (o: number, style: string, lw: number) => {
      f.strokeStyle = style;
      f.lineWidth = lw;
      f.beginPath();
      f.moveTo(ax + nx * o, ay + ny * o);
      f.lineTo(bx + nx * o, by + ny * o);
      f.stroke();
    };
    if (tool === "v") {
      line(0, "rgba(96,58,26,0.45)", 1.1);
      line(w * 0.22, "rgba(255,246,226,0.35)", 1);
    } else {
      const offs = tool === "u" ? [-0.3, 0.05, 0.32] : [-0.42, -0.2, 0.04, 0.24, 0.43];
      for (const o of offs) {
        line(o * w + range(this.R, -0.8, 0.8), "rgba(110,72,38,0.13)", range(this.R, 0.6, 1.3));
      }
      line(range(this.R, -0.2, 0.2) * w, "rgba(255,246,226,0.18)", 1);
    }
  }

  /**
   * One more stretch of the design cut for you: a few rows of the
   * ground cleared, then, last, the white lines in what stays.
   * Returns false when there is nothing left to cut.
   */
  autoCarve(rowsAtOnce = 7) {
    if (this.auto > this.rows) return false;
    const c = ctx2d(this.cut);
    const mirror = (x: number) => BW - x;
    const end = Math.min(this.rows, this.auto + rowsAtOnce);
    for (let r = this.auto; r < end; r++) {
      const y = 40 + r * 10;
      let px = 38;
      let py = y;
      for (let x = 38; x <= 562; x += 14) {
        const ny = y + Math.sin(x * 0.021 + r * 1.7) * 2.2 + range(this.R, -0.8, 0.8);
        if (x > 38) this.carve(mirror(px), py, mirror(x), ny, range(this.R, 13, 16), "u");
        px = x;
        py = ny;
      }
    }
    this.auto = end;
    /* What stays was never cut: put it back. */
    this.keepBack(c);
    if (this.auto >= this.rows) {
      c.save();
      c.translate(BW, 0);
      c.scale(-1, 1);
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = "#000";
      c.lineCap = "round";
      c.lineJoin = "round";
      for (const m of this.d.detail) {
        c.lineWidth = m.w ?? 4;
        c.stroke(m.p);
      }
      c.globalCompositeOperation = "destination-out";
      c.fill(this.d.tree);
      c.restore();
      c.globalCompositeOperation = "source-over";
      this.auto = this.rows + 1;
    }
    return true;
  }

  private keepBack(c: CanvasRenderingContext2D) {
    c.save();
    c.translate(BW, 0);
    c.scale(-1, 1);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "#000";
    c.strokeStyle = "#000";
    c.lineCap = "round";
    for (const m of this.d.keep.fill) c.fill(m.p);
    for (const m of this.d.keep.line) {
      c.lineWidth = m.w ?? 4;
      c.stroke(m.p);
    }
    c.restore();
    c.globalCompositeOperation = "source-over";
  }

  /* --- Inking ---------------------------------------------------- */

  /** The brayer rolled from a to b, its axis at `axis`. */
  roll(ax: number, ay: number, bx: number, by: number, axis: number, amount: number) {
    const c = ctx2d(this.ink);
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(d / 2.5));
    c.globalCompositeOperation = "source-over";
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      c.save();
      c.translate(ax + (bx - ax) * t, ay + (by - ay) * t);
      c.rotate(axis);
      c.globalAlpha = amount;
      c.drawImage(this.rollers[Math.floor(this.R() * 4)], -ROLLER / 2, -1.5, ROLLER, 3);
      c.restore();
    }
  }

  /** What the paper takes off: most of it, unevenly. */
  takeInk() {
    const c = ctx2d(this.ink);
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "rgba(0,0,0,0.62)";
    c.fillRect(0, 0, BW, BH);
    c.globalAlpha = 0.5;
    c.drawImage(this.speck, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }

  /* --- Pressing -------------------------------------------------- */

  rub(ax: number, ay: number, bx: number, by: number, amount: number) {
    const c = ctx2d(this.press);
    const d = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(d / 4));
    c.globalAlpha = amount;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      c.drawImage(this.puck, ax + (bx - ax) * t - BAREN, ay + (by - ay) * t - BAREN);
    }
    c.globalAlpha = 1;
  }

  clearPress() {
    ctx2d(this.press).clearRect(0, 0, BW, BH);
  }

  reset() {
    ctx2d(this.cut).clearRect(0, 0, BW, BH);
    ctx2d(this.ink).clearRect(0, 0, BW, BH);
    ctx2d(this.press).clearRect(0, 0, BW, BH);
    const f = ctx2d(this.fresh);
    f.clearRect(0, 0, BW, BH);
    f.drawImage(this.freshBase, 0, 0);
    this.auto = 0;
  }

  /* --- Seeing it ------------------------------------------------- */

  /** The block as it stands, into `out`. */
  compose(color: string) {
    const o = ctx2d(this.out);
    const t = ctx2d(this.tmp);
    o.globalCompositeOperation = "source-over";
    o.globalAlpha = 1;
    o.clearRect(0, 0, BW, BH);
    o.drawImage(this.wood, 0, 0);

    /* Ink sits on the surface, not in the cuts. */
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, BW, BH);
    t.fillStyle = color;
    t.fillRect(0, 0, BW, BH);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(this.ink, 0, 0);
    t.globalCompositeOperation = "destination-out";
    t.drawImage(this.cut, 0, 0);
    o.globalAlpha = 0.94;
    o.drawImage(this.tmp, 0, 0);
    o.globalAlpha = 1;

    /* The cuts: fresh wood at the bottom of them. */
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, BW, BH);
    t.drawImage(this.fresh, 0, 0);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(this.cut, 0, 0);
    o.drawImage(this.tmp, 0, 0);

    /* Light from the top left: the upper wall of every cut in shadow,
       the lower one catching the light. */
    this.wall("rgba(58,34,12,0.62)", 2.6, 2.6);
    o.drawImage(this.tmp, 0, 0);
    this.wall("rgba(255,244,222,0.55)", -1.6, -1.6);
    o.drawImage(this.tmp, 0, 0);
    t.globalCompositeOperation = "source-over";
  }

  private wall(color: string, dx: number, dy: number) {
    const t = ctx2d(this.tmp);
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, BW, BH);
    t.fillStyle = color;
    t.fillRect(0, 0, BW, BH);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(this.cut, 0, 0);
    t.globalCompositeOperation = "destination-out";
    t.drawImage(this.cut, dx, dy);
  }

  /**
   * What the paper has taken, in block orientation (the print is this,
   * mirrored). Ink times pressure, made a little more decisive, then
   * broken by the paper's tooth and the grain of the board.
   */
  composePrint(color: string) {
    const t = ctx2d(this.tmp);
    t.globalCompositeOperation = "source-over";
    t.clearRect(0, 0, BW, BH);
    t.fillStyle = color;
    t.fillRect(0, 0, BW, BH);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(this.ink, 0, 0);
    t.globalCompositeOperation = "destination-out";
    t.drawImage(this.cut, 0, 0);
    t.globalCompositeOperation = "destination-in";
    t.drawImage(this.press, 0, 0);
    t.globalCompositeOperation = "source-over";

    const p = ctx2d(this.print);
    p.globalCompositeOperation = "source-over";
    p.clearRect(0, 0, BW, BH);
    p.drawImage(this.tmp, 0, 0);
    p.drawImage(this.tmp, 0, 0);
    p.drawImage(this.tmp, 0, 0);
    p.globalCompositeOperation = "destination-out";
    p.globalAlpha = 0.45;
    p.drawImage(this.speck, 0, 0);
    p.globalAlpha = 0.28;
    p.drawImage(this.grain, 0, 0);
    p.globalAlpha = 1;
    p.globalCompositeOperation = "source-over";
  }
}

/* --- Painting the materials ------------------------------------- */

function paintWood(seed: number, d: Design) {
  const n = noise2(seed);
  const n2 = noise2(seed + 1);
  const wood = canvas(BW, BH);
  const fresh = canvas(BW, BH);
  const grain = canvas(BW, BH);
  const wi = ctx2d(wood).createImageData(BW, BH);
  const fi = ctx2d(fresh).createImageData(BW, BH);
  const gi = ctx2d(grain).createImageData(BW, BH);
  /* Cherry-ish: a warm early wood and a darker late wood. */
  const e = [214, 182, 138];
  const l = [160, 112, 70];
  const fe = [240, 222, 190];
  const fl = [214, 182, 140];
  for (let y = 0; y < BH; y++) {
    for (let x = 0; x < BW; x++) {
      const warp = (n(x * 0.004, y * 0.0012) * 2 + n(x * 0.02 + 9, y * 0.005) * 0.5) * 1.6;
      const t = x * 0.06 + warp + Math.sin(y * 0.003 + 1.3) * 0.6;
      const ring = t - Math.floor(t);
      const late = smooth(0.58, 0.88, ring) * (1 - smooth(0.9, 1, ring));
      const pore = n2(x * 0.85, y * 0.035) - 0.5;
      const tone = n(x * 0.0025 + 40, y * 0.0025 + 40) - 0.5;
      const k = Math.max(0, Math.min(1, late * 0.42 + pore * 0.3 + tone * 0.3 + 0.12));
      const i = (y * BW + x) * 4;
      for (let c = 0; c < 3; c++) {
        wi.data[i + c] = e[c] + (l[c] - e[c]) * k;
        fi.data[i + c] = fe[c] + (fl[c] - fe[c]) * (k * 0.55 + pore * 0.2);
      }
      wi.data[i + 3] = 255;
      fi.data[i + 3] = 255;
      gi.data[i + 3] = Math.max(0, Math.min(255, (late * 0.35 + Math.max(0, pore) * 1.1) * 255));
    }
  }
  ctx2d(wood).putImageData(wi, 0, 0);
  ctx2d(fresh).putImageData(fi, 0, 0);
  ctx2d(grain).putImageData(gi, 0, 0);

  /* Sanded: a faint sheen across the face. */
  const w = ctx2d(wood);
  const sheen = w.createLinearGradient(0, 0, BW, BH);
  sheen.addColorStop(0, "rgba(255,240,215,0.16)");
  sheen.addColorStop(0.6, "rgba(255,240,215,0)");
  sheen.addColorStop(1, "rgba(60,30,10,0.08)");
  w.fillStyle = sheen;
  w.fillRect(0, 0, BW, BH);

  /* The drawing in pencil, mirrored: what stays shaded in, as you
     would before cutting so you know which side of a line to clear. */
  w.save();
  w.translate(BW, 0);
  w.scale(-1, 1);
  w.fillStyle = "rgba(52,48,58,0.17)";
  w.strokeStyle = "rgba(52,48,58,0.17)";
  w.lineCap = "round";
  for (const m of d.keep.fill) w.fill(m.p);
  for (const m of d.keep.line) {
    w.lineWidth = m.w ?? 4;
    w.stroke(m.p);
  }
  w.strokeStyle = "rgba(40,38,48,0.5)";
  w.lineWidth = 1.1;
  for (const m of d.keep.fill) w.stroke(m.p);
  w.strokeStyle = "rgba(40,38,48,0.38)";
  w.lineWidth = 1;
  for (const m of d.detail) w.stroke(m.p);
  w.restore();
  return [wood, fresh, grain] as const;
}

function paintPaper(seed: number) {
  const R = rng(seed);
  const n = noise2(seed);
  const c = canvas(PW, PH);
  const x = ctx2d(c);
  /* A deckle edge: torn, not cut. */
  x.beginPath();
  const edge = (t: number, k: number) => (n(t * 0.08, k * 10) - 0.5) * 5;
  for (let i = 0; i <= PW; i += 6) x.lineTo(i, 3 + edge(i, 1));
  for (let i = 0; i <= PH; i += 6) x.lineTo(PW - 3 + edge(i, 2), i);
  for (let i = PW; i >= 0; i -= 6) x.lineTo(i, PH - 3 + edge(i, 3));
  for (let i = PH; i >= 0; i -= 6) x.lineTo(3 + edge(i, 4), i);
  x.closePath();
  x.fillStyle = "#f4efe3";
  x.fill();
  x.save();
  x.clip();
  const img = x.getImageData(0, 0, PW, PH);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = (R() - 0.5) * 9;
    img.data[i] += v;
    img.data[i + 1] += v;
    img.data[i + 2] += v;
  }
  x.putImageData(img, 0, 0);
  /* Washi fibres, long and pale, a few darker. */
  for (let i = 0; i < 1400; i++) {
    const px = R() * PW;
    const py = R() * PH;
    const a = R() * Math.PI * 2;
    const L = range(R, 8, 46);
    x.strokeStyle = R() < 0.8 ? "rgba(255,255,255,0.55)" : "rgba(150,130,100,0.14)";
    x.lineWidth = range(R, 0.4, 1.1);
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(a) * L * 0.5 + range(R, -6, 6),
      py + Math.sin(a) * L * 0.5 + range(R, -6, 6),
      px + Math.cos(a) * L,
      py + Math.sin(a) * L,
    );
    x.stroke();
  }
  x.restore();
  return c;
}

function paintSpeck(seed: number) {
  const R = rng(seed);
  const n = noise2(seed);
  const c = canvas(BW, BH);
  const x = ctx2d(c);
  const img = x.createImageData(BW, BH);
  for (let y = 0; y < BH; y++) {
    for (let i = 0; i < BW; i++) {
      /* the tooth of the paper, and blotches where it took less */
      const blot = smooth(0.55, 0.85, n(i * 0.03, y * 0.03));
      const tooth = R() < 0.07 ? range(R, 0.3, 1) : 0;
      img.data[(y * BW + i) * 4 + 3] = Math.min(255, (blot * 0.5 + tooth) * 255);
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

function paintRoller(seed: number) {
  const n = noise2(seed);
  const c = canvas(ROLLER, 3);
  const x = ctx2d(c);
  const img = x.createImageData(ROLLER, 3);
  for (let i = 0; i < ROLLER; i++) {
    const streak = 0.55 + 0.45 * (n(i * 0.12, 0) * 0.7 + n(i * 0.6, 3) * 0.3);
    const end = smooth(0, 10, i) * smooth(0, 10, ROLLER - i);
    for (let y = 0; y < 3; y++) {
      img.data[(y * ROLLER + i) * 4 + 3] = Math.min(255, streak * end * (0.8 + 0.4 * n(i * 0.9, y * 5 + 7)) * 255);
    }
  }
  x.putImageData(img, 0, 0);
  return c;
}

function paintPuck() {
  const c = canvas(BAREN * 2, BAREN * 2);
  const x = ctx2d(c);
  const g = x.createRadialGradient(BAREN, BAREN, 0, BAREN, BAREN, BAREN);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.6, "rgba(0,0,0,0.75)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, BAREN * 2, BAREN * 2);
  return c;
}
