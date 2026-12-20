"use client";

import ChristmasStamp from "@/components/postage/ChristmasStamp";
import { PICKED, PICTURES, STAMPS } from "./kit";
import { PictureView } from "./PostcardDesk";
import styles from "./postcard.module.css";

/**
 * Day 19 on the wall: a card half out of its envelope, the picture side
 * up with its stamp on. Still: nothing moves until the panel is open.
 */
export default function PostcardTile() {
  const s = STAMPS[0];
  return (
    <div className={styles.tile}>
      <div className={styles.tileEnv} />
      <div className={styles.tileCard}>
        <PictureView picture={PICTURES[PICKED[0] ?? 0]} />
        <div className={styles.tileStamp}>
          <ChristmasStamp scalloped stamp={s.stamp} className={styles.stampArt} />
        </div>
      </div>
      <div className={styles.tilePocket} />
    </div>
  );
}
