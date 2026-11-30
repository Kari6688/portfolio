import type { Metadata } from "next";
import AdventSurface from "@/components/advent/AdventSurface";
import { share } from "@/lib/meta";

/*
  Short on purpose: this is the link that goes in a post.

  Out of search while it is three built out of twenty-five. A noindex
  keeps a crawler from listing it; it does nothing to a link, so the
  share card below is still what a post previews with and the page is
  still there for anyone given the address. It comes off when the
  calendar is worth being found by accident.
*/
export const metadata: Metadata = {
  ...share(
    "Twenty-five interactions",
    "An advent calendar of interaction design: one small, well-made part of an interface a day through December.",
  ),
  robots: { index: false, follow: false },
};

export default function AdventPage() {
  return <AdventSurface />;
}
