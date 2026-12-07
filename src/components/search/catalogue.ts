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
  /* the small picture of what it made, shown when its step is done;
     inputs that are only read (a logo, a sheet) have none */
  preview?: Preview;
};

export type Preview = "deck" | "chart" | "quote" | "email" | "invoice" | "invite" | "checklist" | "doc";

export const KIND_LABEL: Record<Kind, string> = {
  skill: "Skill",
  asset: "Asset",
  connector: "Connector",
  template: "Template",
  make: "Make",
};

const TOOLS: Suggestion[] = [
  { id: "deck", kind: "skill", title: "Slide deck", detail: "Builds 16:9 slides from an outline", words: ["deck", "slides", "presentation", "pitch"], glyph: "▭", doing: "Laying out slides", result: "8 slides", needs: ["logo", "chart", "sales"], preview: "deck" },
  { id: "chart", kind: "skill", title: "Charts", detail: "Turns a table into a clean chart", words: ["chart", "graph", "plot"], glyph: "▮", doing: "Drawing the chart", result: "Bar chart, Q3 by month", needs: ["sales"], preview: "chart" },
  { id: "voice", kind: "skill", title: "Brand voice", detail: "Writes in the studio's tone", words: ["tagline", "headline", "copy"], glyph: "“”", doing: "Writing", result: "3 options", preview: "quote" },
  { id: "logo", kind: "asset", title: "Logo", detail: "6 files · SVG and PNG", words: ["logo", "wordmark"], glyph: "K", doing: "Reading the logo files", result: "SVG picked" },
  { id: "sales", kind: "asset", title: "Q3 sales.csv", detail: "1,204 rows · updated Monday", words: ["sales", "q3", "revenue"], glyph: "⊞", doing: "Reading the sheet", result: "1,204 rows" },
  { id: "cal", kind: "connector", title: "Calendar", detail: "Your week and who's free", words: ["meeting", "calendar", "schedule", "chat", "monday", "tuesday", "wednesday", "thursday", "friday", "tomorrow", "next week"], glyph: "31", doing: "Checking the week", result: "Mon 10am, room booked", needs: ["deck"], preview: "invite" },
  { id: "mail", kind: "connector", title: "Mail", detail: "Draft, reply and send", words: ["email", "reply", "inbox"], glyph: "✉", doing: "Drafting", result: "Draft saved, not sent", needs: ["invoice", "voice"], preview: "email" },
  { id: "launch", kind: "template", title: "Launch checklist", detail: "Twelve steps to ship", words: ["launch", "release"], glyph: "✓", doing: "Filling in", result: "12 steps, 3 owners", preview: "checklist" },
  { id: "invoice", kind: "template", title: "Invoice", detail: "Numbered, with your bank details", words: ["invoice", "bill"], glyph: "№", doing: "Filling in", result: "INV-0142, $2,400", preview: "invoice" },
];

const MAKE: Suggestion[] = [
  { id: "m-deck", kind: "make", title: "Slide deck", detail: "About 8 slides, 16:9", words: ["deck", "slides", "slide", "presentation", "pitch"], glyph: "▭", doing: "Laying out slides", result: "8 slides", needs: ["m-chart", "m-tagline"], preview: "deck" },
  { id: "m-chart", kind: "make", title: "Chart", detail: "From the numbers you name", words: ["chart", "charts", "graph"], glyph: "▮", doing: "Drawing", result: "Bar chart, Q3 by month", preview: "chart" },
  { id: "m-tagline", kind: "make", title: "Tagline", detail: "Three short options", words: ["tagline", "headline", "slogan"], glyph: "“”", doing: "Writing", result: "3 options", preview: "quote" },
  { id: "m-email", kind: "make", title: "Email", detail: "A draft, never sent for you", words: ["email", "e-mail", "announcement", "reply", "message"], glyph: "✉", doing: "Drafting", result: "Draft, 120 words", needs: ["m-tagline", "m-invoice", "m-deck"], preview: "email" },
  { id: "m-invoice", kind: "make", title: "Invoice", detail: "Numbered, ready to send", words: ["invoice"], glyph: "№", doing: "Filling in", result: "INV-0142, $2,400", preview: "invoice" },
  { id: "m-invite", kind: "make", title: "Meeting invite", detail: "Picks a time that works", words: ["invite", "meeting", "call", "chat", "sync", "monday", "tuesday", "wednesday", "thursday", "friday", "tomorrow", "next week"], glyph: "31", doing: "Finding a time", result: "Thu 2pm, 30 min", preview: "invite" },
  { id: "m-case", kind: "make", title: "Case study", detail: "Problem, process, outcome", words: ["case study", "write-up"], glyph: "¶", doing: "Writing", result: "Draft, 900 words", preview: "doc" },
];

export const CATALOGUES: Record<Mode, Suggestion[]> = { tools: TOOLS, make: MAKE };
export const CATALOGUE = [...TOOLS, ...MAKE];
export const BY_ID = Object.fromEntries(CATALOGUE.map((s) => [s.id, s])) as Record<string, Suggestion>;

/* Asks a person would actually type: short, two or three things each.
   `typed` is where they stop; the bar sees the rest coming. */
export type Prompt = { typed: string; full: string };
export const PROMPTS: Record<Mode, Prompt[]> = {
  tools: [
    { typed: "Turn the Q3 sales", full: "Turn the Q3 sales into a chart for Monday's review" },
    { typed: "Reply to the client", full: "Reply to the client with the October invoice" },
    { typed: "Put our logo on the launch", full: "Put our logo on the launch deck" },
  ],
  make: [
    { typed: "I need a short deck", full: "I need a short deck and a chart for Monday's Q3 review" },
    { typed: "Write a tagline", full: "Write a tagline and an email for Thursday's launch" },
    { typed: "Set up a chat with the client", full: "Set up a chat with the client and send an invoice" },
  ],
};

/* ------------------------------------------------------------ foresight

   What the bar knows that the ask doesn't say. Made up for the mock,
   the way a calendar, an inbox and the project's files would read:

     Calendar  Q3 sales review, Monday 10am, with Dana and Sam
     Inbox     Dana asked for the October invoice on Friday
     Files     the launch deck, edited yesterday; launch is Thursday

   Two kinds of guess come out of it:
     Ahead   a few ways the sentence could end, the likeliest first.
             The one picked shows in grey after the caret and its
             things come up as cards before they are typed. ↑ ↓ or a
             tap picks another; → takes it.
     Extra   something nobody named that the ask usually needs: a call
             wants a few slides, an invoice wants a note to go with it. */

/* a part can say on its card why it is there; else the ending's why */
type Part = { id?: string; say: string; why?: string };
type EndingDef = { parts: Part[]; why: string };
type Ahead = { when: string[]; lead?: string; endings: EndingDef[] };
type Extra = { when: string; add: string; why: string };

const AHEAD: Record<Mode, Ahead[]> = {
  tools: [
    {
      when: ["q3", "sales", "revenue"],
      lead: "into",
      endings: [
        { parts: [{ id: "chart", say: "a chart", why: "Your Q3 decks always have one" }, { id: "cal", say: "for Monday's review", why: "Q3 review is Mon 10am" }], why: "Q3 sales review is on your calendar, Mon 10am" },
        { parts: [{ id: "deck", say: "a few slides" }, { say: "for Dana" }], why: "Dana asked for Q3 slides last week" },
        { parts: [{ id: "mail", say: "an email summary" }, { say: "for the team" }], why: "You sent the team one for Q2" },
      ],
    },
    {
      when: ["client"],
      lead: "with",
      endings: [
        { parts: [{ id: "invoice", say: "the October invoice" }], why: "Dana asked for it on Friday" },
        { parts: [{ id: "cal", say: "a time to meet" }], why: "Dana is free Thursday afternoon" },
        { parts: [{ id: "deck", say: "the revised deck" }], why: "Dana is waiting on the deck" },
      ],
    },
    {
      when: ["launch"],
      endings: [
        { parts: [{ id: "deck", say: "deck" }], why: "The launch deck was edited yesterday" },
        { parts: [{ id: "mail", say: "email" }], why: "The launch email goes out Thursday" },
      ],
    },
  ],
  make: [
    {
      when: ["deck", "slides"],
      endings: [
        { parts: [{ id: "m-chart", say: "and a chart" }, { say: "for Monday's Q3 review" }], why: "The Q3 deck has no chart yet" },
        { parts: [{ id: "m-invite", say: "and an invite" }, { say: "for the Q3 review" }], why: "Nobody is invited to Monday's review yet" },
        { parts: [{ id: "m-email", say: "and a note" }, { say: "to send it ahead" }], why: "Decks land better sent a day early" },
      ],
    },
    {
      when: ["tagline", "headline"],
      endings: [
        { parts: [{ id: "m-email", say: "and an email" }, { say: "for Thursday's launch" }], why: "Goes out with Thursday's launch" },
        { parts: [{ id: "m-deck", say: "and a short deck" }, { say: "for the launch" }], why: "The launch deck still says TBD" },
      ],
    },
    {
      when: ["client"],
      endings: [
        { parts: [{ id: "m-invoice", say: "and send an invoice" }], why: "October isn't billed yet" },
        { parts: [{ id: "m-case", say: "and send a case study" }], why: "They asked to see past work" },
      ],
    },
  ],
};

const EXTRA: Record<Mode, Extra[]> = {
  tools: [
    { when: "cal", add: "deck", why: "A review usually has slides" },
    { when: "invoice", add: "mail", why: "Send it as a draft from Mail" },
    { when: "deck", add: "logo", why: "Studio decks carry the logo" },
    { when: "launch", add: "voice", why: "Launch copy, in the studio voice" },
  ],
  make: [
    { when: "m-invite", add: "m-deck", why: "A client chat goes better with slides" },
    { when: "m-chart", add: "m-deck", why: "Charts rarely go out alone" },
    { when: "m-invoice", add: "m-email", why: "A short note to go with it" },
    { when: "m-tagline", add: "m-email", why: "So the tagline gets seen" },
  ],
};

export type Guess = { id: string; why: string; from: "ahead" | "extra" };
/* one way the line could end: the grey text and what it brings */
export type Ending = { ghost: string; why: string; guesses: Guess[] };
export type Foresight = { endings: Ending[]; extra: Guess | null };

const has = (t: string, w: string) => new RegExp(`\\b${escapeRe(w)}\\b`, "i").test(t);
function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
const SMALL = new Set(["the", "a", "an", "to", "for", "with", "and", "into", "of", "on", "our", "my"]);

/* The rest of `option` after what is already typed, or "" if it
   doesn't fit. `typed` says whether some of it was already typed: an
   ending that the person has started on beats the ones they haven't. */
function rest(t: string, option: string, a: Ahead): { ghost: string; typed: boolean } {
  const lo = option.toLowerCase();
  for (let k = Math.min(lo.length - 1, t.length); k > 0; k--) {
    const tail = t.slice(t.length - k);
    if ((t.length === k || /\s/.test(t[t.length - k - 1])) && lo.startsWith(tail)) return { ghost: option.slice(k), typed: true };
  }
  /* nothing of it typed yet: only offer it once a word is finished */
  const last = t.match(/([\w'-]+)$/)?.[1];
  if (t.endsWith(" ")) return { ghost: option, typed: false };
  if (last && (SMALL.has(last) || a.when.includes(last) || Object.values(BY_ID).some((s) => s.words.includes(last)))) return { ghost: " " + option, typed: false };
  return { ghost: "", typed: false };
}

/**
 * Read ahead of the caret. Returns the ways the sentence could end
 * (none if the caret isn't at the end), likeliest first, each with the
 * things it would bring; and at most one extra that nobody named.
 *
 * `known` is what is already found or attached, so a guess is never
 * something already on screen.
 */
export function foresee(text: string, caret: number, mode: Mode, known: string[]): Foresight {
  const t = text.toLowerCase();
  const atEnd = caret === text.length && text.trim().length > 0;
  let endings: (Ending & { typed: boolean })[] = [];

  for (const a of AHEAD[mode]) {
    if (!atEnd || !a.when.some((w) => has(t, w))) continue;
    for (const e of a.endings) {
      const missing = e.parts.filter((p) => (p.id ? !BY_ID[p.id].words.some((w) => has(t, w)) : !t.includes(p.say.toLowerCase())));
      if (!missing.length || !missing.some((p) => p.id && !known.includes(p.id))) continue;
      const said = missing.map((p) => p.say).join(" ");
      const options = missing.length === e.parts.length && a.lead ? [`${a.lead} ${said}`, said] : [said];
      const fits = options.map((o) => rest(t, o, a)).filter((r) => r.ghost);
      if (!fits.length) continue;
      const best = fits.find((r) => r.typed) ?? fits[0];
      endings.push({
        ghost: best.ghost,
        typed: best.typed,
        why: e.why,
        guesses: missing.filter((p) => p.id && !known.includes(p.id)).map((p) => ({ id: p.id!, why: p.why ?? e.why, from: "ahead" as const })),
      });
    }
    if (endings.length) break;
  }
  /* once some of one ending is typed, the others no longer fit */
  if (endings.some((e) => e.typed)) endings = endings.filter((e) => e.typed);

  /* one extra at most, so it reads as a thought rather than a list */
  const extraRule = EXTRA[mode].find((x) => known.includes(x.when) && !known.includes(x.add));
  const extra = extraRule ? { id: extraRule.add, why: extraRule.why, from: "extra" as const } : null;
  return { endings: endings.map((e) => ({ ghost: e.ghost, why: e.why, guesses: e.guesses })), extra };
}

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
