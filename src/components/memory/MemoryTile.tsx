import MemoryCard from "./MemoryCard";

/**
 * Day 17 on the wall: somebody else's card, three years in. Yellowed,
 * folded in half once, corners turned, grey where a thumb held it.
 * Drawn once; nothing moves.
 */
export default function MemoryTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <MemoryCard still />
    </div>
  );
}
