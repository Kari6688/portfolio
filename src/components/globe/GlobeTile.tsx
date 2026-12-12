import { backdrop, GLOBE_BANK, GLOBE_FAWNS, GLOBE_WATER, GLOBE_GLASS, LOOK } from "./SnowGlobe";
import s from "./globe.module.css";

/* a fixed scatter of snow over the glass, in percent of the picture */
const FLAKES = Array.from({ length: 160 }, (_, i) => {
  const a = (i * 137.508 * Math.PI) / 180;
  const d = Math.sqrt((i + 0.5) / 160) * 36;
  return { x: 49.4 + Math.cos(a) * d, y: 48 + Math.sin(a) * d, r: 1.2 + ((i * 7) % 10) / 5 };
}).filter((f) => f.y < 65);

const fw = LOOK.fawnSize * 100;

/**
 * Day 12 on the wall: the snow globe still, mid-fall. Nothing moves.
 */
export default function GlobeTile() {
  return (
    <div className={s.tile} style={{ background: backdrop(LOOK.background) }} role="img" aria-label="A snow globe with two spotted fawns nose to nose, snow falling">
      <div className={s.tileGlobe}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GLOBE_WATER} alt="" style={{ opacity: LOOK.tint, filter: `brightness(${LOOK.water})` }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GLOBE_BANK} alt="" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.fawns} src={GLOBE_FAWNS} alt="" style={{ width: `${fw}%`, left: `${(620 / 1254) * 100 - fw / 2}%`, top: `${(842 / 1254) * 100 - fw * (656 / 880)}%`, filter: `saturate(${LOOK.fawnSat})` }} />
        {FLAKES.map((f, i) => (
          <span key={i} className={s.tileFlake} style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.r, height: f.r }} />
        ))}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={GLOBE_GLASS} alt="" />
      </div>
    </div>
  );
}
