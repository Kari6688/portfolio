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
    blurb: "Deck templates, feature icons, and the graphics the brand posts.",
    facts: [
      { label: "Timeline", value: "2025 – 2026" },
      { label: "Role", value: "Brand Designer" },
      {
        label: "Scope",
        value: "Brand design, layout design, visual identity, photography",
      },
      {
        label: "Team",
        value:
          "Senior brand designer, Brand manager, Content designer, Growth team, Social team",
      },
    ],
    /* The illustration leads: it is the only piece in the set that is the
       brand's own drawing rather than a layout around a photograph, and
       it is the one that fills a portrait frame. */
    cover: "city",
    overview:
      "As a brand designer at Super.com, I turned our company slide deck into a library of reusable templates. I also helped refresh the landing page for mobile, designed icons for product features, and created graphics for Instagram and YouTube.",
    body: [],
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
    blurb: "Animated stories, web push, and the email newsletter.",
    facts: [
      { label: "Timeline", value: "2022" },
      { label: "Role", value: "Graphic Design Intern" },
      {
        label: "Scope",
        value: "Motion design, social media design, graphic design",
      },
      { label: "Team", value: "Marketing and social" },
    ],
    cover: "web-banners",
    overview:
      "As a graphic design intern at Dynamite, I worked with the marketing and social teams to design animated Instagram Stories, web push notifications, and email newsletters.",
    body: [],
    assets: [
      {
        slug: "web-banners",
        src: "/img/brand/dyn-banners.webp",
        w: 1512,
        h: 982,
        alt:
          "Three Dynamite site banners — \u201cCheck out now\u201d over a two-up studio shot, \u201cAll about layers\u201d reversed out of a street photograph, and \u201cThe new knits\u201d on a deep red field.",
        caption: "Site banners",
      },
      {
        slug: "campaign-stories",
        src: "/img/brand/dyn-stories.webp",
        w: 1920,
        h: 1080,
        alt:
          "Three Dynamite story frames: a \u201cCollab?\u201d message bubble on off-white, the \u201cPrint Play\u201d campaign frame, and a nautical copy card over a beach.",
        caption: "Campaign stories",
      },
      {
        slug: "eletter",
        src: "/img/brand/dyn-eletter.webp",
        w: 1512,
        h: 982,
        alt:
          "A Dynamite e-letter, \u201cHow to wear: summer\u2019s hottest top\u201d, with the campaign photograph under it and the shot it was cropped from beside it.",
        caption: "E-letter",
      },
      {
        slug: "site",
        src: "/img/brand/dyn-site.webp",
        w: 1512,
        h: 982,
        alt:
          "The Dynamite homepage on a laptop, the October Collection running across a product grid.",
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
      {
        label: "Scope",
        value:
          "Brand identity, packaging design, product design, photography",
      },
    ],
    overview:
      "I designed incense packaging for LŌM, a brand inspired by the memories scent can bring back. Each fragrance has its own colour, and the frosted acrylic box doubles as an incense holder. I worked with laser cutting and printing to combine different mediums.",
    body: [],
    assets: [
      {
        slug: "boxes",
        src: "/img/brand/lom-boxes.webp",
        w: 1600,
        h: 1066,
        alt: "Three LŌM incense boxes — Toma, Essentia and Omis — on white, each with a coloured acrylic case sliding out of the top: blue, frosted and green over a green edge.",
        caption: "The three scents",
      },
      {
        slug: "flatlay",
        src: "/img/brand/lom-flatlay.webp",
        w: 1600,
        h: 1066,
        alt: "The Toma box open: the printed sleeve on its back, the box face up with the fragrance notes, and the blue acrylic case beside them.",
        caption: "Toma — box, sleeve and case",
      },
      {
        slug: "cases",
        src: "/img/brand/lom-cases.webp",
        w: 1600,
        h: 1066,
        alt: "Green, frosted and blue cut-acrylic cases close up, with the LŌM mark scored into each lid and the burn hole through it.",
        caption: "Cut acrylic cases",
      },
      {
        slug: "iris",
        src: "/img/brand/lom-iris.webp",
        w: 1600,
        h: 1066,
        alt: "The insert card unfolded: a blue iris printed across accordion folds so the image reads only from the right angle.",
        caption: "Folded insert",
      },
    ],
  },
  {
    slug: "catalogue",
    name: "An Anatomy of Apocalyptic Care",
    note: "Exhibition catalogue · 2023",
    blurb: "Identity and catalogue for a group show at Concordia's FOFA Gallery.",
    facts: [
      { label: "Timeline", value: "2023" },
      { label: "Role", value: "Graphic Designer" },
      {
        label: "Scope",
        value: "Art direction, layout design, visual identity, photography",
      },
    ],
    cover: "divider",
    overview:
      "I designed the exhibition brand identity and printed catalogue for Concordia's FOFA Gallery. Paired sci-fi visuals with organic shapes to explore what it means to care for one another in times of crisis.",
    body: [],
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
