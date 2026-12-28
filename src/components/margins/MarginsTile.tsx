import styles from "./margins.module.css";

/** Day 29 on the wall: a line underlined, and a word about it beside. */
export default function MarginsTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={styles.tileSheet}>
        What if a portfolio had{" "}
        <mark>
          margins
          <svg viewBox="0 0 100 10" preserveAspectRatio="none">
            <path d="M1 6C22 3 38 8 58 5S88 4 99 6" />
          </svg>
        </mark>{" "}
        you could write in?
        <span className={styles.tileNote}>go on then</span>
      </div>
    </div>
  );
}
