import type { Metadata } from "next";
import MarginsPage from "@/components/margins/MarginsPage";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Margins you can write in",
  "What if a portfolio had margins you could write in? Underline a line of a case study, circle a picture, and leave a note beside it in handwriting.",
);

export default function Page() {
  return <MarginsPage />;
}
