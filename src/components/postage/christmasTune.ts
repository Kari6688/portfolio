/**
 * Day 18's presets, at Karima's settings.
 *
 * Every picture, ink and border, the press and the postmark has its own
 * numbers here. /christmas-stamps puts the ones for whatever is picked
 * on the dials panel (in development, or ?dials on a deployed build);
 * "Copy parameters" there gives the numbers to paste back into this
 * file, which is what everything else — the advent door, the postcard —
 * draws with.
 */

import { borders, type Border, type Ink, type Motif } from "./art";
import { christmasInks, christmasMotifs } from "./christmas";
import { PRESS, type Press } from "./defaults";

/** A picture: nudged and scaled inside its 200 × 200 box. */
export type MotifTune = { x: number; y: number; scale: number };
/** An ink: its colour, its paper, and whether it is pale on dark. */
export type InkTune = { ink: string; paper: string; light: boolean };
/** A border: where the picture sits, and the lettering. */
export type BorderTune = {
  artX: number;
  artY: number;
  artScale: number;
  captionY: number;
  captionSize: number;
  valueX: number;
  valueY: number;
  valueSize: number;
};
/** The postmark: where it comes down on the stamp, and its ink. */
export type MarkTune = {
  /** Width as a share of the stamp's, and its corner, in % of the stamp. */
  width: number;
  right: number;
  top: number;
  angle: number;
  ink: string;
  town: string;
  line: string;
};

/** A shadow: how far down it falls, how soft it is, how dark, and a
 *  tight contact shadow right under the edge. */
export type ShadowTune = { y: number; blur: number; opacity: number; contact: number };
/** The shadow of a peeled stamp: in the hand, and once stuck down. */
export type PeeledShadowTune = { held: ShadowTune; stuck: ShadowTune };

export type XmasTune = {
  press: Press;
  motifs: Record<string, MotifTune>;
  inks: Record<string, InkTune>;
  borders: Record<string, BorderTune>;
  mark: MarkTune;
  shadow: PeeledShadowTune;
};

const MOTIF: MotifTune = { x: 0, y: 0, scale: 1 };

export const XMAS_TUNE: XmasTune = {
  press: PRESS,
  motifs: Object.fromEntries(christmasMotifs.map((m) => [m.id, MOTIF])),
  inks: Object.fromEntries(christmasInks.map((k) => [k.id, { ink: k.ink, paper: k.paper, light: !!k.light }])),
  borders: Object.fromEntries(
    borders.map((b) => [
      b.id,
      {
        artX: b.art.x,
        artY: b.art.y,
        artScale: b.art.s,
        captionY: b.caption.y,
        captionSize: b.caption.size,
        valueX: b.value.x,
        valueY: b.value.y,
        valueSize: 22,
      },
    ]),
  ),
  mark: { width: 84, right: -6, top: 5, angle: -9, ink: "#2a2522", town: "North Pole", line: "Christmas post" },
  shadow: {
    held: { y: 14, blur: 22, opacity: 0.26, contact: 0.16 },
    stuck: { y: 4, blur: 8, opacity: 0.14, contact: 0.22 },
  },
};

/* ------------------------------------------- presets with their tune */

export function tunedMotif(m: Motif, t: MotifTune = XMAS_TUNE.motifs[m.id] ?? MOTIF): Motif {
  if (t.x === 0 && t.y === 0 && t.scale === 1) return m;
  return {
    ...m,
    draw: (f, c) =>
      `<g transform="translate(${100 + t.x} ${100 + t.y}) scale(${t.scale}) translate(-100 -100)">${m.draw(f, c)}</g>`,
  };
}

export function tunedInk(k: Ink, t: InkTune | undefined = XMAS_TUNE.inks[k.id]): Ink {
  return t ? { ...k, ink: t.ink, paper: t.paper, light: t.light } : k;
}

export function tunedBorder(b: Border, t: BorderTune | undefined = XMAS_TUNE.borders[b.id]): Border {
  if (!t) return b;
  return {
    ...b,
    art: { x: t.artX, y: t.artY, s: t.artScale },
    caption: { y: t.captionY, size: t.captionSize },
    value: { ...b.value, x: t.valueX, y: t.valueY, size: t.valueSize },
  };
}
