"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cross, pixel, type Shape } from "@/components/lettering/draw";
import { base, lay, normalise, styled, type Font, type Laid } from "@/components/lettering/font";
import { serif } from "@/components/lettering/serif";
import styles from "./postcard.module.css";

/**
 * The greeting on the front: a few words cross-stitched straight onto
 * the bottom of the picture, in day 16's sampler letters and its
 * twisted thread, with no cloth behind them.
 *
 * Letters that are new since the last frame sew themselves in, square
 * by square, left to right; letters already there stay sewn. So typing
 * sews as you go, and a card that arrives sews its greeting in front of
 * whoever opens it.
 */

type Cell = { key: string; gx: number; gy: number; kind: "#" | "/" | "\\" };

/* How long one stitch takes, and how far apart two stitches start. */
const STITCH = 260;
const STAGGER = 9;
/* Bare squares round the letters, and the most lines a greeting takes. */
const PAD = 2;
const LINES = 2;

const reduced = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * How the greeting is set, as on day 16: in the sampler face or the
 * serif cut into squares, italic or bold the bitmap way, sewn into the
 * picture or lit as pixels (square, round or soft), and its weight, which
 * is how many strands are in the needle, or how much of its square a
 * pixel takes.
 */
export type Lettering = {
  face: "sampler" | "serif";
  italic: boolean;
  bold: boolean;
  pixel: boolean;
  shape: Shape;
  weight: number;
};
export const LETTERING_DEFAULT: Lettering = { face: "sampler", italic: false, bold: false, pixel: false, shape: "square", weight: 0.55 };

let serifFont: Font | null = null;
export function fontFor(l: Lettering): Font {
  const face = l.face === "serif" ? (serifFont ??= serif(base["\u2665"])) : base;
  return styled(face, { italic: l.italic, bold: l.bold });
}
const leadFor = (l: Lettering) => (l.face === "serif" ? 1 : 2);

/** The biggest squares the words fit in, whole, on no more than two lines. */
function fit(text: string, font: Font, lead: number, w: number, maxH: number): { cell: number; laid: Laid } | null {
  const rows = (font.A ?? font[" "]).length;
  for (let cell = Math.min(11, (w / 26) * (7 / rows)); cell >= 1.5; cell -= 0.25) {
    const cols = Math.floor(w / cell) - PAD * 2;
    const laid = lay(text, font, cols, lead);
    if (!laid.glyphs.length) return null;
    const lines = new Set(laid.glyphs.map((g) => g.y)).size;
    if (laid.broke || lines > LINES) continue;
    if ((laid.rows + PAD * 2) * cell > maxH) continue;
    return { cell, laid };
  }
  const cell = 1.5;
  return { cell, laid: lay(text, font, Math.floor(w / cell) - PAD * 2, lead) };
}

/** Where a greeting sits when no one has moved it: its middle, in percent of the card. */
export const GREET_AT = { x: 50, y: 86 };
/** And how it leans. */
export const GREET_ROT = -1.2;

export default function Greeting({
  text,
  color,
  delay = 0,
  at = GREET_AT,
  rot = GREET_ROT,
  scale = 1,
  look = LETTERING_DEFAULT,
  move,
  children,
}: {
  /** Turned this many degrees, and made this much bigger, about its middle. */
  rot?: number;
  scale?: number;
  look?: Lettering;
  /** Drawn over it and turned with it: the guides, when it is picked up. */
  children?: React.ReactNode;
  /** Where its middle sits, in percent of the card. */
  at?: { x: number; y: number };
  /** Given, the greeting can be picked up and moved: these go on it. */
  move?: React.HTMLAttributes<HTMLDivElement>;
  text: string;
  /** The thread, as a hex colour. */
  color: string;
  /** Before the first stitch, on a card that has just arrived. */
  delay?: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const started = useRef(new Map<string, number>());
  const raf = useRef(0);
  const first = useRef(true);

  /* The strip is as wide as the card allows; its height follows the words. */
  useEffect(() => {
    const el = wrapRef.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const words = normalise(text.trim());
  const stripW = box.w * 0.86;
  const lookKey = `${look.face}${+look.italic}${+look.bold}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const font = useMemo(() => fontFor(look), [lookKey]);
  const fitted = stripW > 0 && words ? fit(words, font, leadFor(look), stripW, box.h * 0.22) : null;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !fitted) return;
    const { cell, laid } = fitted;
    /* As wide as the words and a margin, and no narrower than half the card. */
    const cols = Math.min(Math.floor(stripW / cell), Math.max(laid.cols + PAD * 3, Math.floor((stripW * 0.55) / cell)));
    const rows = laid.rows + PAD * 2;
    const w = cols * cell;
    const h = rows * cell;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const ox = Math.floor((cols - laid.cols) / 2);
    const cells: Cell[] = [];
    for (const g of laid.glyphs) {
      const rowsOf = font[g.ch];
      if (!rowsOf) continue;
      rowsOf.forEach((row, y) =>
        [...row].forEach((v, x) => {
          if (v === ".") return;
          cells.push({ key: `${g.index}:${g.ch}:${x}:${y}`, gx: ox + g.x + x, gy: PAD + g.y + y, kind: v === "#" ? "#" : v === "/" ? "/" : "\\" });
        }),
      );
    }
    /* Sewn left to right, then top to bottom within a column. */
    cells.sort((a, b) => a.gx - b.gx || a.gy - b.gy);

    const now = performance.now();
    const still = reduced();
    const begin = first.current ? now + delay : now;
    first.current = false;
    const seen = new Set<string>();
    let n = 0;
    for (const cl of cells) {
      seen.add(cl.key);
      if (!started.current.has(cl.key)) started.current.set(cl.key, still ? 0 : begin + n++ * STAGGER);
    }
    for (const k of [...started.current.keys()]) if (!seen.has(k)) started.current.delete(k);

    const draw = () => {
      const t = performance.now();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* no cloth behind it: the thread sits straight on the picture */
      ctx.clearRect(0, 0, w, h);
      let busy = false;
      cells.forEach((cl) => {
        const at = started.current.get(cl.key) ?? 0;
        const s = Math.max(0, Math.min(2, ((t - at) / STITCH) * 2));
        if (s < 2) busy = true;
        if (look.pixel) pixel(ctx, cl.gx * cell, cl.gy * cell, cell, Math.min(1, s / 2), color, cl.kind, look.shape, look.weight);
        else cross(ctx, cl.gx * cell, cl.gy * cell, cell, s, color, cl.key, cl.kind, look.weight);
      });
      raf.current = busy ? requestAnimationFrame(draw) : 0;
    };
    cancelAnimationFrame(raf.current);
    draw();
    return () => {
      cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, color, fitted?.cell, stripW, font, look.pixel, look.shape, look.weight]);

  return (
    <div
      ref={wrapRef}
      className={`${styles.greeting} ${move ? styles.greetingMove : ""}`}
      hidden={!words}
      style={{ left: `${at.x}%`, top: `${at.y}%`, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${scale})` }}
      aria-label={words ? (move ? `${text.trim()}. Drag to move it, or use the arrow keys; plus and minus size it, brackets turn it.` : text.trim()) : undefined}
      role={words ? (move ? "button" : "img") : undefined}
      tabIndex={move && words ? 0 : undefined}
      {...move}
    >
      <canvas ref={canvasRef} className={styles.greetingCloth} />
      {children}
    </div>
  );
}
