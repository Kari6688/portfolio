"use client";

import ChristmasStamp from "@/components/postage/ChristmasStamp";
import { XMAS_WORDS } from "@/components/postage/christmas";
import styles from "../advent.module.css";

/**
 * Day 18 on the wall: the robin in holly red.
 * Still — one SVG, and nothing moves until the panel is open.
 */
export default function XmasStampTile() {
  return (
    <div className={styles.postageTile}>
      <div className={styles.xmasTileHolder}>
        <ChristmasStamp
          stamp={{ m: 0, k: 0, b: 0, seed: 4, words: XMAS_WORDS, mark: false }}
          className={styles.xmasTileStamp}
        />
      </div>
    </div>
  );
}
