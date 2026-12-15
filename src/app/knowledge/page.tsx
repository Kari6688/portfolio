import type { Metadata, Viewport } from "next";
import Library from "@/components/knowledge/library/Library";
import { share } from "@/lib/meta";

export const metadata: Metadata = {
  ...share(
    "The kept things",
    "One place for the quotes, links, photos and spoken thoughts you save: a library to search, and a map where what they share surfaces between them.",
  ),
  /* Added to a home screen or the Dock, it opens as its own app. */
  manifest: "/knowledge.webmanifest",
  appleWebApp: { capable: true, title: "Kept", statusBarStyle: "default" },
  icons: { apple: "/img/kept/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1a18" },
  ],
  viewportFit: "cover",
};

export default function KnowledgePage() {
  return <Library />;
}
