import type { Metadata, Viewport } from "next";
import { CommandMenuProvider } from "@/components/cmdk/CommandMenu";
import DialKitRoot from "@/components/dev/DialKitRoot";
import { site } from "@/data/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${site.name} — Visual & interaction designer`,
    template: `%s — ${site.name}`,
  },
  description: site.role.join(", "),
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
        {/* Both faces the design is set in are self-hosted, and both
            paint on the first screen — the body in Montreal and the
            title in Editorial — so they are fetched up front. */}
        <link
          rel="preload"
          href="/fonts/PPNeueMontreal-Book.woff2"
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
