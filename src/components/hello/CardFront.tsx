import styles from "./card.module.css";

/** How the card takes the pointer: the dials' defaults, and the wall tile's. */
export const MOVEMENT = { tilt: 13, press: 22, spring: 50, distance: 1500, shadow: 60 };

/**
 * What is printed on the first side: K.A in PP Playground Medium, turned
 * to read up the card, after Karima's own drawing. The letters are drawn
 * as outlines, so the font itself is not sent to anyone.
 */
export default function CardFront() {
  return (
    <div className={styles.front}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/hello/ka.svg" alt="" draggable={false} />
    </div>
  );
}
