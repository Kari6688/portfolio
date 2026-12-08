"use client";

import Shelf from "@/components/shelf/Shelf";
import styles from "../advent.module.css";

/**
 * Day 8 — a shelf of design resources, four ways.
 *
 * The same shelf as /shelf, live in the panel: one list of links shown
 * as a folder tree, as columns, as a drawer of tabbed folders, and as
 * an index, switched from the bar along the top.
 */
export default function ShelfDoor() {
  return (
    <div className={styles.shelfDoor}>
      <Shelf embedded />
    </div>
  );
}
