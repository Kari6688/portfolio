import type { Metadata } from "next";
import Shelf from "@/components/shelf/Shelf";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Shelf",
  "Design resources, inspiration and courses worth keeping, in folders.",
);

export default function ShelfPage() {
  return <Shelf />;
}
