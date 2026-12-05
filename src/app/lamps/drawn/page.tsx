import type { Metadata } from "next";
import SketchRoom from "@/components/lamps/SketchRoom";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Lamp, drawn",
  "A lamp drawn by hand and the light it throws. Turn it on and see what the light shows.",
);

export default function DrawnLampPage() {
  return <SketchRoom />;
}
