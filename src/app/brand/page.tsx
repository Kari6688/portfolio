import type { Metadata } from "next";
import PeelStage from "@/components/peel/PeelStage";
import HomeSurface from "@/components/home/HomeSurface";
import BrandSurface from "@/components/brand/BrandSurface";

export const metadata: Metadata = { title: "Brand" };

export default function BrandPage() {
  return (
    <PeelStage
      href="/"
      pillLabel="Back to the present"
      handleLabel="Peel back the corner to return to the homepage"
      hint="Drag the corner"
      settleOnMount
      under={<HomeSurface />}
    >
      <BrandSurface />
    </PeelStage>
  );
}
