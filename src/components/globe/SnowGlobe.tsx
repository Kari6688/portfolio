"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import s from "./globe.module.css";

/* ══ Snow globe ═══════════════════════════════════════════
   A deer in a red scarf under glass. Grab the globe and shake it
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

const VB_W = 400;
const VB_H = 480;
const CX = 200;
const CY = 200;
const R = 176;
const FLAKES = 650;

/* the top of the snowbank inside the glass, at x */
const ground = (x: number) => 306 + 0.0018 * (x - CX) * (x - CX) - 4 * Math.sin((x - 120) / 40);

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
      scale = rect.width / VB_W;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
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

      ctx.clearRect(0, 0, VB_W, VB_H);
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
      ctx.clip();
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
        ctx.globalAlpha = f.a * 0.35;
        ctx.fillStyle = "#6c6a70";
        ctx.beginPath();
        ctx.arc(f.x + 0.4, f.y + 0.6, f.r + 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
          <svg className={s.layer} viewBox={`0 0 ${VB_W} ${VB_H}`} aria-hidden="true">
            <Scene p={embedded ? "sgd-" : "sg-"} />
          </svg>
          <canvas ref={canvas} className={s.layer} />
          <svg className={s.layer} viewBox={`0 0 ${VB_W} ${VB_H}`} aria-hidden="true">
            <Glass p={embedded ? "sgd-" : "sg-"} />
          </svg>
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

/* a small seeded random, so the trees grow the same every time */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

type Stroke = { d: string; w: number };

/* a birch: a straight white trunk, then thin wiry branches that
   split and curl upward, like the wire trees in the globes */
function birch(x: number, base: number, h: number, seed: number) {
  const r = rng(seed);
  const strokes: Stroke[] = [];
  const marks: { x: number; y: number; w: number }[] = [];
  const top = base - h;
  const split = base - h * (0.42 + r() * 0.1);
  strokes.push({ d: `M${x} ${base} L${x + (r() - 0.5) * 3} ${split}`, w: 4.2 });
  for (let y = base - 8; y > split + 4; y -= 7 + r() * 9) {
    marks.push({ x: x + (r() - 0.5) * 2, y, w: 1.5 + r() * 2.5 });
  }
  /* wires: each leaves the split and wanders up, bending out */
  const wires = 7 + Math.floor(r() * 4);
  for (let i = 0; i < wires; i++) {
    const spread = (i / (wires - 1) - 0.5) * 2;
    const ex = x + spread * (h * 0.32) + (r() - 0.5) * 14;
    const ey = top + r() * h * 0.18 + Math.abs(spread) * h * 0.12;
    const c1x = x + spread * 6 + (r() - 0.5) * 10;
    const c1y = split - (split - ey) * 0.35;
    const c2x = ex - spread * 10 + (r() - 0.5) * 22;
    const c2y = ey + (split - ey) * 0.25;
    strokes.push({ d: `M${x} ${split + 2} C${c1x} ${c1y} ${c2x} ${c2y} ${ex} ${ey}`, w: 1.6 + r() * 0.9 });
    /* a curl off some of them */
    if (r() < 0.6) {
      const t = 0.5 + r() * 0.3;
      const mx = x + (ex - x) * t + (r() - 0.5) * 6;
      const my = split + (ey - split) * t;
      const dir = spread >= 0 ? 1 : -1;
      strokes.push({ d: `M${mx} ${my} q${dir * (8 + r() * 10)} ${-6 - r() * 8} ${dir * (12 + r() * 12)} ${-18 - r() * 16}`, w: 1.1 });
    }
  }
  return { strokes, marks };
}

const TREES = [
  birch(128, 300, 172, 11),
  birch(176, 306, 196, 23),
  birch(236, 298, 206, 37),
  birch(284, 300, 170, 51),
];

/* the inside of the globe, and the base it sits in */
export function Scene({ p = "sg-" }: { p?: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${p}water`} cx="50%" cy="42%" r="60%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="0.75" stopColor="#9aa3b4" stopOpacity="0.14" />
          <stop offset="1" stopColor="#6f7686" stopOpacity="0.32" />
        </radialGradient>
        <linearGradient id={`${p}block`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1b1a19" />
          <stop offset="0.5" stopColor="#2a2826" />
          <stop offset="1" stopColor="#121110" />
        </linearGradient>
        <linearGradient id={`${p}bank`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#dfe3ea" />
        </linearGradient>
        <linearGradient id={`${p}fawn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b97a42" />
          <stop offset="1" stopColor="#8e5629" />
        </linearGradient>
        <clipPath id={`${p}in`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>

      {/* the black block it sits on: a front and a top */}
      <path d="M74 358 L326 358 L344 372 L56 372 Z" fill="#3a3734" />
      <path d="M56 372 L344 372 L344 452 L56 452 Z" fill={`url(#${p}block)`} />
      <path d="M56 372 L344 372" stroke="#55514c" strokeWidth="1.2" />

      <g clipPath={`url(#${p}in)`}>
        <rect x="0" y="0" width={VB_W} height={VB_H} fill={`url(#${p}water)`} />

        {/* the birches, back to front */}
        {TREES.map((t, i) => (
          <g key={i} strokeLinecap="round" fill="none">
            {t.strokes.map((s, j) => (
              <path key={`o${j}`} d={s.d} stroke="#8c8780" strokeWidth={s.w + 1.4} opacity="0.55" />
            ))}
            {t.strokes.map((s, j) => (
              <path key={`w${j}`} d={s.d} stroke="#fbfaf7" strokeWidth={s.w} />
            ))}
            {t.marks.map((m, j) => (
              <rect key={`m${j}`} x={m.x - 2} y={m.y} width={m.w + 1} height={m.w * 0.7} rx="0.6" fill="#2b2926" />
            ))}
          </g>
        ))}

        {/* the snowbank, with a few dark stones and a stream through it */}
        <path
          d={(() => {
            let p = "M0 480 L0 " + ground(0).toFixed(1);
            for (let x = 0; x <= 400; x += 8) p += ` L${x} ${(ground(x) + Math.sin(x * 0.21) * 1.6).toFixed(1)}`;
            return p + " L400 480 Z";
          })()}
          fill={`url(#${p}bank)`}
        />
        <path d="M232 322 Q246 336 240 352 Q236 368 250 384 L276 384 Q262 366 266 350 Q270 334 252 320 Z" fill="#3c4a4a" opacity="0.85" />
        {[[110, 322, 9], [150, 330, 7], [214, 320, 6], [292, 318, 8], [318, 330, 6], [180, 342, 5]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#3a3633" />
        ))}

        <Fawn x={222} y={316} p={p} />
        <Fawn x={168} y={326} p={p} grazing small />
      </g>
    </>
  );
}

/* a fawn, side on, in the painted-resin look of the globes: warm
   brown, a pale belly, a few white spots. `grazing` puts its head
   down in the snow. */
function Fawn({ x, y, p, grazing = false, small = false }: { x: number; y: number; p: string; grazing?: boolean; small?: boolean }) {
  const k = small ? 0.82 : 1;
  const dark = "#6b3f1f";
  const spot = "#f6ead8";
  return (
    <g transform={`translate(${x} ${y}) scale(${grazing ? -k : k} ${k})`}>
      <ellipse cx="0" cy="2" rx="30" ry="3.5" fill="#7d8494" opacity="0.3" />
      {/* far legs */}
      <path d="M-14 -24 L-16 0 M14 -24 L16 0" stroke={dark} strokeWidth="4" strokeLinecap="round" />
      {/* body */}
      <path d="M-24 -30 Q-26 -44 -8 -44 L14 -44 Q28 -44 26 -30 Q24 -20 10 -20 L-12 -20 Q-24 -20 -24 -30 Z" fill={`url(#${p}fawn)`} />
      <path d="M-14 -22 Q0 -18 14 -22" stroke="#e8cfa9" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8" />
      {/* tail */}
      <path d="M-24 -40 Q-31 -42 -30 -34" stroke="#8e5629" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* near legs */}
      <path d="M-18 -28 Q-22 -16 -19 0" stroke="#9c6131" strokeWidth="4.6" strokeLinecap="round" fill="none" />
      <path d="M18 -26 L19 0" stroke="#9c6131" strokeWidth="4.6" strokeLinecap="round" />
      <circle cx="-19" cy="0.5" r="2.2" fill="#2a1a10" />
      <circle cx="19" cy="0.5" r="2.2" fill="#2a1a10" />
      {/* spots */}
      {[[-14, -38], [-6, -40], [2, -38], [10, -40], [-10, -32], [4, -32], [16, -36]].map(([sx, sy], i) => (
        <circle key={i} cx={sx} cy={sy} r="1.3" fill={spot} />
      ))}
      {grazing ? (
        <g>
          <path d="M18 -40 Q30 -34 34 -10 L26 -8 Q22 -28 14 -32 Z" fill={`url(#${p}fawn)`} />
          <ellipse cx="32" cy="-6" rx="6" ry="8" fill="#a56a37" transform="rotate(-20 32 -6)" />
          <ellipse cx="34" cy="0" rx="3" ry="2.4" fill="#2a1a10" />
          <ellipse cx="25" cy="-12" rx="2.6" ry="7" fill="#a56a37" transform="rotate(-60 25 -12)" />
          <ellipse cx="29" cy="-14" rx="2.6" ry="7" fill="#9c6131" transform="rotate(-40 29 -14)" />
        </g>
      ) : (
        <g>
          <path d="M16 -40 Q24 -56 26 -70 L34 -68 Q32 -52 26 -34 Z" fill={`url(#${p}fawn)`} />
          <ellipse cx="33" cy="-72" rx="8" ry="6.5" fill="#a56a37" />
          <ellipse cx="41" cy="-69" rx="5" ry="3.6" fill="#a56a37" />
          <ellipse cx="45" cy="-69" rx="1.8" ry="1.6" fill="#2a1a10" />
          <circle cx="35" cy="-74" r="1.4" fill="#1d120b" />
          <ellipse cx="26" cy="-82" rx="2.8" ry="7.5" fill="#9c6131" transform="rotate(-24 26 -82)" />
          <ellipse cx="31" cy="-83" rx="2.8" ry="7.5" fill="#a56a37" transform="rotate(10 31 -83)" />
          <ellipse cx="31" cy="-83" rx="1.2" ry="5" fill="#e8b9a0" opacity="0.7" transform="rotate(10 31 -83)" />
        </g>
      )}
    </g>
  );
}

/* the glass itself, over everything */
export function Glass({ p = "sg-" }: { p?: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${p}rim`} cx="50%" cy="50%" r="50%">
          <stop offset="0.8" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.95" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.7" />
        </radialGradient>
        <linearGradient id={`${p}shine`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx={CX} cy={CY} r={R} fill={`url(#${p}rim)`} />
      <path
        d={`M${CX - 128} ${CY - 70} A ${R - 20} ${R - 20} 0 0 1 ${CX - 30} ${CY - 150} Q ${CX - 100} ${CY - 120} ${CX - 128} ${CY - 70} Z`}
        fill={`url(#${p}shine)`}
      />
      <ellipse cx={CX + 96} cy={CY - 96} rx="16" ry="9" fill="#fff" opacity="0.45" transform={`rotate(-40 ${CX + 96} ${CY - 96})`} />
      <path d={`M${CX + 150} ${CY + 40} A ${R - 8} ${R - 8} 0 0 1 ${CX + 70} ${CY + 150}`} stroke="#fff" strokeOpacity="0.4" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx={CX} cy={CY} r={R} fill="none" stroke="#8d8a86" strokeOpacity="0.35" strokeWidth="1.2" />
    </>
  );
}
