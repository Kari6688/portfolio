import type { Metadata, Viewport } from "next";
import { CommandMenuProvider } from "@/components/cmdk/CommandMenu";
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
        {/*
          The design is set in three licensed Pangram Pangram faces. These are
          the metric-sympathetic stand-ins used when a licensed copy is not
          present — see README for dropping the real files in.
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font --
            that rule is about pages/_document.js; a <link> in the App Router
            root layout head already applies to every route. */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Instrument+Serif:ital@0;1&family=Inter+Tight:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <CommandMenuProvider>{children}</CommandMenuProvider>
      </body>
    </html>
  );
}
