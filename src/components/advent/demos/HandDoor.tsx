"use client";

import Handwriting from "@/components/handwriting/Handwriting";
import styles from "../advent.module.css";

/**
 * Day 28 — a typeface from my handwriting.
 *
 * The page itself, live in the panel. /handwriting has it full-window.
 */
export default function HandDoor() {
  return (
    <div className={styles.handDoor}>
      <Handwriting embedded />
    </div>
  );
}
