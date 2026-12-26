"use client";

import FooterStudy from "@/components/footer/FooterStudy";
import styles from "../advent.module.css";

/**
 * Day 25: a footer that swims. The foot of a page in the panel, with the
 * three drawings it could end on. /footer has it at full width.
 */
export default function FooterDoor() {
  return (
    <div className={styles.footerDoor}>
      <FooterStudy embedded />
    </div>
  );
}
