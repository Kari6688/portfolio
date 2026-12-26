"use client";

import ArtWalk from "@/components/artwalk/ArtWalk";
import styles from "../advent.module.css";

/** Day 26: a gallery at real size, filling the window. Also at /gallery. */
export default function ArtWalkDoor() {
  return (
    <div className={styles.artwalkDoor}>
      <ArtWalk embedded />
    </div>
  );
}
