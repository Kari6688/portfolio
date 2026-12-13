import type { Metadata } from "next";
import ChristmasStage from "@/components/postage/ChristmasStage";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Christmas stamps",
  "A robin, a fir, a reindeer or a cottage in the snow, in the ink you like and with your own words along the bottom. Printed, a little off square, and postmarked if you want it to be.",
);

export default function ChristmasStampsPage() {
  return <ChristmasStage />;
}
