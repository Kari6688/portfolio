import type { Metadata } from "next";
import ReceiptTable from "@/components/receipt/ReceiptTable";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Split the receipt",
  "Splitting a bill like moving dishes around a table: put each plate in front of whoever ordered it, the fries in the middle, and copy the split for the group chat.",
);

export default function ReceiptPage() {
  return <ReceiptTable />;
}
