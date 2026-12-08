"use client";

import PixelCat from "@/components/cat/PixelCat";
import styles from "../advent.module.css";

/**
 * Day 7 — a small black cat.
 *
 * The cat itself, live in the panel: poke him, feed him, leave him
 * alone. /cat still has him full-window.
 */
export default function CatDoor() {
  return (
    <div className={styles.catDoor}>
      <PixelCat embedded />
    </div>
  );
}
