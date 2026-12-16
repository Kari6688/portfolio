import RecorderStudy from "./RecorderStudy";

/**
 * Day 22 on the wall: the recorder mid-take, hearing someone. Drawn
 * once from a made-up take; nothing listens.
 */
export default function RecorderTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <RecorderStudy still />
    </div>
  );
}
