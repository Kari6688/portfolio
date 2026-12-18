"use client";

import { useId, useRef } from "react";
import { stitchAlong } from "@/components/letter/Stitch";
import { CLOTH, type Thread } from "./kit";
import { usePalette } from "./palette";
import styles from "./postcard.module.css";

/* One cell of cloth, in the SVG's own units. */
const U = 10;
const PAD = 7;
const SIZE = CLOTH * U + PAD * 2;

export type Stitches = Map<number, { t: Thread; delay: number }>;

/** As on day 17: each stitch also lands mirrored, two, four or eight ways. */
export type Mirror = "off" | "mirror" | "four" | "eight";

/* Every cell a stitch at (c, r) also lands in, itself first. */
function echoes(c: number, r: number, m: Mirror): [number, number][] {
  const e = CLOTH - 1;
  const out: [number, number][] = [[c, r]];
  const add = (a: number, b: number) => {
    if (!out.some(([p, q]) => p === a && q === b)) out.push([a, b]);
  };
  if (m === "off") return out;
  add(e - c, r);
  if (m === "mirror") return out;
  add(c, e - r);
  add(e - c, e - r);
  if (m === "four") return out;
  for (const [a, b] of [...out]) add(b, a);
  return out;
}

/**
 * A patch of aida tacked on to the back of the card.
 *
 * Drag across it to sew: every square the pointer passes gets a cross,
 * the under leg first and then the over leg, the way it is done by
 * hand. Start a drag on a square already sewn in the same thread and
 * the drag unpicks instead, so one gesture both draws and rubs out.
 */
export default function CrossStitch({
  stitches,
  thread,
  onChange,
  disabled,
  mirror = "off",
  className,
  label,
}: {
  mirror?: Mirror;
  className?: string;
  /** Names the cloth for a screen reader, where there is more than one. */
  label?: string;
  stitches: Stitches;
  thread: Thread;
  onChange: (next: Stitches) => void;
  disabled?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const pal = usePalette();
  const holes = `pc-holes${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const drag = useRef<{ mode: "sew" | "unpick"; last: number | null; next: Stitches } | null>(null);

  const cellAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const k = SIZE / r.width;
    const x = (e.clientX - r.left) * k - PAD;
    const y = (e.clientY - r.top) * k - PAD;
    const c = Math.floor(x / U);
    const row = Math.floor(y / U);
    if (c < 0 || row < 0 || c >= CLOTH || row >= CLOTH) return null;
    return { c, r: row };
  };

  const apply = (cell: { c: number; r: number }) => {
    const d = drag.current!;
    /* every square on the way from the last one, so a fast drag
       leaves no gaps */
    const from = d.last == null ? cell : { c: d.last % CLOTH, r: Math.floor(d.last / CLOTH) };
    const n = Math.max(Math.abs(cell.c - from.c), Math.abs(cell.r - from.r), 1);
    let changed = false;
    for (let i = 1; i <= n; i++) {
      const c0 = Math.round(from.c + ((cell.c - from.c) * i) / n);
      const r0 = Math.round(from.r + ((cell.r - from.r) * i) / n);
      for (const [c, r] of echoes(c0, r0, mirror)) {
        const at = r * CLOTH + c;
        if (d.mode === "sew") {
          const had = d.next.get(at);
          if (had?.t === thread) continue;
          d.next.set(at, { t: thread, delay: 0 });
        } else if (d.next.has(at)) {
          d.next.delete(at);
        } else continue;
        changed = true;
      }
    }
    d.last = cell.r * CLOTH + cell.c;
    if (changed) onChange(new Map(d.next));
  };

  const down = (e: React.PointerEvent) => {
    if (disabled) return;
    const cell = cellAt(e);
    if (!cell) return;
    e.preventDefault();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const at = cell.r * CLOTH + cell.c;
    drag.current = {
      mode: stitches.get(at)?.t === thread ? "unpick" : "sew",
      last: null,
      next: new Map(stitches),
    };
    apply(cell);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag.current) return;
    const cell = cellAt(e);
    if (cell) apply(cell);
  };
  const up = () => {
    drag.current = null;
  };

  /* the patch is tacked down with a running stitch just inside its edge */
  const tack = stitchAlong(
    [
      [2.6, 2.6],
      [SIZE - 2.6, 2.6],
      [SIZE - 2.6, SIZE - 2.6],
      [2.6, SIZE - 2.6],
    ],
    "running",
    5.2,
    true,
  );

  return (
    <svg
      ref={ref}
      className={`${styles.cloth} ${className ?? ""}`}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="img"
      aria-label={`${label ?? "A patch of cross stitch"}, ${stitches.size} stitches`}
    >
      <defs>
        <pattern id={holes} x={PAD} y={PAD} width={U} height={U} patternUnits="userSpaceOnUse">
          <rect width={U} height={U} fill="none" stroke="rgba(120,100,70,.10)" strokeWidth="0.6" />
          <circle cx="0" cy="0" r="1.05" fill="rgba(110,90,60,.30)" />
          <circle cx={U} cy="0" r="1.05" fill="rgba(110,90,60,.30)" />
          <circle cx="0" cy={U} r="1.05" fill="rgba(110,90,60,.30)" />
          <circle cx={U} cy={U} r="1.05" fill="rgba(110,90,60,.30)" />
        </pattern>
      </defs>
      <rect width={SIZE} height={SIZE} rx="1.5" fill={pal.aida} />
      <rect width={SIZE} height={SIZE} fill={`url(#${holes})`} />
      <path d={tack} fill="none" stroke={pal.tack} strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />

      {[...stitches].map(([at, { t, delay }]) => {
        const x = PAD + (at % CLOTH) * U;
        const y = PAD + Math.floor(at / CLOTH) * U;
        const i = 1.6;
        const under = `M${x + i} ${y + U - i}L${x + U - i} ${y + i}`;
        const over = `M${x + i} ${y + i}L${x + U - i} ${y + U - i}`;
        const col = pal.threads[t];
        return (
          <g key={`${at}${t}`} className={styles.cross} style={{ ["--d" as string]: `${delay}ms` }}>
            {[under, over].map((d, leg) => (
              <g key={leg} className={styles.leg} style={{ ["--leg" as string]: `${leg * 90}ms` }}>
                <path d={d} pathLength={1} stroke="rgba(40,25,10,.3)" strokeWidth="2.8" transform="translate(.5 .7)" />
                <path d={d} pathLength={1} stroke={col} strokeWidth="2.3" />
                <path d={d} pathLength={1} stroke="rgba(255,255,255,.32)" strokeWidth="0.7" transform="translate(-.35 -.35)" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
