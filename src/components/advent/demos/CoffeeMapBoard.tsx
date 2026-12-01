"use client";

import CoffeeBoard from "@/components/coffee/CoffeeBoard";
import styles from "../advent.module.css";

/**
 * Day one, in the panel: the coffee page's own board.
 *
 * The same component the page renders, not a version of it — the three
 * cities across the top, the map drawn in glyphs, the shop open on the
 * right. The panel is as wide as the page's column, so the thing can be
 * shown at the size it was built at rather than described at half of it.
 */
export default function CoffeeMapBoard() {
  return (
    <div className={styles.boardDemo}>
      <CoffeeBoard />
    </div>
  );
}
