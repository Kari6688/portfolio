"use client";

import { useRef, useState, type CSSProperties } from "react";
import styles from "./lab.module.css";

/**
 * Detail between the lines.
 *
 * Paul Rand's line on four lines, and in the space between each pair a note
 * that is folded away: a footnote or a definition. Take hold
 * of the gap and pull down, and the lines part to show it, following
 * the hand and then resisting past the note's own height. Let go and
 * it folds back in, with a little overshoot, like paper.
 */

const LINES = ["Design is relationships.", "Design is a relationship", "between form", "and content."];

const NOTES = [
  {
    tag: "Footnote",
    text: "Paul Rand (1914–1996), who designed the logos of IBM, ABC and UPS.",
  },
  {
    tag: "Definition",
    text: "Relationship: how two things bear on each other. Change one and the other reads differently.",
  },
  {
    tag: "Definition",
    text: "Form: the shape a thing takes. Type, colour, size, space.",
  },
];

function Gap({ tag, text }: { tag: string; text: string }) {
  const noteRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; s: number } | null>(null);
  const [h, setH] = useState(0);
  const [drag, setDrag] = useState(false);
  const [pinned, setPinned] = useState(false);

  const full = () => noteRef.current?.scrollHeight ?? 80;
  /* Free up to the note's height, then a rubber band. */
  const give = (d: number) => {
    const f = full();
    if (d <= 0) return 0;
    if (d <= f) return d;
    const over = d - f;
    return f + over / (1 + over / 60);
  };
  const scale = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return r.width / (el.offsetWidth || r.width) || 1;
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, s: scale(e.currentTarget) };
    setDrag(true);
    setPinned(false);
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    setH(give((e.clientY - start.current.y) / start.current.s));
  };
  const up = () => {
    start.current = null;
    setDrag(false);
    setH(0);
  };

  const open = pinned ? full() : h;
  const o = Math.min(1, open / Math.max(1, full() * 0.7));

  return (
    <div
      className={styles.gap}
      data-drag={drag || undefined}
      role="button"
      tabIndex={0}
      aria-expanded={open > 4}
      aria-label={`${tag}: pull the lines apart to read it`}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setPinned((v) => !v);
        }
      }}
      onBlur={() => setPinned(false)}
    >
      <span className={styles.grip} aria-hidden="true" />
      <div className={styles.gapBody} style={{ "--h": `${open}px` } as CSSProperties}>
        <div ref={noteRef} className={styles.note} style={{ "--o": o } as CSSProperties}>
          <b>{tag}</b>
          {text}
        </div>
      </div>
    </div>
  );
}

export default function BetweenLines() {
  return (
    <div className={styles.sheet}>
      {LINES.map((l, i) => (
        <div key={i}>
          <p className={styles.line}>{l}</p>
          {i < NOTES.length && <Gap {...NOTES[i]} />}
        </div>
      ))}
    </div>
  );
}
