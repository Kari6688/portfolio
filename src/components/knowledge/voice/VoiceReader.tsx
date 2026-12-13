"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { VoiceCard } from "../types";
import ClipPlayer from "./ClipPlayer";
import { clock } from "./context";
import styles from "./voice.module.css";

/**
 * A voice card, opened: every word of it, and the voice it came from.
 *
 * The words stay editable here too, because a mishearing is often only
 * noticed later, on the board, next to the card it should have matched.
 */
export default function VoiceReader({
  card,
  onChange,
  onRemove,
  onClose,
}: {
  card: VoiceCard;
  onChange: (transcript: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(card.transcript);
  const sheet = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    sheet.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 360)}px`;
  }, [text]);

  const when = new Date(card.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <div className={styles.scrim} data-composer onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={sheet}
        className={styles.sheet}
        data-reader
        role="dialog"
        aria-modal="true"
        aria-label="Voice note"
        tabIndex={-1}
      >
        <header className={styles.sheetHead}>
          <span className={`${styles.meta} bit`}>
            Voice · {clock(card.duration)} · {when}
          </span>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        <ClipPlayer id={card.id} levels={card.levels} duration={card.duration} audio={card.audio} big />

        <textarea
          ref={box}
          className={styles.readText}
          value={text}
          rows={3}
          placeholder="Type what was said"
          aria-label="What was said"
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value);
          }}
        />

        <footer className={styles.sheetFoot}>
          <button type="button" className={styles.remove} onClick={onRemove}>
            Remove card
          </button>
          <button type="button" className={styles.saveBtn} onClick={onClose}>
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
