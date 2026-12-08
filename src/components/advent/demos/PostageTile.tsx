"use client";

import PostageStamp from "@/components/postage/PostageStamp";
import { borders, inks, motifs } from "@/components/postage/art";
import styles from "../advent.module.css";

/**
 * Day 15 on the wall: one print, at rest. Drawn live — it is one SVG and
 * nothing moves until the panel is open.
 */
export default function PostageTile() {
  return (
    <div className={styles.postageTile}>
      <PostageStamp border={borders[0]} motif={motifs[1]} ink={inks[0]} seed={3} className={styles.postageTileStamp} />
    </div>
  );
}
