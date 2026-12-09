"use client";

import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { sceneSvg } from "./scene";
import styles from "./frost.module.css";

/**
 * A frosted window you wipe clear.
 *
 * Two canvases stacked in a window frame. The bottom one is the valley
 * outside, sharp, with snow coming down in it. The top one is the
 * frost: the same valley smudged to two warm lights, a haze over it,
 * thicker where the glass meets the frame, and fern crystals growing in
 * off the edges. A third canvas nobody sees is how clear each bit of
 * glass is, and the frost is drawn through it.
 *
 * A finger or a pressed mouse wipes into that clearness with a soft
 * round brush, as wide as a fingertip. Water gathers under a long
 * stroke and every so often runs, leaving a thin clear line down the
 * frost behind it. And the frost comes back: from the frame inwards
 * first, then the middle, unevenly, a few seconds after you stop.
 *
 * Nothing here is a timeline. The glass is a state that the hand and
 * the cold both write into, and whatever it looks like is the sum.
 */

type Pane = { x0: number; y0: number; x1: number; y1: number };

type Drip = {
  x: number;
  y: number;
  r: number;
  run: number;
  max: number;
  v: number;
  phase: number;
  /* When it stopped running, in ms; it fades as a bead after that. */
  stopped: number;
};

type Flake = { x: number; y: number; r: number; v: number; phase: number };

/* The width of the glazing bars, as a share of the glass's width. Kept
   in step with --mull in the stylesheet. */
const MULL = 0.028;

/* Frost comes back this long after the last wipe, then ramps up. */
const REST = 700;
const RAMP = 1500;
/* Left alone this long, the glass is frosted over for good. */
const RESET = 22000;

/* A seeded random, so the crystals land in the same places every time
   the window is drawn at the same size. */
function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* Value noise, three octaves, 0..1. Cheap and good enough for frost. */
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
    (one(x, y) * 0.55 + one(x * 2.1 + 17, y * 2.1 + 5) * 0.3 + one(x * 4.3 + 3, y * 4.3 + 41) * 0.15);
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function panesFor(w: number, h: number): Pane[] {
  const m = w * MULL;
  const cx = w / 2;
  const cy = h / 2;
  return [
    { x0: 0, y0: 0, x1: cx - m / 2, y1: cy - m / 2 },
    { x0: cx + m / 2, y0: 0, x1: w, y1: cy - m / 2 },
    { x0: 0, y0: cy + m / 2, x1: cx - m / 2, y1: h },
    { x0: cx + m / 2, y0: cy + m / 2, x1: w, y1: h },
  ];
}

function paneAt(panes: Pane[], x: number, y: number) {
  return panes.find((p) => x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1) ?? null;
}

/* How close to a pane's edge a point is, in px; 0 on a glazing bar. */
function edgeDistance(panes: Pane[], x: number, y: number) {
  const p = paneAt(panes, x, y);
  if (!p) return 0;
  return Math.min(x - p.x0, p.x1 - x, y - p.y0, p.y1 - y);
}

/**
 * Draws the frost itself, once per size: the scene smudged, a haze over
 * it that thickens towards the frame, speckle, and fern crystals grown
 * in from every edge. Returns it with the texture the frost grows back
 * from, which is the same edge-first shape at a quarter of the size.
 */
function buildFrost(scene: HTMLCanvasElement, w: number, h: number, dpr: number) {
  const W = Math.round(w * dpr);
  const H = Math.round(h * dpr);
  const out = canvas(W, H);
  const ctx = out.getContext("2d")!;
  const panes = panesFor(w, h);
  const noise = makeNoise(3);
  const near = Math.min(w, h) * 0.24;

  /* The scene, smudged: stepped down to a few dozen pixels and back up,
     which every browser can do and which blurs further than a filter
     would let a phone afford. */
  let src: HTMLCanvasElement = scene;
  for (const k of [4, 10, 26, 8]) {
    const c = canvas(W / k, H / k);
    const cx = c.getContext("2d")!;
    cx.imageSmoothingQuality = "high";
    cx.drawImage(src, 0, 0, c.width, c.height);
    src = c;
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(src, 0, 0, W, H);

  /* The haze and what the frost grows back from, worked out together
     on a small grid and drawn up to size: both are mostly "how near the
     frame is", with some noise so neither is a neat border. */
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
      const n = noise(x / 46, y / 46);
      const e = Math.pow(1 - Math.min(1, edgeDistance(panes, x, y) / near), 1.6);
      const k = (j * gw + i) * 4;
      const a = Math.min(1, 0.52 + e * 0.38 + (n - 0.5) * 0.22);
      hd.data[k] = 228;
      hd.data[k + 1] = 236;
      hd.data[k + 2] = 246;
      hd.data[k + 3] = a * 255;
      const g = Math.min(1, 0.4 + e * 0.6 + (n - 0.5) * 0.35);
      rd.data[k] = rd.data[k + 1] = rd.data[k + 2] = 0;
      rd.data[k + 3] = Math.max(0.3, g) * 255;
    }
  }
  hz.putImageData(hd, 0, 0);
  rg.putImageData(rd, 0, 0);
  ctx.drawImage(haze, 0, 0, W, H);

  ctx.save();
  ctx.scale(dpr, dpr);

  /* Speckle: the grain of ice on glass, which is most of what makes a
     haze read as frost rather than as fog. */
  const R = rng(11 + Math.round(w) * 7 + Math.round(h));
  const specks = Math.min(5000, Math.round((w * h) / 140));
  for (let i = 0; i < specks; i++) {
    const x = R() * w;
    const y = R() * h;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + R() * 0.45})`;
    const r = 0.25 + R() * R() * 1.1;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /* Fern crystals, grown in from every edge of every pane: a stem that
     bends a little one way, and feathered barbs off both sides of it,
     longest at the root, each barb barbed again more finely. */
  const fern = (x: number, y: number, ang: number, len: number, depth: number, width: number) => {
    const step = Math.max(2.2, len / 40);
    const steps = Math.max(2, Math.round(len / step));
    const bend = (R() - 0.5) * 0.04;
    const spread = 0.85 + R() * 0.3;
    let a = ang;
    let px = x;
    let py = y;
    ctx.lineWidth = width;
    ctx.strokeStyle = `rgba(255,255,255,${0.32 + depth * 0.1})`;
    ctx.beginPath();
    ctx.moveTo(px, py);
    const barbs: [number, number, number, number][] = [];
    for (let i = 0; i < steps; i++) {
      a += bend + (R() - 0.5) * 0.06;
      px += Math.cos(a) * step;
      py += Math.sin(a) * step;
      ctx.lineTo(px, py);
      const t = i / steps;
      if (depth > 0 && t > 0.06 && i % 2 === 0) {
        const bl = len * 0.34 * Math.pow(1 - t, 0.9) * (0.75 + R() * 0.25);
        if (bl > 1.5) {
          barbs.push([px, py, a + spread, bl]);
          barbs.push([px, py, a - spread, bl * (0.85 + R() * 0.15)]);
        }
      }
    }
    ctx.stroke();
    if (depth === 1) {
      ctx.lineWidth = width * 0.6;
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath();
      for (const [bx, by, ba, bl] of barbs) {
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl);
      }
      ctx.stroke();
    } else {
      for (const [bx, by, ba, bl] of barbs) fern(bx, by, ba, bl, depth - 1, width * 0.6);
    }
  };
  for (const p of panes) {
    const pw = p.x1 - p.x0;
    const ph = p.y1 - p.y0;
    const reach = Math.min(pw, ph) * 0.4;
    const edges: [number, number, number, number, number][] = [
      /* x, y, dx, dy, inward angle */
      [p.x0, p.y0, pw, 0, Math.PI / 2],
      [p.x0, p.y1, pw, 0, -Math.PI / 2],
      [p.x0, p.y0, 0, ph, 0],
      [p.x1, p.y0, 0, ph, Math.PI],
    ];
    for (const [ex, ey, dx, dy, inward] of edges) {
      const length = Math.hypot(dx, dy);
      const count = Math.round(length / 34);
      for (let i = 0; i < count; i++) {
        const t = R();
        const len = reach * (0.18 + Math.pow(R(), 1.6) * 0.6);
        fern(ex + dx * t, ey + dy * t, inward + (R() - 0.5) * 1.4, len, 2, 0.8 + R() * 0.5);
      }
    }
    /* Corners grow furthest, where two edges' cold meets. */
    for (const [cx, cy, ang] of [
      [p.x0, p.y0, Math.PI / 4],
      [p.x1, p.y0, (Math.PI * 3) / 4],
      [p.x0, p.y1, -Math.PI / 4],
      [p.x1, p.y1, (-Math.PI * 3) / 4],
    ] as const) {
      for (let i = 0; i < 2; i++) {
        fern(cx, cy, ang + (R() - 0.5) * 0.8, reach * (0.75 + R() * 0.45), 2, 1.2);
      }
    }
  }
  ctx.restore();

  return { frost: out, regrow, panes };
}

/* The brush: clear in the middle, soft at the rim, the rim a little
   uneven so a wipe does not have a compass-drawn edge. */
function makeBrush(r: number) {
  const size = Math.ceil(r * 2 + 4);
  const c = canvas(size, size);
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, r);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.55, "rgba(0,0,0,0.95)");
  g.addColorStop(0.82, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export default function FrostWindow({
  embedded = false,
  still = false,
}: {
  embedded?: boolean;
  /** A still for the wall: one wipe already made, nothing moving. */
  still?: boolean;
}) {
  const glassRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLCanvasElement>(null);
  const frostRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const glass = glassRef.current;
    const sceneEl = sceneRef.current;
    const frostEl = frostRef.current;
    if (!glass || !sceneEl || !frostEl) return;
    const sctx = sceneEl.getContext("2d")!;
    const fctx = frostEl.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let img: HTMLImageElement | null = null;
    let sharp: HTMLCanvasElement | null = null;
    let frost: HTMLCanvasElement | null = null;
    let regrow: HTMLCanvasElement | null = null;
    let wipe: HTMLCanvasElement | null = null;
    let wctx: CanvasRenderingContext2D | null = null;
    let panes: Pane[] = [];
    let brush: HTMLCanvasElement | null = null;
    let brushR = 0;
    let flakes: Flake[] = [];
    const drips: Drip[] = [];
    const strokes = new Map<number, { x: number; y: number; r: number; travel: number; next: number }>();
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
      if (nw === w && nh === h && ndpr === dpr && frost) return;
      const old = wipe;
      w = nw;
      h = nh;
      dpr = ndpr;
      for (const c of [sceneEl, frostEl]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      /* The scene drawn to cover the glass, the way a photo fills a
         frame: cropped, never stretched. */
      sharp = canvas(w * dpr, h * dpr);
      const sc = sharp.getContext("2d")!;
      const s = Math.max(sharp.width / img.width, sharp.height / img.height);
      const iw = img.width * s;
      const ih = img.height * s;
      sc.drawImage(img, (sharp.width - iw) / 2, sharp.height - ih, iw, ih);
      const built = buildFrost(sharp, w, h, dpr);
      frost = built.frost;
      regrow = built.regrow;
      panes = built.panes;
      wipe = canvas(w * dpr, h * dpr);
      wctx = wipe.getContext("2d")!;
      if (old) wctx.drawImage(old, 0, 0, wipe.width, wipe.height);
      /* A fingertip, about: wide enough to clear something in one pass
         on a phone, narrow enough that the window takes a few. */
      brushR = Math.max(16, Math.min(w, h) * 0.075) * dpr;
      brush = makeBrush(brushR);
      const count = Math.round(Math.min(170, Math.max(40, (w * h) / 2200)));
      flakes = Array.from({ length: count }, () => {
        const r = 0.5 + Math.pow(R(), 2.2) * 2.2;
        return { x: R() * w, y: R() * h, r, v: 10 + r * 16 + R() * 8, phase: R() * Math.PI * 2 };
      });
      if (still) stillWipe();
      dirty = true;
      draw(performance.now(), 0);
    };

    const stamp = (x0: number, y0: number, x1: number, y1: number, r: number) => {
      if (!wctx || !brush) return;
      const k = r / brushR;
      const size = brush.width * k;
      const d = Math.hypot(x1 - x0, y1 - y0);
      const step = Math.max(1, r * 0.22);
      const n = Math.max(1, Math.ceil(d / step));
      wctx.globalCompositeOperation = "source-over";
      wctx.globalAlpha = 1;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = (x0 + (x1 - x0) * t) * dpr;
        const y = (y0 + (y1 - y0) * t) * dpr;
        wctx.drawImage(brush, x - size / 2, y - size / 2, size, size);
      }
      wiped = true;
      dirty = true;
    };

    /* The wall's still: one curved wipe across the cabin. */
    const stillWipe = () => {
      if (!wctx) return;
      wctx.clearRect(0, 0, wipe!.width, wipe!.height);
      const r = brushR / dpr;
      let px = w * 0.14;
      let py = h * 0.64;
      for (let i = 1; i <= 40; i++) {
        const t = i / 40;
        const x = w * (0.14 + t * 0.72);
        const y = h * (0.64 + Math.sin(t * Math.PI) * -0.07 + t * 0.03);
        stamp(px, py, x, y, r);
        px = x;
        py = y;
      }
    };

    const spawnDrip = (x: number, y: number, r: number) => {
      if (calm || drips.length > 14) return;
      const dy = y + r * (0.75 + R() * 0.15);
      if (!paneAt(panes, x, dy)) return;
      drips.push({
        x: x + (R() - 0.5) * r,
        y: dy,
        r: 1.5 + R() * 1.2,
        run: 0,
        max: 40 + R() * Math.min(180, h * 0.35),
        v: 0,
        phase: R() * 10,
        stopped: 0,
      });
    };

    const draw = (now: number, dt: number) => {
      if (!sharp || !frost || !wipe) return;

      /* The cold coming back. Destination-out with the regrow texture:
         where it is strong (the frame, then patches) the glass fogs
         first. */
      if (wiped && wctx && regrow && !still) {
        const idle = now - lastWipe;
        if (idle > RESET) {
          wctx.clearRect(0, 0, wipe.width, wipe.height);
          wiped = false;
          dirty = true;
        } else if (now - lastGrow > 90) {
          lastGrow = now;
          const ramp = Math.max(0, Math.min(1, (idle - REST) / RAMP)) * (1 + Math.max(0, idle - 9000) / 3000);
          if (ramp > 0) {
            wctx.globalCompositeOperation = "destination-out";
            wctx.globalAlpha = Math.min(0.5, 0.045 * ramp);
            wctx.imageSmoothingEnabled = true;
            wctx.drawImage(regrow, 0, 0, wipe.width, wipe.height);
            wctx.globalAlpha = 1;
            wctx.globalCompositeOperation = "source-over";
            dirty = true;
          }
        }
      }

      /* Water running down out of a wipe. */
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        if (!d.stopped) {
          const pull = 0.5 + 0.5 * Math.sin(now / 260 + d.phase) * Math.sin(now / 610 + d.phase * 2);
          /* Water on glass goes in fits: it hangs, gathers, slips. */
          const target = 46 * Math.max(0, pull - 0.15);
          d.v += (target - d.v) * Math.min(1, dt * 5);
          const dy = d.v * dt;
          const nx = d.x + Math.sin(d.y / 9 + d.phase) * 0.04;
          const ny = d.y + dy;
          if (wctx && dy > 0) {
            wctx.globalCompositeOperation = "source-over";
            wctx.globalAlpha = 0.85;
            wctx.strokeStyle = "#000";
            wctx.lineCap = "round";
            wctx.lineWidth = d.r * 1.1 * dpr;
            wctx.beginPath();
            wctx.moveTo(d.x * dpr, d.y * dpr);
            wctx.lineTo(nx * dpr, ny * dpr);
            wctx.stroke();
            wctx.globalAlpha = 1;
          }
          d.run += ny - d.y;
          d.x = nx;
          d.y = ny;
          const p = paneAt(panes, d.x, d.y + d.r * 2);
          if (d.run >= d.max || !p) d.stopped = now;
          dirty = true;
        } else if (now - d.stopped > 5000) {
          drips.splice(i, 1);
          dirty = true;
        } else {
          dirty = true;
        }
      }

      /* A keyboard wipe: one sweep across the middle. */
      if (auto) {
        const t = Math.min(1, (now - auto.t0) / 900);
        const ease = (u: number) => 1 - Math.pow(1 - u, 2);
        const at = (u: number) => [w * (0.12 + ease(u) * 0.76), h * (0.56 - Math.sin(ease(u) * Math.PI) * 0.08)] as const;
        const [ax, ay] = at(auto.from);
        const [bx, by] = at(t);
        stamp(ax, ay, bx, by, brushR / dpr);
        lastWipe = now;
        auto.from = t;
        if (t >= 1) auto = null;
      }

      const snowing = !calm && !still && wiped;
      if (!dirty && !snowing) return;
      dirty = false;

      /* Outside. Only worth drawing while some of it can be seen. */
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.drawImage(sharp, 0, 0);
      if (wiped || still) {
        sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sctx.fillStyle = "rgba(255,255,255,0.88)";
        for (const f of flakes) {
          if (snowing) {
            f.y += f.v * dt;
            f.x += Math.sin(now / 1300 + f.phase) * f.r * 6 * dt;
            if (f.y > h + 4) {
              f.y = -4;
              f.x = R() * w;
            }
          }
          sctx.beginPath();
          sctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          sctx.fill();
        }
      }

      /* The frost, through the clearness. */
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.globalCompositeOperation = "source-over";
      fctx.clearRect(0, 0, frostEl.width, frostEl.height);
      fctx.drawImage(frost, 0, 0);
      if (wiped || still) {
        fctx.globalCompositeOperation = "destination-out";
        fctx.drawImage(wipe, 0, 0);
        fctx.globalCompositeOperation = "source-over";
      }

      /* The drops themselves: a lens of water, dark at its lower rim,
         a point of light at the top. */
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const d of drips) {
        const fade = d.stopped ? Math.max(0, 1 - (now - d.stopped) / 5000) : 1;
        if (fade <= 0) continue;
        fctx.globalAlpha = fade;
        const g = fctx.createRadialGradient(d.x - d.r * 0.3, d.y - d.r * 0.4, d.r * 0.1, d.x, d.y, d.r * 1.3);
        g.addColorStop(0, "rgba(255,255,255,0.75)");
        g.addColorStop(0.45, "rgba(200,215,235,0.18)");
        g.addColorStop(1, "rgba(20,32,58,0.42)");
        fctx.fillStyle = g;
        fctx.beginPath();
        fctx.ellipse(d.x, d.y, d.r, d.r * 1.2, 0, 0, Math.PI * 2);
        fctx.fill();
      }
      fctx.globalAlpha = 1;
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
      strokes.set(e.pointerId, { ...p, r, travel: 0, next: 70 + R() * 90 });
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
        const d = Math.hypot(p.x - s.x, p.y - s.y);
        stamp(s.x, s.y, p.x, p.y, r);
        s.travel += d;
        if (s.travel > s.next) {
          s.travel = 0;
          s.next = 90 + R() * 140;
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
      if (calm) {
        auto = { t0: performance.now() - 900, from: 0 };
      } else {
        auto = { t0: performance.now(), from: 0 };
      }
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
      build();
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sceneSvg)}`;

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
      glass.removeEventListener("pointerdown", onDown);
      glass.removeEventListener("pointermove", onMove);
      glass.removeEventListener("pointerup", onUp);
      glass.removeEventListener("pointercancel", onUp);
      glass.removeEventListener("pointerleave", onLeave);
      glass.removeEventListener("keydown", onKey);
    };
  }, [still]);

  return (
    <div
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
    >
      {!embedded && !still && <BackLink className={styles.back} />}
      <div className={styles.window}>
        <div
          ref={glassRef}
          className={styles.glass}
          {...(still
            ? { role: "img", "aria-label": "A frosted window with one wipe across it, a snowy valley behind" }
            : {
                role: "button",
                tabIndex: 0,
                "aria-label": "A frosted window. Drag across the glass to wipe it clear; Enter wipes a stroke for you.",
              })}
        >
          <canvas ref={sceneRef} className={styles.canvas} aria-hidden="true" />
          <canvas ref={frostRef} className={styles.canvas} aria-hidden="true" />
          <div className={styles.mullV} aria-hidden="true" />
          <div className={styles.mullH} aria-hidden="true" />
          {!still && <div ref={ringRef} className={styles.ring} aria-hidden="true" />}
        </div>
        {!still && (
          <p className={`${styles.rail} bit`} data-gone={touched ? "" : undefined} aria-hidden="true">
            Wipe the glass
          </p>
        )}
      </div>
    </div>
  );
}
