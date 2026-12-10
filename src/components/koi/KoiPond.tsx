"use client";

import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { paintBed, paintCanopy } from "./bed";
import { Koi, type World } from "./fish";
import { plantLilies, type Floater } from "./lilies";
import { canvas, range, rng } from "./rand";
import { Renderer, Wave } from "./water";
import styles from "./koi.module.css";

/**
 * A koi pond, from above.
 *
 * Five layers, each drawn the cheapest way it can be and put together
 * in one shader pass (see ./water.ts): the bed of stones, painted once;
 * the fish, drawn every frame into a canvas of their own; their shadows
 * and the lilies' on the bed; the lilies themselves; and the surface, a
 * height field the ripples run across, which bends everything under it.
 *
 * Touch the water and it rings. The fish hear it. One you touch, or
 * nearly touch, bolts, and the fright runs through the ones around it.
 * Further off, a tap on the water is what feeding sounds like, so the
 * bolder ones turn and come up to where it was and mouth at the
 * surface, and their mouths make little rings of their own. Keep
 * poking and nobody comes any more: the pond remembers, for a while.
 */

const STEP = 1 / 60;

export default function KoiPond({
  embedded = false,
  still = false,
}: {
  embedded?: boolean;
  /** A still for the wall: the fish where they are, one ring spreading. */
  still?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const flatRef = useRef<HTMLCanvasElement>(null);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const glEl = glRef.current;
    const flatEl = flatRef.current;
    if (!stage || !glEl || !flatEl) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let gl: Renderer | null = Renderer.create(glEl);
    if (!gl) {
      glEl.style.display = "none";
      flatEl.style.display = "block";
    }

    let W = 0;
    let H = 0;
    let S = 1;
    let SS = 0.25;
    let wave: Wave | null = null;
    let fish: Koi[] = [];
    let lilies: Floater[] = [];
    let bed: HTMLCanvasElement | null = null;
    let fishC: HTMLCanvasElement | null = null;
    let lilyC: HTMLCanvasElement | null = null;
    let shadeC: HTMLCanvasElement | null = null;
    const sky = paintCanopy(rng(77));
    if (gl) gl.image("sky", sky);
    let raf = 0;
    let last = 0;
    let acc = 0;
    let time = 0;
    let visible = true;
    let ambient = 1;
    const R = rng(Date.now() % 100000);
    const finger = { x: 0, y: 0, on: false };

    const world: World = {
      W: 0,
      H: 0,
      fish,
      calm,
      finger,
      splash: (x, y, s, r) => wave?.poke(x, y, s, r, 0.18),
    };

    const build = () => {
      /* Layout size, not the box on screen: the wall's panel scales in,
         and a pond built mid-scale would be built small. */
      const w = stage.offsetWidth;
      const h = stage.offsetHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w;
      H = h;
      const dpr = window.devicePixelRatio || 1;
      /* Sharp, but not at any price: the fish and lily layers go up to
         the GPU every frame. */
      S = Math.min(dpr, 2, Math.sqrt(2600000 / (W * H)));
      SS = 0.25;
      const G = Math.min(dpr, 2, Math.sqrt(3200000 / (W * H)));
      glEl.width = Math.round(W * G);
      glEl.height = Math.round(H * G);
      flatEl.width = Math.round(W * S);
      flatEl.height = Math.round(H * S);

      const seed = rng(W * 7 + H * 13 + 5);
      bed = paintBed(W, H, Math.min(S, 1.25), seed);
      fishC = canvas(W * S, H * S);
      lilyC = canvas(W * S, H * S);
      shadeC = canvas(W * SS, H * SS);
      wave = new Wave(W, H);
      lilies = plantLilies(W, H, S, seed);

      const unit = Math.sqrt(W * H);
      const count = Math.max(5, Math.min(10, Math.round((W * H) / 75000)));
      const base = Math.max(64, Math.min(190, unit * 0.17));
      fish = [];
      /* Start them where there is room, spread over the pond. */
      for (let i = 0; i < count; i++) {
        const L = base * range(seed, 0.78, 1.15);
        let x = 0;
        let y = 0;
        for (let t = 0; t < 30; t++) {
          x = range(seed, 0.15, 0.85) * W;
          y = range(seed, 0.15, 0.85) * H;
          if (fish.every((f) => Math.hypot(f.x - x, f.y - y) > L * 0.9)) break;
        }
        const f = new Koi(i, x, y, L, S, seed);
        f.settle();
        fish.push(f);
      }
      world.fish = fish;
      world.W = W;
      world.H = H;
      if (gl) gl.image("bed", bed);

      if (still) {
        /* Let them swim a few seconds, then drop one ring by the
           biggest fish, and show that moment. */
        for (let k = 0; k < 200; k++) for (const f of fish) f.update(STEP, world);
        const f = fish[0];
        wave.poke(f.x + Math.cos(f.a) * f.L * 0.9, f.y + Math.sin(f.a) * f.L * 0.9, 2, 9);
        for (let k = 0; k < 40; k++) wave.step(STEP);
        draw();
      }
    };

    const floaters = (dt: number) => {
      if (!wave) return;
      for (const p of lilies) {
        const [sx, sy] = wave.slope(p.x, p.y);
        p.vx += -sx * 2600 * dt;
        p.vy += -sy * 2600 * dt;
        p.vr += (sx * Math.sin(p.rot) - sy * Math.cos(p.rot)) * 4 * dt;
        p.vx += (p.ax - p.x) * 0.5 * dt;
        p.vy += (p.ay - p.y) * 0.5 * dt;
        const k = Math.exp(-dt * 1.4);
        p.vx *= k;
        p.vy *= k;
        p.vr *= Math.exp(-dt * 1.2);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.bob = Math.max(-0.03, Math.min(0.03, wave.height(p.x, p.y) * 0.03));
      }
    };

    const draw = () => {
      if (!fishC || !lilyC || !shadeC || !bed || !wave) return;
      const fc = fishC.getContext("2d")!;
      const lc = lilyC.getContext("2d")!;
      const sc = shadeC.getContext("2d")!;
      fc.clearRect(0, 0, fishC.width, fishC.height);
      lc.clearRect(0, 0, lilyC.width, lilyC.height);
      sc.globalCompositeOperation = "source-over";
      sc.clearRect(0, 0, shadeC.width, shadeC.height);

      /* Deepest first, so a fish near the top swims over one below. */
      const order = [...fish].sort((a, b) => b.depth - a.depth);
      for (const f of order) {
        const { cx, cy, D } = f.render();
        const k = 1 - f.depth * 0.1;
        fc.globalAlpha = 1 - f.depth * 0.5;
        const d = D * k;
        fc.drawImage(f.scratch, cx * S - d / 2, cy * S - d / 2, d, d);
        /* Its shadow on the bed: further off, and so softer, the nearer
           the fish is to the surface. */
        const off = 12 + (1 - f.depth) * 26;
        const ds = (D * SS) / S;
        sc.globalAlpha = 0.75 - (1 - f.depth) * 0.25;
        sc.drawImage(f.scratch, (cx + off * 0.55) * SS - ds / 2, (cy + off * 0.75) * SS - ds / 2, ds, ds);
      }
      fc.globalAlpha = 1;

      for (const p of lilies) {
        const s = 1 + p.bob;
        lc.save();
        lc.translate(p.x * S, p.y * S);
        lc.rotate(p.rot);
        lc.scale(s, s);
        lc.drawImage(p.sprite, -p.m * S, -p.m * S);
        lc.restore();
        sc.globalAlpha = p.kind === "pad" ? 0.95 : 0.6;
        const sz = (p.sprite.width * SS) / S;
        sc.drawImage(p.sprite, (p.x + 22) * SS - sz / 2, (p.y + 30) * SS - sz / 2, sz, sz);
      }
      sc.globalAlpha = 1;
      sc.globalCompositeOperation = "source-in";
      sc.fillStyle = "#000";
      sc.fillRect(0, 0, shadeC.width, shadeC.height);

      if (gl) {
        gl.image("fish", fishC);
        gl.image("lily", lilyC);
        gl.image("shade", shadeC);
        gl.wave(wave);
        gl.draw(W, H, calm ? time * 0.3 : time, wave.cell);
      } else {
        /* No WebGL: the same layers, flat, without the bending. */
        const ctx = flatEl.getContext("2d")!;
        const w = flatEl.width;
        const h = flatEl.height;
        ctx.globalAlpha = 1;
        ctx.drawImage(bed, 0, 0, w, h);
        ctx.globalAlpha = 0.45;
        ctx.drawImage(shadeC, 0, 0, w, h);
        ctx.globalAlpha = 0.62;
        ctx.fillStyle = "#12291f";
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
        ctx.drawImage(fishC, 0, 0, w, h);
        ctx.drawImage(lilyC, 0, 0, w, h);
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden || !wave) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, last ? (now - last) / 1000 : STEP);
      last = now;
      time += dt;

      for (const f of fish) f.update(dt, world);
      floaters(dt);

      /* The pond is never quite still: now and then something touches
         it, a breath of wind or an insect, too small to notice except
         as a shimmer. */
      ambient -= dt;
      if (ambient < 0 && !calm) {
        ambient = range(R, 0.6, 2.2);
        wave.poke(R() * W, R() * H, range(R, 0.12, 0.3), range(R, 3, 6), 0.15);
      }

      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 3) {
        wave.step(STEP);
        acc -= STEP;
        n++;
      }
      if (n === 3) acc = 0;
      draw();
    };

    /* --- Touch ------------------------------------------------------ */

    const local = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) * W) / (r.width || 1),
        y: ((e.clientY - r.top) * H) / (r.height || 1),
      };
    };
    const strokes = new Map<number, { x: number; y: number; t: number }>();

    const poke = (x: number, y: number, s: number) => {
      if (!wave) return;
      wave.poke(x, y, 1.6 * s, 9 + 3 * s);
      const before = fish.map((f) => f.state);
      for (const f of fish) f.poke(x, y, s);
      /* A fish that bolts frightens the ones around it. */
      fish.forEach((f, i) => {
        if (f.state !== "flee" || before[i] === "flee") return;
        for (const o of fish) {
          if (o === f) continue;
          if (Math.hypot(o.x - f.x, o.y - f.y) < f.L * 1.6) o.startled(x, y);
        }
      });
      /* A gentle tap that frightened nobody always brings someone: the
         nearest fish that is not already coming and is not afraid. */
      if (!fish.some((f, i) => f.state === "flee" && before[i] !== "flee") && !fish.some((f) => f.state === "come")) {
        let pick: Koi | null = null;
        let best = Infinity;
        for (const f of fish) {
          const d = Math.hypot(f.x - x, f.y - y);
          if (f.state === "wander" && f.fear < 0.5 && d < f.L * 6 && d < best) {
            best = d;
            pick = f;
          }
        }
        pick?.come(x, y, range(R, 0.2, 0.6));
      }
      /* A lily close by is pushed off. */
      for (const p of lilies) {
        const dx = p.x - x;
        const dy = p.y - y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < p.r * 1.6) {
          p.vx += (dx / d) * 40 * s;
          p.vy += (dy / d) * 40 * s;
          p.vr += range(R, -0.6, 0.6);
        }
      }
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      stage.setPointerCapture?.(e.pointerId);
      const p = local(e);
      strokes.set(e.pointerId, { ...p, t: performance.now() });
      finger.x = p.x;
      finger.y = p.y;
      finger.on = true;
      poke(p.x, p.y, 1);
      setTouched(true);
    };

    const onMove = (e: PointerEvent) => {
      const s = strokes.get(e.pointerId);
      if (!s || !wave) return;
      const p = local(e);
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      finger.x = p.x;
      finger.y = p.y;
      /* A finger drawn through the water leaves a wake. */
      if (d > 9) {
        const now = performance.now();
        const speed = d / Math.max(8, now - s.t);
        wave.poke(p.x, p.y, Math.min(0.9, 0.25 + speed * 0.35), 7, 0.14);
        s.x = p.x;
        s.y = p.y;
        s.t = now;
      }
    };

    const onUp = (e: PointerEvent) => {
      const s = strokes.get(e.pointerId);
      strokes.delete(e.pointerId);
      if (!strokes.size) finger.on = false;
      /* Lifting out lets the water close over where the finger was. */
      if (s && wave) wave.poke(s.x, s.y, 0.35, 7, 0.16);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const f = fish[Math.floor(R() * fish.length)];
      if (!f) return;
      const x = Math.max(20, Math.min(W - 20, f.x + Math.cos(f.a) * f.L * 1.6));
      const y = Math.max(20, Math.min(H - 20, f.y + Math.sin(f.a) * f.L * 1.6));
      poke(x, y, 0.8);
      setTouched(true);
    };

    const ro = new ResizeObserver(() => build());
    ro.observe(stage);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(stage);

    const onLost = (e: Event) => {
      e.preventDefault();
      gl = null;
      glEl.style.display = "none";
      flatEl.style.display = "block";
    };
    glEl.addEventListener("webglcontextlost", onLost);

    build();
    if (!still) {
      stage.addEventListener("pointerdown", onDown);
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerup", onUp);
      stage.addEventListener("pointercancel", onUp);
      stage.addEventListener("keydown", onKey);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      glEl.removeEventListener("webglcontextlost", onLost);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("keydown", onKey);
    };
  }, [still]);

  return (
    <div
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
    >
      <div
        ref={stageRef}
        className={styles.water}
        {...(still
          ? { role: "img", "aria-label": "A koi pond from above: koi among water lilies, one ring spreading" }
          : {
              role: "button",
              tabIndex: 0,
              "aria-label":
                "A koi pond. Tap the water to make ripples; the fish dart away from a poke and come up to a gentle tap. Enter taps the water for you.",
            })}
      >
        <canvas ref={glRef} className={styles.canvas} aria-hidden="true" />
        <canvas ref={flatRef} className={styles.canvas} style={{ display: "none" }} aria-hidden="true" />
      </div>
      {!embedded && !still && <BackLink className={styles.back} />}
      {!still && (
        <p className={`${styles.hint} bit`} data-gone={touched ? "" : undefined} aria-hidden="true">
          Tap the water
        </p>
      )}
    </div>
  );
}
