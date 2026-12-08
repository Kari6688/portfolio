import type { Metadata } from "next";
import Shelf from "@/components/shelf/Shelf";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Shelf",
  "Design resources worth keeping: type, motion, colour, tools and the rest, in folders.",
);

export default function ShelfPage() {
  return <Shelf />;
}
