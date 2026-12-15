import type { Metadata } from "next";
import Article from "@/components/reading/Article";
import { entries, find } from "@/content";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Notes",
  "Things I'm learning, kept as I go.",
);

/* Wide, the newest piece opens beside the list; on a phone the list is the page. */
export default function Index() {
  const first = entries("notes")[0];
  const found = first && find("notes", first.slug);
  return found ? <Article entry={found.entry} Body={found.Body} /> : null;
}
