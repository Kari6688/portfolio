import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { CommandMenuProvider } from "@/components/cmdk/CommandMenu";
import DialKitRoot from "@/components/dev/DialKitRoot";
import { site } from "@/data/site";
import { shareImage, shareImageSquare } from "@/lib/meta";
import "./globals.css";

/* The one line both the tab and the share card are set from. */
const title = `${site.name} - ${site.tagline}`;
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
  /*
    Two cuts of the same card, each where it belongs. This one is the
    1.91:1, which is the shape Facebook, LinkedIn, Slack and WhatsApp
    crop toward — give them the square and they take a band out of its
    middle.
  */
  openGraph: {
    type: "website",
    url: "/",
    siteName: site.name,
    title,
    description,
    locale: "en_US",
    images: [shareImage],
  },
  /*
    And the square, on the small card: the picture beside the words
    rather than a banner over them, which is what a portfolio link wants
    — the title and the line under it get the room, and the wordmark
    still reads at thumbnail size.
  */
  twitter: {
    card: "summary",
    title,
    description,
    images: [shareImageSquare.url],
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
        {/* The faces the design is set in are self-hosted; these are the
            ones in the first paint of every page — the micro labels, the
            body copy and, since the headings came off the serif, the
            medium cut that every title is now set in. */}
        <link
          rel="preload"
          href="/fonts/PPNeueBit-Bold.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/PPNeueMontreal-Book.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/PPNeueMontreal-Medium.woff2"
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
        <Analytics />
      </body>
    </html>
  );
}
