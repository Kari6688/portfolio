"use client";

import HeroVisual, { HERO_DEFAULTS } from "@/components/hero/HeroVisual";
import styles from "../advent.module.css";

/**
 * Day 13 on the wall: the gradient with the koi stopped where they
 * were. Drawn once; nothing moves until the door is opened.
 */
/* Fewer, smaller fish than the panel: in a tile this size six big ones
   read as a tangle. */
const TILE = { ...HERO_DEFAULTS, koi: 5, size: 1 };

export default function HeroTile() {
  return (
    <div className={styles.heroTile}>
      <HeroVisual s={TILE} embedded still />
    </div>
  );
}
