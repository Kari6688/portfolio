import { rng, type Ev } from "./history";

/**
 * The card, in layers, each a canvas the card's size:
 *
 *   paper   fibres and mottle, made once
 *   print   what was printed on it, made once, kept clean
 *   ink     the print as it is now: rubbed thin, cracked along folds,
 *           with the visit stamps and pencil tallies added on top
 *   wear    fingerprints, the grey of handling, scuffs
 *   pencil  the tally of touches, which rubbing smudges but barely lifts
 *   crease  every fold it has had, as a ridge with a light and a dark side
 *
 * Age (yellowing, foxing, dirty edges) is not a layer: it is laid over
 * the paper each time the card is drawn, from one number, so scrubbing
 * back in time can make it young again without keeping old copies.
 */

/** Width over height: a 3×5 library card, stood up. */
export const ASPECT = 0.62;

const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const ctx2 = (c: HTMLCanvasElement) => c.getContext("2d")!;

const BIT = '"PP NeueBit", ui-monospace, monospace';
const SERIF = '"PP Editorial Old", Georgia, serif';
const SANS = '"PP Neue Montreal", system-ui, sans-serif';

export const fontsReady = () =>
  Promise.all(
    [`700 20px ${BIT}`, `400 20px ${SERIF}`, `400 20px ${SANS}`].map((f) =>
      document.fonts?.load(f).catch(() => null),
    ),
  ).catch(() => null);

/** Where the printed table is, in card units (u = width / 100). */
function table(W: number) {
  const u = W / 100;
  const top = 50 * u;
  const rowH = 8.6 * u;
  const rows = 11;
  return { u, top, rowH, rows, col: 44 * u, bottom: top + rows * rowH };
}

/* ---------------------------------------------------------------- */

function paper(W: number, H: number) {
  const c = mk(W, H);
  const g = ctx2(c);
  g.fillStyle = "#f4eedf";
  g.fillRect(0, 0, W, H);
  const R = rng(7);
  /* Mottle: the uneven body of cheap card stock. */
  for (let i = 0; i < 26; i++) {
    const x = R() * W;
    const y = R() * H;
    const r = (0.15 + R() * 0.35) * W;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const dark = R() < 0.5;
    gr.addColorStop(0, dark ? "rgba(170,150,110,0.05)" : "rgba(255,255,250,0.08)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  }
  /* Grain, pixel by pixel. */
  const img = g.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 10;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
  /* Fibres. */
  const s = W / 400;
  g.lineCap = "round";
  for (let i = 0; i < 520; i++) {
    const x = R() * W;
    const y = R() * H;
    const a = R() * Math.PI * 2;
    const l = (4 + R() * 14) * s;
    g.strokeStyle = R() < 0.6 ? `rgba(150,128,95,${0.05 + R() * 0.08})` : `rgba(255,255,255,${0.12 + R() * 0.12})`;
    g.lineWidth = (0.5 + R() * 0.7) * s;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.6) * l * 0.5, y + Math.sin(a + 0.6) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return c;
}

/** What the printer put on it: the same for every card. */
function print(W: number, H: number) {
  const c = mk(W, H);
  const g = ctx2(c);
  const { u, top, rowH, rows, col, bottom } = table(W);
  const red = "#a8402f";
  const blue = "rgba(92,128,176,0.55)";
  const pad = 7 * u;

  g.fillStyle = red;
  g.font = `700 ${3.4 * u}px ${BIT}`;
  g.textBaseline = "alphabetic";
  g.fillText("NO. 17", pad, 11 * u);
  const label = "AN INTERFACE WITH MEMORY";
  g.fillText(label, W - pad - g.measureText(label).width, 11 * u);
  g.fillRect(pad, 13.4 * u, W - 2 * pad, 0.35 * u);
  g.fillRect(pad, 14.5 * u, W - 2 * pad, 0.15 * u);

  g.fillStyle = "#26211b";
  g.font = `400 ${11 * u}px ${SERIF}`;
  g.fillText("Keep this", pad, 28 * u);
  g.fillText("card.", pad, 38 * u);
  g.fillStyle = "#4b4337";
  g.font = `400 ${3.7 * u}px ${SANS}`;
  g.fillText("It remembers how it was held.", pad, 44.2 * u);

  /* The table: blue rules across, one red rule down, like the card in
     the back of a library book. */
  g.fillStyle = blue;
  for (let i = 0; i <= rows; i++) g.fillRect(pad, top + i * rowH, W - 2 * pad, 0.16 * u);
  g.fillStyle = red;
  g.fillRect(col, top - 4.2 * u, 0.22 * u, bottom - top + 4.2 * u);
  g.font = `700 ${2.9 * u}px ${BIT}`;
  g.fillText("HELD ON", pad, top - 1.4 * u);
  g.fillText("TOUCHES", col + 2.4 * u, top - 1.4 * u);

  g.fillStyle = "rgba(75,67,55,0.75)";
  g.font = `700 ${2.6 * u}px ${BIT}`;
  const foot = "KARIDESIGN.STUDIO";
  g.fillText(foot, (W - g.measureText(foot).width) / 2, H - 4.2 * u);
  return c;
}

/** One greasy fingerprint, drawn once and turned for each press. */
function fingerprint(size: number) {
  const w = Math.round(size);
  const h = Math.round(size * 1.3);
  const c = mk(w, h);
  const g = ctx2(c);
  const R = rng(3);
  const cx = w / 2;
  const cy = h * 0.55;
  g.lineCap = "round";
  const ridges = 17;
  for (let i = 1; i <= ridges; i++) {
    const rx = (i / ridges) * w * 0.48;
    const ry = (i / ridges) * h * 0.46;
    /* Broken ridges: arcs with gaps, the way a real print skips. */
    let a = R() * Math.PI * 2;
    const end = a + Math.PI * 2;
    while (a < end) {
      const len = 0.4 + R() * 1.4;
      g.beginPath();
      for (let s = 0; s <= 12; s++) {
        const t = a + (len * s) / 12;
        const wob = 1 + Math.sin(t * 3 + i) * 0.03;
        /* The whorl drifts up as it widens: a loop, not a target. */
        const x = cx + Math.cos(t) * rx * wob;
        const y = cy - i * 0.25 + Math.sin(t) * ry * wob - (i / ridges) * h * 0.04;
        if (s === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokeStyle = `rgba(112,98,76,${0.35 + R() * 0.25})`;
      g.lineWidth = w * 0.016;
      g.stroke();
      a += len + 0.12 + R() * 0.3;
    }
  }
  /* Fade it out to the edge of the pad of a finger. */
  g.globalCompositeOperation = "destination-in";
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, w * 0.5);
  gr.addColorStop(0, "rgba(0,0,0,1)");
  gr.addColorStop(0.65, "rgba(0,0,0,0.7)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.setTransform(1, 0, 0, h / w, 0, cy - (cy * h) / w);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, w);
  g.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const stampDate = (t: number) => {
  const d = new Date(t);
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/* ---------------------------------------------------------------- */

export class Card {
  W: number;
  H: number;
  u: number;
  paper: HTMLCanvasElement;
  print: HTMLCanvasElement;
  ink: HTMLCanvasElement;
  wear: HTMLCanvasElement;
  pencil: HTMLCanvasElement;
  crease: HTMLCanvasElement;
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
  thumb: HTMLCanvasElement;
  /** How many events are drawn into the layers. */
  applied = 0;
  private visit = -1;
  private marks = 0;
  private snap: { ink: HTMLCanvasElement; wear: HTMLCanvasElement; pencil: HTMLCanvasElement } | null = null;

  constructor(W: number, H: number) {
    this.W = Math.round(W);
    this.H = Math.round(H);
    this.u = this.W / 100;
    this.paper = paper(this.W, this.H);
    this.print = print(this.W, this.H);
    this.ink = mk(this.W, this.H);
    this.wear = mk(this.W, this.H);
    this.pencil = mk(this.W, this.H);
    this.crease = mk(this.W, this.H);
    this.front = mk(this.W, this.H);
    this.back = mk(this.W, this.H);
    this.thumb = fingerprint(this.W * 0.13);
    this.reset();
  }

  /** The print again, after the fonts arrive. */
  reprint() {
    this.print = print(this.W, this.H);
  }

  reset() {
    const i = ctx2(this.ink);
    i.globalCompositeOperation = "source-over";
    i.clearRect(0, 0, this.W, this.H);
    i.drawImage(this.print, 0, 0);
    ctx2(this.wear).clearRect(0, 0, this.W, this.H);
    ctx2(this.pencil).clearRect(0, 0, this.W, this.H);
    ctx2(this.crease).clearRect(0, 0, this.W, this.H);
    this.applied = 0;
    this.visit = -1;
    this.marks = 0;
  }

  /** Draws events [applied, n) on top, or starts over if n is behind. */
  playTo(events: Ev[], n: number) {
    if (n < this.applied) this.reset();
    for (let i = this.applied; i < n; i++) this.apply(events[i]);
    this.applied = n;
  }

  /**
   * Keeps the layers as they are, so a touch still in progress can be
   * drawn, taken back and drawn again longer, frame after frame.
   */
  hold() {
    const copy = (c: HTMLCanvasElement) => {
      const k = mk(this.W, this.H);
      ctx2(k).drawImage(c, 0, 0);
      return k;
    };
    this.snap = { ink: copy(this.ink), wear: copy(this.wear), pencil: copy(this.pencil) };
  }
  restore() {
    if (!this.snap) return;
    for (const [c, s] of [
      [this.ink, this.snap.ink],
      [this.wear, this.snap.wear],
      [this.pencil, this.snap.pencil],
    ] as const) {
      const g = ctx2(c);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, this.W, this.H);
      g.drawImage(s, 0, 0);
    }
  }
  release() {
    this.snap = null;
  }

  apply(e: Ev) {
    const R = rng(e.t);
    if (e.k === "v") {
      this.visit++;
      this.marks = 0;
      this.stamp(e.t, R);
      return;
    }
    /* The pencil goes on last, so the newest tally is never under the
       touch it counts. */
    this.touch(e, R);
    this.mark(R);
  }

  /** A touch still under the finger: drawn, but not yet counted. */
  preview(e: Exclude<Ev, { k: "v" }>) {
    this.touch(e, rng(e.t));
  }

  private touch(e: Exclude<Ev, { k: "v" }>, R: () => number) {
    const { W, H, u } = this;
    const ink = ctx2(this.ink);
    const wear = ctx2(this.wear);
    if (e.k === "p") {
      const t = this.thumb;
      const s = 0.85 + R() * 0.3;
      wear.save();
      wear.translate(e.x * W, e.y * H);
      wear.rotate(e.a);
      wear.globalAlpha = 0.22 + R() * 0.12;
      wear.drawImage(t, (-t.width * s) / 2, (-t.height * s) / 2, t.width * s, t.height * s);
      wear.restore();
      return;
    }
    if (e.k === "r") {
      /* A rub too short to have a direction is a dab. */
      const pts = e.pts.length === 2 ? [...e.pts, e.pts[0] + 0.002, e.pts[1]] : e.pts;
      const path = (g: CanvasRenderingContext2D, off = 0, nx = 0, ny = 0) => {
        g.beginPath();
        for (let i = 0; i < pts.length; i += 2) {
          const x = pts[i] * W + nx * off;
          const y = pts[i + 1] * H + ny * off;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
      };
      for (const g of [ink, wear]) {
        g.lineCap = "round";
        g.lineJoin = "round";
      }
      /* The grey of a hand: wide, faint, and it adds up. */
      wear.strokeStyle = "rgba(96,82,60,0.045)";
      wear.lineWidth = 7 * u;
      path(wear);
      wear.stroke();
      wear.strokeStyle = "rgba(96,82,60,0.035)";
      wear.lineWidth = 3.5 * u;
      path(wear);
      wear.stroke();
      /* The print lifts where it is rubbed. */
      ink.globalCompositeOperation = "destination-out";
      ink.strokeStyle = `rgba(0,0,0,${0.07 + e.s * 0.06})`;
      ink.lineWidth = 5 * u;
      path(ink);
      ink.stroke();
      const pencil = ctx2(this.pencil);
      pencil.globalCompositeOperation = "destination-out";
      pencil.lineCap = "round";
      pencil.lineJoin = "round";
      pencil.strokeStyle = "rgba(0,0,0,0.025)";
      pencil.lineWidth = 5 * u;
      path(pencil);
      pencil.stroke();
      pencil.globalCompositeOperation = "source-over";
      /* A fast rub scuffs: fibres lifted in lines along it. */
      if (e.s > 0.55) {
        const x0 = pts[0];
        const y0 = pts[1];
        const x1 = pts[pts.length - 2];
        const y1 = pts[pts.length - 1];
        const len = Math.hypot((x1 - x0) * W, (y1 - y0) * H) || 1;
        const nx = -((y1 - y0) * H) / len;
        const ny = ((x1 - x0) * W) / len;
        const n = 1 + Math.floor(R() * 2);
        for (let k = 0; k < n; k++) {
          const off = (R() - 0.5) * 4 * u;
          ink.strokeStyle = "rgba(0,0,0,0.4)";
          ink.lineWidth = 0.28 * u;
          path(ink, off, nx, ny);
          ink.stroke();
          wear.strokeStyle = `rgba(255,253,244,${0.2 + R() * 0.2})`;
          wear.lineWidth = 0.22 * u;
          path(wear, off, nx, ny);
          wear.stroke();
          wear.strokeStyle = "rgba(90,72,48,0.08)";
          wear.lineWidth = 0.18 * u;
          path(wear, off + 0.35 * u, nx, ny);
          wear.stroke();
        }
      }
      ink.globalCompositeOperation = "source-over";
      return;
    }
    if (e.k === "f") this.fold(e, R);
  }

  private fold(e: Extract<Ev, { k: "f" }>, R: () => number) {
    const { W, H, u } = this;
    const ax = e.ax * W;
    const ay = e.ay * H;
    const bx = e.bx * W;
    const by = e.by * H;
    const L = Math.hypot(bx - ax, by - ay);
    if (L < 1) return;
    const dx = (bx - ax) / L;
    const dy = (by - ay) / L;
    const nx = -dy * e.sd;
    const ny = dx * e.sd;
    /* A turned corner is a short fold, and its ridge is narrower. */
    const d = e.d * Math.min(1, 0.45 + L / (70 * u));
    /* The ridge wanders: paper never folds on a ruled line. */
    const steps = Math.max(2, Math.round(L / (2.2 * u)));
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const j = i === 0 || i === steps ? 0 : (R() - 0.5) * 0.5 * u;
      pts.push([ax + dx * (L * i) / steps + nx * j, ay + dy * (L * i) / steps + ny * j]);
    }
    const g = ctx2(this.crease);
    const band = (w: number, a: number, light: boolean) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + nx * w, pts[i][1] + ny * w);
      g.closePath();
      const gr = g.createLinearGradient(ax, ay, ax + nx * w, ay + ny * w);
      gr.addColorStop(0, light ? `rgba(255,253,246,${a})` : `rgba(74,56,34,${a})`);
      gr.addColorStop(1, light ? "rgba(255,253,246,0)" : "rgba(74,56,34,0)");
      g.fillStyle = gr;
      g.fill();
    };
    const line = (g2: CanvasRenderingContext2D, off: number, w: number, style: string) => {
      g2.beginPath();
      pts.forEach(([x, y], i) => (i ? g2.lineTo(x + nx * off, y + ny * off) : g2.moveTo(x + nx * off, y + ny * off)));
      g2.strokeStyle = style;
      g2.lineWidth = w;
      g2.lineCap = "round";
      g2.lineJoin = "round";
      g2.stroke();
    };
    /* One face of the fold catches the light, the other turns from it. */
    band((5 + d * 6) * u, 0.1 + d * 0.1, false);
    {
      const fx = -nx;
      const fy = -ny;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      const w = (2 + d * 3) * u;
      for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0] + fx * w, pts[i][1] + fy * w);
      g.closePath();
      const gr = g.createLinearGradient(ax, ay, ax + fx * w, ay + fy * w);
      gr.addColorStop(0, `rgba(255,253,246,${0.18 + d * 0.2})`);
      gr.addColorStop(1, "rgba(255,253,246,0)");
      g.fillStyle = gr;
      g.fill();
    }
    line(g, 0, 0.26 * u, `rgba(86,66,42,${0.25 + d * 0.3})`);
    line(g, -0.38 * u, 0.22 * u, `rgba(255,254,248,${0.35 + d * 0.4})`);
    /* Dirt settles in the valley. */
    line(ctx2(this.wear), 0, 1.1 * u, `rgba(100,80,55,${0.03 + d * 0.04})`);
    /* And the print cracks across it. */
    const ink = ctx2(this.ink);
    ink.globalCompositeOperation = "destination-out";
    ink.setLineDash([0.6 * u + R() * u, 0.4 * u + R() * 0.8 * u]);
    line(ink, 0, (0.35 + d * 0.35) * u, `rgba(0,0,0,${0.4 + d * 0.4})`);
    ink.setLineDash([]);
    ink.globalCompositeOperation = "source-over";
  }

  /** The date, stamped in the next row, a little crooked. */
  private stamp(t: number, R: () => number) {
    const { u } = this;
    const { top, rowH, rows } = table(this.W);
    const row = Math.min(this.visit, rows - 1);
    const text = stampDate(t);
    const s = mk(40 * u, 8 * u);
    const g = ctx2(s);
    g.font = `700 ${4.4 * u}px ${BIT}`;
    g.fillStyle = "#4f3a86";
    g.textBaseline = "middle";
    g.fillText(text, 1 * u, 4 * u);
    /* A rubber stamp never inks evenly: pale on one side, pinholes. */
    g.globalCompositeOperation = "destination-out";
    const side = R() < 0.5;
    const gr = g.createLinearGradient(0, 0, s.width, 0);
    gr.addColorStop(side ? 0 : 1, "rgba(0,0,0,0.45)");
    gr.addColorStop(side ? 1 : 0, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, s.width, s.height);
    g.fillStyle = "rgba(0,0,0,0.9)";
    for (let i = 0; i < 160; i++) g.fillRect(R() * s.width, R() * s.height, 0.25 * u + R() * 0.3 * u, 0.25 * u);
    const ink = ctx2(this.ink);
    ink.save();
    ink.globalAlpha = 0.85;
    ink.translate(7.5 * u + (R() - 0.5) * u, top + row * rowH + rowH / 2 + (R() - 0.5) * 0.8 * u);
    ink.rotate((R() - 0.5) * 0.06);
    ink.drawImage(s, 0, -4 * u);
    ink.restore();
  }

  /** One pencil stroke in this visit's row, in fives. */
  private mark(R: () => number) {
    const { u } = this;
    const { top, rowH, rows, col } = table(this.W);
    const row = Math.max(0, Math.min(this.visit, rows - 1));
    const i = this.marks++;
    if (i >= 25) return;
    const group = Math.floor(i / 5);
    const k = i % 5;
    const gx = col + 3 * u + group * 9.2 * u;
    const y0 = top + row * rowH;
    const g = ctx2(this.pencil);
    g.lineCap = "round";
    const stroke = (x1: number, y1: number, x2: number, y2: number) => {
      for (let p = 0; p < 2; p++) {
        g.beginPath();
        g.moveTo(x1 + (R() - 0.5) * 0.3 * u, y1);
        g.quadraticCurveTo((x1 + x2) / 2 + (R() - 0.5) * 0.6 * u, (y1 + y2) / 2, x2 + (R() - 0.5) * 0.3 * u, y2);
        g.strokeStyle = `rgba(58,58,64,${p ? 0.35 : 0.6})`;
        g.lineWidth = (p ? 0.5 : 0.28) * u;
        g.stroke();
      }
    };
    if (k < 4) {
      const x = gx + k * 1.6 * u;
      stroke(x, y0 + 1.9 * u + R() * 0.5 * u, x + (R() - 0.3) * 0.6 * u, y0 + rowH - 1.5 * u);
    } else {
      stroke(gx - 0.9 * u, y0 + rowH - 2.2 * u, gx + 5.6 * u, y0 + 2.4 * u);
    }
  }

  /**
   * The card as it looks at `age` (0–1), into `front`; and its back,
   * which only a fold shows.
   */
  compose(age: number) {
    const { W, H, u } = this;
    const R = rng(11);
    const paint = (out: HTMLCanvasElement, face: boolean) => {
      const g = ctx2(out);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.clearRect(0, 0, W, H);
      g.drawImage(this.paper, 0, 0);
      if (!face) {
        g.fillStyle = "rgba(120,105,80,0.06)";
        g.fillRect(0, 0, W, H);
      }
      g.globalCompositeOperation = "multiply";
      /* Yellowing, unevenly: some patches take it faster. */
      g.fillStyle = `rgba(238,216,172,${age * 0.6})`;
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) {
        const x = R() * W;
        const y = R() * H;
        const r = (0.2 + R() * 0.4) * W;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(228,196,140,${age * 0.3})`);
        gr.addColorStop(1, "rgba(225,186,120,0)");
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
      }
      /* Edges darken first: they are what is held. */
      const e = (4 + age * 6) * u;
      const edge = `rgba(178,145,102,${Math.min(0.85, age * 1.1)})`;
      const sides: [number, number, number, number, number, number, number, number][] = [
        [0, 0, 0, e, 0, 0, W, e],
        [0, H, 0, H - e, 0, H - e, W, e],
        [0, 0, e, 0, 0, 0, e, H],
        [W, 0, W - e, 0, W - e, 0, e, H],
      ];
      for (const [x0, y0, x1, y1, rx, ry, rw, rh] of sides) {
        const gr = g.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, edge);
        gr.addColorStop(1, "rgba(178,145,102,0)");
        g.fillStyle = gr;
        g.fillRect(rx, ry, rw, rh);
      }
      /* Foxing: rust spots, the first of them late. */
      const R2 = rng(face ? 23 : 29);
      const spots = Math.floor(Math.max(0, age - 0.3) * 40);
      for (let i = 0; i < spots; i++) {
        const x = R2() * W;
        const y = R2() * H;
        const r = (0.3 + R2() * R2() * 1.6) * u;
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(176,120,66,${0.25 + R2() * 0.3})`);
        gr.addColorStop(1, "rgba(176,120,66,0)");
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      g.globalCompositeOperation = "source-over";
      if (face) {
        g.globalCompositeOperation = "multiply";
        g.globalAlpha = 1 - age * 0.28;
        g.drawImage(this.ink, 0, 0);
        g.globalAlpha = 1;
        g.drawImage(this.pencil, 0, 0);
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = 1;
        g.drawImage(this.wear, 0, 0);
      }
      g.globalAlpha = face ? 1 : 0.8;
      g.drawImage(this.crease, 0, 0);
      g.globalAlpha = 1;
    };
    paint(this.front, true);
    paint(this.back, false);
  }

  /** How round the corners have worn, in card units. */
  radius(age: number) {
    return (0.6 + age * 2.6) * this.u;
  }
}

/* ---------------------------------------------------------------- */

export type Pt = { x: number; y: number };

/**
 * The card onto the table, in CSS pixels, with the part of it beyond a
 * fold turned over. `fold` is where a point of the card was taken from
 * (`from`) and where it is now (`to`); the fold line is halfway between.
 */
export function drawCard(
  g: CanvasRenderingContext2D,
  card: Card,
  box: { x: number; y: number; w: number; h: number; rot: number },
  age: number,
  fold: { from: Pt; to: Pt } | null,
) {
  const { w, h } = box;
  const r = card.radius(age) * (w / card.W);
  const scale = w / 400;
  g.save();
  g.translate(box.x + w / 2, box.y + h / 2);
  g.rotate(box.rot);
  g.translate(-w / 2, -h / 2);

  const rect = () => {
    g.beginPath();
    g.roundRect(0, 0, w, h, r);
  };
  const BIG = 4 * (w + h);
  /* The half-plane on one side of the fold. */
  const half = (M: Pt, n: Pt, sign: number) => {
    const tx = -n.y;
    const ty = n.x;
    g.beginPath();
    g.moveTo(M.x + tx * BIG, M.y + ty * BIG);
    g.lineTo(M.x + tx * BIG + n.x * BIG * sign, M.y + ty * BIG + n.y * BIG * sign);
    g.lineTo(M.x - tx * BIG + n.x * BIG * sign, M.y - ty * BIG + n.y * BIG * sign);
    g.lineTo(M.x - tx * BIG, M.y - ty * BIG);
    g.closePath();
  };
  const shade = () => {
    /* Light from the top left, the way the room is lit. */
    const gr = g.createLinearGradient(0, 0, w, h);
    gr.addColorStop(0, "rgba(255,255,255,0.06)");
    gr.addColorStop(1, "rgba(0,0,0,0.06)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };

  const len = fold ? Math.hypot(fold.from.x - fold.to.x, fold.from.y - fold.to.y) : 0;
  if (!fold || len < 1) {
    g.save();
    g.shadowColor = "rgba(10,14,12,0.45)";
    g.shadowBlur = 26 * scale;
    g.shadowOffsetY = 12 * scale;
    rect();
    g.fillStyle = "#efe7d4";
    g.fill();
    g.restore();
    g.save();
    rect();
    g.clip();
    g.drawImage(card.front, 0, 0, w, h);
    shade();
    g.restore();
    g.restore();
    return;
  }

  const n = { x: (fold.from.x - fold.to.x) / len, y: (fold.from.y - fold.to.y) / len };
  const M = { x: (fold.from.x + fold.to.x) / 2, y: (fold.from.y + fold.to.y) / 2 };

  /* What stays down. */
  g.save();
  half(M, n, -1);
  g.clip();
  g.save();
  g.shadowColor = "rgba(10,14,12,0.45)";
  g.shadowBlur = 26 * scale;
  g.shadowOffsetY = 12 * scale;
  rect();
  g.fillStyle = "#efe7d4";
  g.fill();
  g.restore();
  rect();
  g.clip();
  g.drawImage(card.front, 0, 0, w, h);
  shade();
  /* The paper lifting toward the fold. */
  const lift = Math.min(14, len * 0.25) * scale * 2;
  const gl = g.createLinearGradient(M.x, M.y, M.x - n.x * lift, M.y - n.y * lift);
  gl.addColorStop(0, "rgba(40,30,15,0.16)");
  gl.addColorStop(1, "rgba(40,30,15,0)");
  g.fillStyle = gl;
  g.fillRect(-w, -h, 3 * w, 3 * h);
  g.restore();

  /* What is turned over, mirrored across the fold, showing its back. */
  const dot = M.x * n.x + M.y * n.y;
  g.save();
  g.transform(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.y, 1 - 2 * n.y * n.y, 2 * dot * n.x, 2 * dot * n.y);
  half(M, n, 1);
  g.clip();
  g.save();
  g.shadowColor = "rgba(30,24,14,0.35)";
  g.shadowBlur = 10 * scale;
  g.shadowOffsetX = 3 * scale;
  g.shadowOffsetY = 5 * scale;
  rect();
  g.fillStyle = "#e9e0cb";
  g.fill();
  g.restore();
  rect();
  g.clip();
  g.drawImage(card.back, 0, 0, w, h);
  const reach = Math.max(1, len / 2);
  const gf = g.createLinearGradient(M.x, M.y, M.x + n.x * reach * 1.6, M.y + n.y * reach * 1.6);
  gf.addColorStop(0, "rgba(60,45,25,0.2)");
  gf.addColorStop(0.3, "rgba(255,255,255,0.0)");
  gf.addColorStop(1, "rgba(255,255,255,0.14)");
  g.fillStyle = gf;
  g.fillRect(-w, -h, 3 * w, 3 * h);
  g.restore();

  g.restore();
}

/** The fold line where it crosses the card, in card fractions, or null. */
export function creaseOf(from: Pt, to: Pt, w: number, h: number) {
  const len = Math.hypot(from.x - to.x, from.y - to.y);
  if (len < 1) return null;
  const n = { x: (from.x - to.x) / len, y: (from.y - to.y) / len };
  const M = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  const c = n.x * M.x + n.y * M.y;
  /* n·X = c, against the four edges. */
  const hits: Pt[] = [];
  const add = (x: number, y: number) => {
    if (x >= -0.01 && x <= w + 0.01 && y >= -0.01 && y <= h + 0.01) {
      if (!hits.some((p) => Math.hypot(p.x - x, p.y - y) < 0.5)) hits.push({ x, y });
    }
  };
  if (Math.abs(n.y) > 1e-6) {
    add(0, c / n.y);
    add(w, (c - n.x * w) / n.y);
  }
  if (Math.abs(n.x) > 1e-6) {
    add(c / n.x, 0);
    add((c - n.y * h) / n.x, h);
  }
  if (hits.length < 2) return null;
  const [a, b] = hits;
  /* The flap side (toward `from`) is the shadow side of a→b. */
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const left = { x: -dy, y: dx };
  const sd = left.x * n.x + left.y * n.y > 0 ? 1 : -1;
  return { ax: a.x / w, ay: a.y / h, bx: b.x / w, by: b.y / h, sd };
}
