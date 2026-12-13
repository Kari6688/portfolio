"use client";

import { useEffect, useRef } from "react";
import styles from "./AsciiKoi.module.css";
import { ramp } from "./charsets";

/*
 * ASCII koi
 * ---------
 * 1. Each frame, the fish are drawn as soft white shapes onto a small hidden
 *    canvas the size of the text grid (columns x rows), 2x2 samples per cell.
 * 2. Each cell's brightness is mapped to a character from the chosen set and written
 *    into a <pre>.
 * 3. A transparent canvas on top draws the tap effects (rings + flecks).
 *
 * Each fish is a head that wanders, and a spine of points that follows it
 * at fixed spacing, so the body bends along the path it has swum. A tail
 * beat runs down the spine on top of that.
 */

const SS = 2;
const SEG = 14; // spine points, head to tail

type Pt = { x: number; y: number };

type Fish = {
  x: number;
  y: number;
  heading: number;
  size: number; // body length in px
  speed: number; // cruising px/s
  turn: number; // current turn rate, rad/s
  wander: number;
  phase: number; // tail-beat phase
  dart: number; // 0..1 after a fright
  target: { x: number; y: number; until: number } | null; // a tap it is coming to
  bumpedUntil: number; // no second bump ring before this
  spine: Pt[];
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
const angleTo = (from: number, to: number) => {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

/* Half-width of the body at t (0 head .. 1 tail root), as a share of length:
   a rounded head, widest a quarter of the way back, narrowing to the tail. */
const halfWidth = (t: number) => {
  if (t < 0.1) return 0.07 + (t / 0.1) * 0.04;
  if (t < 0.3) return 0.11;
  return 0.11 * Math.pow(1 - (t - 0.3) / 0.7, 1.15) + 0.014;
};

export type KoiSettings = {
  count: number; // fish on desktop; a phone gets ~60%
  size: number; // multiplier
  speed: number; // multiplier
  tailBeat: number; // multiplier
  wander: number; // multiplier, 0 swims straight
  detail: number; // px per character
  ink: string; // colour of the rings and flecks
  dart: number; // how hard a touched fish bolts
  curiosity: number; // reach of a tap on the water, share of the hero
  ripple: number; // ring size multiplier
  chars: string; // which character set, from CHARSETS
  still?: boolean; // one settled frame, no motion, no listeners
};

export default function AsciiKoi(props: KoiSettings) {
  /* Read every frame from a ref, so a dial changes the pond in place
     rather than restarting it. */
  const cfgRef = useRef(props);
  useEffect(() => {
    cfgRef.current = props;
  });

  const wrapRef = useRef<HTMLDivElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const pre = preRef.current;
    const fx = fxRef.current;
    if (!wrap || !pre || !fx) return;

    const section = (wrap.closest("section") as HTMLElement) ?? wrap;
    const reduceMotion =
      !!cfgRef.current.still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    let measuredDetail = 0;

    const fish: Fish[] = [];
    let ripples: Ripple[] = [];
    let motes: Mote[] = [];
    let t = 0;
    let last = performance.now();
    let frame = 0;
    let raf = 0;
    let running = false;

    // ---------- setup ----------

    const makeFish = (): Fish => {
      const scale = clamp(W / 1200, 0.6, 1.3);
      const size = rand(120, 180) * scale;
      const x = rand(0.15, 0.85) * W;
      const y = rand(0.15, 0.7) * H;
      const heading = rand(0, Math.PI * 2);
      const gap = size / (SEG - 1);
      return {
        x,
        y,
        heading,
        size,
        speed: rand(26, 40) * scale,
        turn: 0,
        wander: rand(0, 100),
        phase: rand(0, Math.PI * 2),
        dart: 0,
        target: null,
        bumpedUntil: 0,
        spine: Array.from({ length: SEG }, (_, i) => ({
          x: x - Math.cos(heading) * gap * i,
          y: y - Math.sin(heading) * gap * i,
        })),
      };
    };

    const measure = () => {
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      if (!W || !H) return;

      fontFamily = getComputedStyle(pre).fontFamily;
      measuredDetail = cfgRef.current.detail;
      cols = Math.round(clamp(W / measuredDetail, 40, 320));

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
    };

    // ---------- simulation ----------

    const targetCount = () => {
      const n = cfgRef.current.count;
      return Math.max(1, W < 640 ? Math.round(n * 0.6) : Math.round(n));
    };

    const update = (dt: number) => {
      const cfg = cfgRef.current;
      const want0 = targetCount();
      while (fish.length < want0) fish.push(makeFish());
      if (fish.length > want0) fish.length = want0;

      for (const f of fish) {
        const size = f.size * cfg.size;
        const speed = f.speed * cfg.speed;
        // the edges, measured so a big fish turns before its body leaves
        const margin = Math.max(Math.min(W, H) * 0.08, size * 0.7);
        // wander: a slow, smooth turn that drifts between left and right
        // capped so a turn is never tighter than about one body length,
        // or the spine curls up on itself
        const maxTurn = (speed / size) * 1.1;
        f.wander += dt * 0.25;
        let want = (Math.sin(f.wander) * 0.6 + Math.sin(f.wander * 2.3 + 1.7) * 0.3) * maxTurn * cfg.wander;

        // a tap on the water: swim over to it for a few seconds
        if (f.target) {
          if (t > f.target.until || Math.hypot(f.target.x - f.x, f.target.y - f.y) < size * 0.25) {
            f.target = null;
          } else {
            want = angleTo(f.heading, Math.atan2(f.target.y - f.y, f.target.x - f.x)) * maxTurn * 2;
          }
        }

        // the edges of the pond: turn back toward the middle
        const out =
          f.x < margin || f.x > W - margin || f.y < margin * 0.6 || f.y > H * 0.82 - margin * 0.4;
        if (out && !f.target) {
          want = angleTo(f.heading, Math.atan2(H * 0.45 - f.y, W / 2 - f.x)) * maxTurn * 1.5;
        }

        // the others: steer away from any part of another fish that comes
        // within about half a body length, harder the closer it is
        const reach = size * 0.55;
        let avoid = 0;
        for (const o of fish) {
          if (o === f) continue;
          for (let i = 0; i < SEG; i += 2) {
            const p = o.spine[i];
            const d = Math.hypot(p.x - f.x, p.y - f.y);
            if (d > reach) continue;
            const away = angleTo(f.heading, Math.atan2(f.y - p.y, f.x - p.x));
            avoid += away * (1 - d / reach) * 2;

            // and if they touch anyway: a ring where they met, and both
            // flick off in their own directions
            if (d < size * 0.13 && t > f.bumpedUntil && t > o.bumpedUntil) {
              ripples.push({
                x: (p.x + f.x) / 2,
                y: (p.y + f.y) / 2,
                t0: performance.now() / 1000,
                big: false,
              });
              f.bumpedUntil = o.bumpedUntil = t + 2;
              f.dart = Math.max(f.dart, 0.6);
              o.dart = Math.max(o.dart, 0.6);
              f.heading += away * 0.5;
              o.heading += angleTo(o.heading, Math.atan2(o.y - f.y, o.x - f.x)) * 0.5;
              f.target = o.target = null;
            }
          }
        }
        want += avoid * maxTurn;

        f.turn += (clamp(want, -maxTurn * 1.5, maxTurn * 1.5) - f.turn) * Math.min(1, dt * 2);
        f.heading += f.turn * dt * (1 + f.dart);

        const k = 1 + f.dart * 4 + (f.target ? 0.5 : 0);
        f.x += Math.cos(f.heading) * speed * k * dt;
        f.y += Math.sin(f.heading) * speed * k * dt;
        f.dart *= Math.exp(-dt / 0.7);

        // tail beat: faster when darting or turning hard
        f.phase += dt * (2.4 * cfg.tailBeat + f.dart * 9 + Math.abs(f.turn) * 1.5);

        // spine follows the head at fixed spacing
        const gap = size / (SEG - 1);
        f.spine[0].x = f.x;
        f.spine[0].y = f.y;
        for (let i = 1; i < SEG; i++) {
          const a = f.spine[i - 1];
          const b = f.spine[i];
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          b.x = a.x + ((b.x - a.x) / d) * gap;
          b.y = a.y + ((b.y - a.y) / d) * gap;
        }
      }
    };

    /* The spine with the tail beat added: a sideways wave that grows toward the tail. */
    const bodyPoints = (f: Fish, size: number) =>
      f.spine.map((p, i) => {
        const u = i / (SEG - 1);
        const n = f.spine[Math.min(SEG - 1, i + 1)];
        const m = f.spine[Math.max(0, i - 1)];
        const ang = Math.atan2(m.y - n.y, m.x - n.x);
        const sway = Math.sin(f.phase - u * 4) * size * 0.05 * u * u * (1 + f.dart);
        return { x: p.x - Math.sin(ang) * sway, y: p.y + Math.cos(ang) * sway, ang };
      });

    const drawFish = (f: Fish) => {
      const s = f.size * cfgRef.current.size;
      const pts = bodyPoints(f, s);

      // pectoral fins, just behind the head, flapping a little
      const fin = pts[3];
      const flap = Math.sin(f.phase * 0.7) * 0.25;
      fctx.fillStyle = "rgba(255,255,255,0.55)";
      for (const side of [1, -1]) {
        const a = fin.ang + side * (Math.PI / 2 + 0.5 + flap * side);
        fctx.beginPath();
        fctx.ellipse(
          fin.x + Math.cos(a) * s * 0.12,
          fin.y + Math.sin(a) * s * 0.12,
          s * 0.12,
          s * 0.045,
          a,
          0,
          Math.PI * 2
        );
        fctx.fill();
      }

      // body: an outline down one side and back up the other
      fctx.fillStyle = "rgba(255,255,255,1)";
      fctx.beginPath();
      const L = pts.length;
      for (let i = 0; i < L; i++) {
        const w = halfWidth(i / (L - 1)) * s;
        const p = pts[i];
        const x = p.x + Math.cos(p.ang + Math.PI / 2) * w;
        const y = p.y + Math.sin(p.ang + Math.PI / 2) * w;
        if (i === 0) fctx.moveTo(x, y);
        else fctx.lineTo(x, y);
      }
      for (let i = L - 1; i >= 0; i--) {
        const w = halfWidth(i / (L - 1)) * s;
        const p = pts[i];
        fctx.lineTo(p.x - Math.cos(p.ang + Math.PI / 2) * w, p.y - Math.sin(p.ang + Math.PI / 2) * w);
      }
      fctx.closePath();
      fctx.fill();
      // rounded head
      fctx.beginPath();
      fctx.arc(pts[0].x, pts[0].y, s * 0.075, 0, Math.PI * 2);
      fctx.fill();

      // tail: a soft fan off the last point, swinging with the beat
      const tail = pts[L - 1];
      const back = tail.ang + Math.PI + Math.sin(f.phase - 4) * 0.35;
      fctx.fillStyle = "rgba(255,255,255,0.7)";
      fctx.beginPath();
      fctx.moveTo(tail.x, tail.y);
      for (const side of [-1, 1]) {
        const a = back + side * 0.55;
        fctx.quadraticCurveTo(
          tail.x + Math.cos(back) * s * 0.12,
          tail.y + Math.sin(back) * s * 0.12,
          tail.x + Math.cos(a) * s * 0.3,
          tail.y + Math.sin(a) * s * 0.3
        );
        if (side === -1) fctx.lineTo(tail.x + Math.cos(back) * s * 0.17, tail.y + Math.sin(back) * s * 0.17);
      }
      fctx.closePath();
      fctx.fill();
    };

    const renderAscii = () => {
      fctx.setTransform(1, 0, 0, 1, 0, 0);
      fctx.clearRect(0, 0, field.width, field.height);
      fctx.setTransform(SS / cellW, 0, 0, SS / cellH, 0, (-top * SS) / cellH);
      fctx.filter = "blur(0.7px)";
      for (const f of fish) drawFish(f);
      fctx.filter = "none";

      const data = fctx.getImageData(0, 0, field.width, field.height).data;
      const fw = field.width;
      const set = ramp(cfgRef.current.chars);
      const last = set.length - 1;
      const lines: string[] = new Array(rows);
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          let sum = 0;
          for (let sy = 0; sy < SS; sy++)
            for (let sx = 0; sx < SS; sx++) sum += data[((r * SS + sy) * fw + (c * SS + sx)) * 4 + 3];
          const v = sum / (SS * SS * 255);
          line += v < 0.04 ? " " : set[clamp(Math.floor(Math.pow(v, 1.1) * (last + 1)), 1, last)];
        }
        lines[r] = line;
      }
      pre.textContent = lines.join("\n");
    };

    const renderFx = (now: number) => {
      fxctx.clearRect(0, 0, W, H);
      if (!ripples.length && !motes.length) return;
      fxctx.fillStyle = cfgRef.current.ink;
      fxctx.textAlign = "center";
      fxctx.textBaseline = "middle";

      // rings on the water, snapped to the text grid; a fish's splash rings twice
      ripples = ripples.filter((rp) => now - rp.t0 < 1.6);
      fxctx.font = `${cellH * 1.15}px ${fontFamily}`;
      for (const rp of ripples) {
        for (const lag of rp.big ? [0, 0.3] : [0, 0.35]) {
          const age = now - rp.t0 - lag;
          if (age < 0 || age > 1.2) continue;
          const a = age / 1.2;
          const radius = (rp.big ? 80 : 60) * cfgRef.current.ripple * (1 - Math.pow(1 - a, 2.2)) + 4;
          const op = (rp.big ? 0.8 : 0.6) * Math.min(1, age / 0.08) * Math.pow(1 - a, 1.4) * (lag ? 0.6 : 1);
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
      }

      motes = motes.filter((m) => now - m.t0 < m.life);
      fxctx.font = `${cellH * 1.1}px ${fontFamily}`;
      for (const m of motes) {
        const age = now - m.t0;
        if (age < 0) continue;
        const e = (1 - Math.exp(-1.8 * age)) / 1.8;
        const p = age / m.life;
        fxctx.save();
        fxctx.globalAlpha = 0.75 * Math.min(1, age / 0.1) * (1 - p * p);
        fxctx.translate(m.x + m.vx * e, m.y + m.vy * e);
        fxctx.rotate((m.spin * age * Math.PI) / 180);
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

    /* Nearest fish whose body passes near the point. */
    const hitFish = (x: number, y: number) => {
      let best: Fish | null = null;
      let bestD = Infinity;
      for (const f of fish) {
        for (let i = 0; i < SEG; i += 2) {
          const d = Math.hypot(x - f.spine[i].x, y - f.spine[i].y);
          if (d < f.size * cfgRef.current.size * 0.22 && d < bestD) {
            best = f;
            bestD = d;
          }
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
      const hit = hitFish(p.x, p.y);
      const cfg = cfgRef.current;

      for (const f of fish) {
        const d = Math.hypot(f.x - p.x, f.y - p.y);
        if (f === hit || d < f.size * cfg.size * 0.6) {
          // touched, or nearly: bolt away from the finger
          f.dart = cfg.dart;
          f.target = null;
          f.heading += angleTo(f.heading, Math.atan2(f.y - p.y, f.x - p.x)) * 0.8;
        } else if (!hit && d < Math.max(W, H) * cfg.curiosity && f.dart < 0.2) {
          // a tap on the water nearby sounds like food: come and look
          f.target = { x: p.x, y: p.y, until: t + rand(3, 5) };
        }
      }

      ripples.push({ x: p.x, y: p.y, t0: now, big: !!hit });
      const n = hit ? 9 : 6;
      const chars = hit ? ".:-'=*" : ".:-'";
      for (let i = 0; i < n; i++) {
        const ang = ((i + Math.random() * 0.6) / n) * Math.PI * 2;
        const spd = 18 + Math.random() * (hit ? 30 : 18);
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
    };

    // ---------- loop ----------

    const loop = (nowMs: number) => {
      const dt = Math.min(0.05, (nowMs - last) / 1000);
      last = nowMs;
      t += dt;
      if (cfgRef.current.detail !== measuredDetail) measure();
      update(dt);
      if ((frame++ & 1) === 0) renderAscii();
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

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    const ro = new ResizeObserver(() => {
      measure();
      if (cols && rows) renderAscii();
    });

    let cancelled = false;
    document.fonts.ready.then(() => {
      if (cancelled) return;
      measure();
      // let the spines settle into a curve before the first (and, with
      // reduced motion, only) frame
      for (let i = 0; i < 90; i++) update(1 / 30);
      if (cols && rows) renderAscii();
      ro.observe(wrap);
      io.observe(wrap);
      if (!reduceMotion) {
        section.addEventListener("pointerdown", onDown, { passive: true });
      }
    });

    return () => {
      cancelled = true;
      stop();
      io.disconnect();
      ro.disconnect();
      section.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div ref={wrapRef} className={styles.wrap} aria-hidden="true">
      <pre ref={preRef} className={styles.pre} />
      <canvas ref={fxRef} className={styles.fx} />
    </div>
  );
}
