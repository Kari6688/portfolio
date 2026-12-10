"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { DEFAULT_LOOK, fogKey, snowKey, viewKey, type Look } from "./look";
import { sceneSvg } from "./scene";
import styles from "./frost.module.css";

/**
 * A frosted window you wipe clear.
 *
 * A window with a winter city behind it, and four canvases stacked on
 * it. The bottom one is the view, sharp. The next is the snow coming down
 * outside, in three depths: fine and slow far off, heavier and quicker
 * close to the glass, close enough to be out of focus, all of it leaning
 * with the wind. Over that is the fogged glass: the same view smudged and
 * lifted towards grey, its lights blooming the way they do through wet
 * glass, a grain of condensation over all of it, frost thickening towards
 * the edges, and drops of water standing on it. On top, the nearer snow
 * as it shows through the fog, soft movement and nothing more, which is
 * how you know it is snowing before you have wiped anything. The view and
 * the glass are only redrawn when something happens to them; the two
 * snow canvases every frame, at the page's pixels or fewer, so a phone
 * can keep up.
 *
 * Each drop is a lens. It is drawn as a little circle of the view behind
 * it, upside down and shrunk, with a dark rim underneath and a point of
 * light on top, which is what a drop on a window actually shows and why
 * fogged glass looks like glass rather than like a white overlay.
 *
 * A finger, or a pressed mouse, wipes the fog off. A wipe pushes water
 * to its edges, so beads gather along both sides of it; a long wipe
 * leaves enough to run, and a drop runs down in fits leaving a clear
 * line. Then the cold comes back: from the edges of the pane first, then
 * the middle, a few seconds after you stop, taking the beads with it.
 *
 * Nothing here is a timeline. The glass is a state that the hand and the
 * cold both write into, and whatever it looks like is the sum.
 */

type Drip = {
  x: number;
  y: number;
  r: number;
  run: number;
  max: number;
  v: number;
  phase: number;
};

/* A snowflake outside. depth runs from far (0.5) to right by the glass
   (1.7): nearer flakes are bigger, quicker, blown further, and soft.
   kind is which of the drawn shapes it is; spin is how fast it tumbles. */
type Flake = {
  x: number;
  y: number;
  r: number;
  v: number;
  a: number;
  depth: number;
  sway: number;
  phase: number;
  spin: number;
  kind: number;
  soft: boolean;
};

/* The depths of snow: share of flakes, radius, fall speed in px a
   second, opacity, depth. Far off it is a fine grain in the air; then
   flakes; then big soft ones close by; and now and then one so close to
   the glass it is only a blur going past. */
const LAYERS = [
  { share: 0.6, r: [1, 1.7], v: [26, 40], a: 0.8, depth: 0.5 },
  { share: 0.29, r: [1.6, 2.6], v: [50, 76], a: 0.95, depth: 0.8 },
  { share: 0.104, r: [3.2, 6], v: [105, 150], a: 0.8, depth: 1.25 },
  { share: 0.006, r: [8, 13], v: [170, 240], a: 0.42, depth: 1.7 },
] as const;

/* How many shapes of flake there are, and the two colours of snow:
   lit, against anything darker than it, and in shadow, against a bright
   sky, where real snow shows up grey. */
const KINDS = 6;
/* Up to this radius a far flake is drawn as a square speck; past it,
   when the dials make the snow bigger, a square would show as one. */
const SPECK = 1.7;
const LIT = "236,240,246";
const SHADE = "158,165,178";
/* Out of focus, a shaded flake is only a slightly darker smudge. */
const SOFT_SHADE = "190,196,206";

/* The snow's canvas, and the canvas of the snow seen through the fog,
   in pixels per CSS pixel. */
const SNOW = 1;
const HAZE = 0.5;

/* Once the frost starts coming back (look.returns after the last wipe),
   it ramps up over this long. */
const RAMP = 1500;
/* Left alone this long, the glass is fogged over for good. */
const RESET = 22000;

/* A pane of glass, as a share of the photograph's width and height:
   x0, y0, x1, y1. The fog is only ever on glass. */
type Pane = [number, number, number, number];

type View = {
  src: string;
  /* Where the glass is in the picture. A photo taken through a window
     has its frame in it, and fog on a window frame would give the game
     away; a photo of only the view is all glass. */
  panes: Pane[];
  credit?: { name: string; href: string };
};

const ALL_GLASS: Pane[] = [[0, 0, 1, 1]];

/* The view: New York in the snow through an old sash window, generated
   after Karima's pick below, so the city outside is having the same
   weather as the window. Its two panes were measured off the picture,
   where the dark frame meets the glass. */
const VIEW: View = {
  src: "/frost/window-snow.webp",
  panes: [
    [0.1592, 0.069, 0.8408, 0.444],
    [0.1611, 0.472, 0.8408, 0.8652],
  ],
};

/* New York through an old sash window, by Sven Godec, free under the
   Unsplash License, served from here: the photograph the view above was
   made after, and the first to stand in for it. */
const SVEN: View = {
  src: "/frost/window.webp",
  panes: [
    [0.0859, 0.1001, 0.9288, 0.4557],
    [0.0788, 0.4809, 0.947, 0.8655],
  ],
  credit: {
    name: "Sven Godec",
    href: "https://unsplash.com/photos/a-view-of-a-city-from-a-window-czB1-ZFy6S8?utm_source=karima-portfolio&utm_medium=referral",
  },
};

/* If the view cannot be had, the photograph stands in, then the
   generated New York street, and if even that fails the drawn valley
   does, so the window is never just fog. */
const BACKUPS: View[] = [
  SVEN,
  { src: "/frost/nyc.webp", panes: ALL_GLASS },
  { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg)}`, panes: ALL_GLASS },
];

/* A pane on screen, in CSS pixels. */
type Rect = { x0: number; y0: number; x1: number; y1: number };

const paneAt = (rects: Rect[], x: number, y: number) =>
  rects.find((p) => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) ?? null;

/* How far a point is from the nearest edge of its pane; 0 off the glass. */
const edgeOf = (rects: Rect[], x: number, y: number) => {
  const p = paneAt(rects, x, y);
  return p ? Math.min(x - p.x0, p.x1 - x, y - p.y0, p.y1 - y) : 0;
};

/* A seeded random, so the drops land in the same places every time the
   glass is drawn at the same size. */
function rng(seed: number) {
  let s = Math.floor(Math.abs(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* Value noise, three octaves, 0..1. */
function makeNoise(seed: number) {
  const R = rng(seed);
  const N = 64;
  const grid = new Float32Array(N * N).map(() => R());
  const at = (x: number, y: number) => grid[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const one = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = smooth(x - xi);
    const fy = smooth(y - yi);
    const a = at(xi, yi) + (at(xi + 1, yi) - at(xi, yi)) * fx;
    const b = at(xi, yi + 1) + (at(xi + 1, yi + 1) - at(xi, yi + 1)) * fx;
    return a + (b - a) * fy;
  };
  return (x: number, y: number) =>
    one(x, y) * 0.55 + one(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + one(x * 4.3 + 3, y * 4.3 + 41) * 0.15;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/* Stepped down and back up: a blur every browser can do, iOS included,
   and further than a filter would let a phone afford. */
function smudge(src: HTMLCanvasElement, W: number, H: number, steps: number[]) {
  let cur = src;
  for (const k of steps) {
    const c = canvas(W / k, H / k);
    const cx = c.getContext("2d")!;
    cx.imageSmoothingQuality = "high";
    cx.drawImage(cur, 0, 0, c.width, c.height);
    cur = c;
  }
  return cur;
}

/**
 * One drop of water on the glass, as a lens: the view behind it, turned
 * upside down and shrunk into the drop, a dark rim along its bottom, a
 * glint at its top. In CSS pixels, on a context scaled by dpr.
 */
function lens(
  ctx: CanvasRenderingContext2D,
  view: HTMLCanvasElement,
  x: number,
  y: number,
  r: number,
  dpr: number,
  alpha = 1,
) {
  if (r < 0.9) {
    ctx.globalAlpha = 0.55 * alpha;
    ctx.fillStyle = "#fff";
    ctx.fillRect(x - r * 0.5, y - r * 0.6, r, r);
    ctx.globalAlpha = 1;
    return;
  }
  const ry = r * 1.06;
  ctx.globalAlpha = alpha;

  /* A soft shadow under it, where it sits on the glass. */
  ctx.fillStyle = "rgba(10,16,28,0.12)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.25, r, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  /* What it sees: a patch around it four times its size, flipped, and
     lit a little by the light it gathers. */
  const span = r * 4.5 * dpr;
  let sx = x * dpr - span;
  let sy = y * dpr - span;
  let sw = span * 2;
  let sh = span * 2;
  sx = Math.max(0, Math.min(view.width - 2, sx));
  sy = Math.max(0, Math.min(view.height - 2, sy));
  sw = Math.max(1, Math.min(sw, view.width - sx));
  sh = Math.max(1, Math.min(sh, view.height - sy));
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, -1);
  ctx.drawImage(view, sx, sy, sw, sh, -r * 1.05, -ry * 1.05, r * 2.1, ry * 2.1);
  ctx.restore();
  const g = ctx.createRadialGradient(x, y - r * 0.2, 0, x, y, r * 1.05);
  g.addColorStop(0, "rgba(255,255,255,0.22)");
  g.addColorStop(0.7, "rgba(255,255,255,0.06)");
  g.addColorStop(1, "rgba(8,14,26,0.32)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 1.1, y - ry * 1.1, r * 2.2, ry * 2.2);
  ctx.restore();

  /* The rim catching the light along its top, the way the edge of a
     drop always does. */
  if (r > 1.4) {
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = Math.max(0.5, r * 0.16);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.9, ry * 0.9, 0, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  }

  /* The glint. */
  if (r > 1.6) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.2, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/* The view's grade, on its pixels: exposure, colour, contrast, warmth.
   By hand, not with a canvas filter, which Safari does not draw. */
function grade(c: HTMLCanvasElement, l: Look) {
  if (l.exposure === 1 && l.saturation === 1 && l.contrast === 1 && l.warmth === 0) return;
  const ctx = c.getContext("2d")!;
  let d: ImageData;
  try {
    d = ctx.getImageData(0, 0, c.width, c.height);
  } catch {
    return;
  }
  const p = d.data;
  const ex = l.exposure / 255;
  const warm = l.warmth * 0.07;
  for (let i = 0; i < p.length; i += 4) {
    let r = p[i] * ex;
    let g = p[i + 1] * ex;
    let b = p[i + 2] * ex;
    const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
    r = (y + (r - y) * l.saturation - 0.5) * l.contrast + 0.5 + warm;
    g = (y + (g - y) * l.saturation - 0.5) * l.contrast + 0.5 + warm * 0.3;
    b = (y + (b - y) * l.saturation - 0.5) * l.contrast + 0.5 - warm;
    p[i] = r * 255;
    p[i + 1] = g * 255;
    p[i + 2] = b * 255;
  }
  ctx.putImageData(d, 0, 0);
}

/* A tile of grain: light and dark specks, most of them faint. */
function grainTile(R: () => number, strength: number) {
  const grain = canvas(96, 96);
  const gc = grain.getContext("2d")!;
  const gd = gc.createImageData(96, 96);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = R();
    gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = v > 0.5 ? 255 : 20;
    gd.data[i + 3] = Math.min(255, Math.pow(Math.abs(v - 0.5) * 2, 3) * strength);
  }
  gc.putImageData(gd, 0, 0);
  return grain;
}

/* The fog's colours at a given brightness and tint: 0.5 and 0 are the
   ones it was made with, lower goes towards dark, higher towards white,
   and the tint leans the light warm or cold. */
function fogColour(base: [number, number, number], glass: number, tint: number) {
  const t = Math.max(0, Math.min(1, glass));
  const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
  return base.map((v, i) => {
    const white = [246, 248, 252][i];
    const lit = t < 0.5 ? lerp(v * 0.25, v, t / 0.5) : lerp(v, white, (t - 0.5) / 0.5);
    const lean = [18, 4, -18][i] * tint;
    return Math.round(Math.max(0, Math.min(255, lit + lean)));
  });
}

/**
 * The fogged glass, drawn once per size and look, and the texture the
 * fog grows back from (edges first, then patches) at a quarter of the
 * size.
 */
function buildFog(view: HTMLCanvasElement, w: number, h: number, dpr: number, rects: Rect[], l: Look) {
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  const out = canvas(W, H);
  const ctx = out.getContext("2d")!;
  const noise = makeNoise(3);
  const near = Math.min(w, h) * 0.3;
  ctx.imageSmoothingQuality = "high";
  const edge = (x: number, y: number) => edgeOf(rects, x, y);

  /* The view through fog: smudged, its lights blooming, lifted towards
     the soft grey of the water on the glass. Kept low and quiet, a
     dusk window rather than a lit one. */
  const blur = (steps: number[]) => steps.map((k, i) => (i === 0 ? k : Math.max(1.5, k * l.blur)));
  ctx.drawImage(smudge(view, W, H, blur([4, 10, 22, 6])), 0, 0, W, H);
  if (l.bloom > 0) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = l.bloom;
    ctx.drawImage(smudge(view, W, H, blur([4, 12, 40, 10])), 0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }
  const [vr, vg, vb] = fogColour([168, 176, 188], l.glass, l.tint);
  ctx.fillStyle = `rgba(${vr},${vg},${vb},${l.veil})`;
  ctx.fillRect(0, 0, W, H);
  const [hr, hg, hb] = fogColour([186, 193, 203], l.glass, l.tint);

  /* Thicker fog, and then frost, towards the edges of the pane; and the
     map of where it comes back first, which is the same shape. */
  const gw = Math.max(8, Math.round(w / 4));
  const gh = Math.max(8, Math.round(h / 4));
  const haze = canvas(gw, gh);
  const regrow = canvas(gw, gh);
  const hz = haze.getContext("2d")!;
  const rg = regrow.getContext("2d")!;
  const hd = hz.createImageData(gw, gh);
  const rd = rg.createImageData(gw, gh);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const x = ((i + 0.5) / gw) * w;
      const y = ((j + 0.5) / gh) * h;
      const n = noise(x / 52, y / 52);
      const e = Math.pow(1 - Math.min(1, edge(x, y) / near), 1.7);
      const k = (j * gw + i) * 4;
      const a = Math.max(0, Math.min(0.85, 0.08 + e * 0.7 * l.edges + (n - 0.5) * 0.3));
      hd.data[k] = hr;
      hd.data[k + 1] = hg;
      hd.data[k + 2] = hb;
      hd.data[k + 3] = a * 255;
      const g = Math.min(1, 0.42 + e * 0.58 + (n - 0.5) * 0.35);
      rd.data[k + 3] = Math.max(0.32, g) * 255;
    }
  }
  hz.putImageData(hd, 0, 0);
  rg.putImageData(rd, 0, 0);
  ctx.drawImage(haze, 0, 0, W, H);

  ctx.save();
  ctx.scale(dpr, dpr);
  const R = rng(11 + Math.round(w) * 7 + Math.round(h));

  /* Grain: the fog is itself water, too fine to see one drop of, and
     a grain of light and dark is how it reads as that. At the screen's
     own pixels by default, not CSS ones, so it is fine as mist. */
  if (l.grain > 0) {
    const pattern = ctx.createPattern(grainTile(R, 42 * l.grain), "repeat")!;
    pattern.setTransform?.(new DOMMatrix().scale(l.grainSize / dpr));
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
  }

  /* Drops standing on the fog: many specks, a few you can see into. */
  const drops = Math.round(Math.min(900, (w * h) / 1100) * l.drops);
  for (let i = 0; i < drops; i++) {
    const x = R() * w;
    const y = R() * h;
    const r = 0.5 + Math.pow(R(), 3) * 3.6;
    if (edge(x, y) < r + 1) continue;
    lens(ctx, view, x, y, r, dpr, r < 1.5 ? 0.6 : 0.85);
  }

  /* Only the glass fogs: everything off the panes is cut away. */
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  for (const p of rects) ctx.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  ctx.restore();

  return { fog: out, regrow };
}

/**
 * The shapes of flake, drawn once and stamped everywhere. A snowflake
 * falling is not a dot: it is a loose clump of crystals, lumpy, never
 * the same twice, so each shape is a few soft lobes thrown together
 * around a middle. A soft one, for the flakes close enough to be out of
 * focus, is the same thing blurred. The seed keeps the lit and shaded
 * versions of a shape the same shape.
 */
function makeFlakes(soft: boolean, rgb: string) {
  const R = rng(soft ? 71 : 37);
  const px = 32;
  const m = px / 2;
  return Array.from({ length: KINDS }, () => {
    const c = canvas(px, px);
    const ctx = c.getContext("2d")!;
    const lobes = soft ? 3 : 3 + Math.floor(R() * 4);
    for (let i = 0; i < lobes; i++) {
      const a = R() * Math.PI * 2;
      const d = i === 0 ? 0 : (soft ? 0.08 : 0.1 + R() * 0.12) * px;
      const x = m + Math.cos(a) * d;
      const y = m + Math.sin(a) * d;
      const r = (i === 0 ? (soft ? 0.42 : 0.3) : soft ? 0.3 : 0.16 + R() * 0.1) * px;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${soft ? 0.7 : 0.95})`);
      g.addColorStop(soft ? 0.4 : 0.55, `rgba(${rgb},${soft ? 0.4 : 0.7})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return c;
  });
}

/* The brush: clear in the middle, soft at the rim. */
function makeBrush(r: number) {
  const size = Math.ceil(r * 2 + 4);
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, r);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.6, "rgba(0,0,0,0.96)");
  g.addColorStop(0.85, "rgba(0,0,0,0.55)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export default function FrostWindow({
  embedded = false,
  still = false,
  look,
}: {
  embedded?: boolean;
  /** A still for the wall: one wipe already made, nothing moving. */
  still?: boolean;
  /** Any of the look's settings, over the defaults (the dials). */
  look?: Partial<Look>;
}) {
  const merged: Look = { ...DEFAULT_LOOK, ...look };
  /* The effect below reads the look through this, so a change of a dial
     does not start the window over. */
  const lookRef = useRef(merged);
  useLayoutEffect(() => {
    lookRef.current = merged;
  });
  /* And asks the window, through this, to redraw what the change needs. */
  const refreshRef = useRef<(() => void) | null>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);
  const snowRef = useRef<HTMLCanvasElement>(null);
  const fogRef = useRef<HTMLCanvasElement>(null);
  const hazeRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  /* Who took the picture on show, if anyone did. */
  const [credit, setCredit] = useState<View["credit"]>();

  useEffect(() => {
    const glass = glassRef.current;
    const viewEl = viewRef.current;
    const snowEl = snowRef.current;
    const fogEl = fogRef.current;
    const hazeEl = hazeRef.current;
    if (!glass || !viewEl || !snowEl || !fogEl || !hazeEl) return;
    const vctx = viewEl.getContext("2d")!;
    const sctx = snowEl.getContext("2d")!;
    const hctx = hazeEl.getContext("2d")!;
    const fctx = fogEl.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let img: HTMLImageElement | null = null;
    let sharp: HTMLCanvasElement | null = null;
    let fog: HTMLCanvasElement | null = null;
    let regrow: HTMLCanvasElement | null = null;
    /* How clear each bit of glass is. */
    let wipe: HTMLCanvasElement | null = null;
    let wctx: CanvasRenderingContext2D | null = null;
    /* The beads a wipe leaves along its edges. They fog over with the
       glass, so they live on a canvas that is eroded with it. */
    let beads: HTMLCanvasElement | null = null;
    let bctx: CanvasRenderingContext2D | null = null;
    let brush: HTMLCanvasElement | null = null;
    let brushR = 0;
    /* The panes, on screen. */
    let rects: Rect[] = [];
    let view: View = VIEW;
    const drips: Drip[] = [];
    let flakes: Flake[] = [];
    /* Where the snow falls: the panes, and the frame between them,
       which hides what passes behind it. */
    let sky = { x0: 0, y0: 0, x1: 0, y1: 0 };
    const art = {
      lit: makeFlakes(false, LIT),
      shade: makeFlakes(false, SHADE),
      softLit: makeFlakes(true, LIT),
      softShade: makeFlakes(true, SOFT_SHADE),
    };
    /* How bright the view is behind each bit of the sky, coarsely: 0
       where snow shows white against it, 1 where it shows grey. */
    let tone = new Float32Array(0);
    let toneW = 0;
    let toneH = 0;
    const strokes = new Map<number, { x: number; y: number; r: number; travel: number; next: number; bead: number }>();
    let wiped = false;
    let lastWipe = 0;
    let lastGrow = 0;
    let raf = 0;
    let visible = true;
    let dirty = true;
    let auto: { t0: number; from: number } | null = null;
    const R = rng(Date.now() % 100000);
    const lk = () => lookRef.current;
    /* What the view, fog, snow and brush were last drawn with. */
    const drawn = { view: "", fog: "", snow: "", brush: 0 };

    /* The view drawn to cover the glass, the way a photo fills a frame:
       cropped, never stretched, held to the middle; then graded, and
       grained if the look asks for it. */
    const paintView = () => {
      if (!img) return;
      const l = lk();
      sharp = canvas(w * dpr, h * dpr);
      const sc = sharp.getContext("2d", { willReadFrequently: true })!;
      sc.imageSmoothingQuality = "high";
      const iw0 = img.naturalWidth || img.width;
      const ih0 = img.naturalHeight || img.height;
      const s = Math.max(sharp.width / iw0, sharp.height / ih0);
      const iw = iw0 * s;
      const ih = ih0 * s;
      const ox = (sharp.width - iw) / 2;
      const oy = (sharp.height - ih) * 0.5;
      sc.drawImage(img, ox, oy, iw, ih);
      grade(sharp, l);
      if (l.film > 0) {
        const pattern = sc.createPattern(grainTile(rng(5), 255), "repeat")!;
        pattern.setTransform?.(new DOMMatrix().scale(l.grainSize));
        sc.globalCompositeOperation = "overlay";
        sc.globalAlpha = l.film * 0.6;
        sc.fillStyle = pattern;
        sc.fillRect(0, 0, sharp.width, sharp.height);
        sc.globalCompositeOperation = "source-over";
        sc.globalAlpha = 1;
      }
      rects = view.panes.map(([x0, y0, x1, y1]) => ({
        x0: Math.max(0, (ox + x0 * iw) / dpr),
        y0: Math.max(0, (oy + y0 * ih) / dpr),
        x1: Math.min(w, (ox + x1 * iw) / dpr),
        y1: Math.min(h, (oy + y1 * ih) / dpr),
      }));
      vctx.setTransform(1, 0, 0, 1, 0, 0);
      vctx.drawImage(sharp, 0, 0);
      readTone();
      drawn.view = viewKey(l);
    };

    const paintFog = () => {
      if (!sharp) return;
      const l = lk();
      const built = buildFog(sharp, w, h, dpr, rects, l);
      fog = built.fog;
      regrow = built.regrow;
      drawn.fog = fogKey(l);
    };

    /* A fingertip, about: wide enough to clear something in one pass
       on a phone, narrow enough that the window takes a few. */
    const sizeBrush = () => {
      brushR = Math.max(16, Math.min(w, h) * 0.075) * dpr * lk().brush;
      brush = makeBrush(brushR);
      drawn.brush = lk().brush;
    };

    /* A dial moved: redraw what it needs, once the dial settles a little,
       and keep the wipes. */
    let refreshTimer = 0;
    const refresh = () => {
      if (refreshTimer) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = 0;
        if (!img || !sharp) return;
        const l = lk();
        if (viewKey(l) !== drawn.view) {
          paintView();
          paintFog();
        } else if (fogKey(l) !== drawn.fog) paintFog();
        if (snowKey(l) !== drawn.snow) makeSnow();
        if (l.brush !== drawn.brush) sizeBrush();
        dirty = true;
        draw(performance.now(), 0);
      }, 90);
    };
    refreshRef.current = refresh;

    const build = () => {
      if (!img) return;
      /* The glass's own size, not how big it looks: on the wall the door
         grows out of its tile, and measured mid-grow the canvases would
         come out tile-sized and blurry, with every wipe landing off them. */
      const nw = glass.clientWidth;
      const nh = glass.clientHeight;
      if (nw < 4 || nh < 4) return;
      const ndpr = Math.min(2, window.devicePixelRatio || 1);
      if (nw === w && nh === h && ndpr === dpr && fog) return;
      const oldWipe = wipe;
      const oldBeads = beads;
      w = nw;
      h = nh;
      dpr = ndpr;
      for (const c of [viewEl, fogEl]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      /* The snow is redrawn every frame, so it is drawn at the page's
         own pixels, not the screen's, and the snow seen through the fog,
         which is only ever a blur, at half that. */
      snowEl.width = Math.round(w * SNOW);
      snowEl.height = Math.round(h * SNOW);
      hazeEl.width = Math.round(w * HAZE);
      hazeEl.height = Math.round(h * HAZE);
      paintView();
      paintFog();
      wipe = canvas(w * dpr, h * dpr);
      wctx = wipe.getContext("2d")!;
      beads = canvas(w * dpr, h * dpr);
      bctx = beads.getContext("2d")!;
      if (oldWipe) wctx.drawImage(oldWipe, 0, 0, wipe.width, wipe.height);
      if (oldBeads) bctx.drawImage(oldBeads, 0, 0, beads.width, beads.height);
      sizeBrush();
      makeSnow();
      if (still) stillWipe();
      dirty = true;
      draw(performance.now(), 0);
    };

    /* The light behind the snow, read off the view at a coarse grid. */
    const readTone = () => {
      if (!sharp) return;
      toneW = 40;
      toneH = Math.max(1, Math.round((40 * h) / w));
      tone = new Float32Array(toneW * toneH);
      const c = canvas(toneW, toneH);
      const cx = c.getContext("2d", { willReadFrequently: true })!;
      cx.drawImage(sharp, 0, 0, toneW, toneH);
      try {
        const d = cx.getImageData(0, 0, toneW, toneH).data;
        for (let i = 0; i < tone.length; i++) {
          const l = (d[i * 4] * 0.2126 + d[i * 4 + 1] * 0.7152 + d[i * 4 + 2] * 0.0722) / 255;
          tone[i] = Math.max(0, Math.min(1, (l - 0.6) / 0.24));
        }
      } catch {
        /* A picture the page may not read: all of the snow is lit. */
      }
    };

    const toneAt = (x: number, y: number) => {
      if (!tone.length) return 0;
      const i = Math.max(0, Math.min(toneW - 1, Math.floor((x / w) * toneW)));
      const j = Math.max(0, Math.min(toneH - 1, Math.floor((y / h) * toneH)));
      return tone[j * toneW + i];
    };

    /* A heavy fall: about a thousand flakes on a phone, more and bigger
       on a big screen. */
    const makeSnow = () => {
      sky = {
        x0: Math.min(...rects.map((p) => p.x0)),
        y0: Math.min(...rects.map((p) => p.y0)),
        x1: Math.max(...rects.map((p) => p.x1)),
        y1: Math.max(...rects.map((p) => p.y1)),
      };
      const sw = sky.x1 - sky.x0;
      const sh = sky.y1 - sky.y0;
      const k = Math.max(0.85, Math.min(1.6, Math.min(w, h) / 420));
      const l = lk();
      const count = Math.round(Math.max(150, Math.min(2400, (sw * sh) / 200)) * l.snow);
      flakes = Array.from({ length: count }, () => {
        let u = R();
        const layer = LAYERS.find((l) => (u -= l.share) < 0) ?? LAYERS[0];
        const r = (layer.r[0] + R() * (layer.r[1] - layer.r[0])) * k * l.flake;
        return {
          x: sky.x0 + R() * sw,
          y: sky.y0 + R() * sh,
          r,
          v: (layer.v[0] + R() * (layer.v[1] - layer.v[0])) * k,
          a: layer.a * (0.7 + R() * 0.3),
          depth: layer.depth,
          sway: (5 + R() * 12) * k * layer.depth,
          phase: R() * Math.PI * 2,
          spin: 1.5 + R() * 3,
          kind: Math.floor(R() * KINDS),
          soft: layer.depth > 1,
        };
      });
      drawn.snow = snowKey(l);
    };

    /* The snow moving. Each flake falls at its own speed, faster and
       slower as it tumbles, and rocks from side to side; all of it leans
       with a wind that comes and goes; and the air is not one wind but
       eddies, so flakes a little way apart drift differently. */
    const fall = (now: number, dt: number) => {
      const k = Math.max(0.85, Math.min(1.6, Math.min(w, h) / 420));
      const l = lk();
      const t = now / 1000;
      const wind = (Math.sin(t / 5.2) * 0.6 + Math.sin(t / 2.3 + 1.3) * 0.4 + 0.25) * 26 * k * l.wind;
      const sw = sky.x1 - sky.x0;
      for (const f of flakes) {
        const eddy = Math.sin(f.y / 120 + t * 0.55 + f.x / 340) * Math.cos(f.x / 190 - t * 0.4);
        f.y += f.v * l.fall * (1 + l.tumble * Math.sin(t * f.spin * 0.5 + f.phase * 1.7)) * dt;
        f.x +=
          (wind * f.depth + eddy * 18 * k * f.depth * l.wind + Math.sin(t * (0.7 + f.depth * 0.6) + f.phase) * f.sway) *
          dt;
        if (f.y - f.r * 2 > sky.y1) {
          f.y = sky.y0 - f.r * 2 - R() * 24;
          f.x = sky.x0 + R() * sw;
        }
        if (f.x < sky.x0 - 30) f.x += sw + 60;
        else if (f.x > sky.x1 + 30) f.x -= sw + 60;
      }
    };

    const panes = (c: CanvasRenderingContext2D) => {
      c.beginPath();
      for (const p of rects) c.rect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
      c.clip();
    };

    const drawSnow = (now: number) => {
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, snowEl.width, snowEl.height);
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.clearRect(0, 0, hazeEl.width, hazeEl.height);
      if (!flakes.length) return;
      const l = lk();

      /* Outside, behind the glass. */
      sctx.setTransform(SNOW, 0, 0, SNOW, 0, 0);
      sctx.save();
      panes(sctx);
      /* The far snow is a point or two of light: a square is as good as
         anything at that size, and a lot cheaper. White against the
         buildings, grey against the sky. */
      for (const lit of [true, false]) {
        sctx.fillStyle = lit ? `rgb(${LIT})` : `rgb(${SHADE})`;
        for (const f of flakes) {
          if (f.depth >= 0.6 || f.r > SPECK || toneAt(f.x, f.y) < 0.5 !== lit) continue;
          sctx.globalAlpha = Math.min(1, (lit ? f.a : f.a * 0.7) * l.opacity);
          const s = f.r * 1.3;
          sctx.fillRect(f.x - s / 2, f.y - s / 2, s, s);
        }
      }
      /* The rest are shapes, tumbling as they fall, so they turn from
         broad to narrow and back, and smeared a little down the way
         they are going; lit or shaded by what is behind them, and both
         where the light changes. */
      const t = now / 1000;
      for (const f of flakes) {
        if (f.depth < 0.6 && f.r <= SPECK) continue;
        const turn = Math.sin(t * f.spin + f.phase) * l.tumble;
        const s = f.r * (f.soft ? 3 : 3.2);
        const fw = s * (1 + turn);
        const fh = s * (1 - turn) + f.v * l.fall * l.smear;
        const x = f.x - fw / 2;
        const y = f.y - fh / 2;
        const k = toneAt(f.x, f.y);
        if (k < 0.92) {
          sctx.globalAlpha = Math.min(1, f.a * (1 - k) * l.opacity);
          sctx.drawImage((f.soft ? art.softLit : art.lit)[f.kind], x, y, fw, fh);
        }
        if (k > 0.08) {
          sctx.globalAlpha = Math.min(1, f.a * k * (f.soft ? 0.6 : 0.72) * l.opacity);
          sctx.drawImage((f.soft ? art.softShade : art.shade)[f.kind], x, y, fw, fh);
        }
      }
      sctx.restore();
      sctx.globalAlpha = 1;

      /* The nearer snow through the fog: no flakes, only something
         light moving behind it; and only where the fog is, so whatever
         has been wiped clear is cut out of it. */
      hctx.setTransform(HAZE, 0, 0, HAZE, 0, 0);
      hctx.save();
      panes(hctx);
      for (const f of flakes) {
        if (f.depth < 0.7) continue;
        const s = f.r * (f.depth > 1.5 ? 3.5 : f.soft ? 5 : 6);
        hctx.globalAlpha = Math.min(1, (f.depth > 1.5 ? 0.22 : f.soft ? 0.36 : 0.16) * l.behind);
        hctx.drawImage(art.softLit[f.kind], f.x - s / 2, f.y - s / 2, s, s);
      }
      hctx.restore();
      hctx.globalAlpha = 1;
      if ((wiped || still) && wipe) {
        hctx.setTransform(1, 0, 0, 1, 0, 0);
        hctx.globalCompositeOperation = "destination-out";
        hctx.drawImage(wipe, 0, 0, hazeEl.width, hazeEl.height);
        hctx.globalCompositeOperation = "source-over";
      }
    };

    /* Water pushed to the sides of a wipe: a bead or two just outside
       its edge on either side. */
    const shed = (x: number, y: number, dx: number, dy: number, r: number) => {
      if (!bctx || !sharp) return;
      const d = Math.hypot(dx, dy) || 1;
      const nx = -dy / d;
      const ny = dx / d;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const side of [-1, 1]) {
        if (R() < 0.35) continue;
        const off = r * (0.92 + R() * 0.2);
        const br = 1 + Math.pow(R(), 1.8) * 3.4;
        const bx = x + nx * side * off + (R() - 0.5) * 3;
        const by = y + ny * side * off + (R() - 0.5) * 3;
        if (edgeOf(rects, bx, by) < br + 1) continue;
        lens(bctx, sharp, bx, by, br, dpr);
      }
      bctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    const stamp = (x0: number, y0: number, x1: number, y1: number, r: number) => {
      if (!wctx || !brush || !bctx) return;
      const k = r / brushR;
      const size = brush.width * k;
      const d = Math.hypot(x1 - x0, y1 - y0);
      const step = Math.max(1, r * 0.22);
      const n = Math.max(1, Math.ceil(d / step));
      wctx.globalCompositeOperation = "source-over";
      wctx.globalAlpha = 1;
      bctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = (x0 + (x1 - x0) * t) * dpr;
        const y = (y0 + (y1 - y0) * t) * dpr;
        wctx.drawImage(brush, x - size / 2, y - size / 2, size, size);
        /* A wipe takes the beads it passes over with it. */
        bctx.drawImage(brush, x - size / 2, y - size / 2, size, size);
      }
      bctx.globalCompositeOperation = "source-over";
      wiped = true;
      dirty = true;
    };

    /* The wall's still: one curved wipe across the middle. */
    const stillWipe = () => {
      if (!wctx || !wipe || !bctx || !beads) return;
      wctx.clearRect(0, 0, wipe.width, wipe.height);
      bctx.clearRect(0, 0, beads.width, beads.height);
      const r = brushR / dpr;
      let px = w * 0.12;
      let py = h * 0.6;
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const x = w * (0.12 + t * 0.76);
        const y = h * (0.6 + Math.sin(t * Math.PI) * -0.08 + t * 0.03);
        stamp(px, py, x, y, r);
        if (i % 2 === 0) shed(x, y, x - px, y - py, r);
        px = x;
        py = y;
      }
    };

    const spawnDrip = (x: number, y: number, r: number) => {
      if (calm || drips.length > 12) return;
      const dy = y + r * (0.95 + R() * 0.1);
      if (edgeOf(rects, x, dy) < 4) return;
      drips.push({
        x: x + (R() - 0.5) * r,
        y: dy,
        r: 2 + R() * 1.6,
        run: 0,
        max: 50 + R() * Math.min(220, h * 0.4),
        v: 0,
        phase: R() * 10,
      });
    };

    const erode = (c: CanvasRenderingContext2D, target: HTMLCanvasElement, amount: number) => {
      if (!regrow) return;
      c.globalCompositeOperation = "destination-out";
      c.globalAlpha = amount;
      c.imageSmoothingEnabled = true;
      c.drawImage(regrow, 0, 0, target.width, target.height);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    };

    const draw = (now: number, dt: number) => {
      if (!sharp || !fog || !wipe || !beads) return;

      /* The cold coming back, through the regrow texture: where it is
         strong (the edges, then patches) the glass fogs first. */
      if (wiped && wctx && bctx && !still) {
        const idle = now - lastWipe;
        if (idle > RESET) {
          wctx.clearRect(0, 0, wipe.width, wipe.height);
          bctx.clearRect(0, 0, beads.width, beads.height);
          wiped = false;
          dirty = true;
        } else if (now - lastGrow > 90) {
          lastGrow = now;
          const ramp =
            Math.max(0, Math.min(1, (idle - lk().returns * 1000) / RAMP)) * (1 + Math.max(0, idle - 9000) / 3000);
          if (ramp > 0) {
            const a = Math.min(0.5, 0.045 * ramp * lk().regrow);
            erode(wctx, wipe, a);
            erode(bctx, beads, a * 0.8);
            dirty = true;
          }
        }
      }

      /* Water running down out of a wipe, in fits: it hangs, gathers,
         slips, and leaves a clear line behind it. */
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        const pull = 0.5 + 0.5 * Math.sin(now / 260 + d.phase) * Math.sin(now / 610 + d.phase * 2);
        const target = 52 * Math.max(0, pull - 0.15);
        d.v += (target - d.v) * Math.min(1, dt * 5);
        const dy = d.v * dt;
        const nx = d.x + Math.sin(d.y / 9 + d.phase) * 0.05;
        const ny = d.y + dy;
        if (wctx && dy > 0) {
          wctx.globalCompositeOperation = "source-over";
          wctx.globalAlpha = 0.9;
          wctx.strokeStyle = "#000";
          wctx.lineCap = "round";
          wctx.lineWidth = d.r * 1.3 * dpr;
          wctx.beginPath();
          wctx.moveTo(d.x * dpr, d.y * dpr);
          wctx.lineTo(nx * dpr, ny * dpr);
          wctx.stroke();
          wctx.globalAlpha = 1;
        }
        d.run += ny - d.y;
        d.x = nx;
        d.y = ny;
        /* It runs until it has run out, or until the glass does. */
        if (d.run >= d.max || edgeOf(rects, d.x, d.y + d.r * 2) <= 0) {
          /* It stops as a bead, which fogs over with the rest. */
          if (bctx) {
            bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            lens(bctx, sharp, d.x, d.y, d.r * 1.1, dpr);
            bctx.setTransform(1, 0, 0, 1, 0, 0);
          }
          drips.splice(i, 1);
        }
        dirty = true;
      }

      /* A keyboard wipe: one sweep across the middle. */
      if (auto) {
        const t = Math.min(1, (now - auto.t0) / 900);
        const ease = (u: number) => 1 - Math.pow(1 - u, 2);
        const at = (u: number) => [w * (0.12 + ease(u) * 0.76), h * (0.56 - Math.sin(ease(u) * Math.PI) * 0.08)] as const;
        const [ax, ay] = at(auto.from);
        const [bx, by] = at(t);
        stamp(ax, ay, bx, by, brushR / dpr);
        shed(bx, by, bx - ax, by - ay, brushR / dpr);
        lastWipe = now;
        auto.from = t;
        if (t >= 1) auto = null;
      }

      const snowing = !calm && !still && flakes.length > 0;
      if (snowing) fall(now, dt);
      if (snowing || dirty) drawSnow(now);
      if (!dirty) return;
      dirty = false;

      /* The glass: fog through the clearness, beads on top. */
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, fogEl.width, fogEl.height);
      fctx.drawImage(fog, 0, 0);
      if (wiped || still) {
        fctx.globalCompositeOperation = "destination-out";
        fctx.drawImage(wipe, 0, 0);
        fctx.globalCompositeOperation = "source-over";
        fctx.drawImage(beads, 0, 0);
      }
      if (drips.length) {
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (const d of drips) lens(fctx, sharp, d.x, d.y, d.r, dpr);
        fctx.setTransform(1, 0, 0, 1, 0, 0);
      }
    };

    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible) draw(now, dt);
      raf = requestAnimationFrame(loop);
    };

    /* Where on the glass, in its own pixels: a pointer is in the
       screen's, which differ while the door is still growing or if
       anything around it is scaled. */
    const local = (e: PointerEvent) => {
      const r = glass.getBoundingClientRect();
      const sx = r.width ? glass.clientWidth / r.width : 1;
      const sy = r.height ? glass.clientHeight / r.height : 1;
      return { x: (e.clientX - r.left) * sx, y: (e.clientY - r.top) * sy };
    };

    /* How wide this wipe is: a finger is broader than a cursor, and a
       browser that knows the contact's size gets to say so. */
    const radiusFor = (e: PointerEvent) => {
      const base = brushR / dpr;
      if (e.pointerType === "mouse") return base * 0.85;
      const contact = Math.max(e.width || 0, e.height || 0);
      return Math.max(base, Math.min(base * 1.6, contact * 0.9));
    };

    const moveRing = (e: PointerEvent) => {
      const ring = ringRef.current;
      if (!ring) return;
      if (e.pointerType !== "mouse") {
        ring.style.opacity = "0";
        return;
      }
      const p = local(e);
      const d = radiusFor(e) * 2 * 0.82;
      ring.style.width = ring.style.height = `${d}px`;
      ring.style.transform = `translate(${p.x - d / 2}px, ${p.y - d / 2}px)`;
      ring.style.opacity = "1";
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      glass.setPointerCapture?.(e.pointerId);
      const p = local(e);
      const r = radiusFor(e);
      strokes.set(e.pointerId, { ...p, r, travel: 0, next: 80 + R() * 90, bead: 0 });
      stamp(p.x, p.y, p.x, p.y, r);
      lastWipe = performance.now();
      setTouched(true);
      glass.dataset.wiping = "";
    };

    const onMove = (e: PointerEvent) => {
      moveRing(e);
      const s = strokes.get(e.pointerId);
      if (!s) return;
      const list = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
      for (const ev of list.length ? list : [e]) {
        const p = local(ev);
        const r = s.r * 0.8 + radiusFor(ev) * 0.2;
        const dx = p.x - s.x;
        const dy = p.y - s.y;
        const d = Math.hypot(dx, dy);
        stamp(s.x, s.y, p.x, p.y, r);
        s.bead += d;
        if (s.bead > r * 0.45) {
          s.bead = 0;
          shed(p.x, p.y, dx, dy, r);
        }
        s.travel += d;
        if (s.travel > s.next) {
          s.travel = 0;
          s.next = 100 + R() * 150;
          if (R() < 0.7) spawnDrip(p.x, p.y, r);
        }
        s.x = p.x;
        s.y = p.y;
        s.r = r;
      }
      lastWipe = performance.now();
    };

    const onUp = (e: PointerEvent) => {
      const s = strokes.get(e.pointerId);
      /* Letting go leaves what the finger was pushing along: a drop,
         more often than not, at the bottom of where it stopped. */
      if (s && R() < 0.55) spawnDrip(s.x, s.y, s.r);
      strokes.delete(e.pointerId);
      if (!strokes.size) delete glass.dataset.wiping;
    };

    const onLeave = () => {
      if (ringRef.current) ringRef.current.style.opacity = "0";
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      auto = { t0: performance.now() - (calm ? 900 : 0), from: 0 };
      setTouched(true);
    };

    const ro = new ResizeObserver(() => build());
    ro.observe(glass);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(glass);

    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      img = image;
      setCredit(view.credit);
      build();
    };
    /* Down the list until one loads. */
    const backups = [...BACKUPS];
    image.onerror = () => {
      const next = backups.shift();
      if (!next) {
        image.onerror = null;
        return;
      }
      view = next;
      image.src = next.src;
    };
    image.src = view.src;

    if (!still) {
      glass.addEventListener("pointerdown", onDown);
      glass.addEventListener("pointermove", onMove);
      glass.addEventListener("pointerup", onUp);
      glass.addEventListener("pointercancel", onUp);
      glass.addEventListener("pointerleave", onLeave);
      glass.addEventListener("keydown", onKey);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(refreshTimer);
      refreshRef.current = null;
      ro.disconnect();
      io.disconnect();
      image.onload = null;
      image.onerror = null;
      glass.removeEventListener("pointerdown", onDown);
      glass.removeEventListener("pointermove", onMove);
      glass.removeEventListener("pointerup", onUp);
      glass.removeEventListener("pointercancel", onUp);
      glass.removeEventListener("pointerleave", onLeave);
      glass.removeEventListener("keydown", onKey);
    };
  }, [still]);

  /* A dial moved: let the window redraw what that dial changes. */
  const vk = viewKey(merged);
  const fk = fogKey(merged);
  const sk = snowKey(merged);
  const bk = merged.brush;
  useEffect(() => {
    refreshRef.current?.();
  }, [vk, fk, sk, bk]);

  return (
    <div
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
      style={{ "--vignette": merged.vignette } as React.CSSProperties}
    >
      <div
        ref={glassRef}
        className={styles.glass}
        {...(still
          ? { role: "img", "aria-label": "A fogged window with one wipe across it, snow falling on the city behind" }
          : {
              role: "button",
              tabIndex: 0,
              "aria-label": "A fogged window. Drag across the glass to wipe it clear; Enter wipes a stroke for you.",
            })}
      >
        <canvas ref={viewRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={snowRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={fogRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={hazeRef} className={styles.canvas} aria-hidden="true" />
        {!still && <div ref={ringRef} className={styles.ring} aria-hidden="true" />}
      </div>
      {!embedded && !still && <BackLink className={styles.back} />}
      {!still && credit && (
        <a className={styles.credit} href={credit.href} target="_blank" rel="noreferrer">
          Photo: {credit.name} / Unsplash
        </a>
      )}
      {!still && (
        <p className={`${styles.hint} bit`} data-gone={touched ? "" : undefined} aria-hidden="true">
          Wipe the glass
        </p>
      )}
    </div>
  );
}
