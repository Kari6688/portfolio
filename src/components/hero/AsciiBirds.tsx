"use client";

import { useEffect, useRef } from "react";
import styles from "./AsciiBirds.module.css";

/*
 * ASCII birds
 * -----------
 * 1. Each frame, birds are drawn as soft white shapes onto a small hidden canvas
 *    whose size is (columns x rows) of text, with 2x2 supersampling per character.
 * 2. Each character cell's brightness is read back and mapped to a character
 *    from RAMP (light -> dense), then written into a <pre>.
 * 3. A second, transparent canvas on top draws tap effects (ripples + flying characters).
 */

const RAMP = " .:-=+*#%@";
const SS = 2; // supersampling per character cell (2x2 samples)

type Bird = {
  x: number;
  baseY: number;
  y: number;
  size: number;
  speed: number; // px per second
  flapRate: number; // flaps per second
  phase: number;
  amp: number; // current wing amplitude (drops while gliding)
  seed: number;
  boost: number; // 0..1, kicks in when tapped
  glideUntil: number;
  nextGlide: number;
};

type Ripple = { x: number; y: number; t0: number; big: boolean };
type Mote = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t0: number;
  life: number;
  ch: string;
  spin: number;
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export default function AsciiBirds() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const pre = preRef.current;
    const fx = fxRef.current;
    if (!wrap || !pre || !fx) return;

    const section = (wrap.closest("section") as HTMLElement) ?? wrap;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const field = document.createElement("canvas");
    const fctx = field.getContext("2d", { willReadFrequently: true });
    const fxctx = fx.getContext("2d");
    if (!fctx || !fxctx) return;

    let W = 0;
    let H = 0;
    let cols = 0;
    let rows = 0;
    let cellW = 0;
    let cellH = 0;
    let top = 0;
    let fontFamily = "monospace";

    let birds: Bird[] = [];
    let ripples: Ripple[] = [];
    let motes: Mote[] = [];
    let t = 0;
    let last = performance.now();
    let frame = 0;
    let raf = 0;
    let running = false;
    let hovering = false;

    // ---------- setup ----------

    const makeBird = (x?: number): Bird => {
      const scale = clamp(W / 1200, 0.55, 1.3);
      const size = rand(75, 135) * scale;
      const mobile = W < 640;
      return {
        x: x ?? -size * 1.5,
        // on phones, keep birds in the upper half so they don't cover the text
        baseY: (mobile ? rand(0.2, 0.5) : rand(0.25, 0.62)) * H,
        y: 0,
        size,
        speed: rand(28, 48) * scale,
        flapRate: rand(0.9, 1.4),
        phase: rand(0, Math.PI * 2),
        amp: 1,
        seed: rand(0, 100),
        boost: 0,
        glideUntil: 0,
        nextGlide: t + rand(2, 8),
      };
    };

    const measure = () => {
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      if (!W || !H) return;

      fontFamily = getComputedStyle(pre).fontFamily;
      cols = Math.round(clamp(W / 6.5, 60, 220));

      // Fit exactly `cols` characters across the width.
      const probe = document.createElement("canvas").getContext("2d")!;
      probe.font = `100px ${fontFamily}`;
      const charRatio = probe.measureText("MMMMMMMMMM").width / 1000;
      const fontSize = W / (cols * charRatio);
      pre.style.fontSize = `${fontSize}px`;
      pre.style.lineHeight = `${fontSize}px`;

      cellW = W / cols;
      cellH = fontSize;
      rows = Math.floor(H / cellH);
      top = (H - rows * cellH) / 2;
      pre.style.top = `${top}px`;

      field.width = cols * SS;
      field.height = rows * SS;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      fx.width = Math.round(W * dpr);
      fx.height = Math.round(H * dpr);
      fxctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!birds.length) {
        const count = W < 640 ? 3 : 4;
        birds = Array.from({ length: count }, (_, i) =>
          makeBird(((i + rand(0.1, 0.7)) / count) * W)
        );
      }
    };

    // ---------- drawing a bird (in CSS pixels, facing right) ----------

    const wing = (s: number, flap: number, alpha: number, ox: number, oy: number) => {
      const tipX = -s * 0.28 + ox;
      const tipY = -flap * s * 0.85 + oy;
      fctx.fillStyle = `rgba(255,255,255,${alpha})`;
      fctx.beginPath();
      fctx.moveTo(s * 0.2 + ox, oy); // front root
      fctx.quadraticCurveTo(s * 0.12 + ox, tipY * 0.75 + oy * 0.25, tipX, tipY); // leading edge
      fctx.quadraticCurveTo(-s * 0.08 + ox, tipY * 0.3 + oy * 0.7, -s * 0.18 + ox, oy); // trailing edge
      fctx.closePath();
      fctx.fill();
    };

    const drawBird = (b: Bird, flap: number, tilt: number) => {
      const s = b.size;
      fctx.save();
      fctx.translate(b.x, b.y);
      fctx.rotate(tilt);

      // far wing (dimmer, slightly behind)
      wing(s, flap * 0.85, 0.45, -s * 0.06, -s * 0.04);

      // body, head, beak, tail
      fctx.fillStyle = "rgba(255,255,255,1)";
      fctx.beginPath();
      fctx.ellipse(0, 0, s * 0.5, s * 0.13, 0, 0, Math.PI * 2);
      fctx.fill();
      fctx.beginPath();
      fctx.arc(s * 0.47, -s * 0.05, s * 0.11, 0, Math.PI * 2);
      fctx.fill();
      fctx.beginPath();
      fctx.moveTo(s * 0.56, -s * 0.07);
      fctx.lineTo(s * 0.7, -s * 0.03);
      fctx.lineTo(s * 0.56, 0);
      fctx.fill();
      fctx.fillStyle = "rgba(255,255,255,0.85)";
      fctx.beginPath();
      fctx.moveTo(-s * 0.4, -s * 0.02);
      fctx.lineTo(-s * 0.8, -s * 0.14);
      fctx.lineTo(-s * 0.74, s * 0.1);
      fctx.closePath();
      fctx.fill();

      // near wing
      wing(s, flap, 0.85, 0, 0);
      fctx.restore();
    };

    // ---------- simulation ----------

    const update = (dt: number) => {
      for (const b of birds) {
        // occasional glides
        if (t > b.nextGlide) {
          b.glideUntil = t + rand(1.2, 2.8);
          b.nextGlide = b.glideUntil + rand(4, 10);
        }
        const gliding = t < b.glideUntil && b.boost < 0.2;
        const targetAmp = gliding ? 0.15 : 1;
        b.amp += (targetAmp - b.amp) * Math.min(1, dt * 3);

        const k = 1 + b.boost * 1.8;
        b.phase += dt * b.flapRate * Math.PI * 2 * (1 + b.boost * 1.5) * (gliding ? 0.3 : 1);
        b.x += b.speed * k * dt;
        b.boost *= Math.exp(-dt / 0.9);

        // wrap around once fully off the right edge
        if (b.x - b.size * 1.2 > W) Object.assign(b, makeBird());
      }
    };

    const flapOf = (b: Bird) => b.amp * Math.sin(b.phase + 0.45 * Math.sin(b.phase)) + (1 - b.amp) * 0.25;

    const renderAscii = () => {
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.clearRect(0, 0, field.width, field.height);
      // map CSS pixels -> field pixels (each character cell = SS x SS pixels)
      fctx.setTransform(SS / cellW, 0, 0, SS / cellH, 0, (-top * SS) / cellH);
      fctx.filter = "blur(0.7px)"; // soft edges (ignored where unsupported)

      for (const b of birds) {
        const flap = flapOf(b);
        b.y =
          b.baseY +
          Math.sin(t * 0.45 + b.seed) * b.size * 0.3 -
          flap * b.size * 0.06 -
          b.boost * b.size * 0.25;
        const tilt = Math.cos(t * 0.45 + b.seed) * 0.07 - b.boost * 0.18;
        drawBird(b, flap, tilt);
      }
      fctx.filter = "none";

      const data = fctx.getImageData(0, 0, field.width, field.height).data;
      const fw = field.width;
      const lines: string[] = new Array(rows);
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          let sum = 0;
          for (let sy = 0; sy < SS; sy++)
            for (let sx = 0; sx < SS; sx++) sum += data[((r * SS + sy) * fw + (c * SS + sx)) * 4 + 3];
          const v = sum / (SS * SS * 255);
          line += v < 0.04 ? " " : RAMP[clamp(Math.floor(Math.pow(v, 1.1) * 10), 1, 9)];
        }
        lines[r] = line;
      }
      pre.textContent = lines.join("\n");
    };

    const renderFx = (now: number) => {
      fxctx.clearRect(0, 0, W, H);
      if (!ripples.length && !motes.length) return;
      fxctx.fillStyle = "#fff";
      fxctx.textAlign = "center";
      fxctx.textBaseline = "middle";

      // ripples: a ring of characters snapped to the text grid
      ripples = ripples.filter((rp) => now - rp.t0 < 1.1);
      fxctx.font = `${cellH * 1.15}px ${fontFamily}`;
      for (const rp of ripples) {
        const a = (now - rp.t0) / 1.1;
        const radius = (rp.big ? 70 : 50) * (1 - Math.pow(1 - a, 2.2)) + 4;
        const op = (rp.big ? 0.8 : 0.6) * Math.min(1, (now - rp.t0) / 0.08) * Math.pow(1 - a, 1.4);
        const steps = Math.max(8, Math.floor((Math.PI * 2 * radius) / (cellW * 1.4)));
        const seen = new Set<string>();
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const cx = Math.round((rp.x + Math.cos(ang) * radius) / cellW);
          const cy = Math.round((rp.y + Math.sin(ang) * radius * 0.85 - top) / cellH);
          const key = `${cx},${cy}`;
          if (seen.has(key)) continue;
          seen.add(key);
          fxctx.globalAlpha = op;
          fxctx.fillText(".:-="[Math.min(3, Math.floor(op * 5))], cx * cellW, cy * cellH + top);
        }
      }

      // motes: little characters that burst out and float up
      motes = motes.filter((m) => now - m.t0 < m.life);
      fxctx.font = `${cellH * 1.1}px ${fontFamily}`;
      for (const m of motes) {
        const age = now - m.t0;
        if (age < 0) continue;
        const e = (1 - Math.exp(-1.8 * age)) / 1.8;
        const p = age / m.life;
        fxctx.save();
        fxctx.globalAlpha = 0.75 * Math.min(1, age / 0.1) * (1 - p * p);
        fxctx.translate(m.x + m.vx * e, m.y + m.vy * e - 16 * age);
        fxctx.rotate(((m.spin * age) * Math.PI) / 180);
        fxctx.fillText(m.ch, 0, 0);
        fxctx.restore();
      }
      fxctx.globalAlpha = 1;
    };

    // ---------- interaction ----------

    const toLocal = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      return x < 0 || y < 0 || x > r.width || y > r.height ? null : { x, y };
    };

    const hitBird = (x: number, y: number) => {
      let best: Bird | null = null;
      let bestD = Infinity;
      for (const b of birds) {
        const d = Math.hypot(x - b.x, (y - b.y) * 1.3);
        if (d < b.size * 0.9 && d < bestD) {
          best = b;
          bestD = d;
        }
      }
      return best;
    };

    const isControl = (el: EventTarget | null) =>
      el instanceof Element && !!el.closest("a, button, input, textarea, select, label, [role='button']");

    const onDown = (e: PointerEvent) => {
      if (isControl(e.target)) return;
      const p = toLocal(e);
      if (!p) return;
      const now = performance.now() / 1000;
      const bird = hitBird(p.x, p.y);
      if (bird) bird.boost = 1;

      ripples.push({ x: p.x, y: p.y, t0: now, big: !!bird });
      const n = bird ? 9 : 6;
      const chars = bird ? ".:-'=*" : ".:-'";
      for (let i = 0; i < n; i++) {
        const ang = ((i + Math.random() * 0.6) / n) * Math.PI * 2;
        const spd = 18 + Math.random() * (bird ? 30 : 18);
        const off = 10 + Math.random() * 8;
        motes.push({
          x: p.x + Math.cos(ang) * off,
          y: p.y + Math.sin(ang) * off * 0.85,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.7,
          t0: now + Math.random() * 0.12,
          life: 0.9 + Math.random() * 0.5,
          ch: chars[Math.floor(Math.random() * chars.length)],
          spin: (Math.random() - 0.5) * 60,
        });
      }
      // let anything else (e.g. a tap counter) know
      window.dispatchEvent(new CustomEvent("hero-tap", { detail: { bird: !!bird } }));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = toLocal(e);
      const over = !!p && !isControl(e.target) && !!hitBird(p.x, p.y);
      if (over !== hovering) {
        section.style.cursor = over ? "pointer" : "";
        hovering = over;
      }
    };

    // ---------- loop ----------

    const loop = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      t += dt;
      update(dt);
      if ((frame++ & 1) === 0) renderAscii(); // text at ~30fps is plenty
      renderFx(nowMs / 1000);
      raf = requestAnimationFrame(loop);
    };

    const start = () => {
      if (running || reduceMotion) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // pause when the hero scrolls out of view
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    const ro = new ResizeObserver(() => {
      measure();
      if (cols && rows) renderAscii();
    });

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      measure();
      if (cols && rows) renderAscii(); // static frame (also what reduced-motion users see)
      ro.observe(wrap);
      io.observe(wrap);
      if (!reduceMotion) {
        section.addEventListener("pointerdown", onDown, { passive: true });
        section.addEventListener("pointermove", onMove, { passive: true });
      }
    });

    return () => {
      cancelled = true;
      stop();
      io.disconnect();
      ro.disconnect();
      section.removeEventListener("pointerdown", onDown);
      section.removeEventListener("pointermove", onMove);
      section.style.cursor = "";
    };
  }, []);

  return (
    <div ref={wrapRef} className={styles.wrap} aria-hidden="true">
      <pre ref={preRef} className={styles.pre} />
      <canvas ref={fxRef} className={styles.fx} />
    </div>
  );
}
