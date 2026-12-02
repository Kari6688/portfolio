/**
 * One book on the shelf.
 *
 * A book is a row in this file and nothing else — no asset is required to
 * add one. The spine and the cover are drawn from the colours and the type
 * here, so the shelf can grow the moment a book is read rather than when
 * someone gets round to photographing it. `cover` is the override for when
 * a real image does exist.
 */
export type Book = {
  slug: string;
  title: string;
  author: string;
  publisher: string;
  year: string;
  format: string;
  pages: string;
  /** What it is, in one sentence. */
  note: string;
  /** Drawn spine and cover: ground, ink, and the band that runs the spine. */
  ground: string;
  ink: string;
  /** A real cover, when there is one. Overrides the drawn face. */
  cover?: { src: string; w: number; h: number };
  /**
   * A real spine, when there is one. Overrides the drawn spine, and its
   * proportions set how thick the book stands on the shelf: a photograph
   * of a spine already knows how wide it is against how tall.
   */
  spine?: { src: string; w: number; h: number };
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
    slug: "the-employees",
    title: "The Employees",
    author: "Olga Ravn",
    publisher: "New Directions",
    year: "2022",
    format: "Paperback",
    pages: "144 pages",
    note: "A novel told in staff statements aboard a ship, about the objects people come to need.",
    ground: "#e5e8eb",
    ink: "#1b2b33",
    cover: { src: "/img/library/the-employees.webp", w: 611, h: 1000 },
    spine: { src: "/img/library/the-employees-spine.webp", w: 45, h: 1007 },
    status: "shelved",
  },
  {
    slug: "annihilation",
    title: "Annihilation",
    author: "Jeff VanderMeer",
    publisher: "FSG Originals",
    year: "2024",
    format: "Paperback",
    pages: "224 pages",
    note: "Four women walk into Area X, a stretch of coast that nature has taken back.",
    ground: "#1c1d1f",
    ink: "#f2efe8",
    cover: { src: "/img/library/annihilation.webp", w: 675, h: 1000 },
    spine: { src: "/img/library/annihilation-spine.webp", w: 77, h: 1066 },
    status: "shelved",
  },
  {
    slug: "the-secret-history",
    title: "The Secret History",
    author: "Donna Tartt",
    publisher: "Vintage",
    year: "2004",
    format: "Paperback",
    pages: "576 pages",
    note: "A murder among a small circle of Classics students in Vermont, told from the first page.",
    ground: "#1f1d1c",
    ink: "#efe6d6",
    cover: { src: "/img/library/the-secret-history.webp", w: 641, h: 1000 },
    spine: { src: "/img/library/the-secret-history-spine.webp", w: 138, h: 1100 },
    status: "shelved",
  },
  {
    slug: "ready-player-one",
    title: "Ready Player One",
    author: "Ernest Cline",
    publisher: "Broadway Books",
    year: "2012",
    format: "Paperback",
    pages: "386 pages",
    note: "A treasure hunt through a virtual world built out of eighties pop culture.",
    ground: "#e98247",
    ink: "#1d1a18",
    cover: { src: "/img/library/ready-player-one.webp", w: 647, h: 1000 },
    spine: { src: "/img/library/ready-player-one-spine.webp", w: 115, h: 1100 },
    status: "shelved",
  },
  {
    slug: "outline",
    title: "Outline",
    author: "Rachel Cusk",
    publisher: "Picador",
    year: "2016",
    format: "Paperback",
    pages: "256 pages",
    note: "A writer teaching in Athens listens to the people she meets tell their lives.",
    ground: "#e7e3e0",
    ink: "#1d1d1d",
    cover: { src: "/img/library/outline.webp", w: 570, h: 852 },
    spine: { src: "/img/library/outline-spine.webp", w: 83, h: 1100 },
    status: "shelved",
  },
  {
    slug: "designing-japan",
    title: "Designing Japan",
    author: "Kenya Hara",
    publisher: "Lars Müller Publishers",
    year: "2018",
    format: "Paperback",
    pages: "296 pages",
    note: "Kenya Hara on how Japan's sense of emptiness and care could shape what comes next.",
    ground: "#edecec",
    ink: "#2a2a2a",
    cover: { src: "/img/library/designing-japan.webp", w: 627, h: 888 },
    spine: { src: "/img/library/designing-japan-spine.webp", w: 104, h: 978 },
    status: "shelved",
  },
  {
    slug: "user-friendly",
    title: "User Friendly",
    author: "Cliff Kuang with Robert Fabricant",
    publisher: "MCD × FSG Originals",
    year: "2019",
    format: "Paperback",
    pages: "384 pages",
    note: "How the hidden rules of design came to shape the way we live, work and play.",
    ground: "#e2dfd3",
    ink: "#1f1f1f",
    cover: { src: "/img/library/user-friendly.webp", w: 624, h: 1000 },
    spine: { src: "/img/library/user-friendly-spine.webp", w: 98, h: 1100 },
    status: "shelved",
  },
  {
    slug: "room-for-thought",
    title: "Seeing Making Room for Thought",
    author: "Susan Buck-Morss, Adam Michaels, Kevin McCaughey",
    publisher: "Inventory Press",
    year: "2023",
    format: "Paperback",
    pages: "288 pages",
    note: "A picture book of philosophy, where the layout does as much thinking as the words.",
    ground: "#e4ecf5",
    ink: "#1d2430",
    cover: { src: "/img/library/room-for-thought.webp", w: 599, h: 980 },
    spine: { src: "/img/library/room-for-thought-spine.webp", w: 160, h: 1100 },
    status: "shelved",
  },
  {
    slug: "the-paris-review-251",
    title: "The Paris Review 251",
    author: "The Paris Review",
    publisher: "The Paris Review",
    year: "2025",
    format: "Paperback",
    pages: "216 pages",
    note: "The spring issue of the literary magazine: fiction, poetry, art and long interviews.",
    ground: "#ebe6dd",
    ink: "#1d1d1d",
    cover: { src: "/img/library/the-paris-review-251.webp", w: 590, h: 939 },
    spine: { src: "/img/library/the-paris-review-251-spine.webp", w: 64, h: 1028 },
    status: "reading",
  },
];
