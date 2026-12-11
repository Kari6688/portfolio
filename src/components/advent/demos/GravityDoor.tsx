"use client";

import CursorLab from "@/components/gravity/lab/CursorLab";
import styles from "../advent.module.css";

/**
 * Day 13 — text with its own pull.
 *
 * The cursor lab live in the panel, in the tiles' 4:5 shape, with its
 * row of experiments. /gravity has it full-window.
 */
export default function GravityDoor() {
  return (
    <div className={styles.gravityDoor}>
      <CursorLab embedded />
    </div>
  );
}
