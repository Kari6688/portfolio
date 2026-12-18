"use client";

import ChristmasStampMaker from "@/components/postage/ChristmasStampMaker";
import styles from "../advent.module.css";

/**
 * Day 18 — a Christmas stamp of your own.
 *
 * The maker live, filling the whole window (.xmasDoor) so there is room
 * to peel a stamp off and stick it down anywhere. Inside it wears the
 * stamp maker's layout (.postageDoor, shared with /postage's maker).
 * /christmas-stamps has it too, with the stamp in the link.
 */
export default function XmasStampDoor() {
  return (
    <div className={`${styles.postageDoor} ${styles.xmasDoor}`}>
      <ChristmasStampMaker embedded />
    </div>
  );
}
