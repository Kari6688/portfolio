"use client";

import HapticPad from "@/components/haptics/HapticPad";
import styles from "../advent.module.css";

/**
 * Day 11 — an interface you can feel.
 *
 * The pad live in the panel, in the tiles' 4:5 shape. /haptics has it
 * full-window.
 */
export default function HapticsDoor() {
  return (
    <div className={styles.hapticsDoor}>
      <HapticPad embedded />
    </div>
  );
}
