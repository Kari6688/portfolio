import type { Metadata } from "next";
import VoiceNote from "@/components/voice/VoiceNote";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A voice note you edit like text",
  "Hold to talk and your voice draws itself, then folds into a transcript. Tap a word to hear it, select words to re-say, swap or delete them.",
);

export default function VoicePage() {
  return <VoiceNote />;
}
