import type { Metadata, Viewport } from "next";
import GiftGuide from "@/components/gifts/GiftGuide";
import { share } from "@/lib/meta";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/objects/auth";
import { APP_HEADER } from "@/lib/objects/app";
import { list } from "@/lib/objects/store";

export const metadata: Metadata = {
  ...share(
    "The small things",
    "Favorite objects from 2026: a gathering of the small things I loved this year, and where to get them.",
  ),
  /* added to a home screen, it opens as its own app */
  manifest: "/objects.webmanifest",
  icons: { apple: "/objects-icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "small things",
    statusBarStyle: "default",
  },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function ObjectsPage() {
  const [added, canAdd, h] = await Promise.all([
    list("objects"),
    isAdmin(),
    headers(),
  ]);
  return (
    <GiftGuide added={added} canAdd={canAdd} standalone={h.has(APP_HEADER)} />
  );
}
