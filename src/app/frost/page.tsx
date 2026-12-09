import type { Metadata } from "next";
import FrostWindow from "@/components/frost/FrostWindow";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A frosted window",
  "A window frosted over on a winter evening. Wipe it with a finger or a pressed mouse to see the valley outside; leave it, and the frost creeps back in from the frame.",
);

export default function FrostPage() {
  return <FrostWindow />;
}
