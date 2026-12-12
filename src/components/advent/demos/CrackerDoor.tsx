"use client";

import Cracker from "@/components/cracker/Cracker";
import styles from "../advent.module.css";

/**
 * Day 12 — a cracker you pull.
 *
 * The same cracker as /cracker, live in the panel. /cracker has it
 * full-window.
 */
export default function CrackerDoor() {
  return (
    <div className={styles.crackerDoor}>
      <Cracker embedded />
    </div>
  );
}
