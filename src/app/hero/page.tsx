import type { Metadata } from "next";
import { Spline_Sans_Mono } from "next/font/google";
import Hero from "@/components/hero/Hero";

/* The birds and the trail are set in it; scoped to this page. */
const splineMono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-ascii" });

export const metadata: Metadata = {
  title: "Hero",
  /* A preview, not a page of its own yet. */
  robots: { index: false },
};

export default function HeroPage() {
  return (
    <main className={splineMono.variable}>
      <Hero />
    </main>
  );
}
