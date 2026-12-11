import type { Metadata } from "next";
import CursorLab from "@/components/gravity/lab/CursorLab";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Text with its own pull",
  "A cursor lab: seven ways for a cursor to meet text. Gravity, repel, a lens, a magnet, ripples, a paragraph that parts round a toolbar, and margin notes that open as you hover.",
);

export default function GravityPage() {
  return <CursorLab />;
}
