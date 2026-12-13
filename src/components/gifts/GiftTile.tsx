import { gifts } from "@/data/gifts";
import Parcel from "./Parcel";
import s from "./gifts.module.css";

/* three parcels set down on the table, the middle one opened */
const PLACED = [
  { i: 1, x: 6, y: 14, r: -6 },
  { i: 6, x: 54, y: 8, r: 5 },
  { i: 0, x: 30, y: 50, r: -2, open: true },
];

/**
 * Day 14 on the wall: a few parcels on the table, one of them open.
 * Nothing moves.
 */
export default function GiftTile() {
  return (
    <div className={s.tile} role="img" aria-label="Wrapped presents on a table, tied with string, one of them unwrapped">
      {PLACED.map((p) => (
        <Parcel
          key={p.i}
          gift={gifts[p.i]}
          phase={p.open ? "open" : "wrapped"}
          flat={p.open}
          style={{ left: `${p.x}cqw`, top: `${p.y}cqh`, transform: `rotate(${p.r}deg)` }}
        />
      ))}
    </div>
  );
}
