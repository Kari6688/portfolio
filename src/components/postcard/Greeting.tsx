"use client";

import { useEffect, useRef, useState } from "react";
import { cross } from "@/components/lettering/draw";
import { base, lay, normalise, type Laid } from "@/components/lettering/font";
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

/** The biggest squares the words fit in, whole, on no more than two lines. */
function fit(text: string, w: number, maxH: number): { cell: number; laid: Laid } | null {
  for (let cell = Math.min(11, w / 26); cell >= 3; cell -= 0.25) {
    const cols = Math.floor(w / cell) - PAD * 2;
    const laid = lay(text, base, cols, 2);
    if (!laid.glyphs.length) return null;
    const lines = new Set(laid.glyphs.map((g) => g.y)).size;
    if (laid.broke || lines > LINES) continue;
    if ((laid.rows + PAD * 2) * cell > maxH) continue;
    return { cell, laid };
  }
  const cell = 3;
  return { cell, laid: lay(text, base, Math.floor(w / cell) - PAD * 2, 2) };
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
  move,
  children,
}: {
  /** Turned this many degrees, and made this much bigger, about its middle. */
  rot?: number;
  scale?: number;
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
  const fitted = stripW > 0 && words ? fit(words, stripW, box.h * 0.22) : null;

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
      const rowsOf = base[g.ch];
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
        cross(ctx, cl.gx * cell, cl.gy * cell, cell, s, color, cl.key, cl.kind, 0.55);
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
  }, [words, color, fitted?.cell, stripW]);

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
