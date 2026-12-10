import GravityText from "./GravityText";

/**
 * Day 13 on the wall: the sheet with the cursor caught on "weight." and
 * the letters round it leaning in. Laid out once; nothing moves.
 */
export default function GravityTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <GravityText still />
    </div>
  );
}
