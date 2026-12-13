/**
 * What two cards have in common.
 *
 * Two layers. The first is the plain one: the same word in both, once
 * the endings are taken off ("connecting" and "connected" are one word).
 * The second is what makes unrelated things meet: a small hand-made
 * vocabulary of ideas, so a quote about attention and an article about
 * noticing are both "attention" even with no word between them.
 *
 * All of it runs in the browser on the card's own text, so it is
 * instant and nothing is sent anywhere.
 */

const STOP = new Set(
  `a about above after again against all also am an and any are as at be because been before being
  below between both but by can could did do does doing down during each even ever every few for from
  further had has have having he her here hers herself him himself his how i if in into is it its itself
  just like make makes many me more most much must my myself no nor not now of off on once one only or
  other our ours ourselves out over own rather same say says she should so some such than that the their
  theirs them themselves then there these they thing things this those through to too under until up upon
  us very was way we well were what when where which while who whom why will with without would yet you
  your yours yourself yourselves new get got use used using via www http https com org net html htm wiki
  en index page article read amp nbsp per two three first last really something someone`
    .split(/\s+/)
    .filter(Boolean),
);

/**
 * Ideas, each with the stems that point to it. A stem matches a word
 * that starts with it, so "connect" catches connection and connective;
 * short ones (four letters or fewer) have to match the whole word.
 */
export const THEMES: Record<string, string[]> = {
  craft: ["craft", "handmade", "hand", "tool", "maker", "made", "making", "build", "workshop", "skill", "potter", "carpent", "detail"],
  imperfection: ["imperfect", "flaw", "broken", "break", "repair", "mend", "crack", "wabi", "kintsugi", "worn", "wear", "scar", "fragile"],
  time: ["time", "slow", "age", "aging", "ageing", "season", "wait", "patien", "transien", "impermanen", "moment", "history", "year", "decay", "old"],
  attention: ["attention", "attend", "notic", "observ", "focus", "devotion", "care", "careful", "look", "watch", "listen", "presen", "mindful"],
  connection: ["connect", "link", "network", "relation", "together", "bridge", "web", "thread", "between", "combin", "join", "neuron"],
  memory: ["memory", "memori", "remember", "forget", "note", "archiv", "collect", "save", "keep", "recall", "journal", "diary"],
  nature: ["nature", "natural", "garden", "plant", "tree", "flower", "seed", "grow", "forest", "water", "leaf", "leaves", "season", "bird", "moss", "stone"],
  design: ["design", "interface", "typograph", "type", "font", "layout", "form", "shape", "detail", "pixel", "grid", "colour", "color"],
  learning: ["learn", "read", "book", "study", "knowledge", "idea", "think", "thought", "mind", "understand", "curio", "question", "wonder"],
  writing: ["write", "writing", "writer", "word", "letter", "language", "story", "sentence", "poem", "poet", "prose", "essay", "ink"],
  play: ["play", "game", "toy", "fun", "joy", "delight", "whimsy", "surprise", "child"],
  beauty: ["beauty", "beautiful", "aesthetic", "art", "artist", "gold", "elegant", "grace", "ornament"],
  creativity: ["creativ", "create", "invent", "imagin", "original", "experiment", "sketch", "draft", "prototyp"],
  tools: ["tool", "software", "computer", "machine", "technolog", "medium", "media", "instrument", "app"],
};

const strip = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']s$/, "")
    .replace(/[’']/g, "");

/** A word with its ending taken off, so near forms meet. */
export function stem(word: string): string {
  let w = strip(word);
  if (w.length > 5 && w.endsWith("ies")) w = w.slice(0, -3) + "y";
  else if (w.length > 6 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 5 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith("es") && /(ch|sh|x|ss)es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  return w;
}

const themeCache = new Map<string, string[]>();

/** The ideas a single word points to. */
export function themesOf(word: string): string[] {
  const w = strip(word);
  const hit = themeCache.get(w);
  if (hit) return hit;
  const out: string[] = [];
  for (const [theme, roots] of Object.entries(THEMES)) {
    const parts = w.split("-").filter(Boolean);
    const matches = (p: string) => roots.some((r) => (r.length <= 4 ? p === r || p === r + "s" : p.startsWith(r)));
    if (parts.some(matches)) out.push(theme);
  }
  themeCache.set(w, out);
  return out;
}

export const WORD = /\p{L}[\p{L}’'-]*/gu;

export type Concepts = {
  /** Stem → the first way it was written, which is how it is shown. */
  words: Map<string, string>;
  themes: Set<string>;
};

export function conceptsOf(text: string): Concepts {
  const words = new Map<string, string>();
  const themes = new Set<string>();
  for (const m of text.matchAll(WORD)) {
    const raw = m[0];
    const s = stem(raw);
    if (s.length < 3 || STOP.has(s) || STOP.has(strip(raw))) continue;
    if (!words.has(s)) words.set(s, strip(raw).replace(/-$/, ""));
    for (const t of themesOf(raw)) themes.add(t);
  }
  return { words, themes };
}

export type Shared = {
  /** Stems both cards use. */
  words: string[];
  /** Ideas both point to, that a shared word does not already name. */
  themes: string[];
  /** What to write on the thread: words first, then ideas. */
  labels: { text: string; kind: "word" | "theme" }[];
};

export function shared(a: Concepts, b: Concepts): Shared | null {
  const words: string[] = [];
  for (const s of a.words.keys()) if (b.words.has(s)) words.push(s);
  const themes: string[] = [];
  for (const t of a.themes) if (b.themes.has(t) && !words.includes(t) && !words.includes(stem(t))) themes.push(t);
  if (!words.length && !themes.length) return null;
  // A shared word is the stronger claim, so it goes first; the longest
  // words first among them, since "the" is gone and "imperfection"
  // says more than "old".
  const shown = [...words].sort((x, y) => y.length - x.length).map((s) => a.words.get(s) ?? s);
  const labels = [
    ...shown.map((text) => ({ text, kind: "word" as const })),
    ...themes.map((text) => ({ text, kind: "theme" as const })),
  ].slice(0, 3);
  return { words, themes, labels };
}
