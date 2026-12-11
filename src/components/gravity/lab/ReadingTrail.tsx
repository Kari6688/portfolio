"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * A cursor that leaves a reading trail.
 *
 * Sweep the cursor (or a finger) along the lines and the words it
 * passes are underlined, the line fading out a second or two behind
 * you, the way a finger under the line used to hold your place. Click
 * or tap a phrase and the mark stays: the whole stretch between two
 * commas or stops is kept. Click a kept phrase again to let it go.
 */

const TEXT =
  "On paper, a finger under the line was how you kept your place. On a screen the eye drifts, the line is lost, and you read the same sentence twice. So let the cursor leave a trail as it passes, fading behind you like a wake; and when a phrase is worth coming back to, click it, and the mark stays.";

const FADE = 1600;

export default function ReadingTrail() {
  const boxRef = useRef<HTMLParagraphElement>(null);
  const seen = useRef<number[]>([]);
  const els = useRef<HTMLSpanElement[]>([]);
  const raf = useRef(0);
  const downAt = useRef<{ x: number; y: number; i: number } | null>(null);
  const [kept, setKept] = useState<Set<number>>(new Set());

  const words = TEXT.split(" ");
  /* Which phrase each word is in: a new one after , ; : . */
  const phrase: number[] = [];
  let ph = 0;
  words.forEach((w, i) => {
    phrase[i] = ph;
    if (/[,;:.]$/.test(w)) ph++;
  });

  const tick = () => {
    const now = performance.now();
    let live = false;
    els.current.forEach((el, i) => {
      const t = seen.current[i];
      if (!t) return;
      const a = 1 - (now - t) / FADE;
      if (a > 0) {
        el.style.setProperty("--t", a.toFixed(3));
        live = true;
      } else {
        el.style.removeProperty("--t");
        seen.current[i] = 0;
      }
    });
    raf.current = live ? requestAnimationFrame(tick) : 0;
  };

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /* The word under (x, y), or between two on the same line. */
  const wordAt = (x: number, y: number) => {
    let best = -1;
    let bestD = Infinity;
    els.current.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (y < r.top - 4 || y > r.bottom + 4) return;
      const d = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return bestD < 24 ? best : -1;
  };

  const mark = (i: number) => {
    if (i < 0) return;
    seen.current[i] = performance.now();
    if (!raf.current) raf.current = requestAnimationFrame(tick);
  };

  const sweep = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" && !downAt.current) return;
    mark(wordAt(e.clientX, e.clientY));
    const d = downAt.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.i = -1;
  };

  const keep = (i: number) => {
    if (i < 0) return;
    const p = phrase[i];
    setKept((k) => {
      const next = new Set(k);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  };

  const keptText = [...kept]
    .sort((a, b) => a - b)
    .map((p) =>
      words
        .filter((_, i) => phrase[i] === p)
        .join(" ")
        .replace(/[,;:.]$/, ""),
    );

  return (
    <div className={styles.sheet}>
      <p
        ref={boxRef}
        className={`${styles.prose} ${styles.trailBox}`}
        onPointerMove={sweep}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const i = wordAt(e.clientX, e.clientY);
          downAt.current = { x: e.clientX, y: e.clientY, i };
          mark(i);
        }}
        onPointerUp={() => {
          const d = downAt.current;
          downAt.current = null;
          /* A press that did not travel is a click: keep the phrase. */
          if (d && d.i >= 0) keep(d.i);
        }}
        onPointerCancel={() => (downAt.current = null)}
      >
        {words.map((w, i) => (
          <span
            key={i}
            ref={(el) => {
              if (el) els.current[i] = el;
            }}
            className={styles.tw}
            data-kept={kept.has(phrase[i]) || undefined}
          >
            {w}
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </p>
      <div className={styles.kept} aria-live="polite">
        {keptText.length
          ? `Kept: ${keptText.map((t) => `“${t}”`).join(", ")}`
          : "Click or tap a phrase to keep its mark."}
      </div>
    </div>
  );
}
