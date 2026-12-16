/**
 * The two materials, drawn square by square: crosses of stranded cotton
 * on aida, and lit squares on a screen. Plain canvas; nothing here keeps
 * state.
 */

export const threads = [
  { id: "red", name: "Red", hex: "#c4162a" },
  { id: "green", name: "Green", hex: "#1d6b3f" },
  { id: "blue", name: "Blue", hex: "#2600ff" },
  { id: "ink", name: "Black", hex: "#16141a" },
] as const;

export type ThreadId = (typeof threads)[number]["id"];

/** A whole cross, or a half stitch: one leg, either way. */
export type Stitch = "#" | "/" | "\\";

/** What a pixel is drawn as: a square, a round dot, or a soft square big
    enough to run into its neighbours. */
export type Shape = "square" | "dot" | "blob";

export const CLOTH = "#efe8d9";

/**
 * How the cloth, the screen and the thread look: on dials on the
 * lettering page, and these defaults everywhere else. Set with setLook;
 * the drawing below reads it on every call.
 */
export const LOOK_DEFAULT = {
  /* colours */
  cloth: CLOTH,
  holes: "#705c3c",
  grid: "#705c3c",
  shadow: "#46301a",
  /* cloth */
  weave: 0.21,
  weaveSize: 0.65,
  holeAlpha: 0.31,
  holeSize: 0.15,
  gridAlpha: 0.09,
  /* thread */
  edge: 0.42,
  core: 0.7,
  twist: 0.94,
  groove: 0.41,
  sheen: 0.41,
  shine: 0.67,
  castShadow: 0.19,
  pinch: 0.27,
  wobble: 0.055,
};
export type Look = typeof LOOK_DEFAULT;
let look: Look = { ...LOOK_DEFAULT };
export const setLook = (l: Partial<Look>) => void (look = { ...LOOK_DEFAULT, ...l });

/** A hex colour at some opacity. */
export function rgba(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Mix a hex colour toward white (t > 0) or black (t < 0). */
export function tint(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)),
  );
  return `rgb(${ch[0]},${ch[1]},${ch[2]})`;
}

/** A number from 0 to 1 that is always the same for the same key. */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10007) / 10007;
}

/**
 * Aida: an even weave with a hole at every corner of every square,
 * which is where the needle goes through.
 */
export function cloth(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cell: number,
  ox: number,
  oy: number,
) {
  ctx.fillStyle = look.cloth;
  ctx.fillRect(0, 0, w, h);
  const x0 = (ox % cell) - cell;
  const y0 = (oy % cell) - cell;
  /* The weave: each square a slightly raised block of threads. */
  ctx.fillStyle = `rgba(255,255,255,${look.weave})`;
  const b = cell * look.weaveSize;
  for (let y = y0; y < h + cell; y += cell)
    for (let x = x0; x < w + cell; x += cell)
      ctx.fillRect(x + (cell - b) / 2, y + (cell - b) / 2, b, b);
  /* And the holes between them. */
  ctx.fillStyle = rgba(look.holes, look.holeAlpha);
  const d = Math.max(1.2, cell * look.holeSize);
  for (let y = y0; y < h + cell; y += cell)
    for (let x = x0; x < w + cell; x += cell) ctx.fillRect(x - d / 2, y - d / 2, d, d);
}

/** A screen: off-white, with the faintest grid where the pixels sit. */
export function screen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cell: number,
  ox: number,
  oy: number,
) {
  /* The same off-white as the cloth, so switching material changes the
     letters and not the page they are on. */
  ctx.fillStyle = look.cloth;
  ctx.fillRect(0, 0, w, h);
  if (cell < 5) return;
  ctx.fillStyle = rgba(look.grid, look.gridAlpha);
  const x0 = (ox % cell) - cell;
  const y0 = (oy % cell) - cell;
  for (let x = x0; x < w + cell; x += cell) ctx.fillRect(Math.round(x), 0, 1, h);
  for (let y = y0; y < h + cell; y += cell) ctx.fillRect(0, Math.round(y), w, 1);
}

const ease = (t: number) => 1 - (1 - t) * (1 - t);

/**
 * One lit square, `p` of the way on. A half stitch on a screen is the
 * pixel-art answer to the same problem: the square cut on its diagonal,
 * the half that lies along the stroke.
 */
export function pixel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  p: number,
  hex: string,
  kind: Stitch = "#",
  shape: Shape = "square",
  weight = 0.6,
) {
  if (p <= 0) return;
  const k = ease(Math.min(1, p));
  /* Weight is how much of its square a pixel takes: a speck at the thin
     end, the whole square and past it at the heavy end. */
  const size =
    shape === "dot"
      ? cell * Math.min(1.15, 0.28 + 1.0 * weight)
      : shape === "blob"
        ? cell * (0.82 + 0.42 * weight)
        : Math.min(cell, cell * (0.42 + 0.85 * weight));
  const s = size * (0.55 + 0.45 * k);
  const l = x + (cell - s) / 2;
  const t = y + (cell - s) / 2;
  ctx.globalAlpha = Math.min(1, p * 1.6);
  ctx.fillStyle = hex;
  if (kind === "#") {
    if (shape === "square") ctx.fillRect(l, t, s, s);
    else {
      ctx.beginPath();
      if (shape === "dot") ctx.arc(x + cell / 2, y + cell / 2, s / 2, 0, Math.PI * 2);
      else if (ctx.roundRect) ctx.roundRect(l, t, s, s, s * 0.34);
      else ctx.rect(l, t, s, s);
      ctx.fill();
    }
  } else {
    /* A band along the diagonal the leg would take, wide as half a square. */
    const b = s * 0.5;
    ctx.beginPath();
    if (kind === "/") {
      ctx.moveTo(l, t + s);
      ctx.lineTo(l, t + s - b);
      ctx.lineTo(l + s - b, t);
      ctx.lineTo(l + s, t);
      ctx.lineTo(l + s, t + b);
      ctx.lineTo(l + b, t + s);
    } else {
      ctx.moveTo(l, t);
      ctx.lineTo(l + b, t);
      ctx.lineTo(l + s, t + s - b);
      ctx.lineTo(l + s, t + s);
      ctx.lineTo(l + s - b, t + s);
      ctx.lineTo(l, t + b);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

type Leg = { ax: number; ay: number; bx: number; by: number };

/** The two legs of a cross, a little off true, the way a hand sews. */
export function legs(x: number, y: number, cell: number, key: string): [Leg, Leg] {
  const i = cell * 0.1;
  const j = (n: number) => (hash(key + n) - 0.5) * cell * look.wobble;
  return [
    /* Under: bottom left to top right. */
    { ax: x + i + j(1), ay: y + cell - i + j(2), bx: x + cell - i + j(3), by: y + i + j(4) },
    /* Over: top left to bottom right. All the top legs lie the same way,
       which is the first rule of cross stitch. */
    { ax: x + i + j(5), ay: y + i + j(6), bx: x + cell - i + j(7), by: y + cell - i + j(8) },
  ];
}

function strand(
  ctx: CanvasRenderingContext2D,
  leg: Leg,
  t: number,
  cell: number,
  hex: string,
  key: string,
  weight: number,
) {
  if (t <= 0) return;
  const k = Math.min(1, t);
  const dx = leg.bx - leg.ax;
  const dy = leg.by - leg.ay;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const ex = leg.ax + dx * k;
  const ey = leg.ay + dy * k;
  const w = Math.max(1.2, cell * (0.14 + 0.27 * weight));
  const shade = (hash(key) - 0.5) * 0.1;

  /* The shadow it casts on the cloth, soft and a little down. */
  ctx.strokeStyle = rgba(look.shadow, look.castShadow);
  ctx.lineWidth = w * 1.15;
  ctx.beginPath();
  ctx.moveTo(leg.ax + cell * 0.04, leg.ay + cell * 0.07);
  ctx.lineTo(ex + cell * 0.04, ey + cell * 0.07);
  ctx.stroke();

  /* The thread is round, so it is darker at its edges than along its
     middle: the whole width in the shadow colour, a narrower band of
     its own colour on top. */
  ctx.strokeStyle = tint(hex, -look.edge + shade);
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(leg.ax, leg.ay);
  ctx.lineTo(ex, ey);
  ctx.stroke();
  if (cell < 7) return;
  ctx.strokeStyle = tint(hex, shade);
  ctx.lineWidth = w * look.core;
  ctx.beginPath();
  ctx.moveTo(leg.ax, leg.ay);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  /* Stranded cotton is six fine strands twisted together, and the twist
     is what makes it read as thread: a run of slanted plies along it,
     each catching the light on its crown with a dark groove after it.
     They all lean the same way, as a real twist does. */
  const step = Math.max(2.2, w * look.twist);
  const lean = w * 0.32;
  const half = w * 0.4;
  const start = step * (0.3 + hash(key + "p") * 0.7);
  const end = len * k - w * 0.15;
  ctx.lineCap = "round";
  for (let d = start; d < end; d += step) {
    const cx = leg.ax + ux * d;
    const cy = leg.ay + uy * d;
    const x1 = cx - ux * lean + nx * half;
    const y1 = cy - uy * lean + ny * half;
    const x2 = cx + ux * lean - nx * half;
    const y2 = cy + uy * lean - ny * half;
    /* The groove. */
    ctx.strokeStyle = tint(hex, -0.45 + shade);
    ctx.globalAlpha = look.groove;
    ctx.lineWidth = Math.max(0.5, w * 0.1);
    ctx.beginPath();
    ctx.moveTo(x1 + ux * step * 0.42, y1 + uy * step * 0.42);
    ctx.lineTo(x2 + ux * step * 0.42, y2 + uy * step * 0.42);
    ctx.stroke();
    /* The ply, lit along its crown, brightest toward the light. */
    ctx.strokeStyle = tint(hex, look.sheen + shade);
    ctx.globalAlpha = look.shine;
    ctx.lineWidth = Math.max(0.7, w * 0.2);
    ctx.beginPath();
    ctx.moveTo(x1 + nx * -w * 0.06, y1 + ny * -w * 0.06);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.globalAlpha = look.shine * 0.53;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  /* Where it goes down through the cloth, it pinches into the hole. */
  ctx.fillStyle = rgba(look.shadow, look.pinch);
  ctx.beginPath();
  ctx.arc(leg.ax, leg.ay, w * 0.24, 0, Math.PI * 2);
  if (k >= 1) {
    ctx.moveTo(leg.bx + w * 0.24, leg.by);
    ctx.arc(leg.bx, leg.by, w * 0.24, 0, Math.PI * 2);
  }
  ctx.fill();
}

/**
 * One cross, `s` of the way sewn: 0 to 1 is the under leg going in,
 * 1 to 2 the one over it. A half stitch is one leg, 0 to 1.
 */
export function cross(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  s: number,
  hex: string,
  key: string,
  kind: Stitch = "#",
  weight = 0.6,
) {
  if (s <= 0) return;
  ctx.lineCap = "round";
  const [under, over] = legs(x, y, cell, key);
  if (kind === "\\") return strand(ctx, over, s, cell, hex, key + "o", weight);
  strand(ctx, under, s, cell, hex, key + "u", weight);
  if (kind === "#") strand(ctx, over, s - 1, cell, hex, key + "o", weight);
}

/** Where the needle is: at the end of the leg that is going in. */
export function tip(x: number, y: number, cell: number, s: number, key: string, kind: Stitch = "#") {
  const [under, over] = legs(x, y, cell, key);
  if (kind !== "#") {
    const leg = kind === "/" ? under : over;
    return {
      x: leg.ax + (leg.bx - leg.ax) * s,
      y: leg.ay + (leg.by - leg.ay) * s,
      dx: leg.bx - leg.ax,
      dy: leg.by - leg.ay,
    };
  }
  const leg = s <= 1 ? under : over;
  const k = s <= 1 ? s : s - 1;
  return {
    x: leg.ax + (leg.bx - leg.ax) * k,
    y: leg.ay + (leg.by - leg.ay) * k,
    dx: leg.bx - leg.ax,
    dy: leg.by - leg.ay,
  };
}

/** A tapestry needle, its point at (x, y), lying along (dx, dy). */
export function needle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  cell: number,
  hex: string,
) {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const L = Math.max(26, cell * 2.6);
  const w = Math.max(2, cell * 0.16);
  /* The thread trailing from its eye, back down to the cloth. */
  const ex = x - ux * L * 0.88;
  const ey = y - uy * L * 0.88;
  ctx.lineCap = "round";
  ctx.strokeStyle = hex;
  ctx.lineWidth = Math.max(1.2, cell * 0.12);
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.quadraticCurveTo(ex - ux * L * 0.3 + uy * L * 0.4, ey - uy * L * 0.3 - ux * L * 0.4, x - ux * 2, y - uy * 2);
  ctx.stroke();
  /* Its shadow. */
  ctx.strokeStyle = "rgba(60,40,20,0.22)";
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x + cell * 0.08, y + cell * 0.14);
  ctx.lineTo(x - ux * L + cell * 0.08, y - uy * L + cell * 0.14);
  ctx.stroke();
  /* The steel. */
  const grad = ctx.createLinearGradient(x - uy * w, y + ux * w, x + uy * w, y - ux * w);
  grad.addColorStop(0, "#7d8089");
  grad.addColorStop(0.5, "#e9ebef");
  grad.addColorStop(1, "#8c8f98");
  ctx.strokeStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - ux * L, y - uy * L);
  ctx.stroke();
  /* The eye. */
  ctx.strokeStyle = "rgba(40,40,48,0.55)";
  ctx.lineWidth = Math.max(0.8, w * 0.3);
  ctx.beginPath();
  ctx.moveTo(x - ux * L * 0.84, y - uy * L * 0.84);
  ctx.lineTo(x - ux * L * 0.95, y - uy * L * 0.95);
  ctx.stroke();
}
