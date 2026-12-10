import type { Metadata } from "next";
import ShapePrompt from "@/components/shape/ShapePrompt";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A prompt you shape by hand",
  "Prompting as a gesture: stretch a paragraph to say more, pinch it to say less, drag ideas to change what comes first, and steer the voice while it writes.",
);

export default function ShapePage() {
  return <ShapePrompt />;
}
