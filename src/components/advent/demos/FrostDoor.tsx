"use client";

import FrostWindow from "@/components/frost/FrostWindow";
import styles from "../advent.module.css";

/**
 * Day 9 — a frosted window.
 *
 * The window live in the panel, in the tiles' 4:5 shape: wipe the
 * glass, watch the frost come back. /frost has it full-window.
 */
export default function FrostDoor() {
  return (
    <div className={styles.frostDoor}>
      <FrostWindow embedded />
    </div>
  );
}
