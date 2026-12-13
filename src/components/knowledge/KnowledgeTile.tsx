import KnowledgeMap from "./KnowledgeMap";

/**
 * Day 21 on the wall: the starting board, fitted to the tile, with the
 * two cards that start close already showing what they share. Laid out
 * once; nothing moves.
 */
export default function KnowledgeTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <KnowledgeMap still />
    </div>
  );
}
