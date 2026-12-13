import type { Metadata } from "next";
import LaceDoily from "@/components/lace/LaceDoily";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Lace you draw",
  "A round pricking of pinholes and a finger instead of bobbins: draw and the lace is worked behind you, twisted pairs pin to pin, repeated round the doily. Close a loop to fill it with cloth stitch; reach the edge and it finishes in scallops.",
);

export default function LacePage() {
  return <LaceDoily />;
}
