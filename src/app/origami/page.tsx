import type { Metadata } from "next";
import Origami from "@/components/origami/Origami";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Origami",
  "A sheet of paper on a table. Fold it into a flower, then another, and fill a vase.",
);

export default function OrigamiPage() {
  return <Origami />;
}
