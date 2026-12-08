import type { Metadata } from "next";
import PixelCat from "@/components/cat/PixelCat";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A small black cat",
  "A pixel cat with opinions. Poke him, feed him, or leave him alone and he falls asleep. Poke him too much and he gets mad.",
);

export default function CatPage() {
  return <PixelCat />;
}
