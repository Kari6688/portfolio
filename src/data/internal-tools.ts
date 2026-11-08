/**
 * The two internal tools, behind the password.
 *
 * Both are Super.com work with no public page, which is why they are
 * here rather than in `case-studies/`. The shape is deliberately small —
 * a line about what it is, then the sections that expand — because what
 * these need is a walk through two tools, not a case study each.
 *
 * TODO (Karima): the `sections` copy below is a scaffold in your voice,
 * not your words. Replace the body lines with the real story and add
 * `media` once the screens can be shown.
 */
export type InternalTool = {
  slug: string;
  name: string;
  /** What it is, in a line — printed under the name, always visible. */
  summary: string;
  /** Where it lives and what it is built in. */
  meta: { label: string; value: string }[];
  /** The expanding half: paragraphs, then what it changed. */
  body: string[];
  points?: { title: string; body: string }[];
  /** A screenshot, when one can be shown. */
  media?: { src: string; alt: string; ground?: string };
};

export const internalTools: InternalTool[] = [
  {
    slug: "experiment-tracker",
    name: "Acquisition experiment tracker",
    summary:
      "One place to see every acquisition experiment: what is live, what it is testing, and what it did.",
    meta: [
      { label: "Team", value: "Acquisition" },
      { label: "Role", value: "Design, build" },
      { label: "Status", value: "In use" },
    ],
    body: [
      "Acquisition ran more experiments than any one person could hold in their head, and the record of them lived in whichever doc, thread or deck the person running it had reached for. Asking what had already been tried was a question you asked people rather than a thing you could look up — so the same test got run twice, and the results of the first one were hard to find when it mattered.",
      "The tracker is the single record: every experiment with its hypothesis, its surface, its dates and its outcome, filterable by the thing you actually want to know — what is live right now, and what we have already learned about this surface.",
    ],
    points: [
      {
        title: "One row per experiment",
        body: "Hypothesis, surface, audience, dates and result in the same shape every time, so two experiments can be compared without reading two documents.",
      },
      {
        title: "Written for the question being asked",
        body: "The default view is what is live; the second is what has shipped. Both are a scan rather than a read.",
      },
      {
        title: "A record that outlives the quarter",
        body: "Results stay searchable after the experiment closes, which is when they are most often needed and least often findable.",
      },
    ],
  },
  {
    slug: "playground",
    name: "Super.com Playground",
    summary:
      "A sandbox for trying product ideas in something closer to the real app than a Figma file.",
    meta: [
      { label: "Team", value: "Design" },
      { label: "Role", value: "Design, build" },
      { label: "Status", value: "In use" },
    ],
    body: [
      "Some questions a static mock cannot answer: how a flow feels at its real pace, what a piece of copy does when it is in the place it will live, whether a step is one too many. Answering them meant asking engineering for a build, which is a big ask for a question you are not yet sure is the right one.",
      "The Playground is where those get tried first — real components, real interaction, no release behind it. What comes out of it is either a thing worth building or a question answered cheaply.",
    ],
    points: [
      {
        title: "Real components, not pictures of them",
        body: "What is tried here behaves the way the app behaves, so the thing being judged is the idea rather than the fidelity of the mock.",
      },
      {
        title: "Cheap to throw away",
        body: "Nothing in it ships, which is the point: an idea can be wrong here without costing a sprint.",
      },
    ],
  },
];
