import styles from "./museum-ways-tile.module.css";

/* Where each strip starts and ends, in hundredths of the tile's width. */
const STRIPS = [
  { name: "Renaissance", src: "renaissance", from: 9, to: 62, at: "50% 40%" },
  { name: "Impressionism", src: "paris-street", from: 34, to: 100, at: "50% 62%" },
  { name: "Post-Impressionism", src: "bedroom", from: 52, to: 100, at: "50% 55%" },
];

/* The museum's own spectrum, as it stood on Dec 28: a bar for every ten
   degrees of the colour wheel, as tall as the works of that colour. */
const BARS = [
  48, 51, 30, 27, 131, 90, 33, 19, 17, 15, 15, 13, 14, 15, 17, 18, 19, 21, 24, 33, 36, 42, 32, 23, 16, 13, 14, 14, 12,
  12, 11, 12, 13, 17, 24, 36,
];

/**
 * Day 27 on the wall: Art Corner's timeline above, its spectrum below.
 * The strips are crops of public domain (CC0) paintings from the Art
 * Institute of Chicago. Nothing moves.
 */
export default function MuseumWaysTile() {
  return (
    <div className={styles.tile} role="img" aria-label="Art Corner's timeline of movements, over its spectrum of colours">
      <div className={styles.time}>
        {STRIPS.map((s) => (
          <div key={s.name} className={styles.strip} style={{ marginLeft: `${s.from}cqw`, width: `${s.to - s.from}cqw` }}>
            <span>{s.name}</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/img/museum/${s.src}.jpg`} alt="" style={{ objectPosition: s.at }} draggable={false} />
          </div>
        ))}
      </div>
      <div className={styles.bars}>
        {BARS.map((h, i) => (
          <i key={i} style={{ height: `${(h / 131) * 100}%`, background: `hsl(${i * 10} 48% 50%)` }} />
        ))}
      </div>
    </div>
  );
}
