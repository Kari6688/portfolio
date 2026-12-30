/** Where a book stands. "tbr" is Karima's own list: visitors are never sent it. */
export const shelves = ["read", "reading", "tbr"] as const;
export type Shelf = (typeof shelves)[number];

export type Cover = { src: string; w: number; h: number };

export type WallBook = {
  slug: string;
  title: string;
  author: string;
  shelf: Shelf;
  /** When it was finished, as far as is known: 2026, 2026-12 or 2026-12-20. */
  read?: string;
  /** 1 to 5 */
  rating?: number;
  favorite?: boolean;
  review?: string;
  /** What it is, in one sentence. Written in src/data/library.ts. */
  note?: string;
  cover?: Cover;
  /** For the cover drawn when there is no picture of one. */
  ground: string;
  ink: string;
  /** Who recommended it. For Karima only. */
  from?: string;
  /** When it was added in the app, ISO. */
  added?: string;
  /** In src/data/library.ts, so the app can change it but not delete it. */
  builtIn?: boolean;
};

export type Recommendation = {
  id: string;
  title: string;
  from: string;
  at: string;
};

export type Found = {
  key: string;
  title: string;
  author: string;
  year?: number;
  cover?: { thumb: string; full: string };
};

/** What is being read, then the latest finished, then the ones with no date. */
export function order(a: WallBook, b: WallBook) {
  const now = Number(b.shelf === "reading") - Number(a.shelf === "reading");
  return (
    now ||
    (b.read ?? "").localeCompare(a.read ?? "") ||
    (b.added ?? "").localeCompare(a.added ?? "")
  );
}
