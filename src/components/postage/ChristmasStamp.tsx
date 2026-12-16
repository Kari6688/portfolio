"use client";

import { borders } from "./art";
import { christmasInks, christmasMotifs, wordsFor, type XmasStamp } from "./christmas";
import { type Press } from "./defaults";
import { tunedBorder, tunedInk, tunedMotif, XMAS_TUNE, type XmasTune } from "./christmasTune";
import PostageStamp from "./PostageStamp";

/**
 * A Christmas stamp from its settings: the one thing another page needs
 * to put one down. The postcard (day 19) decodes a stamp from its link
 * with `decodeXmas` and draws it with this; the same settings are the
 * same print, pinholes and all.
 *
 * The postmark is not part of the stamp: it lands across the stamp and
 * whatever the stamp is stuck to, so it is its own piece (./Postmark).
 */
export default function ChristmasStamp({
  stamp,
  tune = XMAS_TUNE,
  press = tune.press,
  className,
  printClass,
}: {
  stamp: XmasStamp;
  /** The presets' numbers; Karima's settings unless the dials say otherwise. */
  tune?: XmasTune;
  press?: Press;
  className?: string;
  printClass?: string;
}) {
  const border = borders[stamp.b] ?? borders[0];
  const motif = christmasMotifs[stamp.m] ?? christmasMotifs[0];
  const ink = christmasInks[stamp.k] ?? christmasInks[0];
  return (
    <PostageStamp
      border={tunedBorder(border, tune.borders[border.id])}
      motif={tunedMotif(motif, tune.motifs[motif.id])}
      ink={tunedInk(ink, tune.inks[ink.id])}
      seed={stamp.seed}
      press={press}
      caption={wordsFor(stamp)}
      className={className}
      printClass={printClass}
    />
  );
}
