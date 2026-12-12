import type { Metadata } from "next";
import Cracker from "@/components/cracker/Cracker";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A cracker you pull",
  "Take an end, or both, and pull. It holds, strains and trembles, then snaps, and a paper crown and a bad joke fall out.",
);

export default function CrackerPage() {
  return <Cracker />;
}
