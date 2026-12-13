"use client";

import StitchPattern from "@/components/stitch/StitchPattern";
import styles from "../advent.module.css";

/**
 * Day 17 — cross stitch patterns.
 *
 * The same cloth as /stitch, live in the panel. Both keep the one piece
 * in this browser, so what is stitched here is there too.
 */
export default function StitchDoor() {
  return (
    <div className={styles.stitchDoor}>
      <StitchPattern embedded />
    </div>
  );
}
