"use client";

import { useState } from "react";
import { doors } from "@/data/advent";
import { demoFor } from "../demos";
import styles from "../advent.module.css";

/**
 * B — the stage. One at a time, at full size, with all twenty-five in
 * reach underneath.
 *
 * The one that gives each interaction the room it was built at. The rail
 * of numbers is the whole set at a glance — you can see there are
 * twenty-five without having to scroll past twenty-five — and switching
 * is a click with no page behind it, so there is nothing to come back
 * from and the link never changes.
 *
 * What it costs: someone who lands and does not click has seen one of
 * them. The rail has to do the work of saying how much else there is.
 */
export default function Stage() {
  const [day, setDay] = useState(1);
  const door = doors.find((d) => d.day === day)!;
  const Demo = demoFor(day);

  return (
    <div className={styles.playerWrap}>
      <div className={styles.player}>
        {Demo ? <Demo /> : <p className={`${styles.wallSoon} bit`}>Not built yet</p>}
      </div>

      <div className={styles.playerMeta}>
        <p className={`${styles.playerNum} bit`}>
          {String(day).padStart(2, "0")}
          <span className={styles.dayOf}> / 25</span>
        </p>
        <h2 className={styles.playerTitle}>{door.title}</h2>
        <p className={styles.playerPremise}>{door.premise}</p>
      </div>

      {/* The whole set, as a row of numbers. Twenty-five of anything is
          the argument, and this is the cheapest way to show that there
          are twenty-five. */}
      <ol className={styles.rail} aria-label="All twenty-five">
        {doors.map((d) => (
          <li key={d.day}>
            <button
              type="button"
              className={`${styles.railDot} bit`}
              data-on={d.day === day ? "" : undefined}
              data-ready={demoFor(d.day) ? "" : undefined}
              onClick={() => setDay(d.day)}
              aria-current={d.day === day ? "true" : undefined}
            >
              {String(d.day).padStart(2, "0")}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
