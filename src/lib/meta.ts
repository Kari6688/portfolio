import type { Metadata } from "next";
import { site } from "@/data/site";

/** The card every page shares, unless a page replaces it. */
export const shareImage = {
  url: "/og.png",
  width: 1104,
  height: 1704,
  alt: "A sheet of paper with its corner turned back, the blue and green of the page underneath showing through the curl.",
};

/**
 * The Open Graph block for a page that is not the home page.
 *
 * Next merges metadata shallowly, so `openGraph` is replaced whole rather
 * than patched: a page that sets only a title there would drop the root's
 * image with it and share as a bare link. Spreading the rest back in is
 * what keeps the card.
 */
export function share(title: string, description: string): Metadata {
  return {
    title,
    description,
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: "en_US",
      images: [shareImage],
      title: `${title} — ${site.name}`,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} — ${site.name}`,
      description,
      images: [shareImage.url],
    },
  };
}
