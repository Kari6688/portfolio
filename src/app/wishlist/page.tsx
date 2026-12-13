import type { Metadata } from "next";
import Wishlist from "@/components/wishlist/Wishlist";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A wishlist you mark up by hand",
  "Three sheets for 2027 — things, things to do, books — and a pen. Tap a wish to circle it; draw a line through it when it comes true.",
);

export default function WishlistPage() {
  return <Wishlist />;
}
