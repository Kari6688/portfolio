"use client";

import Lettering from "@/components/lettering/Lettering";
import styles from "../advent.module.css";

/**
 * Day 16 — type you can sew.
 *
 * The cloth live in the panel, in the tiles' 4:5 shape: type, switch
 * between pixels and stitches, redraw a letter. /lettering has it
 * full-window.
 */
export default function LetteringDoor() {
  return (
    <div className={styles.letteringDoor}>
      <Lettering embedded />
    </div>
  );
}
