"use client";

import { useRef, useState } from "react";
import styles from "../advent.module.css";

/**
 * Day 1 — a switch that says what it did.
 *
 * The flip is the easy half. The half that matters is the line underneath:
 * it changes on the same frame as the knob, it says what is now true
 * rather than what was just done, and it is a live region, so a screen
 * reader hears it without the focus having to move.
 *
 * The knob carries a short overshoot and the track crossfades, which is
 * one gesture rather than two states — and the whole of it is turned off
 * for anyone who has asked for less motion.
 */
export default function SaidSwitch() {
  const [on, setOn] = useState(true);
  /* First paint should not announce anything; the line is only news
     after a flip. */
  const touched = useRef(false);

  return (
    <div className={styles.demo}>
      <div className={styles.switchRow}>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          className={styles.switch}
          data-on={on ? "" : undefined}
          onClick={() => {
            touched.current = true;
            setOn((v) => !v);
          }}
        >
          <span className={styles.switchTrack} aria-hidden="true">
            <span className={styles.switchKnob} />
          </span>
          <span className={styles.switchLabel}>Weekly digest</span>
        </button>
      </div>

      <p className={styles.switchSays} aria-live="polite" data-on={on ? "" : undefined}>
        {on
          ? "You’ll get one email every Monday."
          : "You’ll get nothing until you turn this back on."}
      </p>

      <p className={`${styles.demoNote} bit`}>
        {touched.current ? "Announced on change" : "Flip it"}
      </p>
    </div>
  );
}
