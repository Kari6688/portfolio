"use client";

import FriendWidget from "@/components/friend/FriendWidget";
import styles from "../advent.module.css";

/**
 * Day 30 — a widget for two.
 *
 * The same pair as /friend, live in the panel. Notes that get sent open
 * at /friend.
 */
export default function FriendDoor() {
  return (
    <div className={styles.friendDoor}>
      <FriendWidget embedded />
    </div>
  );
}
