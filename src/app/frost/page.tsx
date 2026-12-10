import type { Metadata } from "next";
import FrostWindow from "@/components/frost/FrostWindow";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A frosted window",
  "A window over a New York street, fogged on a snowy night. Wipe it with a finger or a pressed mouse to see the city outside; leave it, and the fog creeps back in from the edges.",
);

export default function FrostPage() {
  return <FrostWindow />;
}
