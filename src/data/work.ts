export type WorkCard = {
  slug: string;
  title: string;
  /** Small caption printed under the card, as in the Figma. */
  caption: string;
  /** Right-aligned metric printed beside the caption. */
  metric?: string;
  year: string;
  href?: string;
  /**
   * Gated work. The card veils its art on hover and asks for a password
   * instead of offering to open — for client work still under wraps.
   */
  locked?: boolean;
};

/** The three large rectangles across the top are the case studies. */
export const featured: WorkCard = {
  slug: "exa",
  title: "The world's most powerful search",
  caption: "Exa — brand & product surface",
  year: "2026",
  locked: true,
};

export const work: WorkCard[] = [
  {
    slug: "rebates",
    title: "Designing trust into a high-converting membership flow",
    caption: "Building 0→1 in ambiguity",
    metric: "+27%",
    year: "2025",
    href: "/work/rebates",
  },
  {
    slug: "magic-extractor",
    title: "One prompt for your whole workflow",
    caption: "Magic Extractor for macOS",
    metric: "0→1",
    year: "2026",
    locked: true,
  },
];

/** The three squares underneath are personal projects. */
export const personal: WorkCard[] = [
  { slug: "hub", title: "Rewards surface studies", caption: "Rewards surface", year: "2026", href: "/kitchen" },
  { slug: "system", title: "Tokens & primitives", caption: "Tokens & primitives", year: "2025", href: "/kitchen" },
  { slug: "kitchen", title: "Experiments", caption: "Experiments", year: "2026", href: "/kitchen" },
];
