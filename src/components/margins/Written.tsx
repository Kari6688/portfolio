"use client";

import type { CSSProperties } from "react";
import type { Note } from "./types";
import styles from "./margins.module.css";

/** Words typed straight onto the page, in Handtype, where it was tapped. */
export default function Written({
  note,
  x,
  y,
  most,
  longest,
  placeholder,
  editing,
  still,
  onChange,
  onOpen,
  onDone,
}: {
  note: Note;
  x: number;
  y: number;
  /** How wide it can get before it meets the edge of the page. */
  most: number;
  longest: number;
  placeholder: string;
  editing: boolean;
  /** Not to be opened just now: something else is being done to it. */
  still: boolean;
  onChange: (text: string) => void;
  onOpen: () => void;
  onDone: () => void;
}) {
  const style = {
    left: x,
    top: y,
    maxWidth: most,
    color: note.color,
    "--by": note.size ?? 1,
  } as CSSProperties;

  if (!editing)
    return (
      <button
        type="button"
        className={`${styles.written} ${styles.words}`}
        style={style}
        data-note={note.id}
        data-still={still || undefined}
        aria-label={`Edit: ${note.text}`}
        onClick={onOpen}
      >
        {note.text}
      </button>
    );

  /* The copy behind it is what gives the box its size as it fills. */
  return (
    <div className={`${styles.written} ${styles.words}`} style={style} data-note={note.id}>
      <span aria-hidden="true">{`${note.text || placeholder}\u200b`}</span>
      <textarea
        rows={1}
        value={note.text}
        maxLength={longest}
        placeholder={placeholder}
        aria-label="Write here"
        autoFocus
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) onDone();
        }}
      />
    </div>
  );
}
