"use client";

import RippleField from "@/components/ripple/RippleField";
import styles from "../advent.module.css";

/**
 * Day 11 — a field that ripples.
 *
 * The field live in the panel, in the tiles' 4:5 shape. /ripple has it
 * full-window.
 */
export default function RippleDoor() {
  return (
    <div className={styles.rippleDoor}>
      <RippleField embedded />
    </div>
  );
}
