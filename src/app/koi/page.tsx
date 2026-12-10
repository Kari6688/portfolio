import type { Metadata } from "next";
import KoiPond from "@/components/koi/KoiPond";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A koi pond",
  "A koi pond from above, with water lilies. Tap the water and it ripples; poke a fish and it bolts, tap gently and the bold ones come up to see.",
);

export default function KoiPage() {
  return <KoiPond />;
}
