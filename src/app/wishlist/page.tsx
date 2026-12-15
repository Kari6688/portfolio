import type { Metadata } from "next";
import GiftGuide from "@/components/gifts/GiftGuide";
import { wishlist } from "@/components/gifts/wishlist";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "The next things",
  "Wishlist for 2027: the things I want next, and where to get them.",
);

export default function WishlistPage() {
  return <GiftGuide collection={wishlist} />;
}
