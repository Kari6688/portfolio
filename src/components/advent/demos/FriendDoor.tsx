"use client";

import FriendWidget from "@/components/friend/FriendWidget";
import styles from "../advent.module.css";

/**
 * A widget for two. It was day 30, and waits for a day of its own.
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
