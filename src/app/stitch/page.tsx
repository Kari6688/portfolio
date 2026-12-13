import type { Metadata } from "next";
import StitchPattern from "@/components/stitch/StitchPattern";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Cross stitch patterns",
  "A square of Aida and eleven threads. Drag to stitch, mirror it four or eight ways, then turn it over to the printed chart, with a key of every thread and how many skeins it takes.",
);

export default function StitchPage() {
  return <StitchPattern />;
}
