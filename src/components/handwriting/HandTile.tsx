import styles from "./handwriting.module.css";

/** Day 29 on the wall: my name in the typeface. */
export default function HandTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <span>Karima</span>
    </div>
  );
}
