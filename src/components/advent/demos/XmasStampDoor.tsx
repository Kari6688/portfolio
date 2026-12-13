"use client";

import ChristmasStampMaker from "@/components/postage/ChristmasStampMaker";
import styles from "../advent.module.css";

/**
 * Day 19 — a Christmas stamp of your own.
 *
 * The maker live in the panel. It wears day 15's panel (the class is
 * shared), since it is the same press with more in the drawer.
 * /christmas-stamps has it full-window, with the stamp in the link.
 */
export default function XmasStampDoor() {
  return (
    <div className={styles.postageDoor}>
      <ChristmasStampMaker embedded />
    </div>
  );
}
