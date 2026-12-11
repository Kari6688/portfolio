import VoiceNote from "./VoiceNote";

/**
 * Day 16 on the wall: the note as a transcript, with "corner café"
 * selected. Laid out once; nothing plays.
 */
export default function VoiceTile() {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <VoiceNote still />
    </div>
  );
}
