"use client";

import MarginsPage from "@/components/margins/MarginsPage";
import styles from "../advent.module.css";

/**
 * Day 29: margins you can write in. A piece of the protection case study
 * in the panel, with its margins open. /margins has it full-window.
 */
export default function MarginsDoor() {
  return (
    <div className={styles.marginsDoor}>
      <MarginsPage embedded />
    </div>
  );
}
