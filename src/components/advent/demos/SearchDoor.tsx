"use client";

import SuggestSearch from "@/components/search/SuggestSearch";
import styles from "../advent.module.css";

/**
 * Day 6 — a search bar that reads ahead.
 *
 * The same bar as /search, live in the panel: three sample asks over
 * it, words that light up, a few ways the line could end, and what the
 * agent makes when it is sent. /search still has it full-window.
 */
export default function SearchDoor() {
  return (
    <div className={styles.searchDoor}>
      <SuggestSearch embedded />
    </div>
  );
}
