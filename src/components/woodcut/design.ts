/**
 * The picture pencilled on the block before any cutting: a moon over
 * two hills, a pine, a few birds and the water under them, in a
 * border. Drawn the way it will print, and put on the block the other
 * way round, because a block prints as its own mirror.
 *
 * Three lists. What stays standing and takes the ink (`keep`), the
 * white lines cut into those shapes once the ground around them is
 * cleared (`detail`), and the tree, which is cut round and then left
 * standing again so it reads against the hill behind it.
 *
 * Coordinates are the block's own, 600 by 750, in print orientation.
 */

export type Mark = { p: Path2D; w?: number };

const wave = (y: number, amp: number, period: number, phase: number) => {
  let d = `M34 ${y}`;
  for (let x = 34; x < 566; x += period / 2) {
    const up = ((x - 34) / (period / 2) + phase) % 2 === 0 ? -1 : 1;
    d += `Q${x + period / 4} ${y + up * amp} ${Math.min(566, x + period / 2)} ${y}`;
  }
  return d;
};

export function design() {
  const P = (d: string) => new Path2D(d);

  const tree = P(
    "M436 350L470 410H455L486 452H463L492 496H442V534H430V496H380L409 452H386L417 410H402Z",
  );

  const keep: { fill: Mark[]; line: Mark[] } = {
    fill: [
      /* the border: a frame with the middle out */
      { p: P("M14 14H586V736H14Z M34 34V716H566V34Z") },
      { p: P("M278 200A78 78 0 1 0 122 200A78 78 0 1 0 278 200Z") },
      { p: P("M34 522C120 470 200 384 300 334C360 304 402 332 452 374C500 414 540 422 566 416V612H34Z") },
      { p: P("M34 566C140 522 222 474 330 502C420 526 500 562 566 544V612H34Z") },
      { p: tree },
    ],
    line: [
      { p: P("M300 162C350 150 420 168 492 154"), w: 6 },
      { p: P("M332 188C380 178 432 194 474 184"), w: 4 },
      { p: P("M378 262q11-11 22 0q11-11 22 0"), w: 4 },
      { p: P("M432 232q8-8 16 0q8-8 16 0"), w: 3.5 },
      { p: P("M340 292q6-6 12 0q6-6 12 0"), w: 3 },
      { p: P(wave(636, 6, 46, 0)), w: 7 },
      { p: P(wave(660, 5, 40, 1)), w: 6 },
      { p: P(wave(684, 5, 52, 0)), w: 6 },
      { p: P(wave(705, 4, 36, 1)), w: 5 },
    ],
  };

  const grass: Mark[] = [];
  for (let x = 60; x < 340; x += 26) {
    grass.push({ p: P(`M${x} ${602 - (x % 3) * 4}l7 -16`), w: 3 });
  }

  const detail: Mark[] = [
    /* between the hills, or the two would print as one black shape */
    { p: P("M34 566C140 522 222 474 330 502C420 526 500 562 566 544"), w: 8 },
    /* round the tree, which is put back after */
    { p: tree, w: 12 },
    { p: P("M196 446C226 424 258 412 292 402"), w: 4 },
    { p: P("M146 486C188 466 228 456 270 452"), w: 4 },
    { p: P("M408 418C444 430 480 442 526 448"), w: 4 },
    { p: P("M86 516C118 506 150 502 182 500"), w: 3.5 },
    { p: P("M152 176A62 62 0 0 1 238 150"), w: 4 },
    { p: P("M168 244A52 52 0 0 0 252 232"), w: 3 },
    ...grass,
  ];

  return { keep, detail, tree };
}

export type Design = ReturnType<typeof design>;
