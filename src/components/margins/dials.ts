"use client";

import type { CSSProperties } from "react";
import { useDialKit } from "dialkit";

/**
 * The dials for writing in the margins (open /margins, or a case study,
 * with ?dials). They only change the browser they are turned in: what a
 * visitor gets is the defaults here, so a setting that is settled on goes
 * in here.
 */
export function useDials() {
  return useDialKit(
    "Margins",
    {
      /* What the floating pencil does. With both off, it still draws. */
      pencil: {
        draw: true,
        type: true,
        line: [6, 1, 20, 0.1],
        /* How much of the paper shows through the line, and how ragged it is. */
        grain: [0.4, 0, 1, 0.01],
        rough: [2.5, 0, 10, 0.1],
      },
      colours: {
        blue: { type: "color", default: "#2600ff" },
        red: { type: "color", default: "#d9402b" },
        green: { type: "color", default: "#2c8a57" },
        yellow: { type: "color", default: "#ffcf24" },
      },
      /* The ways to leave a mark by selecting words. With all three off, underline stays. */
      marks: {
        underline: true,
        circle: true,
        bracket: true,
      },
      note: {
        writing: true,
        drawing: true,
        longest: [600, 40, 1000, 20],
      },
      hand: {
        pencil: { type: "color", default: "#3d3a3a" },
        /* In px at the page's ordinary type size. */
        size: [27, 16, 48, 0.5],
        lineHeight: [1.3, 0.9, 2, 0.01],
        /* Thousandths of the size. */
        letterSpace: [-50, -120, 60, 1],
        weight: [7, 0, 40, 1],
        markLine: [1.6, 0.6, 5, 0.1],
        drawingLine: [1.8, 0.6, 6, 0.1],
      },
      words: {
        start: "Write in the margin",
        draw: "Draw anywhere on the page",
        scroll: "Two fingers to scroll",
        move: "Click something you made to move it",
        type: "Click anywhere and write",
        placeholder: "Write a note",
        send: "Send to Karima",
      },
    },
    { id: "margins", persist: true },
  );
}

export type Dials = ReturnType<typeof useDials>;

export const handStyle = (hand: Dials["hand"]) =>
  ({
    "--yours": hand.pencil,
    "--note-size": `${hand.size / 16}rem`,
    "--note-leading": hand.lineHeight,
    "--note-space": `${hand.letterSpace / 1000}em`,
    "--note-weight": `${hand.weight / 1000}em`,
    "--mark-line": hand.markLine,
    "--drawing-line": hand.drawingLine,
  }) as CSSProperties;
