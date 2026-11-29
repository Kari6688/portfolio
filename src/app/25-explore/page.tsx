import type { Metadata } from "next";
import ExploreSurface from "@/components/advent/explore/ExploreSurface";

export const metadata: Metadata = {
  title: "25 — layouts",
  robots: { index: false, follow: false },
};

/** Three ways of putting twenty-five interactions behind one link. */
export default function ExplorePage() {
  return <ExploreSurface />;
}
