export type WorkCard = {
  slug: string;
  title: string;
  /** Small caption printed on the card, as in the Figma. */
  caption: string;
  /** Right-aligned metric printed beside the caption. */
  metric?: string;
  year: string;
  href?: string;
  /**
   * Gated work. The card frosts its art on hover and asks for a password
   * instead of offering to open — for client work still under wraps.
   */
  locked?: boolean;
  /** Artwork for the card, in place of the drawn composition. */
  image?: { src: string; alt: string };
  /**
   * A cover that moves. `still` is what renders before hydration and what
   * stays for anyone who has asked for less motion, so it has to read on
   * its own — a frame from the middle of the clip, not its first.
   */
  video?: { src: string; webm?: string; still: string; alt: string };
  /**
   * Held back until hover: what the work was, and what it did. The card at
   * rest is the artwork and its title — this is the second look.
   */
  tags?: string[];
  blurb?: string;
};

/** The large rectangle in the centre: the lead case study. */
export const featured: WorkCard = {
  slug: "rebates",
  title: "Designing trust into a high-converting membership flow",
  caption: "Building 0→1 in ambiguity",
  metric: "+27%",
  year: "2025",
  href: "/work/rebates",
  video: {
    src: "/video/rebates-cover.mp4",
    webm: "/video/rebates-cover.webm",
    still: "/img/rebates/cover-still.jpg",
    alt: "Three Rebates screens — the offer, the reward progress, and the Hub",
  },
  tags: ["0→1", "Acquisition", "Activation"],
  blurb: "Payment disputes under 1%, without hiding the membership",
};

/** The two rectangles down the right: the other case studies. */
export const work: WorkCard[] = [
  {
    slug: "protection",
    title: "Building a protection product from 0→1 to scale",
    caption: "Protection, 0→1 to scale",
    metric: "+27.8%",
    year: "2026",
    href: "/work/protection",
    video: {
      src: "/video/protection-cover.mp4",
      webm: "/video/protection-cover.webm",
      still: "/img/protection/cover-still.jpg",
      alt: "Lost in transit, stolen and damaged all marked covered, beside the claim steps in the app",
    },
  },
  {
    slug: "claims",
    title: "Turning a policy into a claim form people can finish",
    caption: "The claim form",
    metric: "~50%",
    year: "2026",
    href: "/work/claims",
  },
];

/** The two squares underneath are personal projects. */
export const personal: WorkCard[] = [
  { slug: "hub", title: "Rewards surface studies", caption: "Rewards surface", year: "2026", href: "/kitchen" },
  { slug: "system", title: "Tokens & primitives", caption: "Tokens & primitives", year: "2025", href: "/kitchen" },
];
