import type { Metadata } from "next";
import Lettering from "@/components/lettering/Lettering";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Type you can sew",
  "Type something and see it lit in pixels or sewn in cross stitch. Tap a square to redraw a letter, and every one like it changes too.",
);

export default function LetteringPage() {
  return <Lettering />;
}
