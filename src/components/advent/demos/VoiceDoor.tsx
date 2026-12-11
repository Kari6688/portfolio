"use client";

import VoiceNote from "@/components/voice/VoiceNote";
import styles from "../advent.module.css";

/**
 * Day 16 — a voice note you edit like text.
 *
 * The note live in the panel, in the tiles' 4:5 shape: hold to talk,
 * then edit the words. /voice has it full-window.
 */
export default function VoiceDoor() {
  return (
    <div className={styles.voiceDoor}>
      <VoiceNote embedded />
    </div>
  );
}
