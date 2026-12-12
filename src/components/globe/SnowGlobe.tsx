"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useDialKit } from "dialkit";
import BackLink from "@/components/shell/BackLink";
import s from "./globe.module.css";

/* ══ Snow globe ═══════════════════════════════════════════
   Karima's two fawns, nose to nose, under glass on a black base.
   Grab the globe and shake it (or shake the phone) and the snow
   lifts off the drift, swirls, and drifts back down to settle.

   ── LAYERS ───────────────────────────────────────────────
   Four pictures, all 1254 px square and lined up: a grey tint for
   the water (faint, so the globe reads as clear), the snowbank, the
   fawns (placed by the dials), and the glass and its base in front.
   The snow is a canvas between the fawns and the glass.

   ── THE WATER, NOT THE FLAKES, IS PUSHED ─────────────────
   Shaking moves the glass and the water lags behind it. So the
   globe's acceleration goes into one current for the whole globe,
   a drift and a spin round the middle, plus a churn that tosses
   flakes about on their own; all three ease back to still over a
   few seconds. Each flake is pulled towards the current where it
   is and sinks slowly, as snow in water does, big flakes first.

   ── SETTLING ─────────────────────────────────────────────
   A flake that reaches the drift stays there, part of the white,
   until the water moves hard enough to lift it again. A hard
   shake lifts nearly all of it at once.

   The snow is worked out in its own units, a circle of radius R
   round (CX, CY), and drawn onto the picture's glass, a circle
   round (GX, GY) cut flat where it meets the base. */

const CX = 200;
const CY = 200;
const R = 176;

const IMG = 1254;
const GX = 620;
const GY = 603;
const K = 480 / R;

/* the top of the snowbank inside the glass, in snow units */
const ground = (x: number) => 279 + 0.00033 * (x - CX) * (x - CX);

/* where the fawns' hooves meet the snow, in picture px */
const FAWN_FOOT = 842;
/* the fawns picture's own shape */
const FAWN_ASPECT = 656 / 880;

export const GLOBE_WATER = "/globe/water.webp";
export const GLOBE_BANK = "/globe/bank.webp";
export const GLOBE_FAWNS = "/globe/fawns.webp";
export const GLOBE_GLASS = "/globe/glass.webp";
/* the inside of the glass, a little in from the wall: the snow is
   kept to it and clipped to it */
const GLOBE_INSIDE = "/globe/interior.png";

export const LOOK = {
  fawnSize: 0.34,
  fawnX: -1,
  fawnY: 0,
  fawnSat: 0.7,
  amount: 3450,
  flake: 1.45,
  fall: 0.55,
  swirl: 1.8,
  calm: 1.05,
  blur: 1,
  wander: 1,
  water: 0.71,
  tint: 0.2,
  background: "#2e2a27",
};

type Look = typeof LOOK;

type Flake = {
  x: number; y: number; vx: number; vy: number;
  r: number; a: number; z: number; ph: number; settled: boolean;
  /* its own wander: how fast it drifts about, and which way now */
  fq: number; wx: number; wy: number;
};

function make(n: number, settled: boolean): Flake[] {
  const out: Flake[] = [];
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    do {
      x = CX + (Math.random() * 2 - 1) * R;
      y = CY + (Math.random() * 2 - 1) * R;
    } while (Math.hypot(x - CX, y - CY) > R - 6 || y > ground(x) - 2);
    const z = Math.random();
    if (settled) y = ground(x) + z * 6;
    out.push({
      x, y, vx: 0, vy: 0,
      r: 0.45 + z * z * 1.5,
      a: 0.6 + z * 0.4,
      z, ph: Math.random() * Math.PI * 2, settled,
      fq: 0.5 + Math.random() * 1.5, wx: 0, wy: 0,
    });
  }
  return out;
}

/* the page background, lit a little in the middle */
export const backdrop = (c: string) =>
  `radial-gradient(110% 80% at 50% 38%, color-mix(in oklab, ${c}, white 14%) 0%, ${c} 60%, color-mix(in oklab, ${c}, black 30%) 100%)`;

export default function SnowGlobe({ embedded = false }: { embedded?: boolean }) {
  const d = useDialKit("Snow globe", {
    fawns: {
      /* their width, as a share of the globe's */
      size: [LOOK.fawnSize, 0.2, 0.6, 0.01],
      x: [LOOK.fawnX, -200, 200, 1],
      y: [LOOK.fawnY, -120, 120, 1],
      saturation: [LOOK.fawnSat, 0, 1.5, 0.01],
    },
    snow: {
      amount: [LOOK.amount, 200, 4000, 50],
      size: [LOOK.flake, 0.4, 2.5, 0.05],
      /* how fast it sinks */
      fall: [LOOK.fall, 0.3, 3, 0.05],
      /* how hard a shake stirs it */
      swirl: [LOOK.swirl, 0.2, 3, 0.05],
      /* how fast the water goes still again */
      calm: [LOOK.calm, 0.3, 3, 0.05],
      /* how soft the flakes are; the far ones go softer */
      blur: [LOOK.blur, 0, 1, 0.01],
      /* how much each flake drifts about on its own */
      wander: [LOOK.wander, 0, 3, 0.05],
    },
    scene: {
      /* the water's brightness, and how much grey is in it */
      water: [LOOK.water, 0.5, 1.5, 0.01],
      tint: [LOOK.tint, 0, 1, 0.01],
      background: { type: "color", default: LOOK.background },
    },
  });

  const look: Look = {
    fawnSize: d.fawns.size, fawnX: d.fawns.x, fawnY: d.fawns.y, fawnSat: d.fawns.saturation,
    amount: d.snow.amount, flake: d.snow.size, fall: d.snow.fall, swirl: d.snow.swirl, calm: d.snow.calm,
    blur: d.snow.blur, wander: d.snow.wander,
    water: d.scene.water, tint: d.scene.tint, background: d.scene.background,
  };
  const lookRef = useRef(look);
  useEffect(() => { lookRef.current = look; });

  const globe = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const g = globe.current!;
    const ctx = cv.getContext("2d")!;
    /* it opens with the snow lying on the bottom */
    let flakes = make(lookRef.current.amount, true);

    /* the water: drift (u), spin (w) and churn. Still at first. */
    let ux = 0, uy = 0, w = 0, churn = 0;

    /* the glass's real inside, as a picture to clip to and a coarse
       grid to keep the flakes in */
    const GRID = 157;
    let inside: Uint8Array | null = null;
    const mask = new Image();
    mask.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = GRID;
      const x = c.getContext("2d")!;
      x.drawImage(mask, 0, 0, GRID, GRID);
      const data = x.getImageData(0, 0, GRID, GRID).data;
      inside = new Uint8Array(GRID * GRID);
      for (let i = 0; i < GRID * GRID; i++) inside[i] = data[i * 4 + 3] > 128 ? 1 : 0;
    };
    mask.src = GLOBE_INSIDE;
    const isIn = (sx: number, sy: number, pad: number) => {
      if (!inside) return Math.hypot(sx - CX, sy - CY) < R - 3 - pad;
      const ix = Math.floor(((GX + (sx - CX) * K) / IMG) * GRID);
      const iy = Math.floor(((GY + (sy - CY) * K) / IMG) * GRID);
      if (ix < 0 || iy < 0 || ix >= GRID || iy >= GRID) return false;
      return inside[iy * GRID + ix] === 1;
    };
    /* the globe's offset from rest while dragged, in px */
    let gx = 0, gy = 0, tx = 0, ty = 0, pvx = 0, pvy = 0;
    let dragging = false, grabX = 0, grabY = 0;
    let pxPerUnit = 1;

    /* a flake is a soft white dot, drawn from a few ready-made
       sprites, from sharp to blurred */
    const SPR = 64;
    const sprites = [0, 1, 2, 3, 4].map((i) => {
      const c = document.createElement("canvas");
      c.width = c.height = SPR;
      const x = c.getContext("2d")!;
      const core = 0.62 - i * 0.14;
      const gr = x.createRadialGradient(SPR / 2, SPR / 2, 0, SPR / 2, SPR / 2, SPR / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(Math.max(0.02, core), "rgba(255,255,255,1)");
      gr.addColorStop(Math.min(1, core + 0.08 + i * 0.12), "rgba(255,255,255,0.35)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr;
      x.fillRect(0, 0, SPR, SPR);
      return c;
    });

    const size = () => {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);
      pxPerUnit = (rect.width / IMG) * K;
      ctx.setTransform((dpr * rect.width) / IMG, 0, 0, (dpr * rect.width) / IMG, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    /* a push on the water, in snow units per second² */
    const stir = (ax: number, ay: number, dt: number) => {
      const k = lookRef.current.swirl;
      const m = Math.hypot(ax, ay);
      ux -= ax * dt * 0.9 * k;
      uy -= ay * dt * 0.9 * k;
      w += ((ax * 0.004 - ay * 0.002) * dt + Math.sign(w || 1) * m * 0.0018 * dt) * k;
      churn += m * dt * 0.5 * k;
      const sp = Math.hypot(ux, uy);
      if (sp > 140) { ux *= 140 / sp; uy *= 140 / sp; }
      w = Math.max(-4, Math.min(4, w));
      churn = Math.min(220, churn);
    };

    /* ── pointer: grab the globe and shake it ── */
    const down = (e: PointerEvent) => {
      dragging = true;
      grabX = e.clientX - gx;
      grabY = e.clientY - gy;
      g.setPointerCapture(e.pointerId);
      askMotion();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      tx = e.clientX - grabX;
      ty = e.clientY - grabY;
      /* it is heavy: it follows, but less the further it goes */
      const lim = 110;
      const dd = Math.hypot(tx, ty);
      if (dd > lim) { const k = (lim + (dd - lim) * 0.25) / dd; tx *= k; ty *= k; }
    };
    const up = () => { dragging = false; tx = 0; ty = 0; };
    g.addEventListener("pointerdown", down);
    g.addEventListener("pointermove", move);
    g.addEventListener("pointerup", up);
    g.addEventListener("pointercancel", up);

    /* ── phone: shake it ── */
    let motionOn = false;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      if (!a || a.x == null || a.y == null) return;
      if (Math.hypot(a.x, a.y) < 2.5) return;
      /* screen y runs down, the phone's y runs up */
      stir(a.x * 45, -a.y * 45, 1 / 60);
    };
    type DM = { requestPermission?: () => Promise<string> };
    const askMotion = () => {
      if (motionOn) return;
      motionOn = true;
      const dm = window.DeviceMotionEvent as unknown as DM | undefined;
      if (dm && typeof dm.requestPermission === "function") {
        dm.requestPermission().then((r) => { if (r === "granted") window.addEventListener("devicemotion", onMotion); }).catch(() => {});
      } else if ("DeviceMotionEvent" in window) {
        window.addEventListener("devicemotion", onMotion);
      }
    };
    if ("DeviceMotionEvent" in window && !(window.DeviceMotionEvent as unknown as DM).requestPermission) {
      motionOn = true;
      window.addEventListener("devicemotion", onMotion);
    }

    /* shake on a key too */
    const key = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); stir(-1600, 700, 0.25); }
    };
    g.addEventListener("keydown", key);

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;
      const L = lookRef.current;

      /* the amount dial: add or take away flakes, new ones on the drift */
      const want = Math.round(L.amount);
      if (flakes.length < want) flakes = flakes.concat(make(want - flakes.length, true));
      else if (flakes.length > want) flakes.length = want;

      /* the globe chases the pointer on a spring, and back to rest */
      const k = dragging ? 260 : 90, damp = dragging ? 26 : 9;
      const ax = (tx - gx) * k - pvx * damp;
      const ay = (ty - gy) * k - pvy * damp;
      pvx += ax * dt; pvy += ay * dt;
      gx += pvx * dt; gy += pvy * dt;
      g.style.transform = `translate(${gx}px, ${gy}px) rotate(${gx * 0.05}deg)`;
      if (Math.abs(ax) + Math.abs(ay) > 30) stir(ax / pxPerUnit, ay / pxPerUnit, dt);

      /* the water goes still again */
      const c = L.calm;
      ux *= Math.exp(-dt * 0.55 * c);
      uy *= Math.exp(-dt * 0.55 * c);
      w *= Math.exp(-dt * 0.45 * c);
      churn *= Math.exp(-dt * 0.4 * c);
      const strength = Math.hypot(ux, uy) + Math.abs(w) * 50 + churn * 0.6;

      ctx.clearRect(0, 0, IMG, IMG);
      const sz = 2.6 * L.flake;
      const wan = L.wander;

      for (const f of flakes) {
        if (f.settled) {
          /* the harder the water moves, the more of the drift it lifts */
          if (strength > 25 && Math.random() < (strength - 25) * 0.004) {
            /* it comes up off the floor where it lay */
            f.settled = false;
            f.vx = ux * 0.3 + (Math.random() - 0.5) * strength * 0.6;
            f.vy = -40 - Math.random() * strength * 2;
          }
          continue;
        }
        const dx = f.x - CX, dy = f.y - CY;
        /* the current here: drift, spin round the middle, and churn,
           which wanders differently for every flake */
        /* and its own wander, a random walk that keeps turning, so no
           two flakes fall the same way */
        f.wx += (Math.random() - 0.5) * 60 * f.fq * dt * wan - f.wx * 0.8 * dt;
        f.wy += (Math.random() - 0.5) * 40 * f.fq * dt * wan - f.wy * 0.8 * dt;
        const cx = ux - w * dy + Math.sin(t * f.fq * 1.7 + f.ph + f.y * 0.04) * (2 * wan + churn) + f.wx * 6 * wan;
        const cy = uy + w * dx + Math.cos(t * f.fq * 1.3 + f.ph * 1.7 + f.x * 0.04) * (1.5 * wan + churn * 0.8) + f.wy * 4 * wan;
        /* big flakes sink faster; the water's drag holds them all back */
        const sink = (7 + f.r * 9) * L.fall;
        const pull = 2.2;
        f.vx += (cx - f.vx) * pull * dt;
        f.vy += (cy + sink - f.vy) * pull * dt;
        const px = f.x, py = f.y;
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        /* keep inside the glass: a flake that would go through the
           wall stays where it was and comes off it inwards */
        if (!isIn(f.x, f.y, f.r)) {
          f.x = px; f.y = py;
          const ddx = f.x - CX, ddy = f.y - CY;
          const dist = Math.hypot(ddx, ddy) || 1;
          const nx = ddx / dist, ny = ddy / dist;
          const vn = f.vx * nx + f.vy * ny;
          if (vn > 0) { f.vx -= vn * nx * 1.5; f.vy -= vn * ny * 1.5; }
          if (!isIn(f.x, f.y, f.r)) { f.x -= nx * 2; f.y -= ny * 2; }
        }
        /* land on the snowbank, a little in front or behind */
        const top = ground(f.x) + f.z * 6;
        if (f.y > top) {
          f.y = top;
          if (strength < 60) { f.settled = true; continue; }
          f.vy = -Math.abs(f.vy) * 0.5;
        }
        /* far flakes (small z) are softer; the blur dial sets how much */
        const soft = Math.min(4, Math.round(L.blur * (1 + (1 - f.z) * 3)));
        const rr = f.r * sz * (1 + soft * 0.25);
        ctx.globalAlpha = f.a * (1 - soft * 0.1);
        ctx.drawImage(sprites[soft], GX + (f.x - CX) * K - rr, GY + (f.y - CY) * K - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      /* nothing shows past the glass */
      if (mask.complete && mask.naturalWidth) {
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(mask, 0, 0, IMG, IMG);
        ctx.globalCompositeOperation = "source-over";
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    /* a soft stir as it opens, so the snow rises off the floor */
    const open = window.setTimeout(() => { churn = 90; uy = -30; w = 0.6; }, 500);

    return () => {
      window.clearTimeout(open);
      cancelAnimationFrame(raf);
      ro.disconnect();
      g.removeEventListener("pointerdown", down);
      g.removeEventListener("pointermove", move);
      g.removeEventListener("pointerup", up);
      g.removeEventListener("pointercancel", up);
      g.removeEventListener("keydown", key);
      window.removeEventListener("devicemotion", onMotion);
    };
  }, []);

  const fw = look.fawnSize * IMG;
  const fh = fw * FAWN_ASPECT;
  const pct = (v: number) => `${(v / IMG) * 100}%`;

  return (
    <Shell
      embedded={embedded}
      className={embedded ? `${s.stage} ${s.embedded}` : s.stage}
      style={{ background: backdrop(look.background) }}
    >
      {!embedded && <BackLink className={s.back} />}
      <div className={s.wrap}>
        <div className={s.shadow} aria-hidden="true" />
        <div
          ref={globe}
          className={s.globe}
          role="button"
          tabIndex={0}
          aria-label="Snow globe with two fawns inside. Drag it, or press space, to shake it."
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.layer} src={GLOBE_WATER} alt="" draggable={false} style={{ filter: `brightness(${look.water})`, opacity: look.tint }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.layer} src={GLOBE_BANK} alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={s.fawns}
            src={GLOBE_FAWNS}
            alt=""
            draggable={false}
            style={{
              width: pct(fw),
              left: pct(GX - fw / 2 + look.fawnX),
              top: pct(FAWN_FOOT - fh + look.fawnY),
              filter: `saturate(${look.fawnSat})`,
            }}
          />
          <canvas ref={canvas} className={s.layer} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.layer} src={GLOBE_GLASS} alt="" draggable={false} />
        </div>
      </div>
    </Shell>
  );
}

/* the page is a <main>; in the advent panel it is a plain box */
function Shell({ className, embedded, style, children }: { className: string; embedded: boolean; style: CSSProperties; children: ReactNode }) {
  return embedded ? (
    <div className={className} style={style}>{children}</div>
  ) : (
    <main className={className} style={style}>{children}</main>
  );
}
