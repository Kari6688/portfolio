"use client";

import { useDialKit } from "dialkit";

/**
 * The dials for the handwriting page (open it with ?dials). The defaults
 * here are what a visitor sees, so a look that is settled on goes in here.
 */
export function useDials(replay: () => void) {
  return useDialKit(
    "Handwriting",
    {
      colours: {
        pencil: { type: "color", default: "#161616" },
        paper: { type: "color", default: "#f3f3f3" },
        type: { type: "color", default: "#161616" },
      },
      writing: {
        /* Times the size it is given for its length. */
        size: [0.51, 0.3, 2, 0.01],
        tilt: [0, -20, 20, 0.5],
        /* More of a slant than it was written with, or less. */
        lean: [0, -30, 30, 1],
        /* In ems. The joins overlap, so less holds and more pulls them apart. */
        letterSpace: [-0.05, -0.05, 0.3, 0.005],
        wordSpace: [0, -0.1, 1, 0.01],
        lineHeight: [1.35, 0.7, 2.2, 0.01],
        align: { type: "select", options: ["left", "center", "right"], default: "center" },
        /* Percent of its own box. */
        across: [0, -50, 50, 1],
        down: [0, -100, 100, 1],
      },
      pencil: {
        /* Thousandths of the size, laid round the outside. */
        weight: [7, 0, 40, 1],
        pressure: [1, 0.1, 1, 0.01],
        /* On top of the grain already in the letters. */
        wear: [0.04, 0, 1, 0.01],
        grainSize: [1.5, 0.8, 8, 0.1],
        /* In px at the size one word is on a desktop, and less as it shrinks. */
        rough: [4.5, 0, 30, 0.5],
        smudge: [0.2, 0, 6, 0.1],
      },
      motion: {
        speed: [0.45, 0.15, 4, 0.05],
        /* ms off the paper between two strokes */
        lift: [30, 0, 400, 5],
        replay: { type: "action", label: "Write it again" },
      },
      page: {
        typeface: {
          type: "select",
          options: ["Editorial Old", "Neue Montreal", "NeueBit", "Karima Hand"],
          default: "Editorial Old",
        },
        smallType: [1, 0.6, 2, 0.01],
        paragraph: [1, 0.5, 2, 0.01],
        alphabetSize: [1, 0.6, 1.8, 0.01],
        alphabet: true,
        about: true,
      },
      words: {
        _collapsed: true,
        label: "Typeface,",
        name: "Karima Hand",
        medium: "Pencil on paper",
        date: "December 2026",
        paragraph:
          "I wrote a page of words in pencil, Apricot to Zebra. Each letter was cut out of a word with the stroke that leads to the next one still on it, so they join up again when you type.",
      },
    },
    {
      id: "handwriting",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("replay")) replay();
      },
    },
  );
}

type Pencil = { wear: number; grainSize: number; rough: number; smudge: number };

/** The numbers for the pencil's filter, or nothing when it has no work to do. */
export function inkFilter({ wear, grainSize, rough, smudge }: Pencil) {
  if (!wear && !rough && !smudge) return null;
  return {
    fine: 1 / (grainSize * 2),
    rough,
    soft: smudge,
    /* Where the noise is cut: 0 keeps all of it, 1 leaves only flecks. */
    cut: wear ? -12 * (0.16 + 0.46 * wear) : 13,
  };
}
