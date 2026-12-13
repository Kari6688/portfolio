import type { Metadata } from "next";
import Hero from "@/components/hero/Hero";

export const metadata: Metadata = {
  title: "Hero",
  /* A preview, not a page of its own yet. */
  robots: { index: false },
};

export default function HeroPage() {
  return (
    <main>
      <Hero />
    </main>
  );
}
