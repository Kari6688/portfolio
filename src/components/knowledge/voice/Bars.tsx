"use client";

import { useCallback, useEffect, useState, type CSSProperties, type PointerEvent, type Ref } from "react";
import styles from "./voice.module.css";

/**
 * A voice as chubby bars: wide, round-ended, a narrow gap, as many as
 * fit the room they are given.
 *
 * "whole" fits every level into that room, and lights the bars the
 * playhead has passed through `--progress` (0–1), which the player sets
 * on this element directly so playing never re-renders it. "tail" shows
 * only the newest levels, right-aligned, all lit: a recording as it
 * happens. A silent bar rests as a dot.
 */

export const BAR = 5;
export const GAP = 3;

/** `levels` as `count` bars, each the loudest moment it covers. */
export function fit(levels: number[], count: number): number[] {
  if (!levels.length) return Array(count).fill(0);
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * levels.length) / count);
    const to = Math.max(from + 1, Math.floor(((i + 1) * levels.length) / count));
    let m = 0;
    for (let j = from; j < to && j < levels.length; j++) m = Math.max(m, levels[j]);
    return m;
  });
}

export default function Bars({
  levels,
  show,
  waveRef,
  onSeek,
  onScrub,
  className,
}: {
  levels: number[];
  show: "whole" | "tail";
  /** The element that carries --progress. */
  waveRef?: Ref<HTMLSpanElement>;
  /** Where the pointer let go, 0–1. */
  onSeek?: (at: number) => void;
  /** Where the pointer is while it drags, 0–1. */
  onScrub?: (at: number | null) => void;
  className?: string;
}) {
  const [node, setNode] = useState<HTMLSpanElement | null>(null);
  const [width, setWidth] = useState(0);

  /* The layout width, not the box on screen: the map scales its cards. */
  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);

  const attach = useCallback(
    (el: HTMLSpanElement | null) => {
      setNode(el);
      if (typeof waveRef === "function") waveRef(el);
      else if (waveRef) (waveRef as { current: HTMLSpanElement | null }).current = el;
    },
    [waveRef],
  );

  const count = Math.max(1, Math.floor((width + GAP) / (BAR + GAP)));
  const bars =
    show === "whole"
      ? fit(levels, count)
      : Array.from({ length: count }, (_, i) => levels[levels.length - count + i] ?? 0);

  const at = (e: PointerEvent<HTMLSpanElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  return (
    <span
      ref={attach}
      className={`${styles.bars} ${className ?? ""}`}
      data-seek={onSeek ? "" : undefined}
      style={{ "--progress": show === "tail" ? 1 : 0, "--count": count } as CSSProperties}
      onPointerDown={
        onSeek &&
        ((e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          onScrub?.(at(e));
        })
      }
      onPointerMove={onSeek && ((e) => e.buttons > 0 && onScrub?.(at(e)))}
      onPointerUp={
        onSeek &&
        ((e) => {
          onScrub?.(null);
          onSeek(at(e));
        })
      }
      onPointerCancel={onSeek && (() => onScrub?.(null))}
      aria-hidden="true"
    >
      {bars.map((v, i) => (
        <i key={i} style={{ height: `max(${BAR}px, ${Math.min(1, v * 1.2) * 100}%)`, "--i": i } as CSSProperties} />
      ))}
    </span>
  );
}
