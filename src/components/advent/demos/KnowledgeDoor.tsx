"use client";

import KnowledgeMap from "@/components/knowledge/KnowledgeMap";
import { ECHOES_URL } from "@/lib/echoes";
import styles from "../advent.module.css";

/**
 * Day 20 — a knowledge map.
 *
 * The canvas live in the panel. It is the same board as at /knowledge:
 * both read and write the one map kept in this browser. It shows the
 * map as it was on day 20: links only. Quotes and later kinds are kept,
 * not drawn. The full app is Echoes, its own site; "Open Echoes" goes there.
 */
export default function KnowledgeDoor() {
  return (
    <div className={styles.knowledgeDoor}>
      <KnowledgeMap embedded kinds={["link"]} appHref={ECHOES_URL} />
    </div>
  );
}
