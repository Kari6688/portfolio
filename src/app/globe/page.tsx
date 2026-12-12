import type { Metadata } from "next";
import SnowGlobe from "@/components/globe/SnowGlobe";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Snow globe",
  "Two spotted fawns, nose to nose, under glass. Grab the globe and shake it, or shake your phone, and watch the snow swirl and settle.",
);

export default function GlobePage() {
  return <SnowGlobe />;
}
