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

export type Tool = "move" | "pencil" | "type" | "eraser";

/** A line drawn straight on the page: x, y and press, over and over,
    measured from the middle of the words it was made on. */
export type Stroke = { color: string; width: number; pts: number[] };

/** A drawing is strokes, each a flat run of x, y in a 240 by 120 box. */
export type Drawing = number[][];

export type Note = {
  id: string;
  /** "them" is a visitor, once their notes have been sent and she is reading. */
  by: "karima" | "you" | "them";
  anchor: Anchor;
  /** "ink" is one put straight on the page: strokes, or words at a place. */
  mark: Mark | "ink";
  text: string;
  drawing?: Drawing;
  ink?: Stroke[];
  /** Where typed words start, from the middle of what they are beside. */
  place?: { x: number; y: number };
  /** A margin note that has been moved out of its column, likewise. */
  moved?: { x: number; y: number };
  color?: string;
  /** Times the ordinary size. */
  size?: number;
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

/** A set of notes a visitor sent, as it is listed. */
export type SentLine = {
  id: string;
  /** When, ISO. */
  at: string;
  study: string;
  /** Whatever name or address they left, if any. */
  from: string;
  phone: boolean;
  count: number;
};

export type Sent = SentLine & { notes: Note[] };
