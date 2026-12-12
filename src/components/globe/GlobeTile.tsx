import { Glass, Scene } from "./SnowGlobe";
import s from "./globe.module.css";

/* a fixed scatter of snow, so the tile is the same every time */
const FLAKES = Array.from({ length: 90 }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const d = Math.sqrt((i + 0.5) / 90) * 168;
  return { x: 200 + Math.cos(a) * d, y: 190 + Math.sin(a) * d * 0.85, r: 0.8 + ((i * 7) % 10) / 7 };
}).filter((f) => f.y < 300);

/**
 * Day 12 on the wall: the snow globe still, mid-fall. Nothing moves.
 */
export default function GlobeTile() {
  return (
    <div className={s.tile} role="img" aria-label="A clear snow globe with two fawns under white birch trees, snow falling">
      <svg viewBox="0 0 400 480">
        <Scene p="sgt-" />
        {FLAKES.map((f, i) => (
          <circle key={i} cx={f.x} cy={f.y} r={f.r} fill="#fff" stroke="#8a878c" strokeOpacity="0.35" strokeWidth="0.6" />
        ))}
        <Glass p="sgt-" />
      </svg>
    </div>
  );
}
