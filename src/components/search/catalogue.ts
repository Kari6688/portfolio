/* What the bar knows about: the skills, assets, connectors and
   templates a project has to hand. Each one lists the words that
   should bring it up. All of it is made up for the mock. */

export type Kind = "skill" | "asset" | "connector" | "template";

export type Suggestion = {
  id: string;
  kind: Kind;
  title: string;
  detail: string;
  /* lower-case; a phrase may have a space in it */
  words: string[];
  /* a two-letter glyph for the tile, or an emoji-free symbol */
  glyph: string;
};

export const KIND_LABEL: Record<Kind, string> = {
  skill: "Skill",
  asset: "Asset",
  connector: "Connector",
  template: "Template",
};

export const CATALOGUE: Suggestion[] = [
  { id: "deck", kind: "skill", title: "Slide deck", detail: "Builds 16:9 slides from an outline", words: ["deck", "slides", "presentation", "pitch", "keynote"], glyph: "▭" },
  { id: "chart", kind: "skill", title: "Charts", detail: "Turns a table into a clean chart", words: ["chart", "graph", "plot", "trend", "metrics"], glyph: "▁▃▅" },
  { id: "voice", kind: "skill", title: "Brand voice", detail: "Writes in the studio's tone", words: ["copy", "tagline", "headline", "tone", "voice", "caption"], glyph: "“”" },
  { id: "motion", kind: "skill", title: "Fluid motion", detail: "Springs, gestures and transitions", words: ["animate", "animation", "transition", "spring", "motion", "gesture"], glyph: "∿" },
  { id: "a11y", kind: "skill", title: "Accessibility check", detail: "Contrast, labels and focus order", words: ["accessible", "accessibility", "contrast", "a11y"], glyph: "◐" },

  { id: "logo", kind: "asset", title: "Logo", detail: "6 files · SVG and PNG", words: ["logo", "wordmark", "brand", "icon"], glyph: "K" },
  { id: "sales", kind: "asset", title: "Q3 sales.csv", detail: "1,204 rows · updated Monday", words: ["sales", "q3", "revenue", "numbers", "data"], glyph: "⊞" },
  { id: "mood", kind: "asset", title: "Moodboard", detail: "24 images · winter campaign", words: ["moodboard", "mood", "inspiration", "photos", "imagery", "vibe"], glyph: "▦" },
  { id: "type", kind: "asset", title: "Type specimen", detail: "Display serif and text sans", words: ["font", "fonts", "typeface", "type", "serif", "typography"], glyph: "Aa" },

  { id: "cal", kind: "connector", title: "Calendar", detail: "Your week and who's free", words: ["meeting", "schedule", "calendar", "friday", "tomorrow", "monday"], glyph: "31" },
  { id: "design", kind: "connector", title: "Design files", detail: "Onboarding v3 · 18 frames", words: ["mockup", "mockups", "screens", "frames", "prototype", "wireframe"], glyph: "◇" },
  { id: "mail", kind: "connector", title: "Mail", detail: "Draft, reply and send", words: ["email", "reply", "inbox", "send"], glyph: "✉" },

  { id: "case", kind: "template", title: "Case study", detail: "Problem, process, outcome", words: ["case study", "portfolio", "write-up", "writeup"], glyph: "¶" },
  { id: "launch", kind: "template", title: "Launch checklist", detail: "Twelve steps to ship", words: ["launch", "release", "ship"], glyph: "✓" },
  { id: "invoice", kind: "template", title: "Invoice", detail: "Numbered, with your bank details", words: ["invoice", "bill", "client"], glyph: "№" },
];

export const BY_ID = Object.fromEntries(CATALOGUE.map((s) => [s.id, s])) as Record<string, Suggestion>;

/* The prompts the demo types, and the ones on the page you can tap. */
export const PROMPTS = [
  "Make a pitch deck for the launch with our logo and a chart of the Q3 sales",
  "Write a case study about the onboarding mockups, with a tagline",
  "Email the client the invoice and find a meeting slot on Friday",
];

export type Hit = {
  id: string;
  start: number;
  end: number;
  /* still being typed: the word at the caret is the start of a keyword */
  tentative: boolean;
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* Every word in the catalogue, longest first so "case study" wins over
   a shorter word inside it. */
const ALL = CATALOGUE.flatMap((s) => s.words.map((w) => ({ w, id: s.id }))).sort((a, b) => b.w.length - a.w.length);
const RE = new RegExp(`\\b(${ALL.map((a) => escape(a.w)).join("|")})\\b`, "gi");
const OWNER = new Map(ALL.map((a) => [a.w, a.id]));

/**
 * Find the keywords in what has been typed.
 *
 * A word only counts once it is finished, so a match needs something
 * after it, or the caret somewhere else. The word under the caret is
 * tried as the start of a keyword instead (three letters or more) and
 * comes back tentative: the bar can show where it is heading before
 * the word is done.
 */
export function findHits(text: string, caret: number, eager: boolean): Hit[] {
  const hits: Hit[] = [];
  /* the word the caret is in the middle or at the end of */
  let ws = caret;
  while (ws > 0 && /[\w-]/.test(text[ws - 1])) ws--;
  let we = caret;
  while (we < text.length && /[\w-]/.test(text[we])) we++;
  const typing = caret === we && we > ws;

  for (const m of text.matchAll(RE)) {
    const start = m.index!;
    const end = start + m[0].length;
    if (typing && end === we) continue; /* not finished yet */
    hits.push({ id: OWNER.get(m[0].toLowerCase())!, start, end, tentative: false });
  }

  if (eager && typing && we - ws >= 3) {
    const word = text.slice(ws, we).toLowerCase();
    const full = OWNER.get(word);
    const prefix = full ?? ALL.find((a) => !a.w.includes(" ") && a.w.startsWith(word))?.id;
    if (prefix) hits.push({ id: prefix, start: ws, end: we, tentative: !full });
  }
  return hits.sort((a, b) => a.start - b.start);
}
