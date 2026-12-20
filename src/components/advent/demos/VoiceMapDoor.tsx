"use client";

import VoiceMap from "@/components/knowledge/voice/VoiceMap";
import styles from "../advent.module.css";

/**
 * Day 24 — voice notes on the knowledge map.
 *
 * The same board as days 20 and 22 and /knowledge, with a microphone
 * in the composer: say a thought, fix its words, and it is a card.
 */
export default function VoiceMapDoor() {
  return (
    <div className={styles.knowledgeDoor}>
      <VoiceMap embedded kinds={["link", "quote", "photo", "voice"]} />
    </div>
  );
}
