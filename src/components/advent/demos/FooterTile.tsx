"use client";

import AsciiFooter from "@/components/footer/AsciiFooter";
import styles from "../advent.module.css";

/** Day 25 on the wall: the koi and their wakes, stopped where they were. */
export default function FooterTile() {
  return (
    <div className={styles.footerTile}>
      <AsciiFooter still />
    </div>
  );
}
