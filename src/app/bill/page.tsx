import type { Metadata } from "next";
import BillStage from "@/components/bill/BillStage";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Folding bill",
  "A glass bill with a linocut etched into it. Take hold of it, fold a corner over, and let it float flat.",
);

export default function BillPage() {
  return <BillStage />;
}
