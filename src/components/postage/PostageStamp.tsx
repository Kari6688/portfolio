"use client";

import { useId } from "react";
import { borders, card, H, inks, motifs, perforated, W, type Border, type Ink, type Motif } from "./art";
import { PRESS, type Press } from "./defaults";

/* A small, repeatable random from the press number, so a print is the
   same print every time it is drawn and a new one only when pressed. */
const rand = (seed: number, k: number) => {
  const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
  /* Rounded, because the server's sine and the browser's can part in
     the last few digits, and a print drawn on one and hydrated on the
     other must be the same print. */
  return Math.round((s - Math.floor(s)) * 1e4) / 1e4;
};

/**
 * One printed stamp.
 *
 * The plate is a mask: frame, picture and lettering in white where ink
 * goes. A sheet of ink is laid through it, and then made to look printed
 * rather than filled — its edge pushed about by a fine noise so lines
 * fray, pinholes knocked out where the paper's tooth stood proud of the
 * ink, and a slow, broad noise that lays down less in some places than
 * others. The whole plate slips a hair off square each press. A blind
 * print has no ink at all: the same plate is pressed into the card and
 * lit from the top left, so all there is to see is its edges.
 *
 * `seed` is the press. The same seed is the same print; a new one is a
 * new impression, with its own holes, its own lean and its own slip.
 */
export default function PostageStamp({
  border = borders[0],
  motif = motifs[0],
  ink = inks[0],
  seed = 1,
  press = PRESS,
  caption,
  value,
  className,
  printClass,
}: {
  border?: Border;
  motif?: Motif;
  ink?: Ink;
  seed?: number;
  press?: Press;
  /** Words of your own in place of the picture's caption, and a value. */
  caption?: string;
  value?: string;
  className?: string;
  /** On the print layer, which is new each press: for its landing. */
  printClass?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const id = (k: string) => `${k}${uid}`;
  const url = (k: string) => `url(#${id(k)})`;

  const outline = border.perforated ? perforated(press.hole, press.pitch) : card(7);

  /* In a solid border the field is ink and the picture is cut from it;
     otherwise the picture is ink and its cuts are paper. */
  const inkC = "#fff";
  const cutC = "#000";
  const [artF, artC] = border.solid ? [cutC, inkC] : [inkC, cutC];
  const text = border.solid ? cutC : inkC;

  const { x, y, s } = border.art;
  const words = caption ?? motif.caption;
  /* Longer words set smaller, so they still sit inside the frame: the
     lettering is spaced capitals, about 0.82em a letter. */
  const room = border.solid ? 220 : 236;
  const capSize = Math.min(border.caption.size, room / Math.max(1, words.length * 0.82));
  const dx = (rand(seed, 1) - 0.5) * 3.2 * press.slip;
  const dy = (rand(seed, 2) - 0.5) * 3.2 * press.slip;
  const rot = (rand(seed, 3) - 0.5) * 1.4 * press.slip;
  const s1 = Math.floor(rand(seed, 5) * 900);

  const k = 12;
  const holes = 0.6 + (1 - press.speckle) * 0.24;
  const blotK = 2.6 * press.blot;

  return (
    <svg
      className={className}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`A ${border.name.toLowerCase()} stamp${caption ? ` that says “${caption}”,` : ""} of ${motif.name.toLowerCase() === "peak" ? "a mountain" : `a ${motif.name.toLowerCase()}`}, ${ink.blind ? "pressed blind into brown card" : `printed in ${ink.name.toLowerCase()}`}`}
    >
      <defs>
        {/* the screen: 45° rows of dots, knocked out of the plate */}
        <pattern id={id("dots")} width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.7" cy="1.7" r="0.82" fill="#000" />
        </pattern>

        <clipPath id={id("sheet")}>
          <path d={outline} />
        </clipPath>

        <mask id={id("plate")} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} style={{ maskType: "luminance" }}>
          <rect width={W} height={H} fill="#000" />
          <g dangerouslySetInnerHTML={{ __html: border.frame(inkC, cutC) }} />
          <g
            transform={`translate(${x} ${y}) scale(${s})`}
            dangerouslySetInnerHTML={{ __html: motif.draw(artF, artC) }}
          />
          {press.halftone > 0 && <rect width={W} height={H} fill={url("dots")} opacity={press.halftone} />}
          <text
            x={W / 2}
            y={border.caption.y}
            textAnchor="middle"
            fill={text}
            fontSize={capSize}
            letterSpacing="0.16em"
            style={{ fontFamily: "var(--font-display)", textTransform: "uppercase" }}
          >
            {words}
          </text>
          <text
            x={border.value.x}
            y={border.value.y}
            textAnchor={border.value.anchor}
            fill={text}
            fontSize={border.value.size ?? 22}
            style={{ fontFamily: "var(--font-display)" }}
          >
            {value ?? motif.value}
          </text>
        </mask>

        {/* Ink: frayed edges, pinholes, and uneven laydown. */}
        <filter id={id("ink")} filterUnits="userSpaceOnUse" x="-10" y="-10" width={W + 20} height={H + 20} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={s1} result="fray" />
          <feDisplacementMap in="SourceGraphic" in2="fray" scale={press.rough * 2} xChannelSelector="R" yChannelSelector="G" result="edge" />
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed={s1 + 1} result="pin" />
          <feColorMatrix in="pin" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${-k} 0 0 0 ${k * holes + 1}`} result="pins" />
          <feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="2" seed={s1 + 2} result="felt" />
          <feColorMatrix in="felt" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${blotK} 0 0 0 ${1.12 - blotK * 0.5}`} result="blots" />
          <feComposite in="edge" in2="pins" operator="in" result="holed" />
          <feComposite in="holed" in2="blots" operator="in" />
        </filter>

        {/* Blind: the plate's shape as a dent, lit from the top left. */}
        <filter id={id("blind")} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.3" result="bump" />
          <feDiffuseLighting in="bump" surfaceScale={-press.depth} diffuseConstant="1" lightingColor="#fff" result="lit">
            <feDistantLight azimuth={225} elevation={45} />
          </feDiffuseLighting>
          <feColorMatrix in="lit" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -1.84" result="hi" />
          <feColorMatrix in="lit" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.05  0 0 0 0 0.02  -3.2 0 0 0 2.26" result="lo" />
          <feMerge>
            <feMergeNode in="lo" />
            <feMergeNode in="hi" />
          </feMerge>
        </filter>

        {/* The paper: a relief of fine tooth lit from the top left, a
            cloudy mottling a little larger than it, and flecks. */}
        <filter id={id("tooth")} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed={7} result="n" />
          <feDiffuseLighting in="n" surfaceScale={0.18} diffuseConstant="1.15" lightingColor="#fff" result="relief">
            <feDistantLight azimuth={225} elevation={52} />
          </feDiffuseLighting>
        </filter>
        <filter id={id("mottle")} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed={11} result="cloud" />
          <feColorMatrix in="cloud" type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.26  0 0 0 0 0.18  0 -1.1 0 0 0.52" />
        </filter>
        <filter id={id("flecks")} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="1" seed={19} result="fl" />
          <feColorMatrix in="fl" type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.19  0 0 0 0 0.12  14 0 0 0 -10.4" />
        </filter>

        <radialGradient id={id("age")} cx="50%" cy="48%" r="72%">
          <stop offset="0.55" stopColor="#6b4a1c" stopOpacity="0" />
          <stop offset="1" stopColor="#6b4a1c" stopOpacity={0.32 * press.age} />
        </radialGradient>
      </defs>

      <g clipPath={url("sheet")}>
        <rect width={W} height={H} fill={ink.paper} />
        <rect width={W} height={H} fill={url("age")} />
        <g transform={`translate(${dx} ${dy}) rotate(${rot} ${W / 2} ${H / 2})`}>
          <g key={seed} className={printClass}>
            <g filter={ink.blind ? url("blind") : url("ink")} style={ink.blind || ink.light ? undefined : { mixBlendMode: "multiply" }}>
              <rect width={W} height={H} fill={ink.blind ? "#000" : ink.ink} mask={url("plate")} />
            </g>
          </g>
        </g>
        {/* paper over the ink as well: its relief multiplies the whole
            sheet, so the ink sits in the tooth rather than on top of it */}
        <rect width={W} height={H} filter={url("tooth")} style={{ mixBlendMode: "multiply" }} opacity={press.tooth} />
        <rect width={W} height={H} filter={url("mottle")} opacity={press.grain * 0.22} />
        <rect width={W} height={H} filter={url("flecks")} opacity={press.grain * 0.7} />
        {/* the cut edge: a hair of shade just inside, and a lit lip */}
        <path d={outline} fill="none" stroke="#3b2c14" strokeOpacity="0.16" strokeWidth="2.4" />
        <path d={outline} fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="1" transform="translate(-0.8 -0.8)" />
      </g>
    </svg>
  );
}
