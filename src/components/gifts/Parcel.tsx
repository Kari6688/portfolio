import type { CSSProperties } from "react";
import type { Gift } from "@/data/gifts";
import GiftArt from "./GiftArt";
import s from "./gifts.module.css";

export type Phase = "wrapped" | "untied" | "open";

/**
 * One parcel, drawn the way a square present is wrapped: a sheet under
 * the object and four corners folded in over it, meeting on the
 * diagonals, with a string round it both ways and a bow on top.
 *
 * Opening is the wrapping undone in order. The string goes first, pulled
 * out from under itself in the direction it was pulled; then the four
 * flaps lift and lie back flat on the table, inside up, last folded first
 * open. What is left is the sheet with the thing sitting on it.
 *
 * Everything is in percent of the parcel's own width, so the same parcel
 * is a thumbnail on the table, a big one in the hand and a still on the
 * wall tile.
 */
export default function Parcel({
  gift,
  phase,
  tail = { x: 0, y: 0 },
  tension = 0,
  flat = false,
  pullAngle = 45,
  className = "",
  style,
}: {
  gift: Gift;
  phase: Phase;
  /** How far the loose end of the string has been drawn out, in parcel percent. */
  tail?: { x: number; y: number };
  /** 0 at rest, 1 at the point the knot gives. */
  tension?: number;
  /** Opened and put down: the sheet and the object, flaps tucked under. */
  flat?: boolean;
  /** Which way the string slides off, in degrees, from the pull. */
  pullAngle?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const loop = 1 - tension * 0.55;
  const ex = 64 + tail.x;
  const ey = 70 + tail.y;
  /* the loose end hangs: its control point sags below the straight line */
  const cx = (50 + ex) / 2 + tail.y * 0.12;
  const cy = (50 + ey) / 2 + 6 * (1 - tension) - tail.x * 0.12;
  /* each strap slides off toward the side it was pulled */
  const rad = (pullAngle * Math.PI) / 180;
  const offH = Math.cos(rad) >= 0 ? -100 : 100;
  const offV = Math.sin(rad) >= 0 ? -100 : 100;

  return (
    <div
      className={`${s.parcel} ${className}`}
      data-wrap={gift.wrap}
      data-phase={flat ? "flat" : phase}
      style={{ ...style, ["--ribbon" as string]: gift.ribbon }}
    >
      <div className={s.sheet}>
        <div className={s.object}>
          <GiftArt art={gift.art} image={gift.image} />
        </div>
      </div>

      {!flat && (
        <div className={s.flaps} aria-hidden="true">
          {(["top", "right", "bottom", "left"] as const).map((side) => (
            <div key={side} className={s.flap} data-side={side}>
              <div className={s.outside} />
              <div className={s.inside} />
            </div>
          ))}
        </div>
      )}

      {!flat && (
        <svg className={s.string} viewBox="0 0 100 100" aria-hidden="true">
          <line className={s.strap} x1={50} y1={-1} x2={50} y2={101} pathLength={100} style={{ strokeDashoffset: phase === "wrapped" ? 0 : offV }} />
          <line className={s.strap} x1={-1} y1={50} x2={101} y2={50} pathLength={100} style={{ strokeDashoffset: phase === "wrapped" ? 0 : offH }} />
          <g className={s.bow}>
            <g style={{ transform: `scale(${loop})`, transformOrigin: "50px 50px" }}>
              <path d="M50 50C42 36 28 36 30 46c1 6 12 7 20 4" />
              <path d="M50 50c8-14 22-14 20-4c-1 6-12 7-20 4" />
            </g>
            <path d="M50 50c-3 6-7 12-12 18" />
            <path className={s.tail} d={`M50 50Q${cx} ${cy} ${ex} ${ey}`} />
            <circle className={s.end} cx={ex} cy={ey} r={1.6} />
            <ellipse cx={50} cy={50} rx={3.2} ry={2.8} className={s.knot} />
          </g>
        </svg>
      )}
    </div>
  );
}
