import type { Metadata } from "next";
import CoffeeSurface from "@/components/coffee/CoffeeSurface";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Coffee",
  "Favourite coffee shops around Montréal, Toronto and New York, pinned on a map.",
);

export default function CoffeePage() {
  return <CoffeeSurface />;
}
