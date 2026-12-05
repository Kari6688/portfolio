"use client";

import { motion, useTransform, type MotionValue } from "motion/react";

/**
 * The lamps, and the rooms they light.
 *
 * Everything is drawn into one 1200 x 1000 box, sliced to the window, so
 * a lamp and the room around it cannot drift apart at any size. The lamp
 * stands at x 600 on a surface at y 640; anything a phone has to see sits
 * between x 370 and 830, which is what survives the slice in portrait.
 *
 * Each lamp is four things:
 *  - `Lamp`, the object, drawn twice (off and lit) and crossfaded on l;
 *  - `Scene`, the room, drawn once in full colour and only ever seen
 *    through the light;
 *  - `Light`, the shape the light throws, used twice: in white as the mask
 *    the room is seen through, and in the lamp's colour as haze in the air;
 *  - `Night`, optionally, what is there with the lamp off.
 */

export type ArtProps = { id: string; l: MotionValue<number> };
export type LightProps = { id: string; color: string };

export type LampDef = {
  id: string;
  name: string;
  /** Where the light comes from, which is what `reach` scales about. */
  source: [number, number];
  /** The colour of the light, which tints the haze. */
  color: string;
  Lamp: (p: ArtProps) => React.ReactNode;
  Scene: (p: { id: string }) => React.ReactNode;
  Light: (p: LightProps) => React.ReactNode;
  Night?: (p: ArtProps) => React.ReactNode;
};

/* A soft spot: full at the middle, gone at the edge. */
function Spot({
  id,
  color,
  cx,
  cy,
  rx,
  ry,
  peak = 1,
  core = 0.15,
}: {
  id: string;
  color: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  peak?: number;
  core?: number;
}) {
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor={color} stopOpacity={peak} />
        <stop offset={core} stopColor={color} stopOpacity={peak * 0.92} />
        <stop offset="0.55" stopColor={color} stopOpacity={peak * 0.38} />
        <stop offset="1" stopColor={color} stopOpacity="0" />
      </radialGradient>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#${id})`} />
    </>
  );
}

/* What is lit crossfades in over what is not. */
function Lit({ l, children }: { l: MotionValue<number>; children: React.ReactNode }) {
  return <motion.g style={{ opacity: l }}>{children}</motion.g>;
}

/* ================================================================ dome */

/* After the one Karima sent: an opal dome on a trumpet stem, a chrome
   bead on top. It glows all over, and throws most of its light down. */
function DomeLamp({ id, l }: ArtProps) {
  const bloom = useTransform(l, (v) => v * 0.9);
  const shade = "M480 457 C480 382 535 338 600 338 C665 338 720 382 720 457 Z";
  const stem = "M593 457 L607 457 C607 530 611 582 632 613 L568 613 C589 582 593 530 593 457 Z";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-off`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor="#4d4a45" />
          <stop offset="1" stopColor="#1d1c1a" />
        </linearGradient>
        <radialGradient id={`${id}-on`} cx="0.42" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fffcf4" />
          <stop offset="0.55" stopColor="#fdeccf" />
          <stop offset="1" stopColor="#e8c495" />
        </radialGradient>
        <linearGradient id={`${id}-stemOn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbefd9" />
          <stop offset="0.5" stopColor="#d7bf9c" />
          <stop offset="1" stopColor="#9c8264" />
        </linearGradient>
        <radialGradient id={`${id}-chrome`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f5f5f5" />
          <stop offset="0.5" stopColor="#7a7a7a" />
          <stop offset="1" stopColor="#262626" />
        </radialGradient>
        <radialGradient id={`${id}-bloom`}>
          <stop offset="0" stopColor="#ffe4b8" stopOpacity="0.75" />
          <stop offset="0.4" stopColor="#ffd59a" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffcf8a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.ellipse cx="600" cy="420" rx="250" ry="210" fill={`url(#${id}-bloom)`} style={{ opacity: bloom }} />

      <path d={stem} fill="#242321" />
      <rect x="548" y="611" width="104" height="9" rx="4" fill="#2b2a27" />
      <rect x="556" y="619" width="88" height="21" rx="3" fill="#1f1e1c" />
      <Lit l={l}>
        <path d={stem} fill={`url(#${id}-stemOn)`} />
        <rect x="548" y="611" width="104" height="9" rx="4" fill="#cbb391" />
        <rect x="556" y="619" width="88" height="21" rx="3" fill="#8f7658" />
      </Lit>

      <path d={shade} fill={`url(#${id}-off)`} />
      <Lit l={l}>
        <path d={shade} fill={`url(#${id}-on)`} />
        <ellipse cx="600" cy="457" rx="119" ry="7" fill="#fffef9" />
      </Lit>
      {/* The gloss, which is there either way. */}
      <path
        d="M512 420 C520 382 552 356 590 350"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.22"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="600" cy="332" r="7" fill={`url(#${id}-chrome)`} />
    </g>
  );
}

function DomeLight({ id, color }: LightProps) {
  return (
    <>
      <Spot id={`${id}-wall`} color={color} cx={600} cy={420} rx={470} ry={420} peak={0.85} />
      <Spot id={`${id}-pool`} color={color} cx={600} cy={660} rx={380} ry={120} core={0.3} />
    </>
  );
}

/* A wall with something written on it, and a table: two books, a mug,
   a pencil left out. */
function DomeScene({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b322b" />
          <stop offset="1" stopColor="#4a3e34" />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6b4a33" />
          <stop offset="1" stopColor="#4c3323" />
        </linearGradient>
      </defs>
      <rect width="1200" height="585" fill={`url(#${id}-wall)`} />
      <rect y="585" width="1200" height="195" fill={`url(#${id}-top)`} />
      {[612, 655, 702, 748].map((y, i) => (
        <path
          key={y}
          d={`M0 ${y} C300 ${y - 6 + i * 3} 900 ${y + 7} 1200 ${y - 2}`}
          stroke="#3a2618"
          strokeOpacity="0.45"
          strokeWidth="1.5"
          fill="none"
        />
      ))}
      <rect y="780" width="1200" height="22" fill="#2a1b11" />
      <rect y="802" width="1200" height="198" fill="#120d0a" />

      <text
        x="600"
        y="214"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontSize="46"
        fill="#e6d4b8"
        letterSpacing="0.5"
      >
        leave a light
      </text>
      <text
        x="600"
        y="266"
        textAnchor="middle"
        fontFamily="var(--font-display)"
        fontSize="46"
        fill="#e6d4b8"
        letterSpacing="0.5"
      >
        on for me
      </text>

      <ellipse cx="600" cy="641" rx="78" ry="7" fill="#000" opacity="0.45" />

      {/* Two books, lying down. */}
      <ellipse cx="452" cy="641" rx="70" ry="6" fill="#000" opacity="0.4" />
      <rect x="390" y="615" width="122" height="25" rx="2" fill="#7c3329" />
      <rect x="390" y="621" width="122" height="3" fill="#c79a5a" opacity="0.7" />
      <rect x="402" y="592" width="100" height="23" rx="2" fill="#2e4b5c" />
      <rect x="402" y="607" width="100" height="2" fill="#d9c9a8" opacity="0.6" />

      {/* A mug. */}
      <ellipse cx="742" cy="641" rx="34" ry="5" fill="#000" opacity="0.4" />
      <path d="M714 590 L770 590 L767 636 C767 640 764 641 760 641 L724 641 C720 641 717 640 717 636 Z" fill="#d9cdb9" />
      <path d="M769 600 C790 600 792 628 767 628" fill="none" stroke="#d9cdb9" strokeWidth="7" />
      <ellipse cx="742" cy="591" rx="28" ry="4" fill="#3a2414" />

      {/* A pencil left out. */}
      <path d="M640 708 L762 690" stroke="#d6a23e" strokeWidth="7" strokeLinecap="round" />
      <path d="M762 690 L778 688" stroke="#e7cfa8" strokeWidth="5" strokeLinecap="round" />
    </g>
  );
}

/* =============================================================== globe */

/* An opal globe on a brass foot, on a shelf. It lights every way at once. */
function GlobeLamp({ id, l }: ArtProps) {
  const bloom = useTransform(l, (v) => v);
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-off`} cx="0.36" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#57534d" />
          <stop offset="1" stopColor="#1b1a18" />
        </radialGradient>
        <radialGradient id={`${id}-on`} cx="0.45" cy="0.42" r="0.7">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="0.6" stopColor="#fff0d6" />
          <stop offset="1" stopColor="#efcb98" />
        </radialGradient>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5f4a2a" />
          <stop offset="0.35" stopColor="#c7a66a" />
          <stop offset="1" stopColor="#4a391f" />
        </linearGradient>
        <radialGradient id={`${id}-bloom`}>
          <stop offset="0" stopColor="#ffe8c2" stopOpacity="0.8" />
          <stop offset="0.35" stopColor="#ffdca8" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ffd090" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.circle cx="600" cy="528" r="250" fill={`url(#${id}-bloom)`} style={{ opacity: bloom }} />
      <rect x="586" y="608" width="28" height="12" fill={`url(#${id}-brass)`} />
      <rect x="566" y="618" width="68" height="22" rx="3" fill={`url(#${id}-brass)`} />
      <rect x="566" y="618" width="68" height="3" fill="#e9d39e" opacity="0.5" />
      <circle cx="600" cy="526" r="90" fill={`url(#${id}-off)`} />
      <Lit l={l}>
        <circle cx="600" cy="526" r="90" fill={`url(#${id}-on)`} />
      </Lit>
      <ellipse cx="566" cy="488" rx="26" ry="14" fill="#fff" opacity="0.12" transform="rotate(-30 566 488)" />
    </g>
  );
}

function GlobeLight({ id, color }: LightProps) {
  return <Spot id={`${id}-all`} color={color} cx={600} cy={528} rx={470} ry={450} core={0.2} />;
}

const SPINES: [number, number, string][] = [
  /* width, height, colour */
  [26, 232, "#7a3b2e"],
  [34, 258, "#2f4858"],
  [22, 214, "#b08d57"],
  [30, 246, "#4a5a3a"],
  [24, 228, "#8c6f5a"],
  [36, 266, "#3d3a52"],
];

const LOW_SPINES: [number, string][] = [
  [30, "#5c4a6b"], [24, "#b5763f"], [34, "#2d4a43"], [28, "#8a2f2f"], [22, "#c9b48c"],
  [36, "#33465e"], [26, "#6d5a3a"], [30, "#7f8a6a"], [24, "#4b2f2a"], [32, "#a58b5c"],
  [28, "#3c5560"], [26, "#6a3f52"], [34, "#2f3b2e"], [24, "#b49a72"], [30, "#56423a"],
  [28, "#2c3e57"], [22, "#9a5d3c"], [32, "#465c47"], [26, "#7a6a8a"], [30, "#3b2b22"],
];

/* A bookshelf: books either side, a plant, a postcard, and the next
   shelf down just catching the spill. */
function GlobeScene() {
  let x = 360;
  const left = SPINES.map(([w, h, c], i) => {
    const r = (
      <g key={i}>
        <rect x={x} y={640 - h} width={w} height={h} fill={c} />
        <rect x={x} y={640 - h + 26} width={w} height="3" fill="#e8d7b4" opacity="0.35" />
        <rect x={x} y={640 - 40} width={w} height="2" fill="#e8d7b4" opacity="0.25" />
      </g>
    );
    x += w + 2;
    return r;
  });
  let lx = 250;
  const low = LOW_SPINES.map(([w, c], i) => {
    const h = 200 + ((i * 37) % 60);
    const r = <rect key={i} x={lx} y={958 - h} width={w} height={h} fill={c} />;
    lx += w + 2;
    return r;
  });
  return (
    <g>
      <rect width="1200" height="1000" fill="#27302e" />
      {/* The shelf above, seen from underneath. */}
      <rect y="232" width="1200" height="24" fill="#6a5038" />
      <rect y="256" width="1200" height="8" fill="#3d2d1f" />

      {/* A postcard tucked against the back. */}
      <g transform="rotate(5 742 340)">
        <rect x="705" y="295" width="78" height="96" fill="#e3d6bd" />
        <rect x="712" y="302" width="64" height="58" fill="#d58a52" />
        <circle cx="744" cy="338" r="12" fill="#f4d38c" />
        <rect x="712" y="342" width="64" height="18" fill="#6f8f8a" />
      </g>

      {left}
      {/* One leaning on the end. */}
      <rect x="552" y="420" width="28" height="222" fill="#a4553a" transform="rotate(14 552 640)" />

      {/* A plant. */}
      {[
        [-38, 34, 70], [-12, 22, 80], [16, 28, 76], [40, 30, 62], [-60, 20, 54], [62, 18, 50],
      ].map(([a, rx, ry], i) => (
        <ellipse
          key={i}
          cx="745"
          cy={585 - ry}
          rx={rx / 1.6}
          ry={ry}
          fill={i % 2 ? "#5a7a4a" : "#46623a"}
          transform={`rotate(${a} 745 585)`}
        />
      ))}
      <path d="M716 582 L774 582 L766 640 L724 640 Z" fill="#a8603f" />
      <rect x="712" y="578" width="66" height="10" rx="2" fill="#b86c49" />

      {/* Two lying flat. */}
      <rect x="796" y="614" width="104" height="26" fill="#2f4858" />
      <rect x="804" y="594" width="88" height="20" fill="#c2a46a" />

      {/* The shelf it stands on. */}
      <rect y="640" width="1200" height="4" fill="#9a7653" />
      <rect y="644" width="1200" height="28" fill="#6a5038" />
      <rect y="672" width="1200" height="8" fill="#33261a" />
      {low}
    </g>
  );
}

/* ============================================================ pleated */

/* A pleated shade on a glazed jar. Open at the top and the bottom, so it
   throws a cone each way and keeps the rest of the room in the dusk. */
const PLEAT_TOP: [number, number] = [545, 655];
const PLEAT_BOT: [number, number] = [485, 715];

function PleatedLamp({ id, l }: ArtProps) {
  const bloom = useTransform(l, (v) => v * 0.8);
  const shade = `M${PLEAT_TOP[0]} 330 L${PLEAT_TOP[1]} 330 L${PLEAT_BOT[1]} 470 L${PLEAT_BOT[0]} 470 Z`;
  const pleats = Array.from({ length: 15 }, (_, i) => {
    const t = (i + 1) / 16;
    const x1 = PLEAT_TOP[0] + (PLEAT_TOP[1] - PLEAT_TOP[0]) * t;
    const x2 = PLEAT_BOT[0] + (PLEAT_BOT[1] - PLEAT_BOT[0]) * t;
    return `M${x1} 330 L${x2} 470`;
  }).join(" ");
  const jar =
    "M588 482 L612 482 C612 494 668 502 668 562 C668 612 642 640 630 640 L570 640 C558 640 532 612 532 562 C532 502 588 494 588 482 Z";
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-on`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe6bb" />
          <stop offset="1" stopColor="#f6b867" />
        </linearGradient>
        <radialGradient id={`${id}-jar`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#46606e" />
          <stop offset="1" stopColor="#1a252c" />
        </radialGradient>
        <linearGradient id={`${id}-jarOn`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f2c58a" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#8fa6ad" stopOpacity="0.6" />
          <stop offset="1" stopColor="#2c4652" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-bloom`}>
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.7" />
          <stop offset="0.4" stopColor="#ffbf6e" stopOpacity="0.2" />
          <stop offset="1" stopColor="#ffb860" stopOpacity="0" />
        </radialGradient>
      </defs>
      <motion.ellipse cx="600" cy="400" rx="230" ry="190" fill={`url(#${id}-bloom)`} style={{ opacity: bloom }} />

      <rect x="596" y="470" width="8" height="14" fill="#2a2724" />
      <path d={jar} fill={`url(#${id}-jar)`} />
      <Lit l={l}>
        <path d={jar} fill={`url(#${id}-jarOn)`} />
      </Lit>
      <ellipse cx="572" cy="540" rx="10" ry="22" fill="#fff" opacity="0.1" transform="rotate(20 572 540)" />

      <path d={shade} fill="#3a3732" />
      <path d={pleats} stroke="#24221f" strokeWidth="2" fill="none" />
      <Lit l={l}>
        <path d={shade} fill={`url(#${id}-on)`} />
        <path d={pleats} stroke="#b9772f" strokeOpacity="0.4" strokeWidth="2" fill="none" />
        <ellipse cx="600" cy="470" rx="115" ry="8" fill="#fff6e2" />
        <ellipse cx="600" cy="330" rx="55" ry="5" fill="#fff6e2" />
      </Lit>
    </g>
  );
}

function PleatedLight({ id, color }: LightProps) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-up`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={color} stopOpacity="1" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-down`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="1" />
          <stop offset="0.7" stopColor={color} stopOpacity="0.6" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>
      <Spot id={`${id}-room`} color={color} cx={600} cy={420} rx={430} ry={380} peak={0.4} />
      <g filter={`url(#${id}-soft)`}>
        <path d="M548 332 L652 332 L860 40 L340 40 Z" fill={`url(#${id}-up)`} />
        <path d="M490 468 L710 468 L860 800 L340 800 Z" fill={`url(#${id}-down)`} />
      </g>
    </>
  );
}

/* A corner of a room at night: a window with the moon in it, a painting,
   an armchair, a rug, and the side table the lamp is on. */
function PleatedScene({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a3a34" />
          <stop offset="1" stopColor="#33463e" />
        </linearGradient>
      </defs>
      <rect width="1200" height="720" fill={`url(#${id}-wall)`} />
      <rect y="712" width="1200" height="10" fill="#1f2b26" />
      <rect y="722" width="1200" height="278" fill="#3a2b21" />
      <ellipse cx="600" cy="850" rx="440" ry="80" fill="#7a4a3a" />
      <ellipse cx="600" cy="850" rx="400" ry="66" fill="none" stroke="#c99a6a" strokeOpacity="0.35" strokeWidth="4" />

      {/* The window frame; the glass is drawn as Night, since the moon
          is lit whether the lamp is or not. */}
      <rect x="226" y="176" width="222" height="372" fill="#4a3e33" />

      {/* A painting: a low sun over water. */}
      <rect x="760" y="196" width="176" height="146" fill="#7a5a36" />
      <rect x="770" y="206" width="156" height="126" fill="#e6c89a" />
      <circle cx="848" cy="268" r="26" fill="#d9663f" />
      <rect x="770" y="276" width="156" height="56" fill="#4f7a80" />
      <rect x="790" y="292" width="60" height="3" fill="#e6c89a" opacity="0.6" />
      <rect x="820" y="306" width="80" height="3" fill="#e6c89a" opacity="0.5" />

      {/* An armchair, turned in. */}
      <rect x="812" y="470" width="230" height="240" rx="34" fill="#8a5a42" />
      <rect x="796" y="612" width="270" height="96" rx="22" fill="#9c6a4e" />
      <rect x="784" y="560" width="54" height="150" rx="24" fill="#7c503b" />
      <rect x="820" y="708" width="10" height="34" fill="#2a1d15" />
      <rect x="1030" y="708" width="10" height="34" fill="#2a1d15" />

      {/* The side table. */}
      <ellipse cx="600" cy="642" rx="120" ry="7" fill="#000" opacity="0.35" />
      <rect x="470" y="636" width="260" height="12" rx="6" fill="#6b4f39" />
      <rect x="594" y="648" width="12" height="120" fill="#4b3727" />
      <ellipse cx="600" cy="770" rx="62" ry="9" fill="#4b3727" />
      <ellipse cx="600" cy="776" rx="80" ry="10" fill="#000" opacity="0.3" />

      {/* A book on the table, face down and open. */}
      <path d="M660 636 L690 626 L720 636 Z" fill="#d6c6a6" />
      <path d="M660 636 L690 628 L720 636" fill="none" stroke="#8a2f2f" strokeWidth="3" />
    </g>
  );
}

function PleatedNight({ id, l }: ArtProps) {
  /* Your eyes adjust: with the lamp on, the window goes darker. */
  const glass = useTransform(l, (v) => 0.9 - v * 0.45);
  const spill = useTransform(l, (v) => 0.05 * (1 - v));
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c1828" />
          <stop offset="1" stopColor="#21364d" />
        </linearGradient>
      </defs>
      <motion.g style={{ opacity: glass }}>
        <rect x="238" y="188" width="198" height="348" fill={`url(#${id}-sky)`} />
        <circle cx="388" cy="248" r="20" fill="#e9eef4" />
        {[
          [262, 220], [300, 300], [410, 330], [276, 380], [350, 210], [420, 420], [318, 460],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2} fill="#dfe8f2" opacity="0.8" />
        ))}
        <rect x="335" y="188" width="6" height="348" fill="#4a3e33" />
        <rect x="238" y="358" width="198" height="6" fill="#4a3e33" />
      </motion.g>
      {/* Moonlight on the floor. */}
      <filter id={`${id}-soft`}>
        <feGaussianBlur stdDeviation="14" />
      </filter>
      <motion.path
        d="M250 740 L440 740 L560 960 L330 960 Z"
        fill="#9fb6d1"
        filter={`url(#${id}-soft)`}
        style={{ opacity: spill }}
      />
    </g>
  );
}

export const lamps: LampDef[] = [
  {
    id: "dome",
    name: "Opal dome",
    source: [600, 440],
    color: "#ffd9a0",
    Lamp: DomeLamp,
    Scene: DomeScene,
    Light: DomeLight,
  },
  {
    id: "globe",
    name: "Globe",
    source: [600, 528],
    color: "#ffe2b5",
    Lamp: GlobeLamp,
    Scene: GlobeScene,
    Light: GlobeLight,
  },
  {
    id: "pleated",
    name: "Pleated",
    source: [600, 400],
    color: "#ffbf73",
    Lamp: PleatedLamp,
    Scene: PleatedScene,
    Light: PleatedLight,
    Night: PleatedNight,
  },
];
