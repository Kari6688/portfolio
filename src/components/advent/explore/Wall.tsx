"use client";

import { doors } from "@/data/advent";
import { demoFor } from "../demos";
import styles from "../advent.module.css";

/**
 * A — the wall. Every one of them, running, at once.
 *
 * The argument for one link is that the link has to carry the whole
 * thing, and nothing carries twenty-five like twenty-five of them going
 * at the same time. You scroll once and you have seen the lot; there is
 * nothing to click and nothing to come back from.
 *
 * What it costs: each tile is small, so the ones that need room — a
 * drag, a scrubber — have to be shown at half the size they were
 * designed at. And twenty-five live things on one screen is a lot of
 * movement to put in front of someone at once.
 */
export default function Wall() {
  return (
    <ol className={styles.wall}>
      {doors.map((door) => {
        const Demo = demoFor(door.day);
        return (
          <li key={door.day} className={styles.wallCell}>
            <div className={styles.wallArt}>
              {Demo ? <Demo /> : <span className={`${styles.wallSoon} bit`}>Soon</span>}
            </div>
            <p className={styles.wallMeta}>
              <span className={`${styles.wallNum} bit`}>
                {String(door.day).padStart(2, "0")}
              </span>
              <span className={styles.wallTitle}>{door.title}</span>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
