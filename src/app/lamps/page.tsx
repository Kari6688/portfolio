import type { Metadata } from "next";
import LampRoom from "@/components/lamps/LampRoom";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Lamps",
  "A dark room and a lamp. Turn it on and see what was there all along.",
);

export default function LampsPage() {
  return <LampRoom />;
}
