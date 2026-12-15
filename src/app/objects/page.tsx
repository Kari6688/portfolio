import type { Metadata } from "next";
import GiftGuide from "@/components/gifts/GiftGuide";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "The small things",
  "Favorite objects from 2026: a gathering of the small things I loved this year, and where to get them.",
);

export default function ObjectsPage() {
  return <GiftGuide />;
}
