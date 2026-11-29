import type { Metadata } from "next";
import AdventSurface from "@/components/advent/AdventSurface";
import { share } from "@/lib/meta";

/* Short on purpose: this is the link that goes in a post. */
export const metadata: Metadata = share(
  "Twenty-five interactions",
  "An advent calendar of interaction design: one small, well-made part of an interface a day through December.",
);

export default function AdventPage() {
  return <AdventSurface />;
}
