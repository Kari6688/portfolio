import type { Metadata } from "next";
import HapticPad from "@/components/haptics/HapticPad";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "An interface you can feel",
  "Twelve vibration patterns for actions, states and feelings. Learn them by touch, then shut your eyes and guess which one your phone just said.",
);

export default function HapticsPage() {
  return <HapticPad />;
}
