"use client";

import Learnings from "@/components/learnings/Learnings";
import styles from "../advent.module.css";

/** Day 31: the learnings page, live in the panel. /learnings has it full-window. */
export default function LearningsDoor() {
  return (
    <div className={styles.learningsDoor}>
      <Learnings embedded />
    </div>
  );
}
