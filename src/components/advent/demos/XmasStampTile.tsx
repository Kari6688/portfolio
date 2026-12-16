"use client";

import ChristmasStamp from "@/components/postage/ChristmasStamp";
import Postmark from "@/components/postage/Postmark";
import styles from "../advent.module.css";

/**
 * Day 18 on the wall: the robin in holly red, postmarked on the 19th.
 * Still — one SVG each, and nothing moves until the panel is open.
 */
export default function XmasStampTile() {
  return (
    <div className={styles.postageTile}>
      <div className={styles.xmasTileHolder}>
        <ChristmasStamp
          stamp={{ m: 0, k: 0, b: 0, seed: 4, words: null, mark: true }}
          className={styles.xmasTileStamp}
        />
        <Postmark date={new Date(2026, 11, 18)} seed={2} className={styles.xmasTileMark} />
      </div>
    </div>
  );
}
