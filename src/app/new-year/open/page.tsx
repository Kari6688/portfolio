import type { Metadata } from "next";
import { NewYearOpen } from "@/components/postcard/NewYearDesk";
import { share } from "@/lib/meta";

/* As on /postcard/open: the card is after the link's `#`, so the preview
   can only say that there is one. */
const base = share("A New Year postcard for you", "Someone sent you a New Year postcard. Open it to see.");
const image = { url: "/new-year/open/og", width: 1200, height: 630, alt: "A New Year postcard in a midnight blue envelope" };

export const metadata: Metadata = {
  ...base,
  robots: { index: false, follow: false },
  openGraph: { ...base.openGraph, images: [image] },
  twitter: { ...base.twitter, card: "summary_large_image", images: [image.url] },
};

export default function NewYearOpenPage() {
  return <NewYearOpen />;
}
