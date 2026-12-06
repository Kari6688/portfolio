/**
 * The flowers, as paper.
 *
 * Every flower here is one or more sheets lying on top of each other —
 * square, or for the bell a hexagon — split from the middle into points,
 * the way an origami flower's petals are the corners of the paper. Each
 * point folds the same three ways:
 *
 * - crease: a valley down its middle, so it has a spine;
 * - lift:   up off the table about a hinge near the centre;
 * - curl:   bent along its length, back for a lily, in for a tulip.
 *
 * A model is how far each sheet goes on each of those, and the order
 * they happen in. Angles are in degrees here and radians everywhere
 * else.
 */

export type Move = "crease" | "lift" | "curl";

export type Sheet = {
  /** "square" or "hex": the shape of this piece of paper. */
  paper: "square" | "hex";
  /** How many points it folds into. */
  points: number;
  /** The paper's own turn, in degrees. */
  rot: number;
  /** Where the first point is, from the paper's turn, in degrees. */
  phase: number;
  /** Size, against a square two units across. */
  scale: number;
  /** The hinge's distance from the centre, as a share of the size. */
  hinge: number;
  lift: number;
  crease: number;
  curl: number;
  /** How far along a point the curl starts, 0 to 1. */
  curlAt: number;
};

export type Step = { say: string; moves: [sheet: number, move: Move][] };

export type Model = {
  id: string;
  name: string;
  sheets: Sheet[];
  steps: Step[];
};

const sheet = (s: Partial<Sheet>): Sheet => ({
  paper: "square",
  points: 4,
  rot: 0,
  phase: 45,
  scale: 1,
  hinge: 0.1,
  lift: 0,
  crease: 0,
  curl: 0,
  curlAt: 0.4,
  ...s,
});

export const models: Model[] = [
  {
    id: "lily",
    name: "Lily",
    sheets: [
      sheet({ lift: 64, crease: 40, curl: -72, curlAt: 0.5 }),
      sheet({ rot: 45, scale: 0.6, lift: 80, crease: 34, curl: -10, curlAt: 0.5 }),
    ],
    steps: [
      { say: "Crease each point down the middle", moves: [[0, "crease"], [1, "crease"]] },
      { say: "Lift the four big points", moves: [[0, "lift"]] },
      { say: "Stand the small points up inside", moves: [[1, "lift"], [1, "curl"]] },
      { say: "Curl the tips back", moves: [[0, "curl"]] },
    ],
  },
  {
    id: "tulip",
    name: "Tulip",
    sheets: [
      sheet({ scale: 0.92, hinge: 0.12, lift: 70, crease: 30, curl: 18, curlAt: 0.25 }),
      sheet({ rot: 45, scale: 0.9, hinge: 0.12, lift: 80, crease: 26, curl: 9, curlAt: 0.3 }),
    ],
    steps: [
      { say: "Crease every point down the middle", moves: [[0, "crease"], [1, "crease"]] },
      { say: "Lift the outer points", moves: [[0, "lift"]] },
      { say: "Lift the inner points", moves: [[1, "lift"]] },
      { say: "Close the cup", moves: [[0, "curl"], [1, "curl"]] },
    ],
  },
  {
    id: "lotus",
    name: "Lotus",
    sheets: [
      sheet({ points: 8, phase: 0, hinge: 0.16, lift: 16, crease: 34, curl: 14, curlAt: 0.2 }),
      sheet({ points: 8, rot: 22.5, phase: 0, scale: 0.76, hinge: 0.18, lift: 40, crease: 36, curl: 12, curlAt: 0.2 }),
      sheet({ points: 8, phase: 0, scale: 0.5, hinge: 0.2, lift: 68, crease: 30, curl: 8, curlAt: 0.25 }),
    ],
    steps: [
      { say: "Crease all the points", moves: [[0, "crease"], [1, "crease"], [2, "crease"]] },
      { say: "Open the outer ring", moves: [[0, "lift"], [0, "curl"]] },
      { say: "Raise the middle ring", moves: [[1, "lift"], [1, "curl"]] },
      { say: "Close the heart", moves: [[2, "lift"], [2, "curl"]] },
    ],
  },
  {
    id: "bell",
    name: "Bellflower",
    sheets: [
      sheet({ paper: "hex", points: 6, phase: 0, scale: 1, hinge: 0.14, lift: 80, crease: 16, curl: -78, curlAt: 0.6 }),
    ],
    steps: [
      { say: "Crease the six points", moves: [[0, "crease"]] },
      { say: "Lift them into a bell", moves: [[0, "lift"]] },
      { say: "Flare the lip", moves: [[0, "curl"]] },
    ],
  },
];

export const modelFor = (id: string) => models.find((m) => m.id === id) ?? models[0];

/** Origami paper: coloured on one side, a paler face of it on the other. */
export const papers = [
  { id: "rose", name: "Rose", hex: "#ee8ea2" },
  { id: "butter", name: "Butter", hex: "#f1d27c" },
  { id: "coral", name: "Coral", hex: "#f07a5c" },
  { id: "lilac", name: "Lilac", hex: "#b7a0e4" },
  { id: "sky", name: "Sky", hex: "#8db5e6" },
  { id: "chalk", name: "Chalk", hex: "#f2eee6" },
];

export const paperFor = (id: string) => papers.find((p) => p.id === id) ?? papers[0];
