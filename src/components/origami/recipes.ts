import * as THREE from "three";
import { through, type Facet, type Line } from "./fold";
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

export type Fold = {
  kind: "fold";
  /** The crease: everything on its left moves. */
  line: Line;
  /** Valley brings the flap toward you; mountain takes it behind. */
  dir: "valley" | "mountain";
  /** Fold it, then open it again, leaving the crease. */
  unfold?: boolean;
  /** Only these facets move, for folding one flap of a stack. */
  pick?: (f: Facet) => boolean;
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
const not = (p: (f: Facet) => boolean) => (f: Facet) => !p(f);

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

export const recipes: Recipe[] = [waterLily];

export const recipeFor = (id: string) => recipes.find((r) => r.id === id) ?? recipes[0];

