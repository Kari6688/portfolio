"use client";

import LaceDoily from "@/components/lace/LaceDoily";
import styles from "../advent.module.css";

/**
 * Day 18 — lace you draw.
 *
 * The doily live in the panel, in the tiles' 4:5 shape. /lace has it on
 * its own page.
 */
export default function LaceDoor() {
  return (
    <div className={styles.laceDoor}>
      <LaceDoily embedded />
    </div>
  );
}
