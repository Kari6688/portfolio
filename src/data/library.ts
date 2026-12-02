/**
 * One book on the shelf.
 *
 * A book is a row in this file and nothing else — no asset is required to
 * add one. The spine and the cover are drawn from the colours and the type
 * here, so the shelf can grow the moment a book is read rather than when
 * someone gets round to photographing it. `cover` and `spine` are the
 * overrides for when a real photograph does exist — one each for the two
 * faces a book can show on a shelf.
 */
export type Book = {
  slug: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  format: string;
  pages: string;
  /** Why it is on the shelf. Two or three sentences. */
  note: string;
  /** Drawn spine and cover: ground, ink, and the band that runs the spine. */
  ground: string;
  ink: string;
  /** A real cover, when there is one. Overrides the drawn face. */
  cover?: { src: string; w: number; h: number };
  /** The spine, photographed. Drawn from the colours above when absent. */
  spine?: { src: string; w: number; h: number };
  /** Stands cover-out on the shelf rather than spine-out. */
  face?: boolean;
  /**
   * Starts a new shelf: this book goes on the next plank down and the
   * one before it ends the row above, however much room was left.
   *
   * Without it the shelf fills and wraps on its own, which is what a
   * shelf does. With it a row can be held short on purpose — two covers
   * facing out on a plank of their own, say.
   */
  startsShelf?: boolean;
  /** Read, or on the pile. */
  status?: "reading" | "shelved";
};

/**
 * The library, in the order it was read.
 *
 * The shelf does not stand them in this order — it puts whatever is being
 * read now in the middle and sets the rest around it — so this list can
 * stay the plain record of what was picked up when.
 *
 * Years and extents are the edition on the shelf rather than the first
 * printing, which for most of these is decades earlier; where the two
 * differ the note says so.
 */
export const library: Book[] = [
  {
    slug: "design-as-art",
    title: "Design as Art",
    author: "Bruno Munari",
    publisher: "Penguin Modern Classics",
    year: "2008",
    format: "Paperback",
    pages: "224 pages",
    note: "Short pieces on lamps, forks, oranges and the shape of a letter, written in 1966 and still the least precious thing anyone has said about the job. Munari's argument is that design is ordinary work done attentively.",
    ground: "#ebe9df",
    ink: "#19181a",
    cover: { src: "/img/library/design-as-art.webp", w: 608, h: 1000 },
    status: "shelved",
  },
  {
    slug: "after-dark",
    title: "After Dark",
    author: "Haruki Murakami",
    publisher: "Vintage",
    year: "2008",
    format: "Paperback",
    pages: "256 pages",
    note: "One night in Tokyo, told almost in camera directions. The whole book runs between midnight and dawn and keeps checking the clock, which is what makes the hours feel as long as they do.",
    ground: "#cf6a86",
    ink: "#2b161f",
    cover: { src: "/img/library/after-dark.webp", w: 306, h: 500 },
    status: "shelved",
  },
  {
    slug: "the-employees",
    title: "The Employees",
    author: "Olga Ravn",
    publisher: "Lolli Editions",
    year: "2020",
    format: "Paperback",
    pages: "136 pages",
    note: "A workplace novel told entirely in employee statements aboard a ship, half the crew human and half not. It is a book about objects and what people need from them, which is a strange and useful thing to read as a designer.",
    ground: "#dde5e8",
    ink: "#1b2b33",
    status: "shelved",
  },
  {
    slug: "never-known-men",
    title: "I Who Have Never Known Men",
    author: "Jacqueline Harpman",
    publisher: "Vintage Classics",
    year: "2019",
    format: "Paperback",
    pages: "208 pages",
    note: "Forty women in a cage underground, and a narrator who has no memory of anything before it. Written in 1995 and almost unbearably patient about how a person builds a world out of nothing to go on.",
    ground: "#e04a2f",
    ink: "#fdf4e7",
    cover: { src: "/img/library/never-known-men.webp", w: 254, h: 387 },
    status: "shelved",
  },
  {
    slug: "a-quiet-place",
    title: "A Quiet Place",
    author: "Seichō Matsumoto",
    publisher: "Bitter Lemon Press",
    year: "2016",
    format: "Paperback",
    pages: "224 pages",
    note: "A civil servant's wife dies in a backstreet a long way from anywhere she should have been, and the case is really his slow reconstruction of a marriage. Matsumoto is better on salarymen than on the crime.",
    ground: "#232531",
    ink: "#f0e7dc",
    cover: { src: "/img/library/a-quiet-place.webp", w: 645, h: 1000 },
    status: "shelved",
  },
  {
    slug: "the-door",
    title: "The Door",
    author: "Magda Szabó",
    publisher: "Vintage Classics",
    year: "2005",
    format: "Paperback",
    pages: "272 pages",
    note: "A writer and the housekeeper who will not be known by her. Twenty years of two people getting each other wrong, and the only novel I can think of where a locked door carries the whole argument.",
    ground: "#d9a52c",
    ink: "#2b1f10",
    status: "reading",
  },
];
