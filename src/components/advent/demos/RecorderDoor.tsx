"use client";

import RecorderStudy from "@/components/recorder/RecorderStudy";
import styles from "../advent.module.css";

/**
 * Day 22 — a recorder you can see listening.
 *
 * The study live in the panel: one recorder, four faces. /recorder has
 * it full-window.
 */
export default function RecorderDoor() {
  return (
    <div className={styles.recorderDoor}>
      <RecorderStudy embedded />
    </div>
  );
}
