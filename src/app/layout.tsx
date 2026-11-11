import type { Metadata, Viewport } from "next";
import { CommandMenuProvider } from "@/components/cmdk/CommandMenu";
import DialKitRoot from "@/components/dev/DialKitRoot";
import { site } from "@/data/site";
import "./globals.css";

/* The one line both the tab and the share card are set from. */
const title = `${site.name} — ${site.role[0]}`;
const description = site.role[1];

export const metadata: Metadata = {
  /*
    Everything below it can then be written as a path. Without it Next
    cannot turn /og.png into an absolute URL, and a share card's image
    has to be absolute — a scraper has no page to resolve it against.
  */
  metadataBase: new URL(site.url),
  title: {
    default: title,
    template: `%s — ${site.name}`,
  },
  description,
  alternates: { canonical: "/" },
  /*
    Said out loud, rather than left to be guessed at.

    A link to the site came back in a message as "LinkedIn X Resume
    Download ↗ Email Cop…" over the hotel ad. With no Open Graph tags a
    scraper falls back to whatever it can scrape: the first run of text
    it finds, which here is the menu, and the first image on the page,
    which is whichever card happened to be first. The title and the
    description were right in the document the whole time; nothing was
    reading them.
  */
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title,
    description,
    locale: "en_US",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 1200,
        alt: "A sheet of paper with its corner turned back, the blue and green of the page underneath showing through the curl.",
      },
    ],
  },
  /*
    `summary` rather than `summary_large_image`: the small card, with the
    picture beside the words instead of a banner over them. A banner wants
    1.91:1 and the artwork is a page — set in one it is either letterboxed
    or cropped through the middle of the curl. Square, it is never cut,
    and the title and the line under it get the room instead.
  */
  twitter: {
    card: "summary",
    title,
    description,
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* The three faces the design is set in are self-hosted; these are
            the two that paint first, so they are fetched up front. */}
        <link
          rel="preload"
          href="/fonts/PPNeueBit-Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/PPEditorialOld-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <CommandMenuProvider>{children}</CommandMenuProvider>
        <DialKitRoot />
      </body>
    </html>
  );
}
