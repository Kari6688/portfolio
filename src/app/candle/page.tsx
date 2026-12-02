import type { Metadata } from "next";
import Candle from "@/components/candle/Candle";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Candle",
  "One candle in a dark room. Make a wish and blow it out.",
);

export default function CandlePage() {
  return <Candle />;
}
