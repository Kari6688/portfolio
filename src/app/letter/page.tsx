import type { Metadata } from "next";
import LetterDesk from "@/components/letter/LetterDesk";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A letter for you",
  "Someone wrote you a letter and sealed it with wax. Press and hold the seal to open it.",
);

export default function LetterPage() {
  return <LetterDesk />;
}
