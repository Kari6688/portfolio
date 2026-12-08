"use client";

import StampMaker from "@/components/postage/StampMaker";
import styles from "../advent.module.css";

/**
 * Day 15 — a stamp you set yourself.
 *
 * The maker itself, live in the panel, at Karima's settings. /postage
 * still has it full-window, with its dials.
 */
export default function PostageDoor() {
  return (
    <div className={styles.postageDoor}>
      <StampMaker embedded />
    </div>
  );
}
