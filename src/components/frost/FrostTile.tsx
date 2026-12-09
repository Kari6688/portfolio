import FrostWindow from "./FrostWindow";

/**
 * Day 9 on the wall: the window with one wipe already across it, the
 * cabin's lights showing through. Drawn once; nothing moves.
 */
export default function FrostTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <FrostWindow still />
    </div>
  );
}
