"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import styles from "./gravity.module.css";

/**
 * Text with its own gravity.
 *
 * Every word has a mass, which is how much ink it is: its letters times
 * the size they are set at. Within reach of the pointer a word pulls the
 * cursor towards itself, and the pulls of all the words nearby are added
 * up, so the cursor drifts to where the weight of the page is rather
 * than to where the hand is. Come close enough to one word and it
 * catches: the cursor becomes a well around the word and stays there
 * until the hand has gone far enough to mean it. Heavier words reach
 * further and hold on harder.
 *
 * The pull goes both ways. The letters lean towards the cursor as it
 * passes, a little, by how close it is.
 *
 * Three sliders: speed (how quickly the cursor and the letters answer),
 * strength (how hard the words pull, and how wide the catch is) and
 * distance (how far the pull reaches). On a phone the finger is the
 * hand, and the cursor rides a little above it so it can be seen.
 */

type Block = { kind: "head" | "body" | "foot"; text: string };

const BLOCKS: Block[] = [
  { kind: "head", text: "Every word has weight." },
  {
    kind: "body",
    text: "Bring the cursor near and it bends towards them. A long word pulls harder than a short one, and from further off; come close enough and it catches, and you have to mean it to get away.",
  },
  { kind: "foot", text: "Try the five ways below; speed, strength and distance are yours to set." },
];

/* Where the cursor waits before anyone has touched it: caught on this. */
const PARKED = "weight.";

type Tune = { speed: number; strength: number; distance: number; capture: number };

/**
 * Five ways for a cursor and text to meet. The sliders mean the same
 * thing in each: how quickly it answers, how hard, and how far.
 */
export type Mode = "gravity" | "repel" | "lens" | "magnet" | "ripple";

export const MODES: { id: Mode; label: string; line: string }[] = [
  { id: "gravity", label: "Gravity", line: "Words pull the cursor in, and catch it." },
  { id: "repel", label: "Repel", line: "Letters get out of the cursor’s way." },
  { id: "lens", label: "Lens", line: "The cursor is a magnifying glass." },
  { id: "magnet", label: "Magnet", line: "Press and drag to sweep letters up. Let go and they fly home." },
  { id: "ripple", label: "Ripple", line: "Move or tap, and the words ripple like water." },
];

/* How much of the distance each mode reaches, for the ring. */
const REACH: Record<Mode, number> = { gravity: 1, repel: 0.7, lens: 0.8, magnet: 0.3, ripple: 1 };

/* Where a picked-up letter sits in the pile: a sunflower spiral. */
const pile = (i: number, fs: number) => {
  const r = Math.sqrt(i + 0.5) * fs * 0.42;
  const a = i * 2.39996;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
};

const DEFAULT: Tune = { speed: 1, strength: 1, distance: 140, capture: 14 };

type Letter = {
  el: HTMLSpanElement;
  word: HTMLSpanElement;
  x: number;
  y: number;
  fs: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  /* Scale, for the lens. */
  sc: number;
  vsc: number;
  /* Place in the magnet's pile, or -1. */
  pile: number;
};
type Word = {
  el: HTMLSpanElement;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /* sqrt of mass against a body word of seven letters: ~0.5 to ~2.2. */
  k: number;
};

/** One step of a critically-ish damped spring towards a target. */
const spring = (p: number, v: number, to: number, w: number, dt: number) => {
  const a = w * w * (to - p) - 2 * 0.86 * w * v;
  v += a * dt;
  return [p + v * dt, v] as const;
};

/** Nearest point of a word's box to (x, y), and how far it is. */
const nearest = (wd: Word, x: number, y: number) => {
  const qx = Math.max(wd.x, Math.min(x, wd.x + wd.w));
  const qy = Math.max(wd.y, Math.min(y, wd.y + wd.h));
  return { qx, qy, d: Math.hypot(x - qx, y - qy) };
};

export default function GravityText({
  embedded = false,
  still = false,
  bare = false,
  mode: wanted,
}: {
  embedded?: boolean;
  /** A still for the wall: the cursor caught on a word, nothing moving. */
  still?: boolean;
  /** Inside the lab: no back link and no mode switch of its own. */
  bare?: boolean;
  /** Set from outside, when the lab is choosing. */
  mode?: Mode;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const reachRef = useRef<HTMLDivElement>(null);
  const handRef = useRef<SVGCircleElement>(null);
  const tetherRef = useRef<SVGLineElement>(null);
  const tune = useRef<Tune>({ ...DEFAULT });
  const wake = useRef<() => void>(() => {});
  const showReach = useRef(0);
  const modeRef = useRef<Mode>("gravity");
  const modeChanged = useRef<() => void>(() => {});
  const [t, setT] = useState<Tune>(DEFAULT);
  const [mode, setModeState] = useState<Mode>("gravity");

  useEffect(() => {
    const field = fieldRef.current;
    const cursor = cursorRef.current;
    const reach = reachRef.current;
    const hand = handRef.current;
    const tether = tetherRef.current;
    if (!field || !cursor || !reach || !hand || !tether) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let words: Word[] = [];
    let letters: Letter[] = [];
    let bodyFs = 16;

    /* The hand (pointer or finger), and the cursor that answers to it. */
    const P = { x: 0, y: 0, on: false, touch: false };
    const C = { x: 0, y: 0, vx: 0, vy: 0, w: 10, h: 10, vw: 0, vh: 0, s: 0, vs: 0, seen: 0 };
    let caught: Word | null = null;
    /* The magnet's hold, and the ripples on the water. */
    let held = false;
    let piled = 0;
    let clock = 0;
    let trail = 0;
    let lastHand: { x: number; y: number; t: number } | null = null;
    let rings: { x: number; y: number; t: number; a: number }[] = [];
    let raf = 0;
    let last = 0;
    let started = false;

    /* Layout, not the box on screen: the wall's panel scales in, and
       offsets are what the text is laid out at whatever the transform. */
    const offsetIn = (el: HTMLElement) => {
      let x = 0;
      let y = 0;
      let n: HTMLElement | null = el;
      while (n && n !== field) {
        x += n.offsetLeft;
        y += n.offsetTop;
        n = n.offsetParent as HTMLElement | null;
      }
      return { x, y };
    };

    const measure = () => {
      words = [];
      letters = [];
      field.querySelectorAll<HTMLSpanElement>("[data-word]").forEach((el) => {
        const o = offsetIn(el);
        const fs = parseFloat(getComputedStyle(el).fontSize) || 16;
        const text = el.dataset.word ?? "";
        const chars = text.replace(/[^\p{L}\p{N}]/gu, "").length || 1;
        words.push({ el, text, x: o.x, y: o.y, w: el.offsetWidth, h: el.offsetHeight, k: chars * fs });
        el.querySelectorAll<HTMLSpanElement>("[data-l]").forEach((l) => {
          const lo = offsetIn(l);
          const prev = letters.find((p) => p.el === l);
          letters.push({
            el: l,
            word: el,
            x: lo.x + l.offsetWidth / 2,
            y: lo.y + l.offsetHeight / 2,
            fs,
            ox: prev?.ox ?? 0,
            oy: prev?.oy ?? 0,
            vx: 0,
            vy: 0,
            sc: 1,
            vsc: 0,
            pile: -1,
          });
        });
      });
      const body = field.querySelector<HTMLElement>("[data-kind=body]");
      bodyFs = body ? parseFloat(getComputedStyle(body).fontSize) || 16 : 16;
      const ref = 7 * bodyFs;
      for (const w of words) w.k = Math.max(0.5, Math.min(2.2, Math.sqrt(w.k / ref)));
      if (caught) caught = words.find((w) => w.el === caught!.el) ?? null;
    };

    /* How far a word reaches, and how close catches, at these settings. */
    const reachOf = (w: Word) => tune.current.distance * (0.6 + 0.4 * w.k);
    /* Capture is its own dial: how close is close enough to catch. */
    const catchOf = (w: Word) => Math.max(0.01, tune.current.capture * (0.4 + 0.6 * w.k));

    const park = () => {
      const w = words.find((x) => x.text === PARKED) ?? words[0];
      if (!w) return;
      P.x = w.x + w.w * 0.62;
      P.y = w.y + w.h * 0.55;
      if (!started) {
        C.x = P.x;
        C.y = P.y;
      }
    };

    const setCaught = (w: Word | null) => {
      if (caught === w) return;
      if (caught) delete caught.el.dataset.caught;
      caught = w;
      if (w) w.el.dataset.caught = "";
    };

    const step = (dt: number) => {
      const { speed, strength } = tune.current;
      const mode = modeRef.current;
      clock += dt;
      /* ---- where the words want the cursor ---- */
      let tx = P.x;
      let ty = P.y;
      if (mode === "gravity" && strength > 0 && words.length) {
        /* Hold on to the caught word until the hand has gone. */
        if (caught) {
          const { d } = nearest(caught, P.x, P.y);
          if (d > catchOf(caught) * 2.2 + 6) setCaught(null);
        }
        let best: Word | null = null;
        let bestD = Infinity;
        let sx = 0;
        let sy = 0;
        let sw = 0;
        for (const w of words) {
          const { qx, qy, d } = nearest(w, P.x, P.y);
          const r = reachOf(w);
          if (d >= r) continue;
          const f = 1 - d / r;
          const pull = Math.min(1, strength * 0.5 * Math.sqrt(w.k) * f * f);
          sx += (qx - P.x) * pull;
          sy += (qy - P.y) * pull;
          sw += pull;
          /* The catch is decided by closeness against reach. */
          const rel = d / catchOf(w);
          if (rel < 1 && rel < bestD) {
            bestD = rel;
            best = w;
          }
        }
        if (best && best !== caught) {
          /* Another word steals it only if the hand is plainly closer. */
          const held = caught ? nearest(caught, P.x, P.y).d / catchOf(caught) : Infinity;
          if (best && bestD < held * 0.6) setCaught(best);
        }
        if (caught) {
          const cx = caught.x + caught.w / 2;
          const cy = caught.y + caught.h / 2;
          /* A little give, so a caught cursor still feels the hand. */
          tx = cx + (P.x - cx) * 0.1;
          ty = cy + (P.y - cy) * 0.14;
        } else if (sw > 0) {
          const n = Math.max(1, sw);
          tx = P.x + sx / n;
          ty = P.y + sy / n;
        }
      } else if (caught) setCaught(null);

      /* ---- the cursor ---- */
      const wC = (calm ? 40 : 22) * speed;
      [C.x, C.vx] = spring(C.x, C.vx, tx, wC, dt);
      [C.y, C.vy] = spring(C.y, C.vy, ty, wC, dt);
      const pad = caught ? Math.max(4, caught.h * 0.12) : 0;
      const free = mode === "repel" ? 22 : mode === "magnet" ? (held ? 26 : 14) : 10;
      const toW = caught ? caught.w + pad * 2.4 : free;
      const toH = caught ? caught.h + pad * 0.6 : free;
      [C.w, C.vw] = spring(C.w, C.vw, toW, wC * 0.9, dt);
      [C.h, C.vh] = spring(C.h, C.vh, toH, wC * 0.9, dt);
      [C.s, C.vs] = spring(C.s, C.vs, caught ? 1 : 0, wC, dt);
      C.seen += ((P.on || !started ? 1 : 0.35) - C.seen) * Math.min(1, dt * 8);
      showReach.current = Math.max(0, showReach.current - dt * 0.8);

      /* ---- the letters ---- */
      const D = tune.current.distance;
      const wL = (calm ? 0 : 13) * speed;
      const live = !calm && strength > 0 && C.seen > 0.5;
      if (mode === "ripple") rings = rings.filter((r) => clock - r.t < (D * 2.6) / (380 * speed));
      if (mode === "magnet" && held && live) {
        /* Sweep up whatever the cursor passes close to. */
        for (const l of letters) {
          if (l.pile >= 0) continue;
          if (Math.hypot(C.x - l.x - l.ox, C.y - l.y - l.oy) < D * 0.3) l.pile = piled++;
        }
      }
      let moving = rings.length > 0;
      for (const l of letters) {
        let gx = 0;
        let gy = 0;
        let gs = 1;
        const dx = C.x - l.x;
        const dy = C.y - l.y;
        const d = Math.hypot(dx, dy);
        if (live) {
          if (mode === "gravity") {
            /* The caught word holds still inside its well; the rest lean. */
            const R = D * 0.9;
            if (l.word !== caught?.el && d < R && d > 0.5) {
              const f = 1 - d / R;
              const a = Math.min(d * 0.4, 7 * strength, strength * l.fs * 0.16 * f * f);
              gx = (dx / d) * a;
              gy = (dy / d) * a;
            }
          } else if (mode === "repel") {
            /* Pushed out to the edge of the cursor's reach, and no further. */
            const R = D * 0.7;
            if (d < R && d > 0.5) {
              const f = 1 - d / R;
              const a = Math.min(R - d, strength * l.fs * 1.4 * f * f);
              gx = (-dx / d) * a;
              gy = (-dy / d) * a;
            } else if (d <= 0.5) gy = -strength * l.fs * 0.6;
          } else if (mode === "lens") {
            /* A fisheye: magnified round the cursor, the rest pushed
               out of the way so nothing overlaps. */
            const R = D * 0.8;
            if (d < R) {
              const f = 1 - d / R;
              /* Big type is magnified less, or a heading swallows the page. */
              const g = strength * 1.1 * f * f * Math.min(1, (bodyFs * 1.6) / l.fs);
              gx = -dx * g * 0.85;
              gy = -dy * g * 0.85;
              gs = 1 + g;
            }
          } else if (mode === "magnet") {
            if (l.pile >= 0) {
              const at = pile(l.pile, bodyFs * 1.1);
              gx = C.x + at.x - l.x;
              gy = C.y + at.y - l.y;
            } else if (d < D * 0.6 && d > 0.5) {
              /* Not picked up yet: feeling the field. */
              const f = 1 - d / (D * 0.6);
              const a = Math.min(d * 0.3, strength * l.fs * 0.12 * f * f);
              gx = (dx / d) * a;
              gy = (dy / d) * a;
            }
          }
        }
        if (calm) {
          l.ox = gx;
          l.oy = gy;
          l.sc = gs;
          continue;
        }
        if (mode === "ripple") {
          /* No springs: the water says where each letter is. */
          let h = 0;
          const v = 380 * speed;
          for (const r of rings) {
            const front = (clock - r.t) * v;
            const fade = Math.max(0, 1 - front / (D * 2.6));
            const x = (Math.hypot(l.x - r.x, l.y - r.y) - front) / 22;
            if (x > -3 && x < 3) h += r.a * fade * Math.exp(-x * x) * Math.cos(x * 1.6);
          }
          const target = -Math.max(-0.7, Math.min(0.7, h * strength * 0.45)) * l.fs;
          [l.ox, l.vx] = spring(l.ox, l.vx, 0, 30, dt);
          [l.oy, l.vy] = spring(l.oy, l.vy, target, 60, dt);
          [l.sc, l.vsc] = spring(l.sc, l.vsc, 1, 30, dt);
        } else {
          /* Flying home from the magnet is quicker than leaning. */
          const w = mode === "magnet" && l.pile >= 0 ? wL * 1.4 : wL;
          [l.ox, l.vx] = spring(l.ox, l.vx, gx, w, dt);
          [l.oy, l.vy] = spring(l.oy, l.vy, gy, w, dt);
          [l.sc, l.vsc] = spring(l.sc, l.vsc, gs, w, dt);
        }
        if (
          Math.abs(l.ox - gx) + Math.abs(l.oy - gy) > 0.02 ||
          Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.vsc) > 0.05
        )
          moving = true;
      }
      const settled =
        Math.abs(C.vx) + Math.abs(C.vy) + Math.abs(C.vw) + Math.abs(C.vh) < 0.05 &&
        Math.abs(C.x - tx) + Math.abs(C.y - ty) < 0.1 &&
        showReach.current <= 0;
      return !(settled && !moving);
    };

    const draw = () => {
      cursor.style.transform = `translate(${C.x - C.w / 2}px, ${C.y - C.h / 2}px)`;
      cursor.style.width = `${C.w}px`;
      cursor.style.height = `${C.h}px`;
      cursor.style.setProperty("--s", Math.max(0, Math.min(1, C.s)).toFixed(3));
      cursor.style.opacity = C.seen.toFixed(3);
      const R = tune.current.distance * REACH[modeRef.current];
      reach.style.transform = `translate(${C.x - R}px, ${C.y - R}px)`;
      reach.style.width = reach.style.height = `${R * 2}px`;
      const ringOn = P.on && (!P.touch || modeRef.current === "lens") ? 0.45 : 0;
      reach.style.opacity = Math.min(1, ringOn + showReach.current).toFixed(3);
      const gap = Math.hypot(C.x - P.x, C.y - P.y);
      const show = P.on && gap > 8 ? Math.min(1, (gap - 8) / 16) : 0;
      hand.setAttribute("cx", P.x.toFixed(1));
      hand.setAttribute("cy", P.y.toFixed(1));
      hand.style.opacity = show.toFixed(3);
      tether.setAttribute("x1", P.x.toFixed(1));
      tether.setAttribute("y1", P.y.toFixed(1));
      tether.setAttribute("x2", C.x.toFixed(1));
      tether.setAttribute("y2", C.y.toFixed(1));
      tether.style.opacity = (show * 0.7).toFixed(3);
      for (const l of letters) {
        const sc = Math.abs(l.sc - 1) > 0.002 ? ` scale(${l.sc.toFixed(3)})` : "";
        l.el.style.transform =
          l.ox || l.oy || sc ? `translate(${l.ox.toFixed(2)}px, ${l.oy.toFixed(2)}px)${sc}` : "";
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      /* Two half steps: a stiff spring at a slow frame stays stable. */
      const a = step(dt / 2);
      const b = step(dt / 2);
      draw();
      if (a || b || P.on) raf = requestAnimationFrame(frame);
      else {
        raf = 0;
        last = 0;
      }
    };
    const start = () => {
      if (!raf && !still) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    wake.current = start;

    const settle = () => {
      /* Run the springs to rest without drawing, then draw once. */
      for (let i = 0; i < 240; i++) step(1 / 120);
      draw();
    };

    const layout = () => {
      measure();
      if (!started) park();
      if (still) {
        C.seen = 1;
        settle();
      } else start();
    };

    /* ---- the hand ---- */
    const toField = (e: PointerEvent) => {
      const r = field.getBoundingClientRect();
      const sx = r.width / (field.offsetWidth || r.width) || 1;
      const sy = r.height / (field.offsetHeight || r.height) || 1;
      /* A finger hides what is under it, so where the cursor itself is
         the point (gravity, the lens) it rides a little above. */
      const m = modeRef.current;
      const lift = e.pointerType === "mouse" || (m !== "gravity" && m !== "lens") ? 0 : 44;
      return { x: (e.clientX - r.left) / sx, y: (e.clientY - r.top) / sy - lift };
    };
    const ripple = (x: number, y: number, a: number) => {
      rings.push({ x, y, t: clock, a });
      if (rings.length > 28) rings.shift();
    };
    /* Moving through the water leaves rings, stronger the faster. */
    const stir = () => {
      if (modeRef.current !== "ripple") return;
      const now = performance.now();
      if (lastHand) {
        const d = Math.hypot(P.x - lastHand.x, P.y - lastHand.y);
        trail += d;
        const v = d / Math.max(8, now - lastHand.t);
        if (trail > 26) {
          trail = 0;
          ripple(P.x, P.y, Math.min(1, 0.25 + v * 0.6));
        }
      }
      lastHand = { x: P.x, y: P.y, t: now };
    };
    const grab = (on: boolean) => {
      if (held === on) return;
      held = on;
      if (!on) {
        for (const l of letters) l.pile = -1;
        piled = 0;
      }
      start();
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !P.on) return;
      const p = toField(e);
      P.x = p.x;
      P.y = p.y;
      P.on = true;
      P.touch = e.pointerType !== "mouse";
      started = true;
      stir();
      start();
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || modeRef.current === "magnet") {
        field.setPointerCapture?.(e.pointerId);
      }
      if (e.pointerType !== "mouse") P.on = true;
      move(e);
      if (modeRef.current === "magnet") grab(true);
      if (modeRef.current === "ripple") ripple(P.x, P.y, 1);
    };
    const up = (e: PointerEvent) => {
      grab(false);
      lastHand = null;
      if (e.pointerType !== "mouse") P.on = false;
      start();
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && !held) {
        P.on = false;
        lastHand = null;
        start();
      }
    };
    /* For a keyboard: the arrows move the hand; Space presses. */
    const key = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        started = true;
        if (modeRef.current === "magnet") grab(!held);
        if (modeRef.current === "ripple") ripple(P.x, P.y, 1);
        start();
        return;
      }
      const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!k) return;
      e.preventDefault();
      const n = e.shiftKey ? 48 : 14;
      P.x = Math.max(0, Math.min(field.offsetWidth, P.x + k[0] * n));
      P.y = Math.max(0, Math.min(field.offsetHeight, P.y + k[1] * n));
      started = true;
      stir();
      start();
    };
    /* A new mode starts from a clean page. */
    modeChanged.current = () => {
      grab(false);
      rings = [];
      if (modeRef.current !== "gravity") setCaught(null);
      start();
    };

    layout();
    const ro = new ResizeObserver(() => layout());
    ro.observe(field);
    document.fonts?.ready.then(() => layout());

    if (!still) {
      field.addEventListener("pointermove", move);
      field.addEventListener("pointerdown", down);
      field.addEventListener("pointerup", up);
      field.addEventListener("pointercancel", up);
      field.addEventListener("pointerleave", leave);
      field.addEventListener("keydown", key);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      field.removeEventListener("pointermove", move);
      field.removeEventListener("pointerdown", down);
      field.removeEventListener("pointerup", up);
      field.removeEventListener("pointercancel", up);
      field.removeEventListener("pointerleave", leave);
      field.removeEventListener("keydown", key);
    };
  }, [still]);

  const setMode = (m: Mode) => {
    modeRef.current = m;
    setModeState(m);
    modeChanged.current();
  };

  useEffect(() => {
    if (wanted && wanted !== modeRef.current) {
      modeRef.current = wanted;
      setModeState(wanted);
      modeChanged.current();
    }
  }, [wanted]);

  /* How it feels at these settings, said plainly. */
  const feel =
    t.strength < 0.35 || t.capture < 4
      ? "Barely there"
      : t.capture > 32 || t.strength > 1.5
        ? "Sticky"
        : "Helpful";

  const set = (k: keyof Tune, v: number) => {
    tune.current = { ...tune.current, [k]: v };
    if (k === "distance") showReach.current = 1;
    setT(tune.current);
    wake.current();
  };

  return (
    <div
      className={styles.stage}
      data-embedded={embedded || bare || undefined}
      data-still={still || undefined}
      data-bare={bare || undefined}
      data-mode={mode}
    >
      {!embedded && !still && !bare && <BackLink className={styles.back} />}

      <div
        ref={fieldRef}
        className={styles.field}
        tabIndex={still ? undefined : 0}
        role={still ? "img" : "application"}
        aria-label={
          still
            ? "A paragraph with the cursor caught on the word weight"
            : "Text with its own gravity. Move the pointer, or use the arrow keys, near the words."
        }
      >
        <div className={styles.text} aria-hidden="true">
          {BLOCKS.map((b, i) => (
            <p key={i} className={styles[b.kind]} data-kind={b.kind}>
              {b.text.split(" ").map((w, j, all) => (
                <span key={j}>
                  <span className={styles.word} data-word={w}>
                    {[...w].map((c, n) => (
                      <span key={n} className={styles.letter} data-l="">
                        {c}
                      </span>
                    ))}
                  </span>
                  {j < all.length - 1 ? " " : null}
                </span>
              ))}
            </p>
          ))}
        </div>
        <div className={styles.read}>
          {BLOCKS.map((b, i) => (
            <p key={i}>{b.text}</p>
          ))}
        </div>

        <div ref={reachRef} className={styles.reach} aria-hidden="true" />
        <svg className={styles.overlay} aria-hidden="true">
          <line ref={tetherRef} className={styles.tether} />
          <circle ref={handRef} className={styles.hand} r={4} />
        </svg>
        <div ref={cursorRef} className={styles.cursor} aria-hidden="true" />
      </div>

      {!still && !bare && (
        <div className={styles.modes}>
          <div className={styles.seg} role="radiogroup" aria-label="How the cursor meets the text">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                className={styles.segItem}
                onClick={() => setMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className={styles.line} aria-live="polite">
            {MODES.find((m) => m.id === mode)!.line}
          </p>
        </div>
      )}

      {!still && (
        <div className={styles.dials}>
          <Dial
            label="Speed"
            value={t.speed}
            min={0.2}
            max={2.5}
            step={0.05}
            shown={`${t.speed.toFixed(1)}×`}
            onChange={(v) => set("speed", v)}
          />
          <Dial
            label="Strength"
            value={t.strength}
            min={0}
            max={2}
            step={0.05}
            shown={`${Math.round(t.strength * 100)}%`}
            onChange={(v) => set("strength", v)}
          />
          <Dial
            label="Distance"
            value={t.distance}
            min={40}
            max={320}
            step={5}
            shown={`${Math.round(t.distance)} px`}
            onChange={(v) => set("distance", v)}
          />
          {mode === "gravity" && (
            <Dial
              label="Capture"
              value={t.capture}
              min={0}
              max={60}
              step={1}
              shown={`${Math.round(t.capture)} px`}
              onChange={(v) => set("capture", v)}
            />
          )}
        </div>
      )}
      {!still && mode === "gravity" && (
        <p className={styles.feel} aria-live="polite">
          Feels <strong>{feel.toLowerCase()}</strong>
        </p>
      )}
    </div>
  );
}

function Dial({
  label,
  value,
  min,
  max,
  step,
  shown,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  shown: string;
  onChange: (v: number) => void;
}) {
  const at = (value - min) / (max - min);
  return (
    <label className={styles.dial} style={{ "--at": at } as CSSProperties}>
      <span className={styles.dialHead}>
        <span>{label}</span>
        <span className={styles.dialValue}>{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
