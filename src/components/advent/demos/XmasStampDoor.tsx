"use client";

import ChristmasStampMaker from "@/components/postage/ChristmasStampMaker";
import styles from "../advent.module.css";

/**
 * Day 18 — a Christmas stamp of your own.
 *
 * The maker live in the panel. It wears the stamp maker's panel
 * (.postageDoor, shared with /postage's maker), since it is the same press.
 * /christmas-stamps has it full-window, with the stamp in the link.
 */
export default function XmasStampDoor() {
  return (
    <div className={styles.postageDoor}>
      <ChristmasStampMaker embedded />
    </div>
  );
}
