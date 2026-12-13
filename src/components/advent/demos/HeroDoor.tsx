"use client";

import Hero from "@/components/hero/Hero";
import styles from "../advent.module.css";

/**
 * Day 13 — koi in the hero.
 *
 * The hero live in the panel, in the tiles' 4:5 shape, with its dials.
 * /hero has it full-width, the way it sits at the top of a page.
 */
export default function HeroDoor() {
  return (
    <div className={styles.heroDoor}>
      <Hero embedded />
    </div>
  );
}
