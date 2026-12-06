import * as THREE from "three";
import { through, type Facet, type Line, type Paper, type Pick } from "./fold";
import type { Finale } from "./sculpt";

/**
 * The flowers, as folding instructions.
 *
 * Each recipe is the diagram it came from, step for step: the same
 * numbers, the same words, each fold given as the line it is made on and
 * which way it goes. Coordinates are in the plane of the paper as it
 * lies at that step, with the square running from -1 to 1.
 *
 * A step is one picture in the diagram. Where the picture says "fold the
 * four corners", the step has four folds and you make them one at a time.
 */

/** One flap turned over on one line. */
export type Part = {
  /** The crease: everything on its left moves. */
  line: Line;
  /** Valley brings the flap toward you; mountain takes it behind. */
  dir: "valley" | "mountain";
  /** Only these facets move, for folding one flap of a stack. */
  pick?: Pick;
  /** Or: the flap you take hold of at this point (the top layer, or the
      one `under` it), and whatever paper is joined to it. */
  grab?: [number, number];
  under?: number;
  /** Its layers keep their order instead of turning over as a pile:
      for a flap that opens out from inside a pocket. */
  keep?: boolean;
};

export type Fold = Part & {
  kind: "fold";
  /** Fold it, then open it again, leaving the crease. */
  unfold?: boolean;
  /** More flaps that turn with it, each on its own line once the one
      before has landed: how a squash or a petal fold goes flat. */
  then?: Part[];
};

export type Turn = { kind: "turn" };

/** Opening one ring of the finale's petals (see ./sculpt.ts). */
export type Lift = { kind: "lift"; ring: number };

export type Move = (Fold | Turn | Lift) & { id: string };

export type Step = { n: string; say: string; moves: Move[] };

export type Recipe = {
  id: string;
  name: string;
  /** Start with the white side up, as the diagram does. */
  whiteUp: boolean;
  /** Start turned to a diamond, corners up and down. */
  diamond?: boolean;
  steps: Step[];
  /** How far the flower tips back to face you once it is 3D. */
  tilt: number;
  /** The petals the last steps open. */
  finale?: Finale;
};

/** A fold that takes point P onto point Q: the line half way, square to PQ. */
export function onto(px: number, py: number, qx: number, qy: number) {
  const mx = (px + qx) / 2;
  const my = (py + qy) / 2;
  /* P must be on the left: the direction is PQ turned a quarter clockwise. */
  const dx = -(qy - py);
  const dy = qx - px;
  return { a: new THREE.Vector2(mx, my), d: new THREE.Vector2(dx, dy).normalize() };
}


const hasAny = (ids: string[]) => (f: Facet) => ids.some((i) => f.tags.includes(i));
const not = (p: Pick): Pick => (f, P) => !p(f, P);

/** The facets that came from this part of the unfolded square. */
const from = (test: (u: number, v: number) => boolean): Pick => (f: Facet, P: Paper) => test(...P.origin(f));

const four = (id: string, pts: [number, number][], to: [number, number] = [0, 0]): Move[] =>
  pts.map(([x, y], i) => ({ kind: "fold", id: `${id}${i}`, line: onto(x, y, to[0], to[1]), dir: "valley" }));

/* --------------------------------------------------------- water lily */

/*
 * "A Water Lily (petals)", traditional, diagram by Fumiaki Shingu.
 * Three rounds of corners to the middle, a turn between, the tips
 * tucked, and then each layer of flaps pulled out round the edge and up
 * into a ring of petals.
 */
const lilyIds = (p: string) => [0, 1, 2, 3].map((i) => `${p}${i}`);

export const waterLily: Recipe = {
  id: "waterlily",
  name: "Water lily",
  whiteUp: false,
  tilt: 58,
  finale: {
    base: [
      [0, 0.5],
      [-0.5, 0],
      [0, -0.5],
      [0.5, 0],
    ],
    rings: [
      {
        /* The four from behind, round the outside edges. */
        hinges: [
          [0.5, 0, 0, 0.5],
          [0, 0.5, -0.5, 0],
          [-0.5, 0, 0, -0.5],
          [0, -0.5, 0.5, 0],
        ],
        from: -180,
        to: 58,
        crease: 34,
        reach: 1.45,
      },
      {
        /* The next four, between them. */
        hinges: [
          [0.25, 0.25, -0.25, 0.25],
          [-0.25, 0.25, -0.25, -0.25],
          [-0.25, -0.25, 0.25, -0.25],
          [0.25, -0.25, 0.25, 0.25],
        ],
        from: 180,
        to: 82,
        crease: 36,
        reach: 1.7,
      },
      {
        /* The heart. */
        hinges: [
          [0.13, 0, 0, 0.13],
          [0, 0.13, -0.13, 0],
          [-0.13, 0, 0, -0.13],
          [0, -0.13, 0.13, 0],
        ],
        from: 180,
        to: 96,
        crease: 30,
        reach: 2.6,
      },
    ],
  },
  steps: [
    {
      n: "1",
      say: "Fold in half both ways to make creases, and unfold",
      moves: [
        { kind: "fold", id: "k0", line: through(0, -1, 0, 1), dir: "valley", unfold: true },
        { kind: "fold", id: "k1", line: through(1, 0, -1, 0), dir: "valley", unfold: true },
      ],
    },
    {
      n: "2",
      say: "Fold the four corners in to meet the centre",
      moves: four("a", [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ]),
    },
    {
      n: "3",
      say: "Fold the new corners in to meet the centre",
      moves: four("b", [
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 0],
      ]),
    },
    { n: "4", say: "Turn it over", moves: [{ kind: "turn", id: "t0" }] },
    {
      n: "5",
      say: "Fold the corners in to meet the centre, once more",
      moves: four("c", [
        [0.5, 0.5],
        [-0.5, 0.5],
        [-0.5, -0.5],
        [0.5, -0.5],
      ]),
    },
    {
      n: "6",
      say: "Fold the very tips of the corners in",
      moves: [
        [0, 0.5],
        [-0.5, 0],
        [0, -0.5],
        [0.5, 0],
      ].map(([x, y], i) => ({
        kind: "fold" as const,
        id: `d${i}`,
        line: onto(x, y, x * 0.72, y * 0.72),
        dir: "valley" as const,
        /* The tips of the base, not the flaps that will be petals. */
        pick: not(hasAny(lilyIds("c"))),
      })),
    },
    { n: "7", say: "Turn it over", moves: [{ kind: "turn", id: "t1" }] },
    {
      n: "8",
      say: "Pull each flap from behind out and up, inside out",
      moves: [{ kind: "lift", id: "p0", ring: 0 }],
    },
    {
      n: "9",
      say: "Pull up the next four, like step 8",
      moves: [{ kind: "lift", id: "p1", ring: 1 }],
    },
    {
      n: "10",
      say: "Lift the last four into the heart",
      moves: [{ kind: "lift", id: "p2", ring: 2 }],
    },
  ],
};

/* --------------------------------------------------------------- lily */

/*
 * "Origami Lily", the classic: a square base, each flap squashed and
 * petal folded (a frog base), the lower half narrowed, the petals
 * folded down and curled. On a diamond with its corners at (0, ±1) and
 * (±1, 0); the centre of the paper becomes the bottom of the flower.
 */
/* The squash lines lie a half of 45 degrees off the middle. */
const S8 = Math.sin(Math.PI / 8);
const C8 = Math.cos(Math.PI / 8);

/**
 * Squashing a flap of the square base that lies on one side (`x` is 1
 * for the right, -1 the left): its outer half folds in on the line half
 * way between its edge and the middle, then its top layer swings across
 * the middle, so the flap opens out evenly into a kite.
 */
const squash = (id: string, x: 1 | -1): Fold & { id: string } => ({
  kind: "fold",
  id,
  line: x > 0 ? through(S8, C8, 0, 0) : through(0, 0, -S8, C8),
  dir: "valley",
  grab: [0.3 * x, 0.55],
  then: [
    {
      line: x > 0 ? through(0, 1, 0, 0) : through(0, 0, 0, 1),
      dir: "valley",
      keep: true,
      grab: [0.12 * x, 0.6],
      under: 1,
    },
  ],
});

/** Turning a page: the top layer on one side over the middle. */
const page = (id: string, x: 1 | -1): Fold & { id: string } => ({
  kind: "fold",
  id,
  line: x > 0 ? through(0, 1, 0, 0) : through(0, 0, 0, 1),
  dir: "valley",
  grab: [0.12 * x, 0.6],
});

/* The narrowing lines: half of the squash's angle again. */
const S16 = Math.sin(Math.PI / 16);
const C16 = Math.cos(Math.PI / 16);

/** The top layer's lower edge, on one side, folded in to the middle. */
const narrow = (id: string, x: 1 | -1): Fold & { id: string } => ({
  kind: "fold",
  id,
  line: x > 0 ? through(S16, C16, 0, 0) : through(0, 0, -S16, C16),
  dir: "valley",
  grab: [0.12 * x, 0.4],
});

export const lily: Recipe = {
  id: "lily",
  name: "Lily",
  whiteUp: true,
  diamond: true,
  tilt: 0,
  finale: { kind: "trumpet", length: 1, width: 0.2, curl: 2.3 },
  steps: [
    {
      n: "1",
      say: "Fold the bottom corner up to the top, then the right corner over to the left",
      moves: [
        { kind: "fold", id: "h0", line: onto(0, -1, 0, 1), dir: "valley" },
        { kind: "fold", id: "h1", line: onto(1, 0, -1, 0), dir: "valley" },
      ],
    },
    {
      n: "2",
      say: "Open the top flap and squash it flat into a square",
      moves: [
        {
          kind: "fold",
          id: "s0",
          line: through(0, 0, -0.5, 0.5),
          dir: "valley",
          grab: [-0.6, 0.15],
          then: [{ line: through(0, 0, 0, 1), dir: "valley", keep: true, grab: [-0.15, 0.6], under: 1 }],
        },
      ],
    },
    { n: "3", say: "Turn it over", moves: [{ kind: "turn", id: "t0" }] },
    {
      n: "4",
      say: "Squash this side the same way: a square base",
      moves: [
        {
          kind: "fold",
          id: "s1",
          line: through(0.5, 0.5, 0, 0),
          dir: "valley",
          grab: [0.6, 0.15],
          then: [{ line: through(0, 1, 0, 0), dir: "valley", keep: true, grab: [0.15, 0.6], under: 1 }],
        },
      ],
    },
    {
      n: "5",
      say: "Lift the right flap, open it, and squash it flat into a kite",
      moves: [squash("q0", 1)],
    },
    { n: "6", say: "Fold the left half of the kite over to the right", moves: [page("g0", -1)] },
    { n: "7", say: "Squash the left flap the same way", moves: [squash("q1", -1)] },
    { n: "8", say: "Turn it over", moves: [{ kind: "turn", id: "t1" }] },
    {
      n: "9",
      say: "Squash the two flaps on this side, the same way",
      moves: [squash("q2", 1), page("g1", -1), squash("q3", -1)],
    },
    {
      n: "10",
      say: "Fold the lower edges in to the middle, to narrow the stem",
      moves: [narrow("n0", 1), narrow("n1", -1)],
    },
    { n: "11", say: "Fold the left half over to the right", moves: [page("g2", -1)] },
    { n: "12", say: "Narrow this side the same way", moves: [narrow("n2", 1), narrow("n3", -1)] },
    { n: "13", say: "Turn it over", moves: [{ kind: "turn", id: "t2" }] },
    {
      n: "14",
      say: "Narrow the last two sides: fold, turn the page, fold",
      moves: [narrow("n4", 1), narrow("n5", -1), page("g3", -1), narrow("n6", 1), narrow("n7", -1)],
    },
    {
      n: "15",
      say: "Open the flower: pull each petal out and curl it over",
      moves: [{ kind: "lift", id: "o0", ring: 0 }],
    },
    {
      n: "16",
      say: "Shape the four points in the middle",
      moves: [{ kind: "lift", id: "o1", ring: 1 }],
    },
  ],
};

/* ---------------------------------------------------- eight petals */

/*
 * The eight petal flower from origami-resource-center.com: a square
 * base, its flaps squashed, folded in half into one narrow unit, and
 * then its layers fanned all the way round into eight petals.
 */
export const eightPetals: Recipe = {
  id: "eight",
  name: "Star flower",
  whiteUp: false,
  diamond: true,
  tilt: 0,
  finale: { kind: "fan", petals: 8, length: 0.9, width: 0.26 },
  steps: [
    {
      n: "1",
      say: "Fold in half corner to corner both ways, and unfold",
      moves: [
        { kind: "fold", id: "k0", line: through(0, -1, 0, 1), dir: "valley", unfold: true },
        { kind: "fold", id: "k1", line: through(1, 0, -1, 0), dir: "valley", unfold: true },
      ],
    },
    {
      n: "2",
      say: "Fold the bottom corner up to the top, then the right corner over to the left",
      moves: [
        { kind: "fold", id: "h0", line: onto(0, -1, 0, 1), dir: "valley" },
        { kind: "fold", id: "h1", line: onto(1, 0, -1, 0), dir: "valley" },
      ],
    },
    {
      n: "3",
      say: "Open the top flap and squash it into a square",
      moves: [
        {
          kind: "fold",
          id: "s0",
          line: through(0, 0, -0.5, 0.5),
          dir: "valley",
          grab: [-0.6, 0.15],
          then: [{ line: through(0, 0, 0, 1), dir: "valley", keep: true, grab: [-0.15, 0.6], under: 1 }],
        },
      ],
    },
    {
      n: "4",
      say: "Turn it over and squash the other side: a square base",
      moves: [
        { kind: "turn", id: "t0" },
        {
          kind: "fold",
          id: "s1",
          line: through(0.5, 0.5, 0, 0),
          dir: "valley",
          grab: [0.6, 0.15],
          then: [{ line: through(0, 1, 0, 0), dir: "valley", keep: true, grab: [0.15, 0.6], under: 1 }],
        },
      ],
    },
    { n: "5", say: "Lift the right flap, open it and squash it flat", moves: [squash("q0", 1)] },
    {
      n: "6",
      say: "Turn the left half over to the right, and squash the left flap the same way",
      moves: [page("g0", -1), squash("q1", -1)],
    },
    {
      n: "7",
      say: "Turn it over and squash the two flaps on the back",
      moves: [{ kind: "turn", id: "t1" }, squash("q2", 1), page("g1", -1), squash("q3", -1)],
    },
    {
      n: "8",
      say: "Fold it in half, left onto right",
      moves: [{ kind: "fold", id: "f0", line: through(0, 0, 0, 1), dir: "valley" }],
    },
    {
      n: "9",
      say: "Hold the bottom and fan the layers open, all the way round",
      moves: [{ kind: "lift", id: "o0", ring: 0 }],
    },
  ],
};

export const recipes: Recipe[] = [waterLily, lily, eightPetals];

export const recipeFor = (id: string) => recipes.find((r) => r.id === id) ?? recipes[0];

