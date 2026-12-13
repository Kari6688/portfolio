import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { ThemeProvider } from "@/components/playground/theme-provider";
import "./playground.css";

/*
  The prototype playground. It shares the site's deploy and nothing else:
  its own type, its own tokens and Tailwind, all scoped to `.pg` (see
  playground.css), so none of it reaches the portfolio or the wall.
  Rules for working in here: ./CLAUDE.md.
*/
export const metadata: Metadata = {
  title: { default: "Playground", template: "%s · Playground" },
  robots: { index: false, follow: false },
};

/*
  The Geist variables also go on :root, not only on .pg, because dialogs,
  sheets and menus render in a portal on <body>, outside .pg, and would
  otherwise fall back to the browser's serif.
*/
const fontVars = `:root:has(.pg){--font-geist-sans:${GeistSans.style.fontFamily};--font-geist-mono:${GeistMono.style.fontFamily}}`;

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <style dangerouslySetInnerHTML={{ __html: fontVars }} />
      <div className={`pg ${GeistSans.variable} ${GeistMono.variable} min-h-dvh bg-background font-sans text-foreground antialiased`}>
        {children}
      </div>
    </ThemeProvider>
  );
}
