import { blob, canvas, range, type Rand } from "./rand";

const TAU = Math.PI * 2;

/**
 * The bed of the pond: river stones of every colour a stone comes in,
 * thicker in some places than others, silt between them, a film of
 * algae over everything and a few leaves that sank. Painted once. The
 * water over it does the rest: it is tinted, darkened and bent by the
 * shader, so this can be brighter and plainer than it will look.
 */
export function paintBed(W: number, H: number, S: number, R: Rand) {
  const c = canvas(W * S, H * S);
  const ctx = c.getContext("2d")!;
  ctx.scale(S, S);

  ctx.fillStyle = "#4a4634";
  ctx.fillRect(0, 0, W, H);

  /* Silt and algae, in big soft patches. */
  const unit = Math.sqrt(W * H);
  for (let i = 0; i < 40; i++) {
    const x = R() * W;
    const y = R() * H;
    const r = range(R, 0.08, 0.25) * unit;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = R() < 0.5 ? "60,72,40" : R() < 0.5 ? "84,72,50" : "36,44,30";
    g.addColorStop(0, `rgba(${col},0.55)`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Where the stones lie thick: a coarse noise, cut at a threshold. */
  const gw = 24;
  const gh = Math.max(8, Math.round((gw * H) / W));
  const field = new Float32Array((gw + 1) * (gh + 1)).map(() => R());
  const dens = (x: number, y: number) => {
    const fx = (x / W) * gw;
    const fy = (y / H) * gh;
    const ix = Math.min(gw - 1, Math.floor(fx));
    const iy = Math.min(gh - 1, Math.floor(fy));
    const tx = fx - ix;
    const ty = fy - iy;
    const at = (a: number, b: number) => field[b * (gw + 1) + a];
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * tx;
    const bot = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * tx;
    return top + (bot - top) * ty;
  };

  const palette = [
    [150, 140, 120],
    [120, 112, 98],
    [168, 150, 118],
    [96, 92, 84],
    [140, 110, 80],
    [180, 170, 150],
    [80, 78, 70],
    [126, 96, 70],
    [110, 118, 104],
  ];
  const count = Math.round((W * H) / 230);
  for (let i = 0; i < count; i++) {
    const x = R() * W;
    const y = R() * H;
    const d = dens(x, y);
    if (R() > d * 1.5 - 0.15) continue;
    const r = range(R, 3, 11) * (0.7 + d * 0.6) * Math.max(0.8, Math.min(1.5, unit / 900));
    const rot = R() * TAU;
    const sq = range(R, 0.6, 0.95);
    const p = palette[Math.floor(R() * palette.length)];
    const k = range(R, 0.85, 1.12);
    const col = (m: number) =>
      `rgb(${Math.round(p[0] * k * m)},${Math.round(p[1] * k * m)},${Math.round(p[2] * k * m)})`;

    /* Its shadow in the silt, then the stone, lit from the top left. */
    ctx.fillStyle = "rgba(20,18,10,0.45)";
    ctx.beginPath();
    ctx.ellipse(x + r * 0.22, y + r * 0.28, r * 1.05, r * sq * 1.05, rot, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, col(1.18));
    g.addColorStop(0.6, col(0.92));
    g.addColorStop(1, col(0.62));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * sq, rot, 0, TAU);
    ctx.fill();
  }

  /* A film of algae over the lot, greener in the low places. */
  for (let i = 0; i < 70; i++) {
    const x = R() * W;
    const y = R() * H;
    ctx.fillStyle = R() < 0.6 ? "rgba(52,74,30,0.16)" : "rgba(30,40,22,0.18)";
    blob(ctx, x, y, range(R, 0.03, 0.1) * unit, range(R, 0.03, 0.08) * unit, R, 0.4, R() * TAU);
    ctx.fill();
  }

  /* Leaves that sank, brown and soft-edged. */
  const leaves = Math.round(range(R, 4, 8) * (W * H > 900000 ? 1.6 : 1));
  for (let i = 0; i < leaves; i++) {
    const x = R() * W;
    const y = R() * H;
    const l = range(R, 0.025, 0.045) * unit;
    const a = R() * TAU;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = R() < 0.5 ? "rgba(96,64,30,0.7)" : "rgba(70,52,28,0.7)";
    ctx.beginPath();
    ctx.moveTo(-l, 0);
    ctx.quadraticCurveTo(0, -l * 0.5, l, 0);
    ctx.quadraticCurveTo(0, l * 0.5, -l, 0);
    ctx.fill();
    ctx.strokeStyle = "rgba(40,26,10,0.5)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(-l * 1.2, 0);
    ctx.lineTo(l, 0);
    ctx.stroke();
    ctx.restore();
  }
  return c;
}

/**
 * What the surface sees above it, and what light gets down through it:
 * open sky, with the branches of a tree over one side. Used twice by the
 * shader, once as the reflection, bent by the ripples, and once, still,
 * as dappled shade over the whole pond.
 */
export function paintCanopy(R: Rand) {
  const size = 256;
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, "#e4eef2");
  g.addColorStop(1, "#c3d6df");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  /* Leaves, in clumps, thick at two edges and thinning out. */
  for (let i = 0; i < 260; i++) {
    const edge = R() < 0.6;
    const x = edge ? R() * size * 0.55 : R() * size;
    const y = edge ? R() * size * 0.5 : R() < 0.5 ? R() * size * 0.15 : size - R() * size * 0.2;
    const fade = edge ? 1 - Math.hypot(x, y) / (size * 0.75) : 0.5;
    if (fade <= 0) continue;
    ctx.fillStyle = `rgba(28,44,30,${0.35 * fade + 0.1})`;
    blob(ctx, x, y, range(R, 3, 12), range(R, 3, 9), R, 0.4, R() * TAU);
    ctx.fill();
  }
  /* Out of focus: nobody looking at a pond is focused on the tree in
     it. Stepped down and back up, which blurs on every browser. */
  const small = canvas(28, 28);
  const sx = small.getContext("2d")!;
  sx.imageSmoothingQuality = "high";
  sx.drawImage(c, 0, 0, 28, 28);
  const mid = canvas(96, 96);
  const mx = mid.getContext("2d")!;
  mx.imageSmoothingQuality = "high";
  mx.drawImage(small, 0, 0, 96, 96);
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(mid, 0, 0, size, size);
  return c;
}
