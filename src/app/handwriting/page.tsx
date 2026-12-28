import type { Metadata } from "next";
import Handwriting from "@/components/handwriting/Handwriting";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A typeface from my handwriting",
  "Type a line and see it written in Karima’s handwriting, one stroke at a time.",
);

export default function HandwritingPage() {
  return <Handwriting />;
}
