import type { Metadata } from "next";
import ConnectBoard from "@/components/connect/ConnectBoard";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Feel two ideas connect",
  "Drag a thread from one card to another and a pulse runs down the line, with a knock you feel as it lands. Tap a card and it fires down every line it has, like a neuron.",
);

export default function ConnectPage() {
  return <ConnectBoard />;
}
