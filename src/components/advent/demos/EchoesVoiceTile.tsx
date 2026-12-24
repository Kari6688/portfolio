import styles from "./echoes-voice-tile.module.css";

/* A take's loudness, made up once: a breath, then speech with a pause in it. */
const LEVELS = [
  0.1, 0.1, 0.1, 0.3, 0.7, 0.5, 0.9, 0.6, 0.35, 0.8, 1, 0.7, 0.45, 0.1, 0.1, 0.1, 0.6, 0.85, 0.95, 0.5, 0.3, 0.75, 0.9,
  0.65, 0.4, 0.8, 0.55, 0.95,
];

/**
 * Day 23 on the wall: Echoes learns to keep voice notes. A saved note on
 * the app's warm paper, which is its main point with the transcript
 * folded under it, and below it the button that records the next one,
 * recording. Nothing moves.
 */
export default function EchoesVoiceTile() {
  return (
    <div
      className={styles.tile}
      role="img"
      aria-label="Echoes, with a saved voice note and the record button filling with a voice"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/echoes/icon-512.png" alt="" className={styles.mark} draggable={false} />
      <div className={styles.card}>
        <p className={styles.point}>We need to order the cake by Friday</p>
        <span className={styles.more}>
          Transcript
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 4.5 6 7.5 9 4.5" />
          </svg>
        </span>
        <span className={styles.chip}>To do</span>
      </div>
      <div className={styles.button} aria-hidden="true">
        <svg viewBox="0 0 12 12">
          <path d="M3 3l6 6M9 3L3 9" />
        </svg>
        <div className={styles.wave}>
          {LEVELS.map((l, i) => (
            <span key={i} style={{ height: `${l * 100}%`, opacity: l > 0.1 ? 1 : 0.4 }} />
          ))}
        </div>
        <em>0:07</em>
        <i />
      </div>
    </div>
  );
}
