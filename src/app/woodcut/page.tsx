import type { Metadata } from "next";
import WoodcutBench from "@/components/woodcut/WoodcutBench";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Digital woodcut printing",
  "A block of wood to carve with a gouge, ink with a brayer, press with a baren and peel the print off, the way a woodcut is made by hand.",
);

export default function WoodcutPage() {
  return <WoodcutBench />;
}
