import styles from "./hello.module.css";

/** Day 27 on the wall: the badge on its hook, not tapped in yet. */
export default function HelloTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={styles.tileSwing}>
        <span className={styles.tileStrap} />
        <div className={styles.tileBadge}>
          <b>Your team</b>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/about/portrait.jpg" alt="" loading="lazy" />
          <span>Karima Afghoul</span>
          <i>Pending</i>
        </div>
      </div>
    </div>
  );
}
