import styles from "./echoes-voice-tile.module.css";

/* A take's loudness, made up once: quiet at the start, then speech. */
const LEVELS = [
  0.05, 0.05, 0.05, 0.3, 0.7, 0.5, 0.9, 0.6, 0.35, 0.8, 1, 0.7, 0.45, 0.2, 0.6, 0.85, 0.95, 0.5, 0.3, 0.75, 0.9, 0.65,
  0.4, 0.8, 0.55, 0.3, 0.7, 0.95, 0.6, 0.35,
];

/**
 * Day 23 on the wall: Echoes learns to keep voice notes. One note on
 * the app's warm paper: its category, the words it heard, the take's
 * waveform, and the key points picked from it. Nothing moves.
 */
export default function EchoesVoiceTile() {
  return (
    <div className={styles.tile} role="img" aria-label="Echoes, with a saved voice note and its key points">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/echoes/icon-512.png" alt="" className={styles.mark} draggable={false} />
      <div className={styles.card}>
        <span className={styles.chip}>Ideas</span>
        <p className={styles.words}>So the main idea is that Echoes should feel like a quiet place for thoughts…</p>
        <div className={styles.wave} aria-hidden="true">
          <i className={styles.play} />
          {LEVELS.map((l, i) => (
            <span key={i} style={{ height: `${Math.max(10, l * 100)}%` }} />
          ))}
          <em>0:42</em>
        </div>
        <div className={styles.points}>
          <b>Key points</b>
          <span>Redo the Echoes case study</span>
          <span>Add a section on voice notes</span>
        </div>
      </div>
    </div>
  );
}
