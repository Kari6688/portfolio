"use client";

import { useId } from "react";
import { borders, card, H, inks, motifs, perforated, W, type Border, type Ink, type Motif } from "./art";
import { PRESS, type Press } from "./defaults";

/* A small, repeatable random from the press number, so a print is the
   same print every time it is drawn and a new one only when pressed. */
const rand = (seed: number, k: number) => {
  const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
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
  className,
  printClass,
}: {
  border?: Border;
  motif?: Motif;
  ink?: Ink;
  seed?: number;
  press?: Press;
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
      aria-label={`A ${border.name.toLowerCase()} stamp of ${motif.name.toLowerCase() === "peak" ? "a mountain" : `a ${motif.name.toLowerCase()}`}, ${ink.blind ? "pressed blind into brown card" : `printed in ${ink.name.toLowerCase()}`}`}
    >
      <defs>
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
          <text
            x={W / 2}
            y={border.caption.y}
            textAnchor="middle"
            fill={text}
            fontSize={border.caption.size}
            letterSpacing="0.16em"
            style={{ fontFamily: "var(--font-display)", textTransform: "uppercase" }}
          >
            {motif.caption}
          </text>
          <text
            x={border.value.x}
            y={border.value.y}
            textAnchor={border.value.anchor}
            fill={text}
            fontSize="22"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {motif.value}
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

        {/* The paper's tooth and its fibres, light and dark. */}
        <filter id={id("tooth")} filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed={7} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.07  0 0 0 0 0.04  -1.3 0 0 0 0.66" result="dark" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 0.96  1.3 0 0 0 -0.7" result="light" />
          <feTurbulence type="fractalNoise" baseFrequency="0.03 0.3" numOctaves="2" seed={3} result="f" />
          <feColorMatrix in="f" type="matrix" values="0 0 0 0 0.2  0 0 0 0 0.14  0 0 0 0 0.08  -0.9 0 0 0 0.42" result="fibre" />
          <feMerge>
            <feMergeNode in="fibre" />
            <feMergeNode in="dark" />
            <feMergeNode in="light" />
          </feMerge>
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
            <g filter={ink.blind ? url("blind") : url("ink")} style={ink.blind || ink.id === "night" ? undefined : { mixBlendMode: "multiply" }}>
              <rect width={W} height={H} fill={ink.blind ? "#000" : ink.ink} mask={url("plate")} />
            </g>
          </g>
        </g>
        <rect width={W} height={H} filter={url("tooth")} opacity={press.grain * (ink.blind ? 1 : 0.7)} />
      </g>
    </svg>
  );
}
