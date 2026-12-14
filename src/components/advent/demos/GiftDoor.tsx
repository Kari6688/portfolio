"use client";

import GiftGuide from "@/components/gifts/GiftGuide";
import styles from "../advent.module.css";

/**
 * Day 14 — favourite things of 2026, a gift guide you unwrap.
 *
 * The same page as /objects, live in the panel.
 */
export default function GiftDoor() {
  return (
    <div className={styles.giftDoor}>
      <GiftGuide embedded />
    </div>
  );
}
