"use client";

import AsciiFooter from "@/components/footer/AsciiFooter";
import styles from "../advent.module.css";

/** Day 25 on the wall: the first photo, with the sun stopped on it. */
export default function FooterTile() {
  return (
    <div className={styles.footerTile}>
      <AsciiFooter still />
    </div>
  );
}
