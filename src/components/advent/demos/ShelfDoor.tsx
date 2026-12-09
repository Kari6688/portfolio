"use client";

import Shelf from "@/components/shelf/Shelf";
import styles from "../advent.module.css";

/**
 * Day 8 — a shelf of design resources.
 *
 * The same shelf as /shelf, live in the panel: a folder tree with a
 * preview beside it, and a search that opens out of its toolbar.
 */
export default function ShelfDoor() {
  return (
    <div className={styles.shelfDoor}>
      <Shelf embedded />
    </div>
  );
}
