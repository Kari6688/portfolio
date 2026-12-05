import { lamps, ROOM_H, ROOM_W } from "@/components/lamps/art";
import styles from "../advent.module.css";

const LAMP = lamps[0];

/**
 * Day 4 on the wall: the first lamp, switched on, in its room. A still
 * of the panel rather than the panel, which is ten rooms of photographs
 * and too much to run in a tile.
 */
export default function LampTile() {
  const { src, w, h, x, floor, height } = LAMP.lamp;
  const lw = (w / h) * height;
  return (
    <div className={styles.lampTile} role="img" aria-label={`The ${LAMP.name}, switched on, on a table`}>
      <svg viewBox={`0 0 ${ROOM_W} ${ROOM_H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="lamp-tile-light">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.35" stopColor="#fff" stopOpacity="0.9" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id="lamp-tile-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={ROOM_W} height={ROOM_H}>
            <rect width={ROOM_W} height={ROOM_H} fill="rgb(16,16,16)" />
            <ellipse cx={LAMP.source[0]} cy={LAMP.source[1] + 60} rx="720" ry="560" fill="url(#lamp-tile-light)" />
          </mask>
        </defs>
        <image href={LAMP.room} width={ROOM_W} height={ROOM_H} mask="url(#lamp-tile-mask)" />
        <image href={src} x={x - lw / 2} y={floor - height} width={lw} height={height} />
      </svg>
    </div>
  );
}
