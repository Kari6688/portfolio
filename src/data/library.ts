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
  /** Why it is on the shelf. Two or three sentences. */
  note: string;
  /** Drawn spine and cover: ground, ink, and the band that runs the spine. */
  ground: string;
  ink: string;
  /** A real cover, when there is one. Overrides the drawn face. */
  cover?: { src: string; w: number; h: number };
  /** Read, or on the pile. */
  status?: "reading" | "shelved";
};

/**
 * The library, in the order it sits on the shelf — which is the order the
 * books were added, so the newest is at the right-hand end.
 */
export const library: Book[] = [
  {
    slug: "shape-of-design",
    title: "The Shape of Design",
    author: "Frank Chimero",
    publisher: "Self-published",
    year: "2012",
    format: "Paperback",
    pages: "144 pages",
    note: "The one that argues design is a craft of relationships rather than of objects. Short enough to re-read in a sitting, and it rewards that.",
    ground: "#1d1d1f",
    ink: "#f4f1ea",
    status: "shelved",
  },
  {
    slug: "grid-systems",
    title: "Grid Systems in Graphic Design",
    author: "Josef Müller-Brockmann",
    publisher: "Niggli",
    year: "1981",
    format: "Hardback",
    pages: "176 pages",
    note: "Still the clearest account of why a grid is a tool for thinking and not a cage. Bilingual, and worth owning in print for the fold-outs.",
    ground: "#e8e4dc",
    ink: "#1d1d1f",
    status: "shelved",
  },
  {
    slug: "thinking-with-type",
    title: "Thinking with Type",
    author: "Ellen Lupton",
    publisher: "Princeton Architectural Press",
    year: "2010",
    format: "Paperback",
    pages: "224 pages",
    note: "The book to hand someone who has just started setting text. It is opinionated about the things worth being opinionated about and quiet everywhere else.",
    ground: "#c8402f",
    ink: "#fdfbf7",
    status: "shelved",
  },
  {
    slug: "designing-design",
    title: "Designing Design",
    author: "Kenya Hara",
    publisher: "Lars Müller",
    year: "2007",
    format: "Hardback",
    pages: "467 pages",
    note: "Emptiness as a brief. Hara makes the case that the designer's job is to prepare a vessel rather than to fill it, and then shows the work that came out of believing it.",
    ground: "#f7f6f2",
    ink: "#2b2b2b",
    status: "shelved",
  },
  {
    slug: "interaction-of-color",
    title: "Interaction of Color",
    author: "Josef Albers",
    publisher: "Yale University Press",
    year: "1963",
    format: "Hardback",
    pages: "208 pages",
    note: "A colour is never itself; it is what sits beside it. Sixty years on, nothing has replaced the exercises.",
    ground: "#f0a12a",
    ink: "#1d1d1f",
    status: "shelved",
  },
  {
    slug: "design-everyday-things",
    title: "The Design of Everyday Things",
    author: "Don Norman",
    publisher: "Basic Books",
    year: "1988",
    format: "Paperback",
    pages: "368 pages",
    note: "Where affordance and signifier entered the vocabulary. The teapot on the cover has been doing the argument's work for nearly forty years.",
    ground: "#2b4a8c",
    ink: "#f4f1ea",
    status: "shelved",
  },
  {
    slug: "ways-of-seeing",
    title: "Ways of Seeing",
    author: "John Berger",
    publisher: "Penguin",
    year: "1972",
    format: "Paperback",
    pages: "176 pages",
    note: "Four written essays and three made only of images. The argument about who a picture is addressed to is the one that stays with you.",
    ground: "#111111",
    ink: "#ffffff",
    status: "shelved",
  },
  {
    slug: "form-code",
    title: "Form + Code",
    author: "Reas, McWilliams, LUST",
    publisher: "Princeton Architectural Press",
    year: "2010",
    format: "Paperback",
    pages: "176 pages",
    note: "A survey of what happens when the drawing instrument is a program. Light on syntax and heavy on what the results actually look like.",
    ground: "#d6e7e1",
    ink: "#153f36",
    status: "shelved",
  },
  {
    slug: "hegarty-advertising",
    title: "Hegarty on Advertising",
    author: "John Hegarty",
    publisher: "Thames & Hudson",
    year: "2011",
    format: "Hardback",
    pages: "224 pages",
    note: "Written for advertising, useful to anyone who has to sell an idea in a room. The chapter on the brief is the reason it is here.",
    ground: "#e4322b",
    ink: "#fff8e8",
    status: "shelved",
  },
  {
    slug: "atlas-of-anomalous",
    title: "Atlas of Anomalous AI",
    author: "Ed. Ben Vickers & K Allado-McDowell",
    publisher: "Ignota",
    year: "2020",
    format: "Paperback",
    pages: "336 pages",
    note: "A non-linear atlas rather than a survey — mythology, engineering and art history sharing a page and refusing to resolve.",
    ground: "#6b4fd8",
    ink: "#f2eeff",
    status: "reading",
  },
  {
    slug: "verner-panton",
    title: "Verner Panton",
    author: "Ida Engholm & Anders Michelsen",
    publisher: "Phaidon",
    year: "2018",
    format: "Hardback",
    pages: "336 pages",
    note: "A monograph on the one designer who treated colour as structure. Good on the interiors that never got built.",
    ground: "#e8481f",
    ink: "#ffb03a",
    status: "shelved",
  },
  {
    slug: "kitchen-notes",
    title: "Notes on the Kitchen",
    author: "Karima Afghoul",
    publisher: "Self-published",
    year: "2026",
    format: "Zine",
    pages: "32 pages",
    note: "Offcuts from the studio — the arguments that did not make it into a case study, set small and stapled.",
    ground: "#2600ff",
    ink: "#ffffff",
    status: "reading",
  },
];
