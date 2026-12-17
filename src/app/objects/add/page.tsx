import type { Metadata, Viewport } from "next";
import AddObject from "@/components/gifts/AddObject";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/objects/store";

export const metadata: Metadata = {
  title: "Add a thing",
  robots: { index: false, follow: false },
  manifest: "/objects.webmanifest",
  icons: { apple: "/objects-icons/apple-touch-icon.png" },
  appleWebApp: {
    capable: true,
    title: "small things",
    statusBarStyle: "default",
  },
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>;
}) {
  const { list } = await searchParams;
  return (
    <AddObject
      signedIn={await isAdmin()}
      ready={{ auth: authReady(), store: storeReady() }}
      list={list === "wishlist" ? "wishlist" : "objects"}
    />
  );
}
