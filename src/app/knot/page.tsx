import type { Metadata } from "next";
import KnotStage from "@/components/knot/KnotStage";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Glass knot",
  "A cast-glass knot, three looping bands in smoky blue, sat on a linocut. Drag to walk round it.",
);

export default function KnotPage() {
  return <KnotStage />;
}
