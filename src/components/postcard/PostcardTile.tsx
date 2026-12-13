"use client";

import { borders, inks, motifs } from "@/components/postage/art";
import PostageStamp from "@/components/postage/PostageStamp";
import { PICTURES, STAMPS } from "./kit";
import { PictureView } from "./PostcardDesk";
import styles from "./postcard.module.css";

/**
 * Day 20 on the wall: a card half out of its envelope, the picture side
 * up with its stamp on. Still: nothing moves until the panel is open.
 */
export default function PostcardTile() {
  const s = STAMPS[0];
  return (
    <div className={styles.tile}>
      <div className={styles.tileEnv} />
      <div className={styles.tileCard}>
        <PictureView picture={PICTURES[1]} />
        <div className={styles.tileStamp}>
          <PostageStamp border={borders[s.b]} motif={motifs[s.m]} ink={inks[s.k]} seed={s.seed} className={styles.stampArt} />
        </div>
      </div>
      <div className={styles.tilePocket} />
    </div>
  );
}
