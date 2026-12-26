import { memo } from "react";

/**
 * Someone to stand next to the pictures: 165 cm, one square to every 5.
 *
 * Seen from behind when they stop, because they are looking at the wall,
 * and from the side while they walk.
 */
export const VISITOR_CM = 165;
const COLS = 15;
const ROWS = 33;

const rep = (n: number, row: string) => Array<string>(n).fill(row);

const back = [
  "......hhh......",
  ...rep(5, ".....hhhhh....."),
  "......hhh......",
  "......sss......",
  "....ccccccc....",
  "...ccccccccc...",
  ...rep(8, "...cdcccccdc..."),
  "...sdcccccds...",
  ...rep(4, "....ccccccc...."),
  ...rep(8, ".....ll.ll....."),
  ".....bb.bb.....",
  "....bbb.bbb....",
];
const side = [
  "......hhh......",
  ".....hhhhh.....",
  ...rep(3, ".....hhhss....."),
  ".....hhsss.....",
  "......sss......",
  "......ss.......",
  ".....cccc......",
  "....cccccc.....",
  ...rep(8, "....ccddcc....."),
  "....ccsscc.....",
  ...rep(4, "....cccccc....."),
];
const stride = [
  ...side,
  ...rep(2, ".....llll......"),
  ...rep(2, "....lll.ll....."),
  ...rep(2, "....ll...ll...."),
  ...rep(2, "...ll....ll...."),
  "...bb.....bb...",
  "..bbb.....bbb..",
];
const pass = [
  ...side,
  ...rep(8, "......ll......."),
  "......bb.......",
  "......bbb......",
];

export type Pose = "back" | "stride" | "pass";
const POSES: Record<Pose, string[]> = { back, stride, pass };
const INKS: Record<string, string> = {
  h: "#1c1722",
  s: "#c98f6b",
  c: "var(--blue)",
  d: "#1b00b8",
  l: "#2b2833",
  b: "#0d0b11",
};

function paths(rows: string[]) {
  const d: Record<string, string> = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const c = row[x];
      let n = 1;
      while (row[x + n] === c) n++;
      if (c !== ".") d[c] = `${d[c] ?? ""}M${x} ${y}h${n}v1h-${n}z`;
      x += n;
    }
  });
  return Object.entries(d);
}
const DRAWN = Object.fromEntries(
  Object.entries(POSES).map(([k, rows]) => [k, paths(rows)]),
) as Record<Pose, [string, string][]>;

function Visitor({
  pose,
  flip = false,
  className,
}: {
  pose: Pose;
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${COLS} ${ROWS}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {DRAWN[pose].map(([ink, d]) => (
        <path key={ink} d={d} fill={INKS[ink]} />
      ))}
    </svg>
  );
}

export default memo(Visitor);
