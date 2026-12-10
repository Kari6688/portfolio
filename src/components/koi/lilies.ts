import { blob, canvas, range, type Rand } from "./rand";

/**
 * Water lilies: pads, and a few flowers sitting among them.
 *
 * Each is painted once into a sprite of its own and then only moved:
 * pushed by the ripples that reach it, pulled back by its stem, turning
 * a little as it goes.
 */

const TAU = Math.PI * 2;

/* A lily pad: round, a slit to the middle, veins running out from
   where the stem meets it, a waxy shine, a rim turned up a little, and
   the odd brown spot and bead of water. */
function paintPad(r: number, S: number, R: Rand) {
  const pad = 10;
  const size = Math.ceil((r * 2 + pad * 2) * S);
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.scale(S, S);
  const m = r + pad;
  const notch = range(R, 0.16, 0.26);
  const hue = R();
  const young = R() < 0.25;

  const shape = () => {
    ctx.beginPath();
    const n = 90;
    const wob = [2, 3, 5].map((k) => ({ k, a: range(R, 0.004, 0.018), p: R() * TAU }));
    ctx.moveTo(m + r * 0.04, m);
    for (let i = 0; i <= n; i++) {
      const t = notch / 2 + (i / n) * (TAU - notch);
      let rr = r;
      for (const w of wob) rr += r * w.a * Math.sin(w.k * t + w.p);
      ctx.lineTo(m + Math.cos(t) * rr, m + Math.sin(t) * rr);
    }
    ctx.closePath();
  };

  /* It sits in the water: a dark ring where the surface meets it. */
  ctx.save();
  ctx.shadowColor = "rgba(4,14,12,0.55)";
  ctx.shadowBlur = 5 * S;
  ctx.shadowOffsetX = 1.2 * S;
  ctx.shadowOffsetY = 1.6 * S;
  shape();
  ctx.fillStyle = "#2f5223";
  ctx.fill();
  ctx.restore();

  shape();
  ctx.save();
  ctx.clip();
  const g = ctx.createRadialGradient(m - r * 0.1, m - r * 0.1, r * 0.05, m, m, r * 1.05);
  if (young) {
    g.addColorStop(0, "#6f6232");
    g.addColorStop(0.6, "#5e4628");
    g.addColorStop(1, "#4c3020");
  } else {
    const a = Math.round(80 + hue * 26);
    g.addColorStop(0, `rgb(${a + 8},${114 + hue * 12},62)`);
    g.addColorStop(0.55, `rgb(${a - 14},${98 + hue * 10},52)`);
    g.addColorStop(1, `rgb(${a - 32},${78 + hue * 8},44)`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, m * 2, m * 2);

  /* Mottling. */
  for (let i = 0; i < 14; i++) {
    const a = R() * TAU;
    const d = Math.sqrt(R()) * r * 0.9;
    ctx.fillStyle = R() < 0.5 ? "rgba(20,40,10,0.09)" : "rgba(180,200,90,0.07)";
    blob(ctx, m + Math.cos(a) * d, m + Math.sin(a) * d, range(R, 0.12, 0.3) * r, range(R, 0.1, 0.25) * r, R, 0.3);
    ctx.fill();
  }

  /* A grain to the surface, so it is a leaf and not a fill. */
  for (let i = 0; i < r * r * 0.35; i++) {
    const a = R() * TAU;
    const d = Math.sqrt(R()) * r;
    ctx.fillStyle = R() < 0.5 ? "rgba(255,255,220,0.06)" : "rgba(0,20,0,0.08)";
    ctx.fillRect(m + Math.cos(a) * d, m + Math.sin(a) * d, 1.2, 1.2);
  }

  /* Veins, from the stem out, forking once on the way. */
  const veins = Math.round(range(R, 16, 22));
  ctx.lineCap = "round";
  for (let i = 0; i < veins; i++) {
    const t = notch / 2 + ((i + 0.5) / veins) * (TAU - notch) + range(R, -0.04, 0.04);
    const x1 = m + Math.cos(t) * r * 0.96;
    const y1 = m + Math.sin(t) * r * 0.96;
    const bend = range(R, -0.08, 0.08);
    ctx.strokeStyle = "rgba(200,225,150,0.2)";
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.moveTo(m, m);
    ctx.quadraticCurveTo(m + Math.cos(t + bend) * r * 0.5, m + Math.sin(t + bend) * r * 0.5, x1, y1);
    ctx.stroke();
    ctx.strokeStyle = "rgba(10,30,8,0.18)";
    ctx.lineWidth = r * 0.008;
    ctx.beginPath();
    ctx.moveTo(m + Math.cos(t) * r * 0.02 + 0.6, m + Math.sin(t) * r * 0.02 + 0.8);
    ctx.quadraticCurveTo(m + Math.cos(t + bend) * r * 0.5 + 0.6, m + Math.sin(t + bend) * r * 0.5 + 0.8, x1 + 0.6, y1 + 0.8);
    ctx.stroke();
    /* A fork. */
    const f = range(R, 0.55, 0.75);
    const fx = m + Math.cos(t) * r * f;
    const fy = m + Math.sin(t) * r * f;
    const ft = t + (R() < 0.5 ? -1 : 1) * range(R, 0.12, 0.2);
    ctx.strokeStyle = "rgba(200,225,150,0.12)";
    ctx.lineWidth = r * 0.009;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(m + Math.cos(ft) * r * 0.97, m + Math.sin(ft) * r * 0.97);
    ctx.stroke();
  }

  /* Where the stem joins. */
  const sg = ctx.createRadialGradient(m, m, 0, m, m, r * 0.12);
  sg.addColorStop(0, "rgba(220,230,160,0.45)");
  sg.addColorStop(1, "rgba(220,230,160,0)");
  ctx.fillStyle = sg;
  ctx.fillRect(m - r * 0.15, m - r * 0.15, r * 0.3, r * 0.3);

  /* Wear: a brown edge here, a spot of rot there. */
  if (R() < 0.7) {
    const a = R() * TAU;
    ctx.fillStyle = "rgba(120,80,30,0.35)";
    blob(ctx, m + Math.cos(a) * r, m + Math.sin(a) * r, r * range(R, 0.15, 0.3), r * range(R, 0.08, 0.16), R, 0.35, a);
    ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    if (R() < 0.5) continue;
    const a = R() * TAU;
    const d = range(R, 0.3, 0.85) * r;
    ctx.fillStyle = "rgba(110,90,40,0.3)";
    blob(ctx, m + Math.cos(a) * d, m + Math.sin(a) * d, r * 0.04, r * 0.035, R, 0.3);
    ctx.fill();
  }

  /* The waxy shine, high on the light side. */
  const sh = ctx.createRadialGradient(m - r * 0.35, m - r * 0.4, 0, m - r * 0.35, m - r * 0.4, r * 0.9);
  sh.addColorStop(0, "rgba(255,255,235,0.2)");
  sh.addColorStop(0.5, "rgba(255,255,235,0.06)");
  sh.addColorStop(1, "rgba(255,255,235,0)");
  ctx.fillStyle = sh;
  ctx.fillRect(0, 0, m * 2, m * 2);

  /* A rim turned up: lit on the far side, dark under the near one. */
  ctx.restore();
  shape();
  ctx.lineWidth = r * 0.05;
  const rim = ctx.createLinearGradient(m - r, m - r, m + r, m + r);
  rim.addColorStop(0, "rgba(210,235,160,0.55)");
  rim.addColorStop(0.5, "rgba(120,160,70,0.2)");
  rim.addColorStop(1, "rgba(20,40,15,0.55)");
  ctx.strokeStyle = rim;
  ctx.stroke();

  /* Beads of water sitting on it. */
  const beads = Math.floor(range(R, 0, 5));
  for (let i = 0; i < beads; i++) {
    const a = R() * TAU;
    const d = range(R, 0.2, 0.8) * r;
    if (Math.abs(((a % TAU) + TAU) % TAU) < notch) continue;
    const bx = m + Math.cos(a) * d;
    const by = m + Math.sin(a) * d;
    const br = range(R, 0.018, 0.04) * r + 0.8;
    ctx.fillStyle = "rgba(10,30,10,0.3)";
    ctx.beginPath();
    ctx.ellipse(bx + br * 0.3, by + br * 0.4, br, br * 0.9, 0, 0, TAU);
    ctx.fill();
    const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.35, 0, bx, by, br);
    bg.addColorStop(0, "rgba(255,255,255,0.9)");
    bg.addColorStop(0.35, "rgba(190,220,170,0.35)");
    bg.addColorStop(1, "rgba(60,100,40,0.3)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fill();
  }
  return { c, m };
}

/* A water lily open, from above: three rings of pointed petals, each
   further in standing more upright and so looking shorter, around a
   crown of yellow stamens. */
function paintFlower(r: number, S: number, R: Rand, tone: "pink" | "white" | "yellow") {
  const pad = 8;
  const size = Math.ceil((r * 2 + pad * 2) * S);
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  ctx.scale(S, S);
  const m = r + pad;
  const tips = {
    pink: ["#f6dfe6", "#e88aa6", "#d76489"],
    white: ["#fbf8f1", "#f1ece2", "#e2d9cc"],
    yellow: ["#fbf3cf", "#f2dc84", "#e4c55c"],
  }[tone];

  const petal = (a: number, len: number, wid: number, lift: number) => {
    ctx.save();
    ctx.translate(m, m);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, tone === "pink" ? "#fbeef0" : "#fffdf6");
    g.addColorStop(0.55, tips[0]);
    g.addColorStop(1, tips[1]);
    ctx.shadowColor = "rgba(30,20,20,0.28)";
    ctx.shadowBlur = 3 * S;
    ctx.shadowOffsetX = 1 * S * Math.cos(-a + 0.8);
    ctx.shadowOffsetY = 1 * S;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(len * 0.05, 0);
    ctx.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.9, len, 0);
    ctx.bezierCurveTo(len * 0.75, wid * 0.9, len * 0.3, wid, len * 0.05, 0);
    ctx.fill();
    ctx.shadowColor = "transparent";
    /* The cup of it: darker towards the root, a light line down the
       middle where it creases. */
    const cup = ctx.createLinearGradient(0, -wid, 0, wid);
    cup.addColorStop(0, `rgba(120,60,70,${0.12 + lift * 0.1})`);
    cup.addColorStop(0.5, "rgba(255,255,255,0.18)");
    cup.addColorStop(1, `rgba(120,60,70,${0.18 + lift * 0.1})`);
    ctx.fillStyle = cup;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(len * 0.12, 0);
    ctx.lineTo(len * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  };

  const rings = [
    { n: Math.round(range(R, 9, 12)), len: 1, wid: 0.26, lift: 0 },
    { n: Math.round(range(R, 8, 10)), len: 0.8, wid: 0.24, lift: 0.4 },
    { n: Math.round(range(R, 6, 8)), len: 0.56, wid: 0.22, lift: 0.8 },
  ];
  let off = R() * TAU;
  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const a = off + (i / ring.n) * TAU + range(R, -0.08, 0.08);
      petal(a, r * ring.len * range(R, 0.9, 1.05), r * ring.wid, ring.lift);
    }
    off += Math.PI / ring.n;
  }

  /* Stamens: a crown of short gold strokes, and the hollow middle. */
  const sr = r * 0.26;
  const glow = ctx.createRadialGradient(m, m, 0, m, m, sr * 1.3);
  glow.addColorStop(0, "rgba(250,210,80,0.9)");
  glow.addColorStop(1, "rgba(250,210,80,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(m, m, sr * 1.3, 0, TAU);
  ctx.fill();
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const a = R() * TAU;
    const d0 = sr * range(R, 0.3, 0.5);
    const d1 = sr * range(R, 0.85, 1.15);
    ctx.strokeStyle = R() < 0.5 ? "#f2b72a" : "#e8a018";
    ctx.lineWidth = r * 0.025;
    ctx.beginPath();
    ctx.moveTo(m + Math.cos(a) * d0, m + Math.sin(a) * d0);
    ctx.lineTo(m + Math.cos(a) * d1, m + Math.sin(a) * d1);
    ctx.stroke();
    ctx.fillStyle = "#fbe07a";
    ctx.beginPath();
    ctx.arc(m + Math.cos(a) * d1, m + Math.sin(a) * d1, r * 0.018, 0, TAU);
    ctx.fill();
  }
  const core = ctx.createRadialGradient(m, m, 0, m, m, sr * 0.42);
  core.addColorStop(0, "#c98d1a");
  core.addColorStop(1, "#e7b43a");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(m, m, sr * 0.42, 0, TAU);
  ctx.fill();
  return { c, m };
}

export type Floater = {
  kind: "pad" | "flower";
  x: number;
  y: number;
  ax: number;
  ay: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  r: number;
  bob: number;
  sprite: HTMLCanvasElement;
  m: number;
};

/**
 * Where the lilies go: a few clusters, at least one near an edge so
 * they read as growing from the margin, and never covering the middle,
 * which is the fish's.
 */
export function plantLilies(W: number, H: number, S: number, R: Rand): Floater[] {
  const out: Floater[] = [];
  const unit = Math.sqrt(W * H);
  const base = Math.max(22, Math.min(70, unit * 0.055));
  const clusters = W * H > 900000 ? 4 : 3;
  const anchors: [number, number][] = [
    [range(R, 0.02, 0.2) * W, range(R, 0.02, 0.22) * H],
    [range(R, 0.75, 0.98) * W, range(R, 0.55, 0.85) * H],
    [range(R, 0.05, 0.3) * W, range(R, 0.78, 0.98) * H],
    [range(R, 0.6, 0.85) * W, range(R, 0.02, 0.15) * H],
  ];
  const placed: { x: number; y: number; r: number }[] = [];
  const fits = (x: number, y: number, r: number) =>
    placed.every((p) => Math.hypot(p.x - x, p.y - y) > (p.r + r) * 0.82);

  for (let k = 0; k < clusters; k++) {
    const [cx, cy] = anchors[k];
    const count = Math.round(unit < 650 ? range(R, 2, 3.6) : range(R, 3, 6));
    let tries = 0;
    let made = 0;
    while (made < count && tries++ < 60) {
      const r = base * range(R, 0.6, 1.15);
      const a = R() * TAU;
      const d = Math.sqrt(R()) * base * 2.2;
      const x = cx + Math.cos(a) * d;
      const y = cy + Math.sin(a) * d;
      if (!fits(x, y, r)) continue;
      placed.push({ x, y, r });
      const { c, m } = paintPad(r, S, R);
      out.push({ kind: "pad", x, y, ax: x, ay: y, vx: 0, vy: 0, rot: R() * TAU, vr: 0, r, bob: 0, sprite: c, m });
      made++;
    }
    /* A flower in most clusters, a bud of colour among the green. */
    if (k < 3 || R() < 0.5) {
      const r = base * range(R, 0.42, 0.55);
      const a = R() * TAU;
      const x = cx + Math.cos(a) * base * 0.9;
      const y = cy + Math.sin(a) * base * 0.9;
      const tone = (["pink", "white", "pink", "yellow"] as const)[k % 4];
      const { c, m } = paintFlower(r, S, R, tone);
      out.push({ kind: "flower", x, y, ax: x, ay: y, vx: 0, vy: 0, rot: R() * TAU, vr: 0, r, bob: 0, sprite: c, m });
    }
  }
  /* Pads first, flowers on top of them. */
  out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "pad" ? -1 : 1));
  return out;
}
