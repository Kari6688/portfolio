"use client";

import VoiceMap from "@/components/knowledge/voice/VoiceMap";
import styles from "../advent.module.css";

/**
 * Day 24 — feel two ideas connect.
 *
 * The knowledge map as it stands on the last of its five days: links,
 * quotes, photos and voice notes, and now a dot on every card to pull a
 * line from. Join two cards and a pulse runs down the line; tap a dot
 * and the card fires down every line it has. The vocabulary of buzzes
 * behind it is laid out on its own at /connect.
 */
export default function ConnectDoor() {
  return (
    <div className={styles.knowledgeDoor}>
      <VoiceMap embedded connect kinds={["link", "quote", "photo", "voice"]} />
    </div>
  );
}
