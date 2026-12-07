import styles from "../advent.module.css";

/**
 * Day 6 on the wall: the bar mid-guess, as a picture. The live bar
 * runs timers and measures its own text, which is a lot to start for a
 * tile nobody has opened; the panel is the live one.
 */
export default function SearchTile() {
  return (
    <div className={styles.searchTile} role="img" aria-label="A search bar guessing the rest of a sentence, with the things it would use as pills above the line">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/search/tile.webp" alt="" />
    </div>
  );
}
