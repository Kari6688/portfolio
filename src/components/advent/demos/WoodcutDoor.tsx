"use client";

import WoodcutBench from "@/components/woodcut/WoodcutBench";
import styles from "../advent.module.css";

/**
 * Day 14 — a woodcut, carved, inked, pressed and pulled.
 *
 * The bench live in the panel, in the tiles' 4:5 shape. /woodcut has
 * it full-window.
 */
export default function WoodcutDoor() {
  return (
    <div className={styles.woodcutDoor}>
      <WoodcutBench embedded />
    </div>
  );
}
