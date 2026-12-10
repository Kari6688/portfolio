import WoodcutBench from "./WoodcutBench";

/**
 * Day 14 on the wall: the block cut and inked, the print half peeled
 * back off it. Drawn once; nothing moves.
 */
export default function WoodcutTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <WoodcutBench still />
    </div>
  );
}
