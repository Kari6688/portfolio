/** What a note hangs on: some words, or a spot on a picture. */
export type Anchor =
  | {
      kind: "text";
      quote: string;
      /** The words either side, which tell two of the same line apart. */
      before: string;
      after: string;
    }
  | {
      kind: "image";
      /** The picture's own path. */
      src: string;
      /** Where on it, as fractions of its size. */
      x: number;
      y: number;
    };

export type Mark = "underline" | "circle" | "bracket";

/** A drawing is strokes, each a flat run of x, y in a 240 by 120 box. */
export type Drawing = number[][];

export type Note = {
  id: string;
  by: "karima" | "you";
  anchor: Anchor;
  mark: Mark;
  text: string;
  drawing?: Drawing;
};

export type Box = { x: number; y: number; w: number; h: number };

/** Where an anchor is on the page now, against the annotated element. */
export type Spot = {
  lines: Box[];
  /** The point, for a picture. */
  at?: { x: number; y: number };
  /** False while the block it is in has yet to scroll into view. */
  shown: boolean;
};
