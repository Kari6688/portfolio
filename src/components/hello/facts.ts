import { released } from "@/data/released";

/**
 * What the cover letter says, once, for every way of saying it.
 *
 * The dates and figures are the ones on /resume.pdf and in the case
 * studies; change them there and here together.
 */
export const ways = [
  { id: "badge", label: "Card", line: "Here’s my card." },
  { id: "library", label: "Library card", line: "One designer, ready to borrow." },
  { id: "pack", label: "Card pack", line: "Everything I do, in six cards." },
] as const;

export type Way = (typeof ways)[number]["id"];

export const isWay = (v: unknown): v is Way => ways.some((w) => w.id === v);

/** The colours a letter can be sent in, to sit near the company's own.
    Each is dark enough to carry white type. */
export const tints = [
  { name: "Blue", hex: "#2600ff" },
  { name: "Green", hex: "#0b6b4a" },
  { name: "Red", hex: "#c4281c" },
  { name: "Pink", hex: "#c81e78" },
  { name: "Purple", hex: "#6a35c9" },
  { name: "Black", hex: "#1a1a1c" },
] as const;

export const tintOf = (c: unknown) => {
  const n = Number(c);
  return Number.isInteger(n) && n >= 0 && n < tints.length ? n : 0;
};

const LONGEST = 28;

/**
 * A company name off a link. Letters, digits and the marks real names
 * use, and short: it is printed large on a page with Karima's name on
 * it, so it is not somewhere to put a sentence or an address.
 */
export const cleanName = (v: unknown) =>
  typeof v === "string"
    ? v
        .normalize("NFC")
        .replace(/[^\p{L}\p{M}\p{N} .&'’+!-]/gu, "")
        .replace(/\s+/g, " ")
        .slice(0, LONGEST)
    : "";

export const NAME_MAX = LONGEST;

export function linkFor(way: Way, company: string, tint: number) {
  const q = new URLSearchParams();
  const to = cleanName(company).trim();
  if (to) q.set("to", to);
  q.set("as", way);
  if (tint && way === "pack") q.set("c", String(tint));
  return `/hello?${q}`;
}

export const jobs = [
  { place: "Dynamite Group", role: "Graphic designer", out: "JUN 21", back: "JUN 22" },
  { place: "Gorski Group", role: "Lead designer", out: "JUN 22", back: "JUN 24" },
  { place: "Super.com", role: "Brand designer", out: "JUL 24", back: "JUL 25" },
  { place: "Super.com", role: "Product designer", out: "JUL 25", back: "" },
];

/**
 * The back of the card: three rows, and what each opens to. For every
 * piece, the one thing worth knowing, what she did and what came of it.
 * The words and figures are the ones in the case studies, on /brand and
 * on /resume.pdf. `ground` marks a picture that is a screen on pale
 * grey, which is laid on the accent colour so it has an edge.
 */
export const works = [
  {
    id: "growth",
    name: "Super.com growth team",
    line: "Three pieces of the Super+ membership, from first signup to getting a claim paid.",
    art: "/img/rebates/cover-still.jpg",
    ground: true,
    at: "69% 50%",
    items: [
      {
        name: "Rebates",
        href: "/work/rebates",
        cta: "Read the case study",
        art: "/img/rebates/cover-still.jpg",
        ground: true,
        at: "50% 50%",
        point: "Signup converted well but set the wrong expectations. I made the membership clear up front, then guided people to their first reward.",
        role: "Product designer, with 1 PM, 3 engineers and 1 content designer",
        figure: "<1%",
        impact: "disputed charges. App opens after signup went from 33% to 52%",
      },
      {
        name: "Claims",
        href: "/work/claims",
        cta: "Read the case study",
        art: "/img/protection/claim-card-still.jpg",
        ground: true,
        at: "50% 78%",
        point: "I replaced a third-party form with an in-app flow that turns the policy rules into questions that adapt to each member.",
        role: "Product designer, with 1 PM, 3 engineers and 1 ops lead",
        figure: "~50%",
        impact: "fewer claims needing support review",
      },
      {
        name: "Protection",
        href: "/work/protection",
        cta: "Read the case study",
        art: "/img/protection/sp-card-still.jpg",
        ground: true,
        at: "50% 50%",
        point: "I took Shipment Protection from 0→1, tested three ways to say what it is worth, then grew it into a hub for more benefits.",
        role: "Product designer, with 1 PM, 4 engineers and 1 data scientist",
        figure: "+27.8%",
        impact: "trial signups against control",
      },
    ],
  },
  {
    id: "experiments",
    name: "Personal experiments",
    line: "One small idea a day through December, each one built to be used.",
    art: "/img/bill/linocut.jpg",
    ground: false,
    at: "50% 50%",
    items: [
      {
        name: "Personal experiments",
        href: "/31",
        cta: "Play with them",
        art: "/img/bill/linocut.jpg",
        ground: false,
        at: "50% 50%",
        point: "Maps, stamps, a snow globe, a bill you can fold: each day asks one question and answers it with something you can touch.",
        role: "Idea, design and build",
        figure: String(released.size),
        impact: "live so far. One of them, Echoes, grew into an app of its own",
      },
    ],
  },
  {
    id: "brand",
    name: "Brand design",
    line: "Templates, icons, packaging and print, for Super.com and before it.",
    art: "/img/brand/super-illustration.webp",
    ground: false,
    at: "50% 60%",
    items: [
      {
        name: "Brand design",
        href: "/brand",
        cta: "See the brand work",
        art: "/img/brand/lom-boxes.webp",
        ground: false,
        at: "50% 50%",
        point: "At Super.com I turned the company slide deck into a library of reusable templates, and drew icons and social graphics.",
        role: "Brand designer at Super.com, after leading design at Gorski Group",
        figure: "Org-wide",
        impact: "presentation template, used across departments",
      },
    ],
  },
];

export const wins = [
  {
    id: "rebates",
    name: "Rebates",
    figure: "<1%",
    label: "disputed charges",
    href: "/work/rebates",
    art: "/img/rebates/cover-still.jpg",
    at: "68% 50%",
    tone: "#f7b7d9",
  },
  {
    id: "claims",
    name: "Claims",
    figure: "~50%",
    label: "less manual review",
    href: "/work/claims",
    art: "/img/protection/claim-card-still.jpg",
    at: "50% 100%",
    tone: "#ffd36b",
  },
  {
    id: "protection",
    name: "Protection",
    figure: "+27.8%",
    label: "trial signups",
    href: "/work/protection",
    art: "/img/protection/sp-card-still.jpg",
    at: "50% 50%",
    tone: "#a9d8ff",
  },
];

/** Smaller type for a longer name, so any name fits on one or two lines. */
export const fit = (name: string, big: number, small: number) => {
  const longest = Math.max(...name.split(" ").map((w) => w.length), name.length / 2);
  const t = Math.min(1, Math.max(0, (longest - 7) / 14));
  return big + (small - big) * t;
};
