import type { Metadata } from "next";
import Learnings from "@/components/learnings/Learnings";
import { LEARNINGS_LIVE } from "@/data/learnings";
import { share } from "@/lib/meta";

export const metadata: Metadata = {
  ...share("Learnings", "What changed, what stuck, and what is worth going back to."),
  /* Out of search until day 31 opens. */
  ...(LEARNINGS_LIVE ? {} : { robots: { index: false } }),
};

export default function LearningsPage() {
  return <Learnings />;
}
