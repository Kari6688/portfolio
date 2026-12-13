import Wishlist from "@/components/wishlist/Wishlist";

/**
 * Day 15 on the wall: the first sheet with one wish circled and one
 * crossed off. Drawn once; nothing moves.
 */
export default function WishlistTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Wishlist still />
    </div>
  );
}
