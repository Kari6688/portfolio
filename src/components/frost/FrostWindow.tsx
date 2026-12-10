"use client";

import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { sceneSvg } from "./scene";
import styles from "./frost.module.css";

/**
 * A frosted window you wipe clear.
 *
 * One pane of glass, edge to edge, with a winter evening behind it. Two
 * canvases are stacked. The bottom one is the view, sharp, with a little
 * snow coming down in it. The top one is the fogged glass: the same view
 * smudged and lifted towards grey, its lights blooming the way they do
 * through wet glass, a grain of condensation over all of it, frost
 * thickening towards the edges, and drops of water standing on it.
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

type Flake = { x: number; y: number; r: number; v: number; phase: number };

/* Frost comes back this long after the last wipe, then ramps up. */
const REST = 700;
const RAMP = 1500;
/* Left alone this long, the glass is fogged over for good. */
const RESET = 22000;

/* The view: New York from a window, by Sven Godec, free under the
   Unsplash License and served from Unsplash at the size the glass
   needs. */
export const VIEW_SRC =
  "https://images.unsplash.com/photo-1707557467748-f97c71bfcd31?auto=format&fit=crop&q=75";
export const VIEW_CREDIT = {
  name: "Sven Godec",
  href: "https://unsplash.com/photos/a-view-of-a-city-from-a-window-czB1-ZFy6S8?utm_source=karima-portfolio&utm_medium=referral",
};

/* If Unsplash cannot be reached, the generated New York street (served
   from here) stands in; if even that fails, the drawn valley does, so
   the window is never just fog. */
const BACKUP_SRC = "/frost/nyc.webp";

/* Unsplash resizes on request: ask for the glass's own size, in device
   pixels, in steps of 400 so neighbouring sizes share a cache. */
function sized(src: string, w: number, h: number) {
  if (!src.startsWith("https://images.unsplash.com/")) return src;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const want = Math.min(2400, Math.max(400, Math.ceil((Math.max(w, h) * dpr) / 400) * 400));
  return `${src}&w=${want}`;
}

/* If the photo cannot be had, the drawn valley stands in for it, so the
   window is never just fog. */
const FALLBACK_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg)}`;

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

/**
 * The fogged glass, drawn once per size, and the texture the fog grows
 * back from (edges first, then patches) at a quarter of the size.
 */
function buildFog(view: HTMLCanvasElement, w: number, h: number, dpr: number) {
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  const out = canvas(W, H);
  const ctx = out.getContext("2d")!;
  const noise = makeNoise(3);
  const near = Math.min(w, h) * 0.3;
  ctx.imageSmoothingQuality = "high";

  /* The view through fog: smudged, its lights blooming, lifted towards
     the grey-white of the water on the glass. */
  ctx.drawImage(smudge(view, W, H, [4, 10, 22, 6]), 0, 0, W, H);
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = 0.5;
  ctx.drawImage(smudge(view, W, H, [4, 12, 40, 10]), 0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.fillStyle = "rgba(206,216,228,0.34)";
  ctx.fillRect(0, 0, W, H);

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
  const edge = (x: number, y: number) => Math.min(x, w - x, y, h - y);
  for (let j = 0; j < gh; j++) {
    for (let i = 0; i < gw; i++) {
      const x = ((i + 0.5) / gw) * w;
      const y = ((j + 0.5) / gh) * h;
      const n = noise(x / 52, y / 52);
      const e = Math.pow(1 - Math.min(1, edge(x, y) / near), 1.7);
      const k = (j * gw + i) * 4;
      const a = Math.max(0, Math.min(0.92, 0.1 + e * 0.75 + (n - 0.5) * 0.3));
      hd.data[k] = 236;
      hd.data[k + 1] = 242;
      hd.data[k + 2] = 249;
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
     a grain of light and dark is how it reads as that. */
  const grain = canvas(96, 96);
  const gc = grain.getContext("2d")!;
  const gd = gc.createImageData(96, 96);
  for (let i = 0; i < gd.data.length; i += 4) {
    const v = R();
    const light = v > 0.5;
    gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = light ? 255 : 20;
    gd.data[i + 3] = Math.pow(Math.abs(v - 0.5) * 2, 3) * 42;
  }
  gc.putImageData(gd, 0, 0);
  /* At the screen's own pixels, not CSS ones, so it is fine as mist. */
  const pattern = ctx.createPattern(grain, "repeat")!;
  pattern.setTransform?.(new DOMMatrix().scale(1 / dpr));
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);

  /* Drops standing on the fog: many specks, a few you can see into. */
  const drops = Math.min(900, Math.round((w * h) / 1100));
  for (let i = 0; i < drops; i++) {
    const x = R() * w;
    const y = R() * h;
    const r = 0.5 + Math.pow(R(), 3) * 3.6;
    lens(ctx, view, x, y, r, dpr, r < 1.5 ? 0.6 : 0.85);
  }
  ctx.restore();

  return { fog: out, regrow };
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
  src = VIEW_SRC,
}: {
  embedded?: boolean;
  /** A still for the wall: one wipe already made, nothing moving. */
  still?: boolean;
  /** The view behind the glass. */
  src?: string;
}) {
  const glassRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLCanvasElement>(null);
  const fogRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  /* Whether the photograph on show is the credited one, not a backup. */
  const [credited, setCredited] = useState(false);

  useEffect(() => {
    const glass = glassRef.current;
    const viewEl = viewRef.current;
    const fogEl = fogRef.current;
    if (!glass || !viewEl || !fogEl) return;
    const vctx = viewEl.getContext("2d")!;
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
    let flakes: Flake[] = [];
    const drips: Drip[] = [];
    const strokes = new Map<number, { x: number; y: number; r: number; travel: number; next: number; bead: number }>();
    let wiped = false;
    let lastWipe = 0;
    let lastGrow = 0;
    let raf = 0;
    let visible = true;
    let dirty = true;
    let auto: { t0: number; from: number } | null = null;
    const R = rng(Date.now() % 100000);

    const build = () => {
      if (!img) return;
      const rect = glass.getBoundingClientRect();
      const nw = Math.round(rect.width);
      const nh = Math.round(rect.height);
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
      /* The view drawn to cover the glass, the way a photo fills a
         frame: cropped, never stretched, held to the middle. */
      sharp = canvas(w * dpr, h * dpr);
      const sc = sharp.getContext("2d")!;
      sc.imageSmoothingQuality = "high";
      const iw0 = img.naturalWidth || img.width;
      const ih0 = img.naturalHeight || img.height;
      const s = Math.max(sharp.width / iw0, sharp.height / ih0);
      const iw = iw0 * s;
      const ih = ih0 * s;
      sc.drawImage(img, (sharp.width - iw) / 2, (sharp.height - ih) * 0.5, iw, ih);
      const built = buildFog(sharp, w, h, dpr);
      fog = built.fog;
      regrow = built.regrow;
      wipe = canvas(w * dpr, h * dpr);
      wctx = wipe.getContext("2d")!;
      beads = canvas(w * dpr, h * dpr);
      bctx = beads.getContext("2d")!;
      if (oldWipe) wctx.drawImage(oldWipe, 0, 0, wipe.width, wipe.height);
      if (oldBeads) bctx.drawImage(oldBeads, 0, 0, beads.width, beads.height);
      /* A fingertip, about: wide enough to clear something in one pass
         on a phone, narrow enough that the window takes a few. */
      brushR = Math.max(16, Math.min(w, h) * 0.075) * dpr;
      brush = makeBrush(brushR);
      const count = Math.round(Math.min(150, Math.max(30, (w * h) / 2600)));
      flakes = Array.from({ length: count }, () => {
        const r = 0.5 + Math.pow(R(), 2.2) * 1.8;
        return { x: R() * w, y: R() * h, r, v: 12 + r * 14 + R() * 8, phase: R() * Math.PI * 2 };
      });
      if (still) stillWipe();
      dirty = true;
      draw(performance.now(), 0);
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
        lens(bctx, sharp, x + nx * side * off + (R() - 0.5) * 3, y + ny * side * off + (R() - 0.5) * 3, br, dpr);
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
      if (dy > h - 6) return;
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
          const ramp = Math.max(0, Math.min(1, (idle - REST) / RAMP)) * (1 + Math.max(0, idle - 9000) / 3000);
          if (ramp > 0) {
            const a = Math.min(0.5, 0.045 * ramp);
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
        if (d.run >= d.max || d.y > h - d.r * 2) {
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

      const snowing = !calm && !still && wiped;
      if (!dirty && !snowing) return;
      dirty = false;

      /* Outside. */
      vctx.setTransform(1, 0, 0, 1, 0, 0);
      vctx.drawImage(sharp, 0, 0);
      if (wiped || still) {
        vctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        vctx.fillStyle = "rgba(255,255,255,0.8)";
        for (const f of flakes) {
          if (snowing) {
            f.y += f.v * dt;
            f.x += Math.sin(now / 1300 + f.phase) * f.r * 6 * dt;
            if (f.y > h + 4) {
              f.y = -4;
              f.x = R() * w;
            }
          }
          vctx.beginPath();
          vctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          vctx.fill();
        }
      }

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

    const local = (e: PointerEvent) => {
      const r = glass.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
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
      setCredited(image.src.startsWith("https://images.unsplash.com/"));
      build();
    };
    /* Down the list until one loads. */
    const backups = [BACKUP_SRC, FALLBACK_SRC].filter((b) => b !== src);
    image.onerror = () => {
      const next = backups.shift();
      if (!next) {
        image.onerror = null;
        return;
      }
      image.removeAttribute("crossorigin");
      image.src = next;
    };
    if (src.startsWith("http")) image.crossOrigin = "anonymous";
    const first = glass.getBoundingClientRect();
    image.src = sized(src, first.width || 800, first.height || 1000);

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
  }, [still, src]);

  return (
    <div
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
    >
      <div
        ref={glassRef}
        className={styles.glass}
        {...(still
          ? { role: "img", "aria-label": "A fogged window with one wipe across it, a winter evening behind" }
          : {
              role: "button",
              tabIndex: 0,
              "aria-label": "A fogged window. Drag across the glass to wipe it clear; Enter wipes a stroke for you.",
            })}
      >
        <canvas ref={viewRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={fogRef} className={styles.canvas} aria-hidden="true" />
        {!still && <div ref={ringRef} className={styles.ring} aria-hidden="true" />}
      </div>
      {!embedded && !still && <BackLink className={styles.back} />}
      {!still && credited && (
        <a className={styles.credit} href={VIEW_CREDIT.href} target="_blank" rel="noreferrer">
          Photo: {VIEW_CREDIT.name} / Unsplash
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
