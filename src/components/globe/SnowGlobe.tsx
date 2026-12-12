"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import s from "./globe.module.css";

/* ══ Snow globe ═══════════════════════════════════════════
   Karima's two fawns, nose to nose, under glass. Grab the globe and shake it
   (or shake the phone) and the water swirls the snow up; let go and
   it drifts back down and settles on the drift round the deer.

   ── THE WATER, NOT THE FLAKES, IS PUSHED ─────────────────
   Shaking moves the glass, and the water lags behind it. So the
   globe's acceleration goes into one current for the whole globe:
   a drift (u) and a spin (w) round the middle, both easing back to
   still over a couple of seconds. Each flake is pulled towards the
   current where it is and sinks slowly, as snow in water does.

   ── SETTLING ─────────────────────────────────────────────
   A flake that reaches the drift stops and stays there, piling a
   little white on the snowbank, until the water moves hard enough
   to lift it again.

   Everything is in the drawing's own units: a 400 × 480 box with
   the glass a circle of radius R round (CX, CY). */

const CX = 200;
const CY = 200;
const R = 176;
const FLAKES = 650;

/* the top of the snowbank inside the glass, at x */
const ground = (x: number) => 301 + 0.0004 * (x - CX) * (x - CX);

/* The picture: Karima's fawns in their globe, 1254 px square. The
   snow is worked out in the units above and drawn onto the picture's
   glass, which sits at (GX, GY) and is a touch wider than tall. */
const IMG = 1254;
const GX = 623;
const GY = 560;
const SX = 470 / R;
const SY = 452 / R;
export const GLOBE_SRC = "/globe/fawns-globe.webp";

type Flake = {
  x: number; y: number; vx: number; vy: number;
  r: number; a: number; z: number; ph: number; settled: boolean;
};

function seed(): Flake[] {
  const out: Flake[] = [];
  for (let i = 0; i < FLAKES; i++) {
    /* start everywhere, as if just shaken */
    let x = 0, y = 0;
    do {
      x = CX + (Math.random() * 2 - 1) * R;
      y = CY + (Math.random() * 2 - 1) * R;
    } while (Math.hypot(x - CX, y - CY) > R - 6 || y > ground(x) - 2);
    const z = Math.random();
    out.push({
      x, y, vx: 0, vy: 0,
      r: 0.7 + z * 1.6,
      a: 0.55 + z * 0.45,
      z, ph: Math.random() * Math.PI * 2, settled: false,
    });
  }
  return out;
}

export default function SnowGlobe({ embedded = false }: { embedded?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const globe = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    setPhone(window.matchMedia("(pointer: coarse)").matches);
    const cv = canvas.current!;
    const g = globe.current!;
    const ctx = cv.getContext("2d")!;
    const flakes = seed();

    /* the water's current: drift and spin. It starts stirred. */
    let ux = 0, uy = -20, w = 1.4;
    /* the globe's offset from rest while dragged, in px */
    let gx = 0, gy = 0, tx = 0, ty = 0;
    let pvx = 0, pvy = 0;
    let dragging = false;
    let grabX = 0, grabY = 0;
    let scale = 1;

    const size = () => {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(rect.width * dpr);
      cv.height = Math.round(rect.height * dpr);
      /* px per snow unit, for turning a shake into a push */
      scale = (rect.width / IMG) * SX;
      ctx.setTransform(dpr * rect.width / IMG, 0, 0, dpr * rect.width / IMG, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    /* a push on the water, in drawing units per second² */
    const stir = (ax: number, ay: number, dt: number) => {
      ux -= ax * dt * 1.6;
      uy -= ay * dt * 1.6;
      /* a sideways shake turns into a spin more than a drift */
      w += (ax * 0.006 - ay * 0.003) * dt + Math.sign(w || 1) * Math.hypot(ax, ay) * 0.0025 * dt;
      const sp = Math.hypot(ux, uy);
      if (sp > 170) { ux *= 170 / sp; uy *= 170 / sp; }
      w = Math.max(-5, Math.min(5, w));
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
      const d = Math.hypot(tx, ty);
      if (d > lim) { const k = (lim + (d - lim) * 0.25) / d; tx *= k; ty *= k; }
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
      const m = Math.hypot(a.x, a.y ?? 0);
      if (m < 2.5) return;
      /* screen y runs down, the phone's y runs up */
      stir(a.x * 55, -(a.y ?? 0) * 55, 1 / 60);
    };
    const askMotion = () => {
      if (motionOn) return;
      motionOn = true;
      const DM = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> };
      if (DM && typeof DM.requestPermission === "function") {
        DM.requestPermission().then((r) => { if (r === "granted") window.addEventListener("devicemotion", onMotion); }).catch(() => {});
      } else if ("DeviceMotionEvent" in window) {
        window.addEventListener("devicemotion", onMotion);
      }
    };
    if (!(window.DeviceMotionEvent as unknown as { requestPermission?: unknown })?.requestPermission && "DeviceMotionEvent" in window) {
      motionOn = true;
      window.addEventListener("devicemotion", onMotion);
    }

    let raf = 0;
    let last = performance.now();
    let t = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      t += dt;

      /* the globe chases the pointer on a spring, and back to rest */
      const k = dragging ? 260 : 90, damp = dragging ? 26 : 9;
      const ax = (tx - gx) * k - pvx * damp;
      const ay = (ty - gy) * k - pvy * damp;
      pvx += ax * dt; pvy += ay * dt;
      gx += pvx * dt; gy += pvy * dt;
      g.style.transform = `translate(${gx}px, ${gy}px) rotate(${gx * 0.06}deg)`;
      if (Math.abs(ax) + Math.abs(ay) > 30) stir(ax / scale, ay / scale, dt);

      /* the current eases back to still */
      const fade = Math.exp(-dt * 0.75);
      ux *= fade; uy *= fade; w *= Math.exp(-dt * 0.6);
      const strength = Math.hypot(ux, uy) + Math.abs(w) * 60;

      ctx.clearRect(0, 0, IMG, IMG);
      ctx.fillStyle = "#fff";

      for (const f of flakes) {
        if (f.settled) {
          /* a strong enough swirl lifts settled snow back up */
          if (strength > 50 && Math.random() < strength * 0.006) {
            f.settled = false;
            f.vx = ux * 0.5 + (Math.random() - 0.5) * strength * 1.2;
            f.vy = -40 - Math.random() * strength * 1.4;
          }
        } else {
          const dx = f.x - CX, dy = f.y - CY;
          /* the current here: drift plus spin round the middle,
             with a little wander so it never looks like a machine */
          const tur = 6 + strength * 0.9;
          const cx = ux - w * dy + Math.sin(t * 2.3 + f.ph + f.y * 0.03) * tur;
          const cy = uy + w * dx + Math.cos(t * 1.9 + f.ph * 1.7 + f.x * 0.03) * tur * 0.8;
          /* big flakes sink faster */
          const sink = 14 + f.r * 9;
          const pull = 2.6;
          f.vx += (cx - f.vx) * pull * dt;
          f.vy += (cy + sink - f.vy) * pull * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;

          /* keep inside the glass */
          const ddx = f.x - CX, ddy = f.y - CY;
          const dist = Math.hypot(ddx, ddy);
          const lim = R - 3 - f.r;
          if (dist > lim) {
            const nx = ddx / dist, ny = ddy / dist;
            f.x = CX + nx * lim; f.y = CY + ny * lim;
            const vn = f.vx * nx + f.vy * ny;
            if (vn > 0) { f.vx -= vn * nx * 1.3; f.vy -= vn * ny * 1.3; }
          }
          /* land on the snowbank */
          const gy0 = ground(f.x) - f.r * 0.6 + f.z * 6;
          if (f.y > gy0) {
            if (strength < 90) { f.y = gy0; f.settled = true; }
            else { f.y = gy0; f.vy = -Math.abs(f.vy) * 0.4; }
          }
        }
        if (f.settled) continue;
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(GX + (f.x - CX) * SX, GY + (f.y - CY) * SY, f.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    /* shake on a key too */
    const key = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); stir(-1800, 900, 0.2); w += 1.6; }
    };
    g.addEventListener("keydown", key);

    return () => {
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

  return (
    <Shell embedded={embedded} className={embedded ? `${s.stage} ${s.embedded}` : s.stage}>
      {!embedded && <BackLink className={s.back} />}
      <div ref={wrap} className={s.wrap}>
        <div className={s.shadow} aria-hidden="true" />
        <div
          ref={globe}
          className={s.globe}
          role="button"
          tabIndex={0}
          aria-label="Snow globe with a deer inside. Drag it, or press space, to shake it."
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.layer} src={GLOBE_SRC} alt="" draggable={false} />
          <canvas ref={canvas} className={s.layer} />
        </div>
      </div>
      <p className={`${s.hint} bit`}>{phone ? "Shake your phone, or drag the globe" : "Grab the globe and shake it"}</p>
    </Shell>
  );
}

/* the page is a <main>; in the advent panel it is a plain box */
function Shell({ className, embedded, children }: { className: string; embedded: boolean; children: ReactNode }) {
  return embedded ? <div className={className}>{children}</div> : <main className={className}>{children}</main>;
}
