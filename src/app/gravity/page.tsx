import type { Metadata } from "next";
import GravityText from "@/components/gravity/GravityText";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Text with its own pull",
  "Words with weight. Bring the cursor near and it bends towards them; come close and it catches. Sliders for speed, strength and distance.",
);

export default function GravityPage() {
  return <GravityText />;
}
