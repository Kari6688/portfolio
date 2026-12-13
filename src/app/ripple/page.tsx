import type { Metadata } from "next";
import RippleField from "@/components/ripple/RippleField";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A field that ripples",
  "Tap anywhere and a ring travels out through a field of dots, pushing everything it passes. Make it squares, lines, dust or ASCII, then take the code: one HTML file or one React component, no dependencies.",
);

export default function RipplePage() {
  return <RippleField />;
}
