"use client";

import Shelf from "@/components/library/Shelf";
import styles from "../advent.module.css";

/**
 * Day two, opened — the shelf from /library, the real one: spines on a
 * plank on a wide screen, and on a phone the stack, where every book is a
 * body you can drag or pull out. The tile shows the stack (LibraryStack),
 * since a row of spines in a thumbnail is a row of lines.
 */
export default function LibraryShelf() {
  return (
    <div className={styles.shelfDemo}>
      <Shelf />
    </div>
  );
}
