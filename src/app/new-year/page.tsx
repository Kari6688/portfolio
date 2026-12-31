import type { Metadata } from "next";
import NewYearDesk from "@/components/postcard/NewYearDesk";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A New Year postcard",
  "Pick a midnight and press a stamp on it, then turn it over, write your wishes and cross-stitch a firework. Send it, and it goes into an envelope sealed with the year.",
);

export default function NewYearPage() {
  return <NewYearDesk />;
}
