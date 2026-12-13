import type { Metadata } from "next";
import KnowledgeMap from "@/components/knowledge/KnowledgeMap";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A knowledge map",
  "One place for the links and quotes you save. Paste one and it is a card on a canvas; bring two cards close and what they share surfaces between them.",
);

export default function KnowledgePage() {
  return <KnowledgeMap />;
}
