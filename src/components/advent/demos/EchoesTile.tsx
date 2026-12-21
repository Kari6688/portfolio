import styles from "./echoes-tile.module.css";

/**
 * Day 20 on the wall: the Echoes logo, the same quote marks as its app
 * icon, on its warm paper. Nothing moves.
 */
export default function EchoesTile() {
  return (
    <div className={styles.tile} role="img" aria-label="Echoes">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/echoes/icon-512.png" alt="" draggable={false} className={styles.logo} />
    </div>
  );
}
