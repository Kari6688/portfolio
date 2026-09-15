export type BrandPiece = {
  label: string;
  /** Size of the slot, in canvas units. */
  w: number;
  h: number;
  /** Where it rests on the canvas, in canvas units from the top left. */
  x: number;
  y: number;
  note?: string;
  /** Shown when the piece is opened. */
  blurb: string;
};

/**
 * Brand work, laid out as a board rather than a run: every piece has a
 * resting place on one large canvas that you pan around, and each can be
 * picked up and put somewhere else. Coordinates are canvas units — the
 * board scales them to the viewport, so the arrangement holds its shape at
 * any size instead of being reflowed.
 */
export const brandPieces: BrandPiece[] = [
  {
    label: "Identity — mark studies",
    note: "2026",
    x: 120, y: 180, w: 240, h: 300,
    blurb:
      "Forty-odd marks drawn down to three, then three down to one. The survivors all held at 16px and still read at a hundred feet.",
  },
  {
    label: "Editorial system",
    note: "2025",
    x: 420, y: 60, w: 300, h: 380,
    blurb:
      "A grid, three text sizes and one rule about where images may bleed. Enough structure that a non-designer can set a page and it still looks like us.",
  },
  {
    label: "Type specimen",
    note: "2025",
    x: 780, y: 250, w: 260, h: 180,
    blurb:
      "Every weight and size the brand is allowed to use, printed at actual size so the decision is made with paper rather than a screen.",
  },
  {
    label: "Packaging",
    note: "2024",
    x: 1100, y: 90, w: 230, h: 310,
    blurb:
      "Structural and surface design for a six-product line, built so the smallest box carries the same hierarchy as the largest.",
  },
  {
    label: "Motion frames",
    note: "2026",
    x: 1390, y: 320, w: 280, h: 200,
    blurb:
      "Key frames for the identity in motion — how the mark assembles, how it rests, and how long it is allowed to take.",
  },
  {
    label: "Poster series",
    note: "2024",
    x: 1730, y: 120, w: 240, h: 340,
    blurb:
      "Six posters on one grid, each testing how far the system bends before it stops being recognisable.",
  },
  {
    label: "Wordmark",
    note: "2025",
    x: 2030, y: 380, w: 250, h: 210,
    blurb:
      "Drawn rather than set. The spacing is optical, so it holds together at sizes where metric kerning falls apart.",
  },
  {
    label: "Colour studies",
    note: "2026",
    x: 160, y: 560, w: 280, h: 260,
    blurb:
      "Pairings tested against contrast thresholds before anything else, so the palette that shipped was already accessible.",
  },
  {
    label: "Signage",
    note: "2024",
    x: 500, y: 530, w: 240, h: 190,
    blurb:
      "Wayfinding for a building with no straight corridors. The type scale is set by walking distance, not by the size of the panel.",
  },
  {
    label: "Iconography",
    note: "2025",
    x: 800, y: 490, w: 220, h: 280,
    blurb:
      "A set built on one stroke weight and one corner radius, so a new icon drawn next year still belongs to it.",
  },
  {
    label: "Merch",
    note: "2024",
    x: 1080, y: 470, w: 270, h: 300,
    blurb:
      "The identity applied where it gets worn, washed and faded — which is the real test of a one-colour mark.",
  },
  {
    label: "Exhibition graphics",
    note: "2026",
    x: 1410, y: 590, w: 250, h: 200,
    blurb:
      "Large-format work for a room people move through, where the reading distance changes every few steps.",
  },
  {
    label: "Brand guidelines",
    note: "2025",
    x: 1720, y: 530, w: 230, h: 320,
    blurb:
      "Short enough to be read. Every rule earns its place by naming the thing that goes wrong without it.",
  },
  {
    label: "Illustration",
    note: "2024",
    x: 2010, y: 660, w: 260, h: 220,
    blurb:
      "A drawing style that sits beside the photography instead of competing with it — same palette, looser hand.",
  },
];
