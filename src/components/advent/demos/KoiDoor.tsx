"use client";

import KoiPond from "@/components/koi/KoiPond";
import styles from "../advent.module.css";

/**
 * Day 10 — a koi pond.
 *
 * The pond live in the panel, in the tiles' 4:5 shape: tap the water,
 * watch the fish. /koi has it full-window.
 */
export default function KoiDoor() {
  return (
    <div className={styles.koiDoor}>
      <KoiPond embedded />
    </div>
  );
}
