import type { Metadata } from "next";
import SuggestSearch from "@/components/search/SuggestSearch";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Search that answers back",
  "A prompt bar that reads as you type: a word lights up and the skill, file or connector it points to rises above the bar, ready to add with Tab.",
);

export default function SearchPage() {
  return <SuggestSearch />;
}
