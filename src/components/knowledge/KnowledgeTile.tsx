import KnowledgeMap, { type KnowledgeMapProps } from "./KnowledgeMap";

/**
 * A day of the knowledge map on the wall: the starting board, fitted to
 * the tile on the cards that show that day best. Laid out once; nothing
 * moves.
 */
export default function KnowledgeTile({ kinds, focus }: Pick<KnowledgeMapProps, "kinds" | "focus">) {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <KnowledgeMap still kinds={kinds} focus={focus} />
    </div>
  );
}
