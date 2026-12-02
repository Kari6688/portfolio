import type { Metadata } from "next";
import StampDesk from "@/components/stamps/StampDesk";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Eki stamps",
  "Four Japanese station stamps, an ink pad and a stamp book. Dip, press, and watch the ink run out.",
);

export default function StampsPage() {
  return <StampDesk />;
}
