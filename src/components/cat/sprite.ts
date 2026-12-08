/**
 * The cat, drawn on a grid.
 *
 * Not a sprite sheet: every pose is built from a few shapes — a head,
 * two ears, a loaf of a body, a tail — filled in, and then outlined by
 * rule, so a pose that moves the head two pixels down is one number and
 * not a second drawing. The outline is any empty cell touching fur on
 * one of its four sides, which is what gives it the chunky one-pixel
 * dark line the reference cats have. The face goes on last, on top.
 *
 * He is black, so the outline cannot be black against him. The fur is
 * a blue-black, the line a shade under it, and the top edge of every
 * shape catches a lighter row, which is all that makes a black cat
 * read as a cat and not a hole.
 */

export const W = 40;
export const H = 26;

export const palette = {
  o: "#1b181a", // outline
  b: "#3a3638", // fur
  h: "#4c474a", // fur, where the light catches
  s: "#2d2a2c", // fur, in shade
  e: "#f4a531", // eyes
  k: "#1b181a", // pupil
  p: "#ec93ab", // nose, inner ear, tongue
  c: "#f4a7b9", // cheeks
  w: "#f6f1e7", // fang, eye glint
  v: "#8d87a6", // whiskers
  r: "#d64a4a", // mad mark
  l: "#4c6fd0", // bowl
  L: "#7d9bea", // bowl rim
  f: "#f0a24b", // fish
  F: "#c9742c", // fish, darker
} as const;

export type Ink = keyof typeof palette;

/** What the face is doing. */
export type Face =
  | "open"
  | "blink"
  | "sleep"
  | "happy"
  | "squeeze"
  | "mad"
  | "wide";

export type Pose = {
  /** sit is the loaf, low is the loaf with its head down. */
  head: number;
  face: Face;
  /** Where he is looking: -1 left, 0 ahead, 1 right. */
  look: -1 | 0 | 1;
  /** -1 down, 0 ahead. */
  lookY: -1 | 0;
  ears: "up" | "flat" | "twitch";
  tail: "a" | "b" | "down" | "puff";
  /** One row lower on the back: breathing out. */
  breath: boolean;
  mouth: "none" | "cat" | "open" | "hiss" | "chomp";
  bowl: "none" | "full" | "half" | "empty";
  cheeks: boolean;
  /** Raised fur along the back. */
  hackles: boolean;
  /** On four short legs; false is lying down, as a loaf. */
  stand: boolean;
};

export const rest: Pose = {
  head: 0,
  face: "open",
  look: 0,
  lookY: 0,
  ears: "up",
  tail: "a",
  breath: false,
  mouth: "cat",
  bowl: "none",
  cheeks: false,
  hackles: false,
  stand: true,
};

type Grid = (Ink | null)[][];

const blank = (): Grid =>
  Array.from({ length: H }, () => Array<Ink | null>(W).fill(null));

const putAt = (g: Grid, x: number, y: number, ink: Ink) => {
  if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = ink;
};

const put = (g: Grid, x: number, y: number, ink: Ink) => {
  if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = ink;
};

/** A rectangle with its corners cut by `r` steps. */
const blob = (
  g: Grid,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: [number, number, number, number] = [2, 2, 1, 1],
) => {
  const [tl, tr, br, bl] = r;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dy0 = y - y0;
      const dy1 = y1 - y;
      const dx0 = x - x0;
      const dx1 = x1 - x;
      if (dx0 + dy0 < tl) continue;
      if (dx1 + dy0 < tr) continue;
      if (dx1 + dy1 < br) continue;
      if (dx0 + dy1 < bl) continue;
      put(g, x, y, "b");
    }
  }
};

const cells = (g: Grid, list: [number, number][], ink: Ink = "b") => {
  for (const [x, y] of list) put(g, x, y, ink);
};

/* The head's box, before it is moved by the pose. */
const HX0 = 3;
const HX1 = 19;
const HY0 = 8;
const HY1 = 20;

/* Standing lifts the head a row off the floor. */
const lift = (p: Pose) => (p.stand ? 1 : 0);

/** A short stub of a leg, three wide, flat on the floor. */
function paw(g: Grid, x: number, top: number) {
  blob(g, x, top, x + 2, 22, [0, 0, 0, 0]);
}

function body(g: Grid, p: Pose) {
  if (p.stand) {
    /* A small body behind the head, up on four short legs. */
    const top = p.breath ? 12 : 11;
    blob(g, 13, top, 29, 20, [0, 3, 2, 0]);
    /* Four short legs, the front pair tucked under the chin so the head's
       own line passes over their tops. */
    for (const x of [7, 13, 20, 26]) paw(g, x, 16);
    if (p.hackles) {
      cells(g, [[18, top - 1], [21, top - 1], [22, top - 2], [25, top - 1], [26, top - 2]]);
    }
    return;
  }
  const top = p.breath ? 15 : 14;
  /* Lying down: a loaf, with a back that falls off at the rump. */
  blob(g, 14, top, 29, 22, [0, 4, 2, 0]);
  if (p.hackles) {
    cells(g, [[21, top - 1], [22, top - 2], [25, top - 1], [26, top - 2]]);
  }
}

function tail(g: Grid, p: Pose) {
  /* Drawn against a longer body; moved in to meet the rump. */
  const up = p.stand && p.tail !== "down" ? (p.tail === "puff" ? 2 : 5) : 0;
  const put = (gg: Grid, x: number, y: number, ink: Ink) => putAt(gg, x - 4, y - up, ink);
  const cells = (gg: Grid, list: [number, number][]) => {
    for (const [x, y] of list) put(gg, x, y, "b");
  };
  const t = p.tail;
  if (t === "down") {
    /* Laid along the floor behind him, the tip turned up. */
    for (let x = 32; x <= 37; x++) {
      put(g, x, 21, "b");
      put(g, x, 22, "b");
    }
    cells(g, [[38, 21], [38, 20], [37, 20]]);
    return;
  }
  if (t === "puff") {
    for (let y = 2; y <= 16; y++) {
      put(g, 33, y, "b");
      put(g, 34, y, "b");
      put(g, 35, y, "b");
    }
    cells(g, [
      [32, 5],
      [36, 6],
      [32, 9],
      [36, 11],
      [32, 13],
      [34, 1],
    ]);
    return;
  }
  /* Out of the rump and up, in an S, the tip one way or the other. */
  const base: [number, number][] = [
    [33, 19],
    [34, 19],
    [34, 18],
    [35, 18],
    [35, 17],
    [36, 17],
    [36, 16],
    [36, 15],
    [37, 15],
    [37, 14],
    [37, 13],
  ];
  const tip: [number, number][] =
    t === "a"
      ? [
          [37, 12],
          [36, 12],
          [36, 11],
          [36, 10],
          [35, 10],
          [35, 9],
        ]
      : [
          [37, 12],
          [37, 11],
          [37, 10],
          [38, 10],
          [38, 9],
          [38, 8],
        ];
  cells(g, base);
  cells(g, tip);
  /* Two wide, so the outline has something to go round. */
  for (const [x, y] of [...base, ...tip]) put(g, x - 1, y, "b");
}

function head(g: Grid, p: Pose) {
  const dy = p.head - lift(p);
  /* Big and round: the head is most of the cat, which is most of what
     makes a small cat read as cute. */
  blob(g, HX0, HY0 + dy, HX1, HY1 + dy, [4, 4, 3, 3]);
  const y = HY0 + dy;
  if (p.ears === "flat") {
    /* Pinned back and out to the sides. */
    cells(g, [
      [2, y + 2], [1, y + 2], [0, y + 3], [1, y + 3], [2, y + 3],
      [20, y + 2], [21, y + 2], [22, y + 3], [21, y + 3], [20, y + 3],
    ]);
    return;
  }
  /* Tall pointed ears, mirrored about the middle column (11). */
  const ear = (tipDown: number): [number, number][] => {
    const list: [number, number][] = [];
    for (let k = 0; k <= 3; k++) {
      for (let i = 0; i <= k; i++) list.push([4 + i, y - 3 + k + tipDown]);
    }
    return list.filter(([, yy]) => yy <= y + 1);
  };
  const left = ear(0);
  cells(g, left);
  const right = ear(p.ears === "twitch" ? 2 : 0).map(([x, yy]) => [22 - x, yy] as [number, number]);
  cells(g, right);
}

/** Fill, then outline by rule, then light the top edges. */
function shade(g: Grid) {
  const out = blank();
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (g[y][x]) {
        out[y][x] = g[y][x];
        continue;
      }
      const n =
        (y > 0 && g[y - 1][x]) ||
        (y < H - 1 && g[y + 1][x]) ||
        (x > 0 && g[y][x - 1]) ||
        (x < W - 1 && g[y][x + 1]);
      if (n) out[y][x] = "o";
    }
  }
  for (let y = 1; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (out[y][x] === "b" && out[y - 1][x] === "o") out[y][x] = "h";
    }
  }
  /* Shade the underside: the last row of fur above the floor line. */
  for (let y = 0; y < H - 1; y++) {
    for (let x = 0; x < W; x++) {
      if (out[y][x] === "b" && out[y + 1][x] === "o") out[y][x] = "s";
    }
  }
  return out;
}

function face(g: Grid, p: Pose) {
  const y = HY0 + p.head - lift(p);
  /* Inner ears. */
  if (p.ears === "up") {
    /* No pink: the ears are fur all the way, as in the references. */
  } else if (p.ears === "twitch") {

  }

  /* Big round eyes, four by four with the corners off, either side of
     the middle column. */
  const ey = y + 4;
  const L = 5;
  const R = 14;
  const round = (x: number, ink: Ink) => {
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        if ((i === 0 || i === 3) && (j === 0 || j === 3)) continue;
        put(g, x + i, ey + j, ink);
      }
  };
  const f = p.face;
  if (f === "open" || f === "wide") {
    for (const x of [L, R]) {
      round(x, "e");
      const px = x + 1 + p.look * 1;
      const py = ey + 1 + (p.lookY < 0 ? 1 : 0);
      if (f === "wide") {
        /* Startled: the pupil shrinks to a dot. */
        put(g, x + 1 + (p.look > 0 ? 1 : 0), ey + 1, "k");
      } else {
        const cx = Math.max(x, Math.min(x + 2, px));
        put(g, cx, py, "k");
        put(g, cx + 1, py, "k");
        put(g, cx, py + 1, "k");
        put(g, cx + 1, py + 1, "k");
        /* The glint, top left, unless the pupil is there. */
        if (g[ey][x + 1] === "e") put(g, x + 1, ey, "w");
        else put(g, x + 2, ey, "w");
      }
    }
  } else if (f === "blink") {
    for (const x of [L, R]) cells(g, [[x, ey + 2], [x + 1, ey + 2], [x + 2, ey + 2], [x + 3, ey + 2]], "o");
  } else if (f === "sleep") {
    /* Closed and curved down: asleep, not cross. */
    for (const x of [L, R]) cells(g, [[x, ey + 1], [x + 1, ey + 2], [x + 2, ey + 2], [x + 3, ey + 1]], "o");
  } else if (f === "happy") {
    /* ^ ^ */
    for (const x of [L, R]) cells(g, [[x, ey + 2], [x + 1, ey + 1], [x + 2, ey + 1], [x + 3, ey + 2]], "o");
  } else if (f === "squeeze") {
    /* > < */
    cells(g, [[L, ey], [L + 1, ey], [L + 2, ey + 1], [L + 3, ey + 2], [L + 2, ey + 3], [L + 1, ey + 4], [L, ey + 4]].map(([x, yy]) => [x, yy - 1] as [number, number]), "o");
    cells(g, [[R + 3, ey], [R + 2, ey], [R + 1, ey + 1], [R, ey + 2], [R + 1, ey + 3], [R + 2, ey + 4], [R + 3, ey + 4]].map(([x, yy]) => [x, yy - 1] as [number, number]), "o");
  } else if (f === "mad") {
    /* Half lidded under brows that slope down to the nose. */
    for (const x of [L, R]) {
      round(x, "e");
      for (let i = 0; i < 4; i++) put(g, x + i, ey, "b");
      for (let i = 0; i < 4; i++) put(g, x + i, ey + 1, "b");
      put(g, x + 1 + (p.look > 0 ? 1 : 0), ey + 3, "k");
    }
    cells(g, [[L, ey], [L + 1, ey], [L + 2, ey + 1], [L + 3, ey + 1]], "o");
    cells(g, [[R + 3, ey], [R + 2, ey], [R + 1, ey + 1], [R, ey + 1]], "o");
  }

  const ny = ey + 5;
  if (p.cheeks) {
    cells(g, [[L - 1, ny - 1], [L, ny - 1], [R + 3, ny - 1], [R + 4, ny - 1]], "c");
  }

  /* A tiny mouth and no more: the eyes do the talking. */
  const m = p.mouth;
  if (m === "cat") {
    cells(g, [[10, ny], [11, ny + 1], [12, ny]], "o");
  } else if (m === "open") {
    cells(g, [[10, ny], [12, ny], [11, ny]], "o");
    cells(g, [[11, ny + 1]], "p");
  } else if (m === "chomp") {
    cells(g, [[10, ny], [11, ny], [12, ny]], "o");
  } else if (m === "hiss") {
    cells(g, [[9, ny], [10, ny], [11, ny], [12, ny], [13, ny]], "o");
    cells(g, [[10, ny + 1], [12, ny + 1]], "w");
    cells(g, [[11, ny + 1]], "p");
    cells(g, [[10, ny + 2], [11, ny + 2], [12, ny + 2]], "o");
  }
}

function drawBowl(g: Grid, p: Pose) {
  if (p.bowl === "none") return;
  /* A low dish in front of the paws, overlapping them. */
  const x0 = 4;
  const x1 = 17;
  /* Its foot on row 23, the same row as his paws' outline: the floor. */
  const y0 = 19;
  for (let x = x0; x <= x1; x++) put(g, x, y0, "o");
  for (let x = x0 + 1; x <= x1 - 1; x++) put(g, x, y0 + 1, "L");
  for (let x = x0 + 1; x <= x1 - 1; x++) put(g, x, y0 + 2, "l");
  for (let x = x0 + 2; x <= x1 - 2; x++) put(g, x, y0 + 3, "l");
  put(g, x0, y0 + 1, "o");
  put(g, x1, y0 + 1, "o");
  put(g, x0, y0 + 2, "o");
  put(g, x1, y0 + 2, "o");
  put(g, x0 + 1, y0 + 3, "o");
  put(g, x1 - 1, y0 + 3, "o");
  for (let x = x0 + 2; x <= x1 - 2; x++) put(g, x, y0 + 4, "o");
  if (p.bowl === "empty") return;
  /* Fish in it, a little heap above the rim. */
  const fish: [number, number][] =
    p.bowl === "full"
      ? [
          [7, 18],
          [8, 18],
          [9, 18],
          [10, 17],
          [11, 18],
          [12, 18],
          [13, 18],
          [14, 18],
          [9, 17],
          [12, 17],
        ]
      : [
          [8, 18],
          [9, 18],
          [12, 18],
          [13, 18],
        ];
  for (const [x, y] of fish) {
    put(g, x, y, (x + y) % 3 === 0 ? "F" : "f");
    if (!g[y - 1]?.[x]) put(g, x, y - 1, "o");
  }
  for (const [x, y] of fish) {
    if (!g[y][x - 1]) put(g, x - 1, y, "o");
    if (!g[y][x + 1]) put(g, x + 1, y, "o");
  }
  for (const [x, y] of fish) put(g, x, y, (x + y) % 3 === 0 ? "F" : "f");
}

/** One pose, as a grid of inks. */
export function draw(p: Pose): Grid {
  const back = blank();
  body(back, p);
  tail(back, p);
  const front = blank();
  head(front, p);
  /* Lying down, the front paws peek out under the chin. */
  if (!p.stand) {
    paw(front, 6, 20);
    paw(front, 14, 20);
  }
  /* The head is outlined on its own and laid over the body, so there is
     a line where the cheek meets the shoulder. */
  const out = shade(back);
  const top = shade(front);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (top[y][x]) out[y][x] = top[y][x];
    }
  }
  face(out, p);
  drawBowl(out, p);
  return out;
}

/**
 * A grid as one SVG path per ink: a row of the same ink is one
 * rectangle, so a whole cat is a few hundred commands, not a thousand
 * nodes.
 */
export function paths(g: Grid): { ink: Ink; d: string }[] {
  const by = new Map<Ink, string[]>();
  for (let y = 0; y < H; y++) {
    let x = 0;
    while (x < W) {
      const ink = g[y][x];
      if (!ink) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < W && g[y][end] === ink) end++;
      const list = by.get(ink) ?? [];
      list.push(`M${x} ${y}h${end - x}v1h${x - end}z`);
      by.set(ink, list);
      x = end;
    }
  }
  /* Outline first, so nothing that sits on it is hidden by it. */
  const order = Object.keys(palette) as Ink[];
  return order
    .filter((k) => by.has(k))
    .map((ink) => ({ ink, d: by.get(ink)!.join("") }));
}

const cache = new Map<string, { ink: Ink; d: string }[]>();

export function sprite(p: Pose) {
  const key = JSON.stringify(p);
  let hit = cache.get(key);
  if (!hit) {
    hit = paths(draw(p));
    cache.set(key, hit);
  }
  return hit;
}
