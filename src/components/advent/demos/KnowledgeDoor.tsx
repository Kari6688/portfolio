"use client";

import KnowledgeMap from "@/components/knowledge/KnowledgeMap";
import styles from "../advent.module.css";

/**
 * Day 21 — a knowledge map.
 *
 * The canvas live in the panel. It is the same board as at /knowledge:
 * both read and write the one map kept in this browser.
 */
export default function KnowledgeDoor() {
  return (
    <div className={styles.knowledgeDoor}>
      <KnowledgeMap embedded />
    </div>
  );
}
