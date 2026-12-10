import KoiPond from "./KoiPond";

/**
 * Day 10 on the wall: the pond stopped at one moment, the fish where
 * they were and one ring spreading. Drawn once; nothing moves.
 */
export default function KoiTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <KoiPond still />
    </div>
  );
}
