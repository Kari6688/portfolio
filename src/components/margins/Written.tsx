"use client";

import type { CSSProperties, PointerEvent } from "react";
import Frame, { type Corner } from "./Frame";
import type { Note } from "./types";
import styles from "./margins.module.css";

/* Where it was pressed is already in view. Only a phone may move the page,
   to clear its keyboard. */
const focus = (t: HTMLTextAreaElement | null) =>
  t?.focus({ preventScroll: matchMedia("(pointer: fine)").matches });

/** Words typed straight onto the page, in Handtype, where it was tapped. */
export default function Written({
  note,
  x,
  y,
  most,
  transform,
  longest,
  placeholder,
  editing,
  held,
  still,
  onChange,
  onPress,
  onClick,
  onRemove,
  onDone,
}: {
  note: Note;
  x: number;
  y: number;
  /** How wide it can get before it meets the edge of the page. */
  most: number;
  /** While it is being dragged. */
  transform?: CSSProperties;
  longest: number;
  placeholder: string;
  editing: boolean;
  held: boolean;
  /** Not to be picked up just now: something else is being done to it. */
  still: boolean;
  onChange: (text: string) => void;
  onPress: (e: PointerEvent<HTMLElement>, corner: Corner | null) => void;
  onClick: () => void;
  onRemove: () => void;
  onDone: () => void;
}) {
  return (
    <div
      className={`${styles.written} ${styles.words}`}
      style={
        {
          left: x,
          top: y,
          maxWidth: most,
          color: note.color,
          "--by": note.size ?? 1,
          ...transform,
        } as CSSProperties
      }
      data-note={note.id}
      data-still={still || undefined}
      data-keep=""
    >
      {editing ? (
        <>
          {/* What gives the box its size as it fills. */}
          <span aria-hidden="true">{`${note.text || placeholder}\u200b`}</span>
          <textarea
            rows={1}
            value={note.text}
            maxLength={longest}
            enterKeyHint="done"
            placeholder={placeholder}
            aria-label="Write here"
            ref={focus}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              /* Shift is a new line, and an Enter that settles a word being
                 composed is not one of ours. */
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              onDone();
            }}
          />
        </>
      ) : (
        <button
          type="button"
          aria-label={`Move or edit: ${note.text}`}
          onPointerDown={(e) => e.pointerType === "mouse" && onPress(e, null)}
          onClick={onClick}
        >
          {note.text}
        </button>
      )}
      {editing || held ? (
        <Frame hollow={editing} onPress={onPress} onRemove={onRemove} />
      ) : null}
    </div>
  );
}
