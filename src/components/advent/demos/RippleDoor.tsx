"use client";

import RippleField from "@/components/ripple/RippleField";
import styles from "../advent.module.css";

/**
 * Day 11 — a field that ripples.
 *
 * The field fills the window, dials and all, like the stamp desk. /ripple has it
 * on its own page.
 */
export default function RippleDoor() {
  return (
    <div className={styles.rippleDoor}>
      <RippleField embedded />
    </div>
  );
}
