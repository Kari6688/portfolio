"use client";

import { useMemo, type CSSProperties } from "react";
import { PIC, picturePath, SIDE, strokePath, type Note, type Stroke } from "./note";
import styles from "./friend.module.css";

/** How long a whole doodle takes to be drawn again, and its share by length. */
const REPLAY = 1500;

function timings(strokes: Stroke[]) {
  const long = strokes.map((s) =>
    s.points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - s.points[i - 1][0], p[1] - s.points[i - 1][1]) : 6), 0),
  );
  const all = long.reduce((a, b) => a + b, 0) || 1;
  let at = 0;
  return long.map((l) => {
    const ms = (l / all) * REPLAY;
    const t = { delay: at, ms };
    at += ms;
    return t;
  });
}

export const wordSize = (words: string) => (words.length <= 18 ? "l" : words.length <= 42 ? "m" : "s");

/**
 * What is on a widget: the picture, the words on it, the doodle on top.
 *
 * With `replay` the strokes are drawn again in the order they were made,
 * so a note arrives as something being written and not as an image.
 */
export default function NoteView({ note, replay = false, words = true }: { note: Note; replay?: boolean; words?: boolean }) {
  const when = useMemo(() => (replay ? timings(note.strokes) : []), [note.strokes, replay]);
  const picture = useMemo(
    () => (note.picture ? { dark: picturePath(note.picture, true), light: picturePath(note.picture, false) } : null),
    [note.picture],
  );
  return (
    <>
      {picture ? (
        <svg className={styles.picture} viewBox={`0 0 ${PIC} ${PIC}`} shapeRendering="crispEdges" aria-hidden="true">
          <path className={styles.onLight} d={picture.dark} />
          <path className={styles.onDark} d={picture.light} />
        </svg>
      ) : null}
      {words && note.words ? (
        <p className={styles.words} data-size={wordSize(note.words)} data-over={picture ? "" : undefined}>
          <span>
            <span>{note.words}</span>
          </span>
        </p>
      ) : null}
      <svg className={styles.strokes} viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden="true">
        {note.strokes.map((s, i) => (
          <path
            key={i}
            d={strokePath(s.points)}
            data-ink={s.ink}
            {...(replay
              ? {
                  pathLength: 1,
                  className: styles.replay,
                  style: { "--at": `${when[i].delay}ms`, "--ms": `${when[i].ms}ms` } as CSSProperties,
                }
              : {})}
          />
        ))}
      </svg>
    </>
  );
}
