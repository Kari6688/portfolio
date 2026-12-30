import type { Metadata, Viewport } from "next";
import GiftGuide from "@/components/gifts/GiftGuide";
import { wishlist } from "@/components/gifts/wishlist";
import { share } from "@/lib/meta";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/objects/auth";
import { APP_HEADER } from "@/lib/objects/app";
import { list } from "@/lib/objects/store";

export const metadata: Metadata = {
  ...share(
    "Wishlist",
    "Wishlist for 2027: the things I want next, and where to get them.",
  ),
  manifest: "/objects.webmanifest",
  icons: { apple: "/objects-icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "small things",
    statusBarStyle: "default",
  },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function WishlistPage() {
  const [added, canAdd, h] = await Promise.all([
    list("wishlist"),
    isAdmin(),
    headers(),
  ]);
  return (
    <GiftGuide
      collection={wishlist}
      added={added}
      canAdd={canAdd}
      standalone={h.has(APP_HEADER)}
    />
  );
}
