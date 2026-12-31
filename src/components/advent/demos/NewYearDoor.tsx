"use client";

import { NEW_YEAR } from "@/components/postcard/edition";
import PostcardDesk from "@/components/postcard/PostcardDesk";
import styles from "../advent.module.css";

/**
 * The bonus after the thirty-one — day 19's postcard, for the New Year.
 *
 * The desk itself, live in the panel. /new-year has it full-window.
 */
export default function NewYearDoor() {
  return (
    <div className={styles.postcardDoor}>
      <PostcardDesk embedded edition={NEW_YEAR} />
    </div>
  );
}
