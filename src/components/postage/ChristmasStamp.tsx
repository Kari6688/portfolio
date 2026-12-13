"use client";

import { borders } from "./art";
import { christmasInks, christmasMotifs, wordsFor, type XmasStamp } from "./christmas";
import { PRESS, type Press } from "./defaults";
import PostageStamp from "./PostageStamp";

/**
 * A Christmas stamp from its settings: the one thing another page needs
 * to put one down. The postcard (day 20) decodes a stamp from its link
 * with `decodeXmas` and draws it with this; the same settings are the
 * same print, pinholes and all.
 *
 * The postmark is not part of the stamp: it lands across the stamp and
 * whatever the stamp is stuck to, so it is its own piece (./Postmark).
 */
export default function ChristmasStamp({
  stamp,
  press = PRESS,
  className,
  printClass,
}: {
  stamp: XmasStamp;
  press?: Press;
  className?: string;
  printClass?: string;
}) {
  return (
    <PostageStamp
      border={borders[stamp.b] ?? borders[0]}
      motif={christmasMotifs[stamp.m] ?? christmasMotifs[0]}
      ink={christmasInks[stamp.k] ?? christmasInks[0]}
      seed={stamp.seed}
      press={press}
      caption={wordsFor(stamp)}
      className={className}
      printClass={printClass}
    />
  );
}
