"use client";

import PhotoMap from "@/components/knowledge/photo/PhotoMap";
import styles from "../advent.module.css";

/**
 * Day 22 — photos on the knowledge map.
 *
 * The same board as day 21 and /knowledge, now with something noticed
 * in the world: take or pick a photo, caption it, place it.
 */
export default function KnowledgePhotoDoor() {
  return (
    <div className={styles.knowledgeDoor}>
      <PhotoMap embedded kinds={["link", "quote", "photo"]} />
    </div>
  );
}
