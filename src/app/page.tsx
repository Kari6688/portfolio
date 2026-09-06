import PeelStage from "@/components/peel/PeelStage";
import HomeSurface from "@/components/home/HomeSurface";
import BrandSurface from "@/components/brand/BrandSurface";

export default function Home() {
  return (
    <PeelStage
      href="/brand"
      pillLabel="View past chapter"
      handleLabel="Peel back the corner to view brand work"
      hint="Drag the corner"
      under={<BrandSurface />}
    >
      <HomeSurface />
    </PeelStage>
  );
}
