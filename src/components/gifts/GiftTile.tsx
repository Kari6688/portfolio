import { gifts } from "@/data/gifts";
import { Picture } from "./GiftGuide";

const PICKED = ["globe-lamp", "black-ankle-boot", "aesop-hwyl", "white-kettle"];

/**
 * Day 14 on the wall: four of the things, two by two, the way the page
 * sets them. Nothing moves.
 */
export default function GiftTile() {
  return (
    <div
      className="gx absolute inset-0 grid grid-cols-2 content-center gap-2 p-4"
      role="img"
      aria-label="A grid of favourite objects and places"
    >
      {PICKED.map((id) => {
        const g = gifts.find((x) => x.id === id);
        return g ? <Picture key={id} gift={g} /> : null;
      })}
    </div>
  );
}
