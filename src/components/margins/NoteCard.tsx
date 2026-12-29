"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import type { Dials } from "./dials";
import { through } from "./pencil";
import type { Drawing, Note } from "./types";
import styles from "./margins.module.css";

const W = 240;
const H = 120;

const strokes = (d: Drawing) =>
  d.map((s) => {
    const pts: [number, number][] = [];
    for (let i = 0; i + 1 < s.length; i += 2) pts.push([s[i], s[i + 1]]);
    return through(pts);
  });

export function Sketch({ drawing }: { drawing: Drawing }) {
  return (
    <svg className={styles.sketch} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="A drawing">
      {strokes(drawing).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/** A scrap of the margin to draw on. */
function Pad({ drawing, onChange }: { drawing: Drawing; onChange: (d: Drawing) => void }) {
  const [live, setLive] = useState<number[] | null>(null);
  const point = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) / r.width) * W * 10) / 10,
      Math.round(((e.clientY - r.top) / r.height) * H * 10) / 10,
    ];
  };
  const finish = () => {
    if (live) onChange([...drawing, live]);
    setLive(null);
  };
  return (
    <svg
      className={styles.pad}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Draw here"
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setLive(point(e));
      }}
      onPointerMove={(e) => {
        if (!live || !e.isPrimary) return;
        const [x, y] = point(e);
        /* Close points add weight to the note and nothing to the line. */
        if (Math.hypot(x - live[live.length - 2], y - live[live.length - 1]) > 1.5)
          setLive([...live, x, y]);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
    >
      {strokes(live ? [...drawing, live] : drawing).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

/** One note: read, or, when it is the reader's and open, written. */
export default function NoteCard({
  note,
  editing,
  dials,
  onChange,
  onErase,
  onDone,
}: {
  note: Note;
  editing: boolean;
  dials: Dials;
  onChange: (note: Note) => void;
  onErase: () => void;
  onDone: () => void;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const [drawing, setDrawing] = useState(!!note.drawing?.length);
  const { writing, drawing: canDraw, longest } = dials.note;
  /* What is already there can still be changed, whatever is allowed now. */
  const write = writing || !!note.text;
  const pad = drawing || (canDraw && !write);

  /* Not autoFocus: a new note is at the top of the page until its place has
     been measured, and the browser would scroll up there to show it. */
  useLayoutEffect(() => {
    if (editing) area.current?.focus({ preventScroll: true });
  }, [editing]);

  useLayoutEffect(() => {
    const t = area.current;
    if (!t) return;
    const fit = () => {
      t.style.height = "auto";
      t.style.height = `${t.scrollHeight}px`;
    };
    fit();
    /* The first note is often what fetches the hand, and it breaks its
       lines elsewhere once it has come. */
    void document.fonts?.ready.then(fit);
  }, [note.text, editing, write, dials.hand]);

  if (!editing)
    return (
      <>
        {note.text ? <p className={styles.words}>{note.text}</p> : null}
        {note.drawing?.length ? <Sketch drawing={note.drawing} /> : null}
      </>
    );

  return (
    <div className={styles.editor}>
      {write ? (
        <textarea
          ref={area}
          className={styles.words}
          rows={1}
          value={note.text}
          maxLength={longest}
          enterKeyHint="done"
          placeholder={dials.words.placeholder}
          aria-label="Your note"
          onChange={(e) => onChange({ ...note, text: e.target.value })}
          onKeyDown={(e) => {
            /* Shift is a new line, and an Enter that settles a word being
               composed is not one of ours. */
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            onDone();
          }}
        />
      ) : null}
      {pad ? (
        <Pad
          drawing={note.drawing ?? []}
          onChange={(d) => onChange({ ...note, drawing: d })}
        />
      ) : null}
      <div className={styles.tools}>
        {pad || canDraw ? (
          <button
            type="button"
            onClick={() => {
              if (pad) onChange({ ...note, drawing: undefined });
              setDrawing(!pad);
            }}
          >
            {pad ? "Clear drawing" : "Draw"}
          </button>
        ) : null}
        <button type="button" onClick={onErase}>
          Erase
        </button>
        <button type="button" className={styles.done} onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
