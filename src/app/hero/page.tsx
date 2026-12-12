import type { Metadata } from "next";
import { DM_Mono, Inter, Spline_Sans_Mono } from "next/font/google";
import HeroHeader from "@/components/hero/HeroHeader";
import Hero from "@/components/hero/Hero";

/* Scoped to this page, so the rest of the site keeps its own faces. */
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-dm-mono" }); // nav
const splineMono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-ascii" }); // birds + trail
const inter = Inter({ subsets: ["latin"], variable: "--font-hero-sans" }); // hero text

export const metadata: Metadata = {
  title: "Hero",
  /* A preview of a new homepage, not a page of its own yet. */
  robots: { index: false },
};

export default function HeroPage() {
  return (
    <div className={`${dmMono.variable} ${splineMono.variable} ${inter.variable}`}>
      <HeroHeader />
      <main>
        <Hero />
      </main>
    </div>
  );
}
