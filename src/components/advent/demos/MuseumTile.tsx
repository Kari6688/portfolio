import styles from "./museum-tile.module.css";

/**
 * Day 26 on the wall: one painting hung on Second Look's gallery wall,
 * with its label, and the colours the museum can be searched by. The
 * picture is public domain (CC0) from the Art Institute of Chicago, kept
 * here so the wall never waits on the museum. Nothing moves.
 */
export default function MuseumTile() {
  return (
    <div
      className={styles.tile}
      role="img"
      aria-label="Second Look, with Paris Street; Rainy Day by Gustave Caillebotte on the wall"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/museum/paris-street.jpg" alt="" className={styles.work} draggable={false} />
      <p className={styles.label}>
        <em>Paris Street; Rainy Day</em>
        Gustave Caillebotte, 1877
      </p>
      <span className={styles.colours}>
        {["#b8382d", "#c97b36", "#d5ac45", "#5c8a4c", "#3b8f8a", "#3d62a6", "#835590"].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </span>
    </div>
  );
}
