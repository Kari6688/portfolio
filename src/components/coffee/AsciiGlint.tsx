"use client";

import { useMemo } from "react";
import { Ascii } from "ascii.rest/react";
import { glint } from "ascii.rest/kit";
import type { Piece } from "ascii.rest";

/**
 * The live half of AsciiMap: the map played by ascii.rest, with a glint
 * crossing it now and then.
 *
 * The map is wrapped as a piece of a fixed size — its exact columns and
 * rows, every row padded to the full width — because handed plain text
 * the kit trims the margins, and a map one row shorter puts every pin a
 * row off its street. glint() then sweeps a band of slashes through the
 * dense characters for a couple of seconds in every eight; between
 * sweeps each frame is the map exactly, the same text AsciiMap shows
 * before this loads, so nothing moves when it takes over.
 *
 * ascii.rest holds it still for anyone who asks for reduced motion, and
 * pauses it off screen.
 */
export default function AsciiGlint({
  name,
  text,
  cols,
  rows,
  className,
}: {
  name: string;
  text: string;
  cols: number;
  rows: number;
  className?: string;
}) {
  /* Made once per city: a new piece every render would restart it. */
  const piece = useMemo<Piece>(() => {
    const map: Piece = {
      meta: { name, category: "nature", note: `a map of ${name}`, cols, rows, fps: 24 },
      default: () => () => text,
    };
    return glint(map, { every: 8, first: 1.5, name });
  }, [name, text, cols, rows]);

  return <Ascii piece={piece} className={className} label={`Map of ${name}`} />;
}
