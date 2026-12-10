"use client";

import FrostLive from "@/components/frost/FrostLive";
import styles from "../advent.module.css";

/**
 * Day 9 — a frosted window.
 *
 * The window live in the panel, in the tiles' 4:5 shape: wipe the
 * glass, watch the frost come back. /frost has it full-window. Its
 * dials (?dials) tune the view, snow, frost, light and grain.
 */
export default function FrostDoor() {
  return (
    <div className={styles.frostDoor}>
      <FrostLive embedded />
    </div>
  );
}
