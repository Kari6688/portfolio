import type { Metadata } from "next";
import GiftGuide from "@/components/gifts/GiftGuide";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Favourite things of 2026",
  "A gift guide you unwrap: eight parcels, each tagged with who it is for. Pull the string to see what is inside.",
);

export default function ObjectsPage() {
  return <GiftGuide />;
}
