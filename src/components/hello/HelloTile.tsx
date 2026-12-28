import CardFront from "./CardFront";
import card from "./card.module.css";
import styles from "./hello.module.css";

/** Day 27 on the wall: the card, blue side up. */
export default function HelloTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={`${card.card} ${styles.tileCard}`}>
        <span className={card.shade} />
        <div className={`${card.face} ${card.front}`}>
          <CardFront company="Your team" />
        </div>
      </div>
    </div>
  );
}
