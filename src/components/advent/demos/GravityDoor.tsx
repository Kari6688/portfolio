"use client";

import GravityText from "@/components/gravity/GravityText";
import styles from "../advent.module.css";

/**
 * Day 13 — text with its own pull.
 *
 * The sheet live in the panel, in the tiles' 4:5 shape, with its three
 * sliders. /gravity has it full-window.
 */
export default function GravityDoor() {
  return (
    <div className={styles.gravityDoor}>
      <GravityText embedded />
    </div>
  );
}
