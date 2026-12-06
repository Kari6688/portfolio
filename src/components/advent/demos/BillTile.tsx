import styles from "../advent.module.css";

/**
 * Day 5 on the wall: the bill at rest, as a picture. three.js and a
 * glass material are too much to start for a tile nobody has opened,
 * so the tile is a still of the panel and the panel is the live one.
 */
export default function BillTile() {
  return (
    <div className={styles.billTile} role="img" aria-label="A glass bill with a swirling linocut etched into it">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/bill/tile.webp" alt="" />
    </div>
  );
}
