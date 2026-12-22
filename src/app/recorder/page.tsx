import type { Metadata } from "next";
import RecorderStudy from "@/components/recorder/RecorderStudy";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Ways to record",
  "One voice recorder, five ways to work it: tap, hold, hold and lock, just talk, and a tape deck. Each shows at a glance whether it is hearing you.",
);

export default function RecorderPage() {
  return <RecorderStudy />;
}
