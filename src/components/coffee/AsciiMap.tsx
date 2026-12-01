"use client";

import { useEffect, useMemo, useState, type ComponentType } from "react";

type Art = { cols: number; rows: number; art: string };
type GlintProps = {
  name: string;
  text: string;
  cols: number;
  rows: number;
  className?: string;
};

/**
 * A city's ascii map.
 *
 * It is plain text first — a <pre> in the server's HTML, there from the
 * first byte — and the animation (ascii.rest and its glint, in
 * AsciiGlint) is fetched once the page is up, in a chunk of its own, so
 * the page's first load carries none of it. The still map is the same
 * text the animation starts from, so the swap does not move a character.
 */
export default function AsciiMap({
  name,
  art,
  className,
}: {
  name: string;
  art: Art;
  className?: string;
}) {
  /* Every row to the full width, so the block is exactly cols × rows. */
  const text = useMemo(
    () => art.art.split("\n").map((row) => row.padEnd(art.cols)).join("\n"),
    [art],
  );

  const [Glint, setGlint] = useState<ComponentType<GlintProps> | null>(null);
  useEffect(() => {
    let live = true;
    import("./AsciiGlint").then((m) => {
      if (live) setGlint(() => m.default);
    });
    return () => {
      live = false;
    };
  }, []);

  if (Glint) {
    return (
      <Glint name={name} text={text} cols={art.cols} rows={art.rows} className={className} />
    );
  }
  return (
    <pre className={className} role="img" aria-label={`Map of ${name}`}>
      {text}
    </pre>
  );
}
