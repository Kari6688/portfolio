import type { Metadata } from "next";
import HeroHeader from "@/components/hero/HeroHeader";
import Hero from "@/components/hero/Hero";

export const metadata: Metadata = {
  title: "Hero",
  /* A preview of a new homepage, not a page of its own yet. */
  robots: { index: false },
};

export default function HeroPage() {
  return (
    <>
      <HeroHeader />
      <main>
        <Hero />
      </main>
    </>
  );
}
