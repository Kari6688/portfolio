import type { Metadata } from "next";
import { site } from "@/data/site";

const alt =
  "karidesign.studio, set in the display face on a sheet of paper with its corner turned back, the blue and green of the page underneath showing through the curl.";

/**
 * The wide card, at the 1.91:1 every platform crops toward.
 *
 * Facebook, LinkedIn, Slack and WhatsApp all lay a link preview out
 * against that box, so a square given to them loses a band off the top
 * and the bottom.
 */
export const shareImage = { url: "/og.png", width: 1200, height: 630, alt };

/** The same card square, for the small preview the `summary` card draws. */
export const shareImageSquare = {
  url: "/og-square.png",
  width: 1200,
  height: 1200,
  alt,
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
      card: "summary",
      title: `${title} — ${site.name}`,
      description,
      images: [shareImageSquare.url],
    },
  };
}
