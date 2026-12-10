"use client";

import ShapePrompt from "@/components/shape/ShapePrompt";
import styles from "../advent.module.css";

/**
 * Day 11 — a prompt you shape by hand.
 *
 * The same sheet as /shape, live in the panel: stretch an idea, squeeze
 * it, move it, steer it while it writes. /shape has it full-window.
 */
export default function ShapeDoor() {
  return (
    <div className={styles.shapeDoor}>
      <ShapePrompt embedded />
    </div>
  );
}
