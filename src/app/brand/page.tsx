import type { Metadata } from "next";
import PeelStage from "@/components/peel/PeelStage";
import HomeSurface from "@/components/home/HomeSurface";
import BrandSurface from "@/components/brand/BrandSurface";

export const metadata: Metadata = { title: "Brand" };

export default function BrandPage() {
  return (
    <PeelStage
      href="/"
      pillLabel="Back to product"
      handleLabel="Peel back the corner to return to the product work"


      under={<HomeSurface />}
    >
      <BrandSurface />
    </PeelStage>
  );
}
