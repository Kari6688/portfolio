import TiltCard from "@/components/tilt/TiltCard";
import CardFront, { MOVEMENT as M } from "./CardFront";
import card from "./card.module.css";
import styles from "./hello.module.css";

/** Day 28 on the wall: the card, pass side up. */
export default function HelloTile() {
  return (
    <div className={styles.tile} aria-hidden="true">
      <div className={`${card.card} ${styles.tileCard}`}>
        <TiltCard metal corner="5.3cqw" tilt={M.tilt} sink={M.press} spring={M.spring} depth={M.distance} shade={M.shadow}>
          <CardFront />
        </TiltCard>
      </div>
    </div>
  );
}
