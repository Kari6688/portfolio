export type WorkCard = {
  slug: string;
  title: string;
  /** Small caption printed under the card, as in the Figma. */
  caption: string;
  /** Right-aligned metric printed beside the caption. */
  metric?: string;
  year: string;
  /** Featured cards get the large blue treatment on the homepage. */
  featured?: boolean;
  /** Cards without a case study behind them are not clickable yet. */
  href?: string;
};

/**
 * The homepage composition in the Figma is: one large featured card, two
 * tall cards down the right, and three small cards in a row underneath.
 */
export const featured: WorkCard = {
  slug: "exa",
  title: "The world's most powerful search",
  caption: "Exa — brand & product surface",
  year: "2026",
  featured: true,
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
  },
];

export const smallWork: WorkCard[] = [
  { slug: "hub", title: "Rebates Hub", caption: "Rewards surface", year: "2026" },
  { slug: "system", title: "Design system", caption: "Tokens & primitives", year: "2025" },
  { slug: "kitchen", title: "Kitchen", caption: "Experiments", year: "2026" },
];
