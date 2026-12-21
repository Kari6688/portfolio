import type { CSSProperties } from "react";
import ks from "../knowledge.module.css";
import styles from "./voice.module.css";

/* A take's worth of loudness, for a waveform that never plays. */
const LEVELS = [
  0.1, 0.3, 0.55, 0.7, 0.45, 0.62, 0.8, 0.5, 0.2, 0.08, 0.35, 0.66, 0.9, 0.72, 0.4, 0.58, 0.76, 0.52, 0.3, 0.12, 0.08,
  0.42, 0.6, 0.84, 0.66, 0.38, 0.5, 0.7, 0.44, 0.22, 0.1, 0.06,
];

/**
 * Day 23 on the wall: a thought said out loud, landed as a card — its
 * first line, its waveform, and the microphone it came from. Nothing
 * moves.
 */
export default function VoiceTile() {
  return (
    <div className={`${styles.tile} ${styles.frame}`} data-embedded aria-hidden="true">
      <div className={ks.card} style={{ position: "relative", width: "min(248px, 84cqw)", transform: "rotate(-1.5deg)" }}>
        <div className={ks.cardHead}>
          <span className={`${ks.kind} bit`}>Voice</span>
        </div>
        <p className={styles.first}>What if the things I save could talk to each other?</p>
        <div className={styles.player}>
          <span className={styles.play}>
            <i />
          </span>
          <span
            className={`${styles.bars} ${styles.playerBars}`}
            style={{ "--progress": 0.4, "--count": LEVELS.length } as CSSProperties}
          >
            {LEVELS.slice(0, 18).map((v, i) => (
              <i key={i} style={{ height: `max(5px, ${Math.min(1, v * 1.2) * 100}%)`, "--i": i * (LEVELS.length / 18) } as CSSProperties} />
            ))}
          </span>
          <span className={`${styles.time} bit`}>0:12</span>
        </div>
      </div>
      <span className={styles.mic} style={{ background: "var(--card)", boxShadow: "0 0 0 1px var(--line)" }}>
        <svg viewBox="0 0 24 24">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
      </span>
    </div>
  );
}
