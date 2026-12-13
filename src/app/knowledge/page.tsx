import type { Metadata } from "next";
import VoiceMap from "@/components/knowledge/voice/VoiceMap";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A knowledge map",
  "One place for the links, quotes and thoughts you save. Paste one, or say it, and it is a card on a canvas; bring two cards close and what they share surfaces between them.",
);

export default function KnowledgePage() {
  return <VoiceMap />;
}
