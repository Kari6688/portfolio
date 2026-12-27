import styles from "./hello.module.css";

/** Day 27 on the wall: the card, half out of its pocket. */
export default function HelloTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={styles.tileCard}>
        <b>Karima Afghoul</b>
        <i>JUN 22</i>
        <i>JUL 24</i>
        <i>JUL 25</i>
      </div>
      <div className={styles.tilePocket} />
    </div>
  );
}
