import { SCALE, starts, type Pulse } from "./patterns";
import styles from "./haptics.module.css";

/**
 * A run of pulses drawn on one time scale: bar length is how long,
 * bar height is how hard. Every word is drawn against the longest, so
 * a tap is a dot and a breath is most of the line. While it plays, the
 * part already felt lights up behind a playhead.
 */
export default function Wave({
  pulses,
  small = false,
  live = false,
}: {
  pulses: Pulse[];
  small?: boolean;
  live?: boolean;
}) {
  const at = starts(pulses);
  const svg = (
    <svg viewBox={`0 0 ${SCALE} 100`} preserveAspectRatio="none" aria-hidden="true">
      <line x1={0} x2={SCALE} y1={50} y2={50} />
      {pulses.map((q, i) => {
        const h = 22 + q.amp * 78;
        return <rect key={i} x={at[i]} y={(100 - h) / 2} width={Math.max(q.on, 16)} height={h} />;
      })}
    </svg>
  );
  return (
    <div className={small ? styles.waveSmall : styles.wave} data-live={live || undefined}>
      {svg}
      {!small && <div className={styles.waveLit}>{svg}</div>}
    </div>
  );
}
