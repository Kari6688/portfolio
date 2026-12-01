import type { Metadata } from "next";
import AdventSurface from "@/components/advent/AdventSurface";
import { share } from "@/lib/meta";

/*
  Short on purpose: this is the link that goes in a post.

  In search now. It was noindexed while it was a handful built out of
  twenty-five and not worth finding by accident; it is in the menu on
  every page of the site, which is a stronger claim than a crawler
  would have made on its own.
*/
export const metadata: Metadata = share(
  "Twenty-five interactions",
  "An advent calendar of interaction design: one small, well-made part of an interface a day through December.",
);

export default function AdventPage() {
  return <AdventSurface />;
}
