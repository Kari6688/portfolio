/** Content blocks a case study section can be built from. */
export type Block =
  | { type: "text"; body: string[] }
  | { type: "lede"; body: string }
  /**
   * A grey box until `src` is given, and the artwork once it is. `label`
   * stays either way: it is the placeholder's text and the image's alt.
   */
  | {
      type: "image";
      label: string;
      src?: string;
      caption?: string;
      ratio?: number;
      bleed?: boolean;
    }
  | {
      type: "images";
      items: { label: string; src?: string; ratio?: number }[];
      caption?: string;
    }
  | { type: "quote"; body: string }
  /**
   * Verbatim research, on sticky notes.
   *
   * A pull quote is the house treatment for one line that carries a
   * section. These are not that: they are several people saying related
   * things, and set as a run of pull quotes they would read as one
   * argument made three times, in the site's own voice. On notes they
   * read as what they are — raw material off a wall, in the words the
   * people used, gathered rather than written.
   */
  | { type: "postits"; lead?: string; items: string[] }
  | { type: "callout"; icon?: string; title?: string; body: string }
  | { type: "list"; items: { title: string; body?: string }[] }
  /**
   * A run of screens with the problem each one carries. Hovering a step
   * spotlights the region of its screen the problem is about, so the claim
   * and the evidence for it are never more than a glance apart.
   */
  | {
      type: "journey";
      caption?: string;
      steps: {
        /** Alt text, and the placeholder label until the artwork lands. */
        label: string;
        src?: string;
        /**
         * How the art sits in the frame. The frame is a phone, because
         * almost everything in these runs is a phone screen and the three
         * of them have to agree so their titles line up underneath. Art
         * that is not phone-shaped — an ad unit, say — asks to be
         * contained rather than cropped to fit.
         */
        fit?: "cover" | "contain";
        /** The region to spotlight, as percentages of the screen. */
        focus?: { x: number; y: number; w: number; h: number };
        title: string;
        body?: string;
      }[];
    }
  /** Numbered journey steps, drawn as a connected run. */
  | { type: "steps"; items: string[] }
  | { type: "stats"; items: { value: string; label: string }[] }
  /**
   * Two or more headed lists side by side. A table was wrong for this: a
   * table claims its rows line up, and "who the offer was from" has no
   * counterpart in "what did I unlock?" — they are two separate lists that
   * happen to be about two moments.
   */
  | {
      type: "split";
      items: {
        title: string;
        points: string[];
        /**
         * Optional. Give the columns artwork and the block stops being a
         * list: the headings become the control, and whichever column is
         * under the pointer shows its own picture underneath. Without it
         * the columns are just two lists side by side.
         */
        media?: Media;
      }[];
    }
  /**
   * A column of blocks with one piece of art standing beside it. The art
   * is portrait — a phone screen — and a phone run the full width of the
   * measure would be taller than the viewport, so it keeps its own column
   * and the prose keeps the rest.
   */
  | { type: "pair"; media: { label: string; src?: string; ratio?: number }; blocks: Block[] }
  /** Definition pairs — Role / Scope / Team / What I owned. */
  | { type: "facts"; items: { term: string; detail: string }[] }
  /**
   * A row of short definitions, each under its own mark.
   *
   * For a set of peers that a reader needs to hold at once — the three
   * things a policy covers — where a bulleted list would make them
   * sequential and a prose sentence would make them a blur. The marks
   * carry no meaning a screen reader needs; the word under each one is
   * the content.
   */
  | {
      type: "coverage";
      label?: string;
      items: { icon: "parcel" | "home" | "truck"; title: string; body: string }[];
    }
  /** A finding and the decision it produced. */
  | { type: "findings"; items: { finding: string; body: string; decision: string }[] }
  /** A small comparison table — policy vs product logic, outcome vs proof. */
  | { type: "rules"; head: string[]; rows: string[][] }
  /**
   * Three problems, closed. Each shows only what it is about until the
   * pointer finds it; then it opens, the other two go quiet, and the
   * screen it is about comes up beside them. One panel does the showing
   * for all three, so the screens never compete with each other.
   */
  | {
      type: "problems";
      items: {
        /** The line that is always visible. */
        title: string;
        /** What the pointer uncovers. */
        body: string;
        media: Media;
      }[];
    }
  /**
   * Two states of the same thing, with a switch between them. The copy
   * and the artwork change together, which is the only honest way to show
   * a before and an after: side by side, the eye compares the frames
   * rather than the change inside them.
   */
  | {
      type: "compare";
      /** Names what is being compared — "Landing page", say. */
      label?: string;
      sides: [CompareSide, CompareSide];
      /**
       * Which side the block opens on. Nought by default, which is the
       * before — but a block whose argument is the thing that was built
       * opens on the after and offers the before as the comparison.
       */
      start?: 0 | 1;
      caption?: string;
    }
  /**
   * Two screens side by side, the after playing.
   *
   * `compare` is the instrument when the two states are the same shape:
   * it stacks them in one place so the eye reads the change and not the
   * frames. This is for when they are not — a page that answers its
   * predecessor by being twice as long, with the answer below the fold.
   * The after scrolls through its frame the way a screen recording
   * would, and stops to be read when you point at it.
   */
  | {
      type: "beforeAfter";
      /** Names what is being compared — "Landing page", say. */
      label?: string;
      before: BeforeAfterSide;
      after: BeforeAfterSide;
      caption?: string;
    }
  /** A run of screens, each with what it is. */
  | {
      type: "gallery";
      caption?: string;
      /**
       * Shows the run the way `beforeAfter` shows its pair: on one grey
       * ground, each screen in the handset render, named underneath and
       * flush with the device. Without it the items are plain boxes.
       *
       * The handset is what makes a screenshot read as a screen rather
       * than as a picture of one, and a run of them on a single ground
       * reads as one exhibit instead of three images that happen to be
       * adjacent.
       */
      framed?: boolean;
      /** Names the exhibit, inside the panel, as `beforeAfter` does. */
      label?: string;
      /**
       * Arrows between the items. For a run that is a sequence — three
       * drafts of one screen — rather than a set of alternatives shown
       * together.
       */
      flow?: boolean;
      items: (Media & {
        title?: string;
        /**
         * Shown without a handset, at the width of one. For art that is
         * not a screen: a home-screen tile, an ad unit.
         */
        bare?: boolean;
      })[];
    }
  /** Standalone notes — the things carried out of the project. */
  | { type: "notes"; items: { title: string; body: string }[] };

/** A picture slot: a grey box until `src` lands, the artwork after. */
export type Media = {
  /** The placeholder's text and the artwork's alt, both. */
  label: string;
  src?: string;
  ratio?: number;
  /** Art that is not the frame's shape asks to be shown whole. */
  fit?: "cover" | "contain";
};

/** One half of a `beforeAfter`. Either half may play. */
export type BeforeAfterSide = {
  /** What the switch says on a phone, and the label above the handset. */
  name: string;
  /** `label` is the alt, and the placeholder's text until art lands. */
  media: Media;
  /**
   * This half as a recording. `still` carries it before hydration and
   * for anyone who has asked for less motion, so it has to read on its
   * own. Without it the half is a still.
   */
  clip?: { src: string; webm?: string; still: string };
};

export type CompareSide = {
  /** What the switch says — "Before", "After". */
  name: string;
  /** The claim this state makes. */
  title?: string;
  body?: string;
  points?: string[];
  media: Media;
  /**
   * This side as a recording. `still` carries it before hydration and
   * for anyone who has asked for less motion, so it has to read on its
   * own. Without it the side is whatever `media` holds.
   */
  clip?: { src: string; webm?: string; still: string };
};

export type Section = {
  id: string;
  /** Label in the sticky left rail. */
  nav: string;
  /**
   * Small grey line above the heading. Optional: a section that carries
   * straight on from the one before it — a finding and then what was
   * built from it — opens on its heading alone.
   */
  eyebrow?: string;
  /**
   * Optional, because a section does not always have one to give. The
   * overview's heading in the source is the case study's own title, which
   * the page already prints as its h1 — so it carries the eyebrow alone
   * rather than the same line twice in a row.
   */
  heading?: string;
  blocks: Block[];
};

export type CaseStudy = {
  slug: string;
  client: string;
  title: string;
  /**
   * Optional: a study whose design opens on the title alone leaves it out,
   * and the route falls back to the overview's heading for the page
   * description.
   */
  standfirst?: string;
  /**
   * What the piece is about, before the first chapter opens: a line
   * naming the client and what they do, and the paragraph of context
   * under it. It sits between the title and the overview's own heading.
   *
   * A study that carries one does not also print the client's name above
   * the title — the heading here already says it, and better.
   */
  intro?: { heading: string; body: string[] };
  meta: { label: string; lines: string[] }[];
  /**
   * Longer rows that sit under the chip run — the things that do not fit
   * on one line. These used to open the overview as a separate block; they
   * belong with the rest of the framing.
   */
  metaNotes?: { term: string; detail: string }[];
  /**
   * The piece's headline figures, under the framing rather than down in
   * the argument.
   *
   * Every one of these used to sit a screen and a half down, inside the
   * section that earned it — which is the right place to make the case
   * and the wrong place to make the claim. A reader who lands here from
   * the work should see what happened before they decide whether to
   * read why.
   */
  outcome?: { value: string; label: string }[];
  hero: {
    label: string;
    /**
     * The band behind contained art, as the art's own background colour.
     * Sampled from what the browser paints, not from the source file —
     * limited-range bt709 lands a couple of levels off ffmpeg's value,
     * and matching the painted one is what stops a seam showing where
     * the art ends. Defaults to the rebates blue.
     */
    ground?: string;
    image?: string;
    /** A moving cover. `still` carries it before hydration and under
     *  reduced motion, so it must read on its own. */
    video?: { src: string; webm?: string; still: string };
  };
  sections: Section[];
};
