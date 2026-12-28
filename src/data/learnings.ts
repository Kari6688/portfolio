import { released } from "./released";

/**
 * What the learnings page (/learnings, advent day 31) is made of, apart
 * from the links, which are the shelf's (./shelf.ts).
 *
 * ── Adding a takeaway ───────────────────────────────────────────────
 * Add one line to `takeaways` and push:
 *
 *   { day: 7, text: "What the cat taught me." },
 *   { text: "Something about the whole month." },
 *
 * With a `day` it is pinned under that day in the log as well. The words
 * are Karima's, always: nobody writes one for her. While the list is
 * empty the page leaves Takeaways out.
 *
 * ── Adding an update ────────────────────────────────────────────────
 * Challenge days add themselves when they are released. Anything else
 * worth a line goes in `updates`. The bars are ./activity.json; run
 * `node scripts/learnings-activity.mjs` to bring them up to date.
 */

/** The page is in search once day 31 is open. It is linked already, from the notes, Writing and Echoes. */
export const LEARNINGS_LIVE = released.has(31);

export type Takeaway = { text: string; day?: number };

export const takeaways: Takeaway[] = [];

export type UpdateKind = "Challenge" | "Portfolio" | "Skills" | "Echoes";

export type Update = {
  /** yyyy-mm-dd */
  date: string;
  title: string;
  kind: UpdateKind;
  href?: string;
};

export const updates: Update[] = [
  { date: "2026-09-06", kind: "Portfolio", title: "The 2026 portfolio goes up, with a corner you can peel", href: "/" },
  { date: "2026-09-07", kind: "Portfolio", title: "Two more case studies" },
  { date: "2026-09-15", kind: "Portfolio", title: "The page turn goes on dials, to be tuned by hand" },
  { date: "2026-09-22", kind: "Portfolio", title: "The whole site scales with the display" },
  { date: "2026-09-29", kind: "Portfolio", title: "A library, spines that open into covers", href: "/library" },
  { date: "2026-10-22", kind: "Portfolio", title: "An About page with a pile on it", href: "/about" },
  { date: "2026-10-28", kind: "Portfolio", title: "The menu moves into the margin" },
  { date: "2026-11-05", kind: "Portfolio", title: "Project cards lean towards the pointer", href: "/" },
  { date: "2026-11-07", kind: "Portfolio", title: "Shipment Protection, rewritten" },
  { date: "2026-11-08", kind: "Portfolio", title: "The homepage, rebuilt as four cards", href: "/" },
  { date: "2026-11-10", kind: "Portfolio", title: "A page for the internal tools" },
  { date: "2026-11-12", kind: "Portfolio", title: "The brand page becomes a collage", href: "/brand" },
  { date: "2026-11-28", kind: "Challenge", title: "The calendar goes up, a few days early", href: "/31" },
  { date: "2026-12-06", kind: "Skills", title: "Emil Kowalski's design and animation skills join the toolkit" },
  { date: "2026-12-14", kind: "Portfolio", title: "The page turn curls the real page", href: "/" },
  { date: "2026-12-15", kind: "Portfolio", title: "Notes and writing get a home", href: "/learnings#notes" },
  { date: "2026-12-16", kind: "Echoes", title: "Echoes moves out into an app of its own", href: "https://echoes-xyz.vercel.app" },
];
