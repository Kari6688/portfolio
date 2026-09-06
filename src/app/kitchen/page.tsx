import type { Metadata } from "next";
import SimplePage from "@/components/shell/SimplePage";

export const metadata: Metadata = { title: "Kitchen" };

export default function KitchenPage() {
  return (
    <SimplePage
      active="kitchen"
      title="Kitchen."
      body="Experiments, offcuts, and things still in progress. Opening soon."
    />
  );
}
