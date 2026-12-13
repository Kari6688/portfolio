"use client";

import ConnectBoard from "@/components/connect/ConnectBoard";
import styles from "../advent.module.css";

/**
 * Day 25 — feel two ideas connect. The board live in the panel, the
 * same one as at /connect.
 */
export default function ConnectDoor() {
  return (
    <div className={styles.connectDoor}>
      <ConnectBoard embedded />
    </div>
  );
}
