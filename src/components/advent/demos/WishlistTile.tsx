import { Picture } from "@/components/gifts/GiftGuide";
import { wishes } from "@/data/wishlist";

/**
 * Day 15 on the wall: the first four wishes, two by two, the way the
 * page sets them, like day 14's tile. Nothing moves.
 */
export default function WishlistTile() {
  return (
    <div className="gx absolute inset-0 grid grid-cols-2 content-center gap-2 p-4" role="img" aria-label="A grid of things on the 2027 wishlist">
      {wishes.slice(0, 4).map((g) => (
        <Picture key={g.id} gift={g} />
      ))}
    </div>
  );
}
