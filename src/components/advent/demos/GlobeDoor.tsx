"use client";

import SnowGlobe from "@/components/globe/SnowGlobe";
import styles from "../advent.module.css";

/**
 * Day 12 — a snow globe you shake.
 *
 * The same globe as /globe, live in the panel. /globe has it
 * full-window.
 */
export default function GlobeDoor() {
  return (
    <div className={styles.globeDoor}>
      <SnowGlobe embedded />
    </div>
  );
}
