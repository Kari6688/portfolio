/** One artwork in the run. */
export type BrandAsset = {
  slug: string;
  /**
   * The file under /public. Null while the export is still outstanding —
   * the slot then draws as a labelled placeholder at the right proportions,
   * so the run's shape is the real one before the art lands.
   */
  src: string | null;
  /** Intrinsic pixels. The run sets one height and takes width from these. */
  w: number;
  h: number;
  alt: string;
  /** Names the piece under it in the run, and beside it when opened. */
  caption: string;
};

/** A body of work. Opening any of its assets opens this. */
export type BrandProject = {
  slug: string;
  name: string;
  /** Under the name, in both the run and the opened panel. */
  note: string;
  blurb: string;
  /** Printed as label/value pairs in the order given. */
  facts: { label: string; value: string }[];
  /**
   * Which asset leads the project on the index, by slug. The first one
   * unless this says otherwise — a set's best cover is not always the
   * piece that happens to be written first.
   */
  cover?: string;
  /** The lead line under "Overview", set large. */
  overview: string;
  /** Everything after the lead. */
  body: string[];
  assets: BrandAsset[];
};

/**
 * Brand work, as a run you scroll sideways rather than a board you pan.
 *
 * The run is every asset across every project; opening one opens the
 * project it belongs to, with the rest of its set beside it. Each asset
 * carries its artwork's intrinsic size, because the run sets a single
 * height and lets every width follow from the aspect ratio — a story, a
 * square and a slide then sit on one baseline at their own proportions
 * instead of being cropped to a common box.
 */
export const brandProjects: BrandProject[] = [
  {
    slug: "super",
    name: "Super.com",
    note: "Travel & fintech · 2026",
    blurb: "Paid and organic social, and the deck the company presents from.",
    facts: [
      { label: "Timeline", value: "2025 – 2026" },
      { label: "Role", value: "Visual designer" },
      { label: "Team", value: "Brand & growth" },
      { label: "Scope", value: "Social, templates" },
    ],
    /* The illustration leads: it is the only piece in the set that is the
       brand's own drawing rather than a layout around a photograph, and
       it is the one that fills a portrait frame. */
    cover: "city",
    overview:
      "A travel and savings brand whose work lives almost entirely in a feed, so every piece has to survive being seen small, fast, and next to something louder.",
    body: [
      "The paid units are built around one coloured phrase. Everything else is black on the brand's off-white, so at thumbnail size the eye lands on the offer rather than on the layout — and the layout can then be rebuilt every week against a different rate by whoever is shipping that week.",
      "Organic gets to sound like a person instead of a price. The editorial serif and the illustrated character carry that half of the voice, and the pink pulls back to an edge or an offset rather than a field.",
      "The presentation template is the same system pointed inward: the brand at full strength on the title slide, then out of the way for everything after it, so a deck built by someone who is not a designer still comes out looking like the company.",
    ],
    assets: [
      {
        slug: "city",
        src: "/img/brand/super-illustration.webp",
        w: 502,
        h: 674,
        alt:
          "An illustration of two women walking a city street in conversation, with the Super.com character leaning out of a pink circle above them.",
        caption: "Brand illustration",
      },
      {
        slug: "hotel-deals",
        src: "/img/brand/hotel-deals.webp",
        w: 2000,
        h: 1999,
        alt:
          "A square Super.com ad: the wordmark and the headline 'Hotel deals for less' above a photograph of a hotel room.",
        caption: "Paid social — 1:1",
      },
      {
        slug: "traveler-quiz",
        src: "/img/brand/traveler-quiz.webp",
        w: 1565,
        h: 2000,
        alt:
          "A portrait social post: 'What kind of traveler will you be this summer?' on a white card over a strip collage of five European destinations.",
        caption: "Quiz carousel — 4:5",
      },
      {
        slug: "credit-myth",
        src: "/img/brand/credit-myth.webp",
        w: 1125,
        h: 2000,
        alt:
          "A story frame: 'Let's Play Credit Score: Myth or Fact!' in pink over pale blue, with the Super.com character checking its score beside a mailbox.",
        caption: "Story series — 9:16",
      },
      {
        slug: "deck-template",
        src: "/img/brand/deck-template.webp",
        w: 960,
        h: 540,
        alt:
          "A Super.com title slide: white wordmark and a two-line title on a full-bleed pink field.",
        caption: "Presentation template — 16:9",
      },
      {
        slug: "deck-content",
        src: "/img/brand/deck-content.webp",
        w: 1600,
        h: 902,
        alt:
          "A Super.com content slide: a 20pt bold title over four subtitled paragraphs set in two columns.",
        caption: "Presentation template — content slide",
      },
      {
        slug: "icons",
        src: "/img/brand/super-icons.webp",
        w: 1800,
        h: 466,
        alt:
          "Five Super.com product icons on a pale card: a boarding pass, a hand with a coin, a party popper with a coin, a protected parcel, and a pin with a dollar sign.",
        caption: "Product icon set",
      },
    ],
  },
  {
    slug: "dynamite",
    name: "Dynamite",
    note: "Fashion retail · 2022",
    blurb: "Site banners, campaign stories and the weekly e-letter.",
    facts: [
      { label: "Timeline", value: "2022" },
      { label: "Role", value: "Graphic designer" },
      { label: "Team", value: "In-house creative" },
      { label: "Scope", value: "Web, social, email" },
    ],
    overview:
      "A weekly retail cadence — new arrivals, a campaign, a sale — where the same photography has to work as a site banner, a story and an email in the same week.",
    body: [
      "The banners are set in the brand's own light sans, reversed out of the photography and left to the imagery for colour. Typography is the only element that repeats across a season; everything under it changes every drop.",
      "The stories carry the campaign language at full size and lead with the garment. A story is seen once, at arm's length, for about a second, so the product is the frame rather than a detail inside it.",
      "The e-letter is the same campaign compressed into a single column that has to hold up in a preview pane. Header, headline, one image, then the shop.",
    ],
    assets: [
      {
        slug: "web-banners",
        src: null,
        w: 1512,
        h: 1000,
        alt: "Three Dynamite site banners — 'Check out now', 'All about layers' and 'The new knits'.",
        caption: "Site banners",
      },
      {
        slug: "campaign-stories",
        src: null,
        w: 1920,
        h: 1080,
        alt: "Three Dynamite story frames, including a 'Print Play' campaign frame and a nautical copy card.",
        caption: "Campaign stories",
      },
      {
        slug: "eletter",
        src: null,
        w: 1512,
        h: 1000,
        alt: "A Dynamite e-letter: 'How to wear: summer's hottest top', with the campaign photography under it.",
        caption: "E-letter",
      },
      {
        slug: "site",
        src: null,
        w: 1512,
        h: 982,
        alt: "The Dynamite homepage on a laptop, showing the October Collection across a product grid.",
        caption: "Homepage — The October Collection",
      },
    ],
  },
  {
    slug: "lom",
    name: "LŌM",
    note: "Packaging · 2023",
    blurb: "Incense packaging, from the dieline to the acrylic case.",
    facts: [
      { label: "Timeline", value: "2023" },
      { label: "Role", value: "Brand & packaging" },
      { label: "Scope", value: "Identity, structure, print" },
      { label: "Made in", value: "Montreal" },
    ],
    overview:
      "Three scents in one structure, told apart by a single colour that runs down the spine of the box and reappears in the case inside it.",
    body: [
      "The face of every box is identical — the mark, the scent name, its three notes under a rule. What changes is the edge: a flood of colour on the spine, so a shelf of them reads as a set from the front and as three distinct things from the side.",
      "The gradient on the inner panel is the only image in the system. It is printed where the buyer sees it after the purchase rather than before, which is the panel that usually carries nothing at all.",
      "The case is cut acrylic in the same three colours, in frosted and solid, with the mark scored into the lid. It is the part that stays on a shelf after the sticks are gone, so it is the part that had to be an object rather than a container.",
    ],
    assets: [
      {
        slug: "boxes",
        src: null,
        w: 2000,
        h: 1333,
        alt: "Three LŌM incense boxes — Toma, Essentia and Omis — laid out on white, each with a coloured acrylic case sliding out of the top.",
        caption: "The three scents",
      },
      {
        slug: "dieline",
        src: null,
        w: 886,
        h: 1040,
        alt: "The flat dieline for the Toma box, showing the gradient panel, the green spine and the front face.",
        caption: "Toma — dieline",
      },
      {
        slug: "cases",
        src: null,
        w: 2000,
        h: 1333,
        alt: "Green, frosted and blue cut-acrylic cases with the LŌM mark scored into each lid.",
        caption: "Cut acrylic cases",
      },
    ],
  },
  {
    slug: "catalogue",
    name: "An Anatomy of Apocalyptic Care",
    note: "Exhibition catalogue · 2023",
    blurb: "A bilingual catalogue for a group show.",
    facts: [
      { label: "Timeline", value: "2023" },
      { label: "Role", value: "Design, layout" },
      { label: "Format", value: "88pp, bilingual" },
      { label: "Scope", value: "Editorial, print" },
    ],
    cover: "divider",
    overview:
      "Eighty-eight pages holding fifteen designers, two languages and three exhibition spaces, without any of them looking like an appendix to the others.",
    body: [
      "The index does the navigating twice: once as a list, set on a strict two-column rule with the sections named in the margin, and once as a picture — every entry's work reproduced at stamp size with its page number beside it, so a reader who is looking for something they saw rather than something they read can find it.",
      "French and English sit on the same line rather than in separate editions, which is what sets the column width for the whole book.",
      "The shape that runs under the thumbnails is the only drawn element in the catalogue. It belongs to the identity for the show, and it is there to give a page of loose crops an edge to sit against.",
    ],
    assets: [
      {
        slug: "divider",
        src: "/img/brand/cat-divider.webp",
        w: 1700,
        h: 1134,
        alt:
          "The Main Space divider spread, open: the section name set sideways out of a blue-green field, and the designers in it listed down a dusk gradient.",
        caption: "Main Space — section divider",
      },
      {
        slug: "essay",
        src: "/img/brand/cat-essay.webp",
        w: 1700,
        h: 1134,
        alt:
          "An essay spread, open: \u201cPrecarious \u2014 a meditation on materiality\u201d over a lilac panel on the left, with the text set in two columns across both pages.",
        caption: "Essay spread",
      },
      {
        slug: "work",
        src: "/img/brand/cat-work.webp",
        w: 1700,
        h: 1134,
        alt:
          "A work spread, open: four small sculptures on folded paper stands on the left, and one of them reproduced large on the right.",
        caption: "Work spread",
      },
      {
        slug: "index",
        src: null,
        w: 1512,
        h: 1000,
        alt: "The catalogue's index spread: a picture index of thumbnails over a purple organic shape on the left, and the bilingual contents list on the right.",
        caption: "Index spread",
      },
    ],
  },
];

/** The asset that leads a project on the index. */
export function coverOf(project: BrandProject): BrandAsset {
  return (
    project.assets.find((a) => a.slug === project.cover) ?? project.assets[0]
  );
}

/** Everything but the cover, in the order it was written. */
export function restOf(project: BrandProject): BrandAsset[] {
  const cover = coverOf(project);
  return project.assets.filter((a) => a !== cover);
}
