import type { Metadata, Viewport } from "next";
import { CommandMenuProvider } from "@/components/cmdk/CommandMenu";
import DialKitRoot from "@/components/dev/DialKitRoot";
import AnnotationToggle from "@/components/shell/AnnotationToggle";
import { site } from "@/data/site";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${site.name} — ${site.role[0]}`,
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
          href="/fonts/PPCirka-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <CommandMenuProvider>{children}</CommandMenuProvider>
        {/* Outside the page, so one control serves every route and the
            page-turn's transforms cannot take it with them. */}
        <AnnotationToggle />
        <DialKitRoot />
      </body>
    </html>
  );
}
