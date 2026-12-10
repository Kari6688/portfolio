"use client";

import MemoryCard from "@/components/memory/MemoryCard";
import styles from "../advent.module.css";

/**
 * Day 17 — an interface with memory.
 *
 * The card live in the panel, in the tiles' 4:5 shape, with its
 * timeline under it. It is the same card as at /memory: both read and
 * write the one history kept in this browser.
 */
export default function MemoryDoor() {
  return (
    <div className={styles.memoryDoor}>
      <MemoryCard embedded />
    </div>
  );
}
