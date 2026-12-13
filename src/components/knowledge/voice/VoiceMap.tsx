"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import KnowledgeMap, { type MapApi } from "../KnowledgeMap";
import { STORAGE_KEY } from "../store";
import type { VoiceCard } from "../types";
import { dropClip, dropClipsExcept, keepClip, stopClip } from "./clips";
import { VoiceCtx, bars } from "./context";
import VoiceReader from "./VoiceReader";
import VoiceSheet, { type Said } from "./VoiceSheet";
import styles from "./voice.module.css";

/**
 * Day 24 — the knowledge map, with a voice.
 *
 * What if a thought said out loud could become a card to build on? The
 * composer gets a microphone. Record a short thought with day 23's
 * recorder, watch the words come up, fix them, and save: the card leads
 * with the first line, and opens to the rest and to the voice itself.
 * Its words take part in the map like any other card's, so a thought
 * said in the kitchen finds the quote it was half-remembering.
 */
export default function VoiceMap({ embedded = false }: { embedded?: boolean }) {
  const api = useRef<MapApi | null>(null);
  const [recording, setRecording] = useState(false);
  const [reading, setReading] = useState<VoiceCard | null>(null);
  const micBtn = useRef<HTMLButtonElement>(null);

  /* Sound kept for cards that have since been taken off the board. */
  useEffect(() => {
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
  }, []);

  const open = useCallback((id: string) => {
    const c = api.current?.get(id);
    if (c?.kind === "voice") setReading(c);
  }, []);
  const ctx = useMemo(() => ({ open }), [open]);

  const closeSheet = useCallback(() => {
    setRecording(false);
    micBtn.current?.focus();
  }, []);
  const closeReader = useCallback(() => {
    stopClip();
    setReading(null);
  }, []);

  const save = async ({ transcript, take }: Said) => {
    const a = api.current;
    if (!a) return;
    const made = a.add({
      kind: "voice",
      transcript,
      duration: Math.round(take.duration * 10) / 10,
      levels: bars(take.levels),
    });
    setRecording(false);
    const ok = await keepClip(made.id, take.samples, take.rate);
    if (ok) a.patch(made.id, { audio: true });
  };

  return (
    <VoiceCtx.Provider value={ctx}>
      <div className={styles.frame} data-embedded={embedded || undefined}>
        <KnowledgeMap
          embedded={embedded}
          apiRef={api}
          composerActions={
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
          }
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
              void dropClip(reading.id);
              closeReader();
            }}
          />
        )}
      </div>
    </VoiceCtx.Provider>
  );
}
