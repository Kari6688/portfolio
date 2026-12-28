import { opensAt } from "@/data/advent";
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

/** From /resume.pdf, in the order it has them. */
export const skills = [
  "User research",
  "Usability testing",
  "Prototyping",
  "Brand identity",
  "Design systems",
  "Journey mapping",
  "Wireframing",
  "Accessibility",
  "Visual design",
];

/**
 * The projects on the back of the card, each a link to the whole story.
 * The words and figures are the ones in the case studies, on /brand and
 * on /resume.pdf. `ground` marks a picture that is a screen on pale
 * grey, which is laid on the accent colour so it has an edge.
 */
export const projects = [
  {
    name: "Rebates",
    href: "/work/rebates",
    art: "/img/rebates/cover-still.jpg",
    at: "69% 50%",
    ground: true,
    role: "Product designer",
    point: "Made the membership clear at signup, then guided people to their first reward.",
    figure: "<1%",
    impact: "disputed charges",
  },
  {
    name: "Claims",
    href: "/work/claims",
    art: "/img/protection/claim-card-still.jpg",
    at: "50% 78%",
    ground: true,
    role: "Product designer",
    point: "Turned policy rules into an in-app flow that adapts to each member.",
    figure: "~50%",
    impact: "fewer claims needing support review",
  },
  {
    name: "Protection",
    href: "/work/protection",
    art: "/img/protection/sp-card-still.jpg",
    at: "50% 50%",
    ground: true,
    role: "Product designer",
    point: "Took Shipment Protection from 0→1, then grew it into a hub.",
    figure: "+27.8%",
    impact: "trial signups",
  },
  {
    name: "Interaction challenge",
    href: "/31",
    art: "/img/hello/challenge.webp",
    at: "50% 50%",
    ground: false,
    role: "Idea, design and build",
    point: "One small idea a day through December, each one built to be used.",
    /* the real count is liveDays, below */
    figure: "",
    impact: "live so far",
  },
  {
    name: "Brand design",
    href: "/brand",
    art: "/img/brand/super-illustration.webp",
    at: "50% 60%",
    ground: false,
    role: "Brand designer",
    point: "Turned the Super.com slide deck into a library of reusable templates.",
    figure: "Org-wide",
    impact: "presentation template",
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

/** The challenge days that are open now: marked done, and their date has come. */
export const liveDays = () => [...released].filter((day) => opensAt(day) <= Date.now()).length;
