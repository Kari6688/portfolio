import BadgeObject from "./BadgeObject";
import styles from "./hello.module.css";

/** Day 27 on the wall: the badge, hanging still. */
export default function HelloTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <span className={styles.clip} />
      <div className={styles.tileSwing}>
        <BadgeObject company="Your team" still />
      </div>
    </div>
  );
}
