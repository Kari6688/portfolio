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
   * Gated work. The card asks for a password instead of opening — for
   * client work still under wraps.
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
   * The card's own ground, as the art's own background colour. A cover
   * that is contained rather than cropped sits in a band, and the band
   * has to be the art's colour or a seam shows where the art ends.
   */
  ground?: string;
  /**
   * Held back until hover: the project's title. The card at rest is the
   * artwork; this is what it is called, printed on the second look.
   */
  tags?: string[];
  blurb?: string;
};

/**
 * The four cards, in the order the design sets them.
 *
 * The grid is two columns of two, and the columns are different heights:
 * Shipment Protection is the tall one on the left, the claim form is the
 * short one on the right, and the two below them take what is left. So
 * the order here is column-major — left column, then right — rather than
 * the reading order a single run of cards would use.
 */
/**
 * The four cards, in the order the design sets them.
 *
 * The grid is two columns of two, and the columns are different heights:
 * the left one runs tall then short, the right short then tall. So the
 * order here is column-major — left column, then right — rather than the
 * reading order a single run of cards would use.
 *
 * Rebates leads it. It and Shipment Protection changed places: the
 * membership flow is the piece that opens the work now, and protection
 * takes the short card under it.
 */
/**
 * The four cards, in the order the design sets them.
 *
 * The grid is two columns of two and the columns are different heights:
 * the left runs tall then short, the right short then tall. So the order
 * here is column-major — left column, then right — rather than the
 * reading order a single run of cards would use.
 *
 * Rebates opens the work with the claim form under it; Shipment
 * Protection heads the right column, over the internal tools.
 */
export const work: WorkCard[] = [
  {
    slug: "rebates",
    title: "Rebates — Designing trust into a high-converting acquisition flow",
    caption: "Building 0→1 in ambiguity",
    metric: "+27%",
    year: "2025",
    href: "/work/rebates",
    ground: "#f2f2f2",
    video: {
      src: "/video/rebates-cover.mp4",
      webm: "/video/rebates-cover.webm",
      still: "/img/rebates/cover-still.jpg",
      alt: "The Rebates signup, with each step of the welcome offer called out beside it",
    },
    tags: ["0→1", "Acquisition", "Activation"],
    blurb: "Rebates — Designing trust into a high-converting acquisition flow",
  },
  {
    slug: "claims",
    title: "Claims — Turning complex logic into a simple claims experience",
    caption: "The claim form",
    metric: "~50%",
    year: "2026",
    href: "/work/claims",
    ground: "#f2f2f2",
    video: {
      src: "/video/claim-card.mp4",
      webm: "/video/claim-card.webm",
      still: "/img/protection/claim-card-still.jpg",
      alt: "The first step of the claim form, asking the reason for the claim",
    },
    tags: ["Claims", "Eligibility logic"],
    blurb: "Claims — Turning complex logic into a simple claims experience",
  },
  {
    slug: "protection",
    title: "Protection — From one feature to a scalable protection suite",
    caption: "Protection, 0→1 to scale",
    metric: "+27.8%",
    year: "2026",
    href: "/work/protection",
    ground: "#f2f2f2",
    video: {
      src: "/video/sp-card.mp4",
      webm: "/video/sp-card.webm",
      still: "/img/protection/sp-card-still.jpg",
      alt: "The Shipment Protection page, with lost, stolen and damaged shown as covered beside it",
    },
    tags: ["0→1", "Claims", "Protection Hub"],
    blurb: "Protection — From one feature to a scalable protection suite",
  },
];

/**
 * The gated card. It is not in `work` because it does not behave like
 * one: there is no page behind it, so it opens a password prompt rather
 * than a link, and its art is a folder standing on a painting rather than
 * a screen on a coloured ground.
 */
export const internal = {
  slug: "internal-tools",
  client: "Super.com",
  title: "Building internal tools with AI",
  alt: "A folder of Super.com internal tools, closed and locked",
};
