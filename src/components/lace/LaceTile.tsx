import LaceDoily from "./LaceDoily";

/**
 * Day 18 on the wall: a finished doily, eight folds, on its velvet.
 * Drawn once; nothing moves.
 */
export default function LaceTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <LaceDoily still />
    </div>
  );
}
