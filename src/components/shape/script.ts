/**
 * What the "model" writes: scripted, not generated.
 *
 * The site is static and has no key to call a model with, and the point
 * of this one is the hands, not the words. So every sentence it can
 * write is here, written twice — once practical, once dreamy — and the
 * gestures choose which ones, in what order, and in which voice. The
 * typing is the only thing that is pretend.
 *
 * Each idea is a short list of sentences. Detail is how many of them are
 * out (a level of 0 is the idea folded down to its name); the first
 * sentence is written for the place the idea holds in the day, so moving
 * an idea rewrites how it starts.
 */
export type Tone = "p" | "d";

export type Idea = {
  id: string;
  /** What it folds down to. */
  tag: string;
  /** The first sentence, after the opener for its place. */
  lead: Record<Tone, string>;
  /** The rest, in order: detail 2 adds the first of these, and so on. */
  more: Record<Tone, string>[];
  /** How the headline says it when it is first, and when it is last. */
  first: string;
  last: string;
};

export const ideas: Idea[] = [
  {
    id: "bagels",
    tag: "Bagels",
    lead: {
      p: "bagels at St-Viateur in Mile End.",
      d: "bagels still warm from the wood oven at St-Viateur.",
    },
    more: [
      {
        p: "It never closes, so go early and beat the queue.",
        d: "Eat the first one on the pavement, steaming in the cold.",
      },
      {
        p: "Order sesame by the dozen; they keep all day.",
        d: "Watch the bakers slide them off long wooden boards.",
      },
      {
        p: "They are smaller and sweeter than New York's, boiled in honey water before the oven.",
        d: "They taste faintly of honey and smoke, and the crust crackles when you tear one.",
      },
    ],
    first: "Bagels first",
    last: "bagels to finish",
  },
  {
    id: "mountain",
    tag: "The mountain",
    lead: {
      p: "a walk up Mount Royal to the Kondiaronk lookout.",
      d: "the climb up Mount Royal, until the city opens out below you.",
    },
    more: [
      {
        p: "Take the stairs from Peel Street; it is about half an hour.",
        d: "At the top, all of downtown sits between you and the river.",
      },
      {
        p: "Wear shoes with grip, because the path ices over in December.",
        d: "The bare trees creak, and the snow squeaks under every step.",
      },
      {
        p: "The chalet at the top has benches to warm up on and a view through tall windows.",
        d: "Stand there until your fingers go numb, then let the slope carry you down, slower than you came.",
      },
    ],
    first: "The mountain first",
    last: "the mountain to finish",
  },
  {
    id: "market",
    tag: "Jean-Talon",
    lead: {
      p: "lunch at Jean-Talon Market in Little Italy.",
      d: "Jean-Talon, wandering from one stall to the next.",
    },
    more: [
      {
        p: "Take the metro to Jean-Talon station; the market is a short walk.",
        d: "In winter the halls close in and it smells of apples and maple.",
      },
      {
        p: "Eat as you go: cheese, a crêpe, something from the fish counter.",
        d: "Taste everything you are offered and buy more than you can carry.",
      },
      {
        p: "Most stalls take cards, but bring a little cash, and keep an eye on the light; it goes early in December.",
        d: "Sit with a hot cider while somewhere behind you two people argue happily about cheese.",
      },
    ],
    first: "Jean-Talon first",
    last: "the market to finish",
  },
  {
    id: "port",
    tag: "The Old Port",
    lead: {
      p: "the Old Port, along rue Saint-Paul and the quay.",
      d: "the old stone streets, down where they meet the river.",
    },
    more: [
      {
        p: "Go at dusk, when the lights come on along the water.",
        d: "The lamps come on one by one along the water.",
      },
      {
        p: "In winter there is a rink on the quay if you want one more thing.",
        d: "Skaters turn slow circles, music carrying over the ice.",
      },
      {
        p: "Dinner is easy to find nearby, but book ahead on a Saturday.",
        d: "Find somewhere warm with a window, and let the day end where it wants to.",
      },
    ],
    first: "The Old Port first",
    last: "the river to finish",
  },
];

/** How an idea's first sentence opens, by its place in the day. */
const openers: Record<Tone, string[]> = {
  p: ["Start with", "Then", "After that,", "Finish with"],
  d: ["Begin with", "Then", "Later,", "And last,"],
};

export const MAX_LEVEL = 1 + ideas[0].more.length;

export const levelNames = ["Tag", "Gist", "Short", "Full", "Everything"];

/**
 * Sentence keys for an idea at a detail level and a place in the day.
 *
 * The lead's key carries its place, so a moved idea's first sentence no
 * longer matches what is on the page and is rewritten in place, while
 * the sentences after it, which do not depend on the order, stay.
 */
export function keysFor(level: number, rank: number, count: number): string[] {
  if (level <= 0) return [];
  const r = rank === 0 ? 0 : rank === count - 1 ? 3 : Math.min(rank, 2);
  const keys = [`lead@${r}`];
  for (let i = 1; i < level; i++) keys.push(`more@${i - 1}`);
  return keys;
}

export function sentence(idea: Idea, key: string, tone: Tone): string {
  const [kind, n] = key.split("@");
  if (kind === "lead") return `${openers[tone][Number(n)]} ${idea.lead[tone]}`;
  return idea.more[Number(n)][tone];
}

export const PROMPT = "Plan a Saturday in Montreal";

export function headline(order: Idea[]): string {
  return `${order[0].first}, ${order[order.length - 1].last}.`;
}
