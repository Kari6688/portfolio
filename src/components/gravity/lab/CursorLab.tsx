"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import GravityText, { MODES, type Mode } from "../GravityText";
import BetweenLines from "./BetweenLines";
import CarveLetter from "./CarveLetter";
import MarginNotes from "./MarginNotes";
import PhraseSelect from "./PhraseSelect";
import ReadingTrail from "./ReadingTrail";
import ToolbarFlow from "./ToolbarFlow";
import styles from "./lab.module.css";

/**
 * A cursor lab: eleven ways for a cursor and text to meet, on one
 * sheet, with a row of chips to move between them.
 *
 * The first five are fields, and share one page of type and three
 * sliders (see ../GravityText.tsx): gravity, repel, a lens, a magnet,
 * ripples. The other six are each their own small interaction, with
 * text written for it: a selection that snaps to words, notes folded
 * between lines, a paragraph that parts round a toolbar, notes in the
 * margin, a letter you carve and print, and a trail you leave reading.
 */

type Exp = { id: string; label: string; line: string; render: () => ReactNode };

const field = (m: (typeof MODES)[number]): Exp => ({
  id: m.id,
  label: m.label,
  line:
    m.id === "gravity"
      ? "Move past a word and the cursor is pulled to it. Find where the pull helps and where it gets sticky."
      : m.line,
  render: () => null,
});

const EXPS: Exp[] = [
  ...MODES.map(field),
  {
    id: "select",
    label: "Select",
    line: "Drag across the text and the selection snaps to whole words.",
    render: () => <PhraseSelect />,
  },
  {
    id: "between",
    label: "Between",
    line: "Pull two lines apart to find what was folded between them.",
    render: () => <BetweenLines />,
  },
  {
    id: "reflow",
    label: "Reflow",
    line: "Drag the toolbar over the paragraph and the text moves out of its way.",
    render: () => <ToolbarFlow />,
  },
  {
    id: "margin",
    label: "Margin",
    line: "Press and hold a word for its note, right where you are reading.",
    render: () => <MarginNotes />,
  },
  {
    id: "carve",
    label: "Carve",
    line: "The cursor is a gouge. Carve into the letter, then print it.",
    render: () => <CarveLetter />,
  },
  {
    id: "trail",
    label: "Trail",
    line: "Sweep along the lines and leave an underline that fades behind you.",
    render: () => <ReadingTrail />,
  },
];

const isField = (id: string): id is Mode => MODES.some((m) => m.id === id);

export default function CursorLab({ embedded = false }: { embedded?: boolean }) {
  const [id, setId] = useState("gravity");
  const chipsRef = useRef<HTMLDivElement>(null);
  const exp = EXPS.find((e) => e.id === id) ?? EXPS[0];

  /* Keep the chosen chip in view as the row scrolls. */
  useEffect(() => {
    /* The row only: scrollIntoView would move the page, or the panel. */
    const row = chipsRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-id="${id}"]`);
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft + 16 || left + chip.offsetWidth > row.scrollLeft + row.clientWidth - 16) {
      row.scrollTo({ left: left - (row.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
    }
  }, [id]);

  const pick = (dir: number) => {
    const i = EXPS.findIndex((e) => e.id === id);
    const next = EXPS[(i + dir + EXPS.length) % EXPS.length];
    setId(next.id);
    chipsRef.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus({ preventScroll: true });
  };

  return (
    <div className={styles.lab} data-embedded={embedded || undefined}>
      {!embedded && <BackLink className={styles.back} />}

      <div className={styles.area}>
        {isField(id) ? (
          <GravityText bare mode={id} />
        ) : (
          /* Keyed, so each one starts fresh when you come back to it. */
          <div key={id} style={{ display: "contents" }}>
            {exp.render()}
          </div>
        )}
      </div>

      <div className={styles.picker}>
        <div
          ref={chipsRef}
          className={styles.chips}
          role="radiogroup"
          aria-label="How the cursor meets the text"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              pick(1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              pick(-1);
            }
          }}
        >
          {EXPS.map((e) => (
            <button
              key={e.id}
              type="button"
              role="radio"
              data-id={e.id}
              aria-checked={e.id === id}
              tabIndex={e.id === id ? 0 : -1}
              className={styles.chip}
              onClick={() => setId(e.id)}
            >
              {e.label}
            </button>
          ))}
        </div>
        <p className={styles.caption} aria-live="polite">
          {exp.line}
        </p>
      </div>
    </div>
  );
}
