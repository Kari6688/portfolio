import { wordById } from "./patterns";
import Wave from "./Wave";
import styles from "./haptics.module.css";

/**
 * Day 11 on the wall: the pad caught mid-heartbeat, two rings leaving
 * it, and the heartbeat drawn under it. Nothing moves.
 */
export default function HapticTile() {
  return (
    <div className={styles.tile} role="img" aria-label="A dark round pad, buzzing, with rings spreading from it">
      <span className={styles.tileRing} style={{ transform: "scale(1.5)", opacity: 0.18 }} />
      <span className={styles.tileRing} style={{ transform: "scale(1.24)", opacity: 0.45 }} />
      <span className={styles.tilePad} />
      <div className={styles.tileWave}>
        <Wave pulses={wordById("fond").pulses} small />
      </div>
    </div>
  );
}
