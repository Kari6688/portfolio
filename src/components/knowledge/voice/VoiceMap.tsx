"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ComposerApi, KnowledgeMapProps } from "../KnowledgeMap";
import PhotoMap from "../photo/PhotoMap";
import { STORAGE_KEY } from "../store";
import type { Card, VoiceCard } from "../types";
import { dropClipsExcept, keepClip, stopClip } from "./clips";
import { bars } from "./context";
import VoiceReader from "./VoiceReader";
import VoiceSheet, { type Said } from "./VoiceSheet";
import styles from "./voice.module.css";

/**
 * Day 24 — the knowledge map, with a voice.
 *
 * What if a thought said out loud could become a card to build on? The
 * composer gets a microphone beside day 22's camera. Record a short
 * thought with day 23's recorder, watch the words come up, fix them,
 * and save: the card leads with the first line, and opens to the rest
 * and to the voice itself. Its words take part in the map like any
 * other card's, so a thought said in the kitchen finds the quote it was
 * half-remembering.
 */
export default function VoiceMap(props: Omit<KnowledgeMapProps, "composerActions" | "onOpenCard" | "onFiles">) {
  const api = useRef<ComposerApi | null>(null);
  const [recording, setRecording] = useState(false);
  const [reading, setReading] = useState<VoiceCard | null>(null);
  const micBtn = useRef<HTMLButtonElement>(null);

  /* Sound kept for cards that have since been taken off the board. */
  useEffect(() => {
    if (props.still) return;
    const t = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const cards = (JSON.parse(raw) as { cards?: { id: string; kind: string }[] }).cards ?? [];
        void dropClipsExcept(new Set(cards.filter((c) => c.kind === "voice").map((c) => c.id)));
      } catch {
        /* leave it */
      }
    }, 1500);
    return () => window.clearTimeout(t);
  }, [props.still]);

  const closeSheet = useCallback(() => {
    setRecording(false);
    micBtn.current?.focus({ preventScroll: true });
  }, []);
  const closeReader = useCallback(() => {
    stopClip();
    setReading(null);
  }, []);

  const save = async ({ transcript, take }: Said) => {
    const a = api.current;
    if (!a) return;
    // The first line, the player and the link under it.
    const h = 44 + Math.min(3, Math.ceil(Math.max(1, transcript.length) / 26)) * 25 + 40 + 26;
    const made = a.add(
      { kind: "voice", transcript, duration: Math.round(take.duration * 10) / 10, levels: bars(take.levels) },
      h,
    );
    setRecording(false);
    if (await keepClip(made.id, take.samples, take.rate)) a.patch(made.id, { audio: true });
  };

  return (
    <div className={styles.frame} data-embedded={props.embedded || props.still || undefined}>
      <PhotoMap
        {...props}
        onOpenCard={(c: Card) => c.kind === "voice" && setReading(c)}
        moreActions={(a) => {
          api.current = a;
          return (
            <button
              ref={micBtn}
              type="button"
              className={styles.mic}
              onClick={() => setRecording(true)}
              aria-label="Record a voice note"
              title="Record a voice note"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
              </svg>
            </button>
          );
        }}
      />
      {recording && <VoiceSheet onClose={closeSheet} onSave={(s) => void save(s)} />}
      {reading && (
        <VoiceReader
          key={reading.id}
          card={reading}
          onClose={closeReader}
          onChange={(t) => api.current?.patch(reading.id, { transcript: t })}
          onRemove={() => {
            api.current?.remove(reading.id);
            closeReader();
          }}
        />
      )}
    </div>
  );
}
