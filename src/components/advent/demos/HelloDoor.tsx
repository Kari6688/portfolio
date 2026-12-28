"use client";

import CoverLetter from "@/components/hello/CoverLetter";
import styles from "../advent.module.css";

/**
 * Day 27 — a cover letter you can play with.
 *
 * The page itself, live in the panel. /hello has it full-window, and is
 * where the links that get sent go.
 */
export default function HelloDoor() {
  return (
    <div className={styles.helloDoor}>
      <CoverLetter embedded />
    </div>
  );
}
