"use client";

import PostcardDesk from "@/components/postcard/PostcardDesk";
import styles from "../advent.module.css";

/**
 * Day 20 — a Christmas postcard you make yourself.
 *
 * The desk itself, live in the panel. /postcard has it full-window.
 */
export default function PostcardDoor() {
  return (
    <div className={styles.postcardDoor}>
      <PostcardDesk embedded />
    </div>
  );
}
