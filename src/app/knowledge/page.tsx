import type { Metadata } from "next";
import VoiceMap from "@/components/knowledge/voice/VoiceMap";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A knowledge map",
  "One place for the links, quotes, photos and spoken thoughts you save. Each one is a card on a canvas; bring two cards close and what they share surfaces between them.",
);

export default function KnowledgePage() {
  return <VoiceMap connect />;
}
