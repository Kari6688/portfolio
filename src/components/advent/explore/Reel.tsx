"use client";

import { doors } from "@/data/advent";
import { demoFor } from "../demos";
import styles from "../advent.module.css";

/**
 * C — the reel. One scroll, twenty-five stops, each with its argument
 * beside it.
 *
 * The one that reads as a piece of writing rather than as a gallery.
 * Each interaction gets a stage the width of the column and the problem
 * it is about next to it, so the thing and the reason are in the eye at
 * the same time — which is the actual pitch, and the part a wall of
 * tiles has nowhere to put.
 *
 * What it costs: length. Twenty-five of these is a long page, and
 * somebody who wants the seventeenth has to go past sixteen.
 */
export default function Reel() {
  return (
    <ol className={styles.reel}>
      {doors.map((door) => {
        const Demo = demoFor(door.day);
        return (
          <li className={styles.reelItem} key={door.day} id={`d${door.day}`}>
            <div className={styles.reelSay}>
              <p className={`${styles.reelNum} bit`}>
                {String(door.day).padStart(2, "0")}
              </p>
              <h2 className={styles.reelTitle}>{door.title}</h2>
              <p className={styles.reelPremise}>{door.premise}</p>
            </div>

            <div className={styles.reelArt}>
              {Demo ? (
                <Demo />
              ) : (
                <span className={`${styles.wallSoon} bit`}>Not built yet</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
