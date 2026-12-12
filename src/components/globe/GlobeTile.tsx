import { GLOBE_SRC } from "./SnowGlobe";
import s from "./globe.module.css";

/* a fixed scatter of snow over the glass, in percent of the picture */
const FLAKES = Array.from({ length: 70 }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const d = Math.sqrt((i + 0.5) / 70) * 34;
  return { x: 49.7 + Math.cos(a) * d, y: 42 + Math.sin(a) * d * 0.9, r: 2 + ((i * 7) % 10) / 4 };
}).filter((f) => f.y < 63);

/**
 * Day 12 on the wall: the snow globe still, mid-fall. Nothing moves.
 */
export default function GlobeTile() {
  return (
    <div className={s.tile} role="img" aria-label="A snow globe with two spotted fawns nose to nose, snow falling">
      <div className={s.tileGlobe}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GLOBE_SRC} alt="" />
        {FLAKES.map((f, i) => (
          <span key={i} className={s.tileFlake} style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.r, height: f.r }} />
        ))}
      </div>
    </div>
  );
}
