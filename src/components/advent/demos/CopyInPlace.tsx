"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../advent.module.css";

const VALUE = "hello@karidesign.studio";
const HOLD = 1600;

/**
 * Day 3 — copy, confirmed in place.
 *
 * The clipboard says nothing back, so the button has to. It says it
 * where the click landed, because that is where the eye is: a toast in
 * the corner of the screen asks you to look away from the thing you just
 * did to find out whether it worked.
 *
 * The label crossfades in the same box rather than the box resizing
 * around a new word — the two states are the same width by design, so
 * nothing on the row moves. And the confirmation holds long enough to be
 * read and then goes on its own, which is the difference between a
 * confirmation and a thing to dismiss.
 *
 * The failure path is real: a browser can refuse the clipboard outright
 * (no permission, an insecure origin, a webview that has it stubbed), and
 * the button says so rather than claiming a copy that did not happen.
 */
export default function CopyInPlace() {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(VALUE);
      setState("done");
    } catch {
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), HOLD);
  };

  return (
    <div className={styles.demo}>
      <div className={styles.copyRow}>
        <code className={styles.copyValue}>{VALUE}</code>
        <button
          type="button"
          className={styles.copyBtn}
          data-state={state}
          onClick={copy}
        >
          {/* Both labels are in the box at once, one of them hidden, so
              the button is the width of the longer of the two from the
              first paint and the row never reflows. */}
          <span className={styles.copyFace} data-face="idle">
            Copy
          </span>
          <span className={styles.copyFace} data-face="done">
            Copied
          </span>
          <span className={styles.copyFace} data-face="failed">
            Select it
          </span>
        </button>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {state === "done"
          ? "Copied to the clipboard."
          : state === "failed"
            ? "Could not reach the clipboard — select the address instead."
            : ""}
      </p>

      <p className={`${styles.demoNote} bit`}>No toast, no reflow</p>
    </div>
  );
}
