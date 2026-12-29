"use client";

import { useMemo, type CSSProperties } from "react";
import { PIC, picturePath, SIDE, strokePath, type Note, type Stroke } from "./note";
import { paperOf, type PaperId } from "./papers";
import styles from "./friend.module.css";

/** How long a whole doodle takes to be drawn again, shared out by length. */
const REPLAY = 1500;

function timings(strokes: Stroke[]) {
  const long = strokes.map((s) =>
    s.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 6), 0),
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

export const paperStyle = (id: PaperId) => {
  const p = paperOf(id);
  return { "--g": p.ground, "--i": p.ink } as CSSProperties;
};

/**
 * What is on a widget: the photo, the doodle on it, and the words, in a
 * band of the paper's colour along the foot when there is a photo.
 *
 * With `replay` the strokes are drawn again in the order they were made,
 * so a note arrives as something being written and not as an image.
 */
export default function NoteView({ note, replay = false, words = true }: { note: Note; replay?: boolean; words?: boolean }) {
  const when = useMemo(() => (replay ? timings(note.strokes) : []), [note.strokes, replay]);
  const { src, bits } = note.picture ?? {};
  const squares = useMemo(
    () => (!src && bits ? picturePath(bits, paperOf(note.paper).ink !== "#ffffff") : null),
    [src, bits, note.paper],
  );
  return (
    <>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL, or a private one that must not be cached by an optimiser
        <img className={styles.picture} src={src} alt="" draggable={false} />
      ) : squares ? (
        <svg className={styles.picture} viewBox={`0 0 ${PIC} ${PIC}`} shapeRendering="crispEdges" aria-hidden="true">
          <path d={squares} />
        </svg>
      ) : null}
      <svg className={styles.strokes} viewBox={`0 0 ${SIDE} ${SIDE}`} data-over={note.picture ? "" : undefined} aria-hidden="true">
        {/* A photo from a link is dots of the paper and the ink, so a line in
            the paper's colour gets lost in it. It has an edge of the ink first. */}
        {(squares ? ["edge", "line"] : ["line"]).map((layer) =>
          note.strokes.map((s, i) => (
            <path
              key={`${layer}${i}`}
              data-layer={layer}
              d={strokePath(s)}
              {...(replay
                ? {
                    pathLength: 1,
                    className: styles.replay,
                    style: { "--at": `${when[i].delay}ms`, "--ms": `${when[i].ms}ms` } as CSSProperties,
                  }
                : {})}
            />
          )),
        )}
      </svg>
      {words && note.words ? (
        <p className={styles.words} data-size={wordSize(note.words)} data-over={note.picture ? "" : undefined}>
          <span>{note.words}</span>
        </p>
      ) : null}
    </>
  );
}
