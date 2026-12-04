"use client";

import { useEffect, useState } from "react";
import { StampTop } from "@/components/stamps/StampDesk";
import { designs, inks } from "@/components/stamps/art";
import { inkMask, type Grain } from "@/components/stamps/ink";
import styles from "../advent.module.css";

/* The desk's own tuning, so the tile prints the way the desk does. */
const GRAIN: Grain = {
  pressure: 1.34,
  blotch: 61,
  grain: 0.48,
  tilt: 0.33,
  softness: 0.08,
  speckle: 0.55,
};

/* One inking, four presses: what is left on the rubber each time. */
const TRAIL = [
  { ink: 1, x: 24, y: 30, r: -8 },
  { ink: 0.55, x: 54, y: 22, r: 5 },
  { ink: 0.3, x: 80, y: 40, r: -3 },
  { ink: 0.17, x: 40, y: 66, r: 9 },
];

const STAMP = designs[3];
const HEX = inks.find((k) => k.id === "vermilion")?.hex ?? "#d8361c";

/**
 * Day 3 on the wall: one stamp, inked once and pressed four times, each
 * print paler and patchier than the last — the thing the desk is about —
 * with the stamp lying beside them. Edge to edge on the panel colour.
 */
export default function StampPrints() {
  const [masks, setMasks] = useState<string[] | null>(null);

  /* The holes are drawn on a canvas, so they come after the first paint;
     until then the prints are whole, just fainter. */
  useEffect(() => {
    setMasks(TRAIL.map((t, i) => inkMask(t.ink, 4100 + i * 37, GRAIN)));
  }, []);

  return (
    <div className={styles.stampTile} aria-label="A stamp pressed four times, fading" role="img">
      {TRAIL.map((t, i) => (
        <span
          key={i}
          className={styles.stampTilePrint}
          style={{
            left: `${t.x}%`,
            top: `${t.y}%`,
            color: HEX,
            opacity: 0.83 * (0.39 + 0.61 * t.ink),
            transform: `translate(-50%, -50%) rotate(${t.r}deg)`,
          }}
        >
          <svg viewBox="0 0 200 200" aria-hidden="true">
            {masks && (
              <defs>
                <mask id={`tm${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
                  <image href={masks[i]} x="0" y="0" width="200" height="200" preserveAspectRatio="none" />
                </mask>
              </defs>
            )}
            <g
              mask={masks ? `url(#tm${i})` : undefined}
              dangerouslySetInnerHTML={{ __html: STAMP.art(`tile${i}`) }}
            />
          </svg>
        </span>
      ))}
      <span className={styles.stampTileHandle} aria-hidden="true">
        <StampTop d={STAMP} load={{ ink: 0.09, inkId: "vermilion" }} hex={HEX} />
      </span>
    </div>
  );
}
