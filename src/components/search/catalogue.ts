/* What the bar knows about. Two lists, one per mode:

   Tools  what the project already has to hand: skills, assets,
          connectors and templates. Words in the ask that point at one
          bring it up to attach.
   Make   the things the ask wants created: a deck, a chart, an email.
          Words that name an output bring it up as something to make.

   Everything here is made up for the mock. */

export type Kind = "skill" | "asset" | "connector" | "template" | "make";
export type Mode = "tools" | "make";

export type Suggestion = {
  id: string;
  kind: Kind;
  title: string;
  detail: string;
  /* lower-case; a phrase may have a space in it */
  words: string[];
  glyph: string;
  /* what the step says while it runs, and what it shows when done */
  doing: string;
  result: string;
  /* other suggestions that have to finish first, if they are in the run */
  needs?: string[];
};

export const KIND_LABEL: Record<Kind, string> = {
  skill: "Skill",
  asset: "Asset",
  connector: "Connector",
  template: "Template",
  make: "Make",
};

const TOOLS: Suggestion[] = [
  { id: "deck", kind: "skill", title: "Slide deck", detail: "Builds 16:9 slides from an outline", words: ["deck", "slides", "presentation", "pitch"], glyph: "▭", doing: "Laying out slides", result: "8 slides", needs: ["logo", "chart", "sales"] },
  { id: "chart", kind: "skill", title: "Charts", detail: "Turns a table into a clean chart", words: ["chart", "graph", "plot"], glyph: "▮", doing: "Drawing the chart", result: "Bar chart, Q3 by month", needs: ["sales"] },
  { id: "voice", kind: "skill", title: "Brand voice", detail: "Writes in the studio's tone", words: ["tagline", "headline", "copy"], glyph: "“”", doing: "Writing", result: "3 options" },
  { id: "logo", kind: "asset", title: "Logo", detail: "6 files · SVG and PNG", words: ["logo", "wordmark"], glyph: "K", doing: "Reading the logo files", result: "SVG picked" },
  { id: "sales", kind: "asset", title: "Q3 sales.csv", detail: "1,204 rows · updated Monday", words: ["sales", "q3", "revenue"], glyph: "⊞", doing: "Reading the sheet", result: "1,204 rows" },
  { id: "cal", kind: "connector", title: "Calendar", detail: "Your week and who's free", words: ["meeting", "calendar", "schedule", "monday", "tuesday", "wednesday", "thursday", "friday", "tomorrow", "next week"], glyph: "31", doing: "Checking the week", result: "Mon 10am is free", needs: ["deck"] },
  { id: "mail", kind: "connector", title: "Mail", detail: "Draft, reply and send", words: ["email", "reply", "inbox"], glyph: "✉", doing: "Drafting", result: "Draft saved, not sent", needs: ["invoice", "voice"] },
  { id: "launch", kind: "template", title: "Launch checklist", detail: "Twelve steps to ship", words: ["launch", "release"], glyph: "✓", doing: "Filling in", result: "12 steps, 3 owners" },
  { id: "invoice", kind: "template", title: "Invoice", detail: "Numbered, with your bank details", words: ["invoice", "client"], glyph: "№", doing: "Filling in", result: "INV-0142, $2,400" },
];

const MAKE: Suggestion[] = [
  { id: "m-deck", kind: "make", title: "Slide deck", detail: "About 8 slides, 16:9", words: ["deck", "slides", "slide", "presentation", "pitch"], glyph: "▭", doing: "Laying out slides", result: "8 slides", needs: ["m-chart", "m-tagline"] },
  { id: "m-chart", kind: "make", title: "Chart", detail: "From the numbers you name", words: ["chart", "charts", "graph"], glyph: "▮", doing: "Drawing", result: "Bar chart, Q3 by month" },
  { id: "m-tagline", kind: "make", title: "Tagline", detail: "Three short options", words: ["tagline", "headline", "slogan"], glyph: "“”", doing: "Writing", result: "3 options" },
  { id: "m-email", kind: "make", title: "Email", detail: "A draft, never sent for you", words: ["email", "e-mail", "announcement", "reply", "message"], glyph: "✉", doing: "Drafting", result: "Draft, 120 words", needs: ["m-tagline", "m-invoice", "m-deck"] },
  { id: "m-invoice", kind: "make", title: "Invoice", detail: "Numbered, ready to send", words: ["invoice"], glyph: "№", doing: "Filling in", result: "INV-0142, $2,400" },
  { id: "m-invite", kind: "make", title: "Meeting invite", detail: "Picks a time that works", words: ["invite", "meeting", "call", "sync", "monday", "tuesday", "wednesday", "thursday", "friday", "tomorrow", "next week"], glyph: "31", doing: "Finding a time", result: "Thu 2pm, 30 min" },
  { id: "m-case", kind: "make", title: "Case study", detail: "Problem, process, outcome", words: ["case study", "write-up"], glyph: "¶", doing: "Writing", result: "Draft, 900 words" },
];

export const CATALOGUES: Record<Mode, Suggestion[]> = { tools: TOOLS, make: MAKE };
export const CATALOGUE = [...TOOLS, ...MAKE];
export const BY_ID = Object.fromEntries(CATALOGUE.map((s) => [s.id, s])) as Record<string, Suggestion>;

/* Asks a person would actually type: short, two or three things each. */
export const PROMPTS: Record<Mode, string[]> = {
  tools: [
    "Turn the Q3 sales into a chart for Monday",
    "Reply to the client with the invoice",
    "Put our logo on the launch deck",
  ],
  make: [
    "I need a short deck and a chart for the Q3 review",
    "Write a tagline and an email for the launch",
    "Send the client an invoice and a meeting invite",
  ],
};

export type Hit = {
  id: string;
  start: number;
  end: number;
  /* still being typed: the word at the caret is the start of a keyword */
  tentative: boolean;
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matcher(list: Suggestion[]) {
  /* longest first so "case study" wins over a shorter word inside it */
  const all = list.flatMap((s) => s.words.map((w) => ({ w, id: s.id }))).sort((a, b) => b.w.length - a.w.length);
  const re = new RegExp(`\\b(${all.map((a) => escape(a.w)).join("|")})\\b`, "gi");
  const owner = new Map(all.map((a) => [a.w, a.id]));
  return { all, re, owner };
}
const MATCHERS = { tools: matcher(TOOLS), make: matcher(MAKE) };

/**
 * Find the keywords in what has been typed.
 *
 * A word only counts once it is finished, so a match needs something
 * after it, or the caret somewhere else. The word under the caret is
 * tried as the start of a keyword instead (three letters or more) and
 * comes back tentative.
 */
export function findHits(text: string, caret: number, eager: boolean, mode: Mode = "tools"): Hit[] {
  const { all, re, owner } = MATCHERS[mode];
  const hits: Hit[] = [];
  let ws = caret;
  while (ws > 0 && /[\w-]/.test(text[ws - 1])) ws--;
  let we = caret;
  while (we < text.length && /[\w-]/.test(text[we])) we++;
  const typing = caret === we && we > ws;

  for (const m of text.matchAll(re)) {
    const start = m.index!;
    const end = start + m[0].length;
    if (typing && end === we) continue; /* not finished yet */
    hits.push({ id: owner.get(m[0].toLowerCase())!, start, end, tentative: false });
  }

  if (eager && typing && we - ws >= 3) {
    const word = text.slice(ws, we).toLowerCase();
    const full = owner.get(word);
    const prefix = full ?? all.find((a) => !a.w.includes(" ") && a.w.startsWith(word))?.id;
    if (prefix) hits.push({ id: prefix, start: ws, end: we, tentative: !full });
  }
  return hits.sort((a, b) => a.start - b.start);
}

/**
 * The run after sending: each step starts as soon as everything it
 * needs (and that is in this run) has finished. Steps that need
 * nothing start together. Returns each step's wave: 0 starts at once,
 * 1 waits for something in wave 0, and so on.
 */
export function plan(ids: string[]): { id: string; wave: number; after: string[] }[] {
  const inRun = new Set(ids);
  const wave: Record<string, number> = {};
  const depth = (id: string, seen = new Set<string>()): number => {
    if (wave[id] !== undefined) return wave[id];
    if (seen.has(id)) return 0;
    seen.add(id);
    const deps = (BY_ID[id].needs ?? []).filter((n) => inRun.has(n));
    return (wave[id] = deps.length ? 1 + Math.max(...deps.map((n) => depth(n, seen))) : 0);
  };
  return ids
    .map((id) => ({ id, wave: depth(id), after: (BY_ID[id].needs ?? []).filter((n) => inRun.has(n)) }))
    .sort((a, b) => a.wave - b.wave);
}
