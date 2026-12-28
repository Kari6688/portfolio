import styles from "./handwriting.module.css";

/** Day 28 on the wall: one word in the typeface, on a ruled line. */
export default function HandTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <span>hello</span>
    </div>
  );
}
