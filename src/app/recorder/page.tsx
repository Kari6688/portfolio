import type { Metadata } from "next";
import RecorderStudy from "@/components/recorder/RecorderStudy";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A recorder you can see listening",
  "One voice recorder, four faces: tape, line, ring and dot. Each shows at a glance whether it is hearing you, keeping it, or holding it, with the time beside it.",
);

export default function RecorderPage() {
  return <RecorderStudy />;
}
