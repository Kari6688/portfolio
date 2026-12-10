import type { Metadata } from "next";
import FrostWindow from "@/components/frost/FrostWindow";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A frosted window",
  "A window over New York in a snowfall, fogged over. Wipe it with a finger or a pressed mouse to see the city and the snow outside; leave it, and the fog creeps back in from the edges.",
);

export default function FrostPage() {
  return <FrostWindow />;
}
