import type { Metadata } from "next";
import MemoryCard from "@/components/memory/MemoryCard";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A card that remembers",
  "A library card that keeps what happens to it: fingerprints where it is pressed, grey where it is rubbed, creases where a corner was pulled over, and a yellowing that grows every time you come back. Scrub its timeline to see it younger.",
);

export default function MemoryPage() {
  return <MemoryCard />;
}
