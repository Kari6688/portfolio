import type { Metadata } from "next";
import CursorLab from "@/components/gravity/lab/CursorLab";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Text with its own pull",
  "A cursor lab: eleven ways for a cursor to meet text. Gravity, a lens, a magnet, ripples, a selection that snaps to words, notes between the lines, a paragraph that parts round a toolbar, margin notes, a letter to carve and print, and a reading trail.",
);

export default function GravityPage() {
  return <CursorLab />;
}
