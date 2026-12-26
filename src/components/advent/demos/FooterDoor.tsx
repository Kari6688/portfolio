"use client";

import FooterStudy from "@/components/footer/FooterStudy";
import styles from "../advent.module.css";

/**
 * Day 25: a footer with a view. The foot of a page in the panel, with the
 * pictures it could end on. /footer has it at full width.
 */
export default function FooterDoor() {
  return (
    <div className={styles.footerDoor}>
      <FooterStudy embedded />
    </div>
  );
}
