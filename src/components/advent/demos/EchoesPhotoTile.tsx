import styles from "./echoes-photo-tile.module.css";

/**
 * Day 21 on the wall: Echoes learns to keep images. Two saved photos,
 * cards on the app's warm paper, with its quote marks small in the
 * corner. Nothing moves.
 */
export default function EchoesPhotoTile() {
  return (
    <div className={styles.tile} role="img" aria-label="Echoes, with two saved photos">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/echoes/icon-512.png" alt="" className={styles.mark} draggable={false} />
      <div className={`${styles.card} ${styles.back}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/about/gallery.jpg" alt="" draggable={false} />
      </div>
      <div className={`${styles.card} ${styles.front}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/about/speaker.jpg" alt="" draggable={false} />
        <span className={styles.caption}>Saved from my phone</span>
      </div>
    </div>
  );
}
