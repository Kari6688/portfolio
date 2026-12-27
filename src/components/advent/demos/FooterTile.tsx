"use client";

import AsciiFooter from "@/components/footer/AsciiFooter";
import { FOOTER_DEFAULTS } from "@/components/footer/stage";
import styles from "../advent.module.css";

/** Day 25 on the wall: the first photo, at night. */
export default function FooterTile() {
  return (
    <div className={styles.footerTile} style={{ background: FOOTER_DEFAULTS.paper }}>
      <AsciiFooter still />
    </div>
  );
}
