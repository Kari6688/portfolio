"use client";

import ChristmasStamp from "@/components/postage/ChristmasStamp";
import { PICKED_NEW_YEAR, PICTURES, STAMPS_NEW_YEAR } from "./kit";
import { NEW_YEAR } from "./edition";
import { WaxSeal } from "./EnvelopeArt";
import { PictureView } from "./PostcardDesk";
import styles from "./postcard.module.css";

/* Each firework: where it goes off, how big, its colour, and when. */
const SHOTS = [
  { x: 24, y: 23, r: 19, n: 18, color: "#f0c462", at: 0 },
  { x: 81, y: 17, r: 14, n: 16, color: "#ec8a96", at: 1.5 },
  { x: 86, y: 49, r: 10, n: 14, color: "#a0c8f0", at: 2.9 },
  { x: 11, y: 56, r: 8, n: 12, color: "#fff1d0", at: 3.7 },
];

const STARS = [
  [8, 8], [47, 6], [62, 11], [94, 5], [95, 33], [5, 38], [50, 21], [70, 34], [15, 74], [90, 70], [32, 46], [6, 92], [95, 96],
];

const f = (n: number) => n.toFixed(2);

function Firework({ x, y, r, n, color, at }: (typeof SHOTS)[number]) {
  const spokes = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const R = r * (i % 2 ? 0.7 : 1);
    const p = (q: number) => [f(Math.cos(a) * q), f(Math.sin(a) * q)] as const;
    return { from: p(r * 0.26), to: p(R) };
  });
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.shot} style={{ animationDelay: `${at}s` }}>
        <path
          d={spokes.map((s) => `M${s.from.join(" ")}L${s.to.join(" ")}`).join("")}
          stroke={color}
          strokeWidth={f(r * 0.036)}
          strokeLinecap="round"
        />
        {spokes.map((s, i) => (
          <circle key={i} cx={s.to[0]} cy={s.to[1]} r={f(r * 0.042)} fill="#fff1d0" />
        ))}
      </g>
    </g>
  );
}

/**
 * The bonus on the wall: day 19's card half out of its envelope, at
 * midnight, with fireworks going off round it.
 */
export default function NewYearTile() {
  return (
    <div className={`${styles.tile} ${styles.tileNight}`}>
      <svg className={styles.tileSky} viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        {STARS.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i % 3 ? 0.3 : 0.5} fill="#fff1d0" opacity="0.7" />
        ))}
        {SHOTS.map((s) => (
          <Firework key={s.color} {...s} />
        ))}
      </svg>
      <div className={styles.tileEnv} />
      <div className={styles.tileCard}>
        <PictureView picture={PICTURES[PICKED_NEW_YEAR[0]]} />
        <div className={styles.tileStamp}>
          <ChristmasStamp scalloped stamp={STAMPS_NEW_YEAR[3].stamp} className={styles.stampArt} />
        </div>
      </div>
      <div className={styles.tilePocket} />
      <WaxSeal deco={NEW_YEAR.deco} className={styles.tileSeal} />
    </div>
  );
}
