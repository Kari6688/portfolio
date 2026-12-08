import { H, W, palette, rest, sprite, type Pose } from "./sprite";
import styles from "./cat.module.css";

const asleep: Pose = { ...rest, stand: false, face: "sleep", head: 2, tail: "down", mouth: "none" };

function Frame({ pose }: { pose: Pose }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" aria-hidden="true">
      {sprite(pose).map((p) => (
        <path key={p.ink} fill={palette[p.ink]} d={p.d} />
      ))}
    </svg>
  );
}

/**
 * Day 7 on the wall: the cat asleep, breathing in two frames, a z or
 * two drifting off. CSS only, so a tile on the wall costs nothing.
 */
export default function CatTile() {
  return (
    <div className={styles.tile} role="img" aria-label="A small black pixel cat, asleep">
      <div className={styles.tileCat}>
        <Frame pose={asleep} />
        <Frame pose={{ ...asleep, breath: true }} />
        <span className={styles.tileZ}>z</span>
        <span className={styles.tileZ}>z</span>
        <div className={styles.tileFloor} />
      </div>
    </div>
  );
}
