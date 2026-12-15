import type { Metadata } from "next";
import PostcardOpen from "@/components/postcard/PostcardOpen";
import { share } from "@/lib/meta";

/* The card rides after the link's `#`, which never reaches the server,
   so the preview cannot say whose it is or what is on it: only that
   there is one. */
const base = share("A postcard for you", "Someone sent you a postcard. Open it to see.");
const image = { url: "/postcard/open/og", width: 1200, height: 630, alt: "A postcard in an airmail envelope" };

export const metadata: Metadata = {
  ...base,
  robots: { index: false, follow: false },
  openGraph: { ...base.openGraph, images: [image] },
  twitter: { ...base.twitter, card: "summary_large_image", images: [image.url] },
};

export default function PostcardOpenPage() {
  return <PostcardOpen />;
}
