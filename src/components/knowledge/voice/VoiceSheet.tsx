"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Recorder from "@/components/recorder/Recorder";
import { useRecorder, type Phase, type Take } from "@/components/recorder/useRecorder";
import { PHRASE } from "@/components/voice/synth";
import { canTranscribe, hear, tidy, type Hearing } from "./transcribe";
import styles from "./voice.module.css";

/**
 * Saying a thought onto the map.
 *
 * Day 23's recorder, with the words it hears written under it as they
 * come. Stop, and the words become something you can fix: the
 * recogniser mishears names and drops the odd word, and a card is only
 * as good as the line it leads with. Then it goes on the map, the words
 * as the card and the voice kept behind it.
 */

export type Said = { transcript: string; take: Take };

const glue = (...p: string[]) => p.map((s) => s.trim()).filter(Boolean).join(" ");

export default function VoiceSheet({ onClose, onSave }: { onClose: () => void; onSave: (s: Said) => void }) {
  const rec = useRecorder();
  const { phase, take, live } = rec;

  /* What earlier stretches of this take said (before a pause), what the
     recogniser is sure of now, and what it is still guessing. */
  const [kept, setKept] = useState("");
  const [sure, setSure] = useState("");
  const [guess, setGuess] = useState("");
  const [text, setText] = useState("");
  const [settling, setSettling] = useState(false);
  const [deaf, setDeaf] = useState(false);
  const hearing = useRef<Hearing | null>(null);
  const prev = useRef<Phase>("idle");
  const sheet = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const keptRef = useRef("");
  keptRef.current = kept;

  /* Follow the recorder: listen while it records, gather up the words
     when it pauses or stops, and forget them when the take is thrown
     away or started again. */
  useEffect(() => {
    const was = prev.current;
    prev.current = phase;
    const source = live.current.source;

    const stopHearing = async () => {
      const h = hearing.current;
      hearing.current = null;
      if (!h) return keptRef.current;
      const said = await h.finish();
      const all = glue(keptRef.current, said);
      setKept(all);
      setSure("");
      setGuess("");
      return all;
    };

    if (phase === "recording") {
      if (was !== "paused") {
        setKept("");
        setSure("");
        setGuess("");
        setText("");
      }
      if (source === "mic") {
        hearing.current?.abort();
        hearing.current = hear(
          (s, g) => {
            setSure(s);
            setGuess(g);
          },
          () => setDeaf(true),
        );
        if (!hearing.current) setDeaf(true);
      }
    } else if (phase === "paused") {
      void stopHearing();
    } else if (phase === "review" && was !== "review") {
      if (source === "sample") {
        setText(PHRASE.join(" "));
        return;
      }
      setSettling(true);
      void stopHearing().then((all) => {
        setText(tidy(all));
        setSettling(false);
      });
    } else if (phase === "idle") {
      hearing.current?.abort();
      hearing.current = null;
      setKept("");
      setSure("");
      setGuess("");
      setText("");
    }
  }, [phase, live]);

  useEffect(() => () => hearing.current?.abort(), []);

  /* The sample voice says a known sentence: its words come up in step
     with it, as the recogniser's would. */
  const [sampleWords, setSampleWords] = useState(0);
  useEffect(() => {
    if (phase !== "recording" || live.current.source !== "sample") return;
    const id = window.setInterval(() => {
      // The sample is about 0.42s a word, after a 0.6s breath.
      setSampleWords(Math.max(0, Math.min(PHRASE.length, Math.floor((live.current.elapsed - 0.5) / 0.42))));
    }, 120);
    return () => window.clearInterval(id);
  }, [phase, live]);

  const sample = live.current.source === "sample";
  const heard = sample ? PHRASE.slice(0, sampleWords).join(" ") : glue(kept, sure);
  const guessing = sample ? "" : guess;

  /* Opened: the sheet takes focus, Escape closes it. */
  useEffect(() => {
    sheet.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text, phase]);

  const save = () => {
    if (!take) return;
    onSave({ transcript: tidy(text), take });
  };

  const listening = phase === "recording" || phase === "paused";
  const typed = !sample && (deaf || !canTranscribe());

  return (
    <div className={styles.scrim} data-composer onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={sheet}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-sheet-title"
        tabIndex={-1}
      >
        <header className={styles.sheetHead}>
          <h2 id="voice-sheet-title" className={styles.sheetTitle}>
            Say a thought
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 5l10 10M15 5L5 15" />
            </svg>
          </button>
        </header>

        <div className={styles.recorder}>
          <Recorder face="tape" rec={rec} />
        </div>

        <div className={styles.words} data-phase={phase}>
          {phase === "idle" || phase === "asking" ? (
            <p className={styles.lead}>
              Record something short, an idea, a note to yourself. The words come up as you speak, and you can fix them
              before it goes on the map.
            </p>
          ) : listening ? (
            <p className={styles.heard} aria-live="polite">
              {heard || guessing ? (
                <>
                  {heard}
                  {guessing && <span className={styles.guess}> {guessing}</span>}
                </>
              ) : (
                <span className={styles.waiting}>
                  {typed ? "This browser can't write down speech. You can type it when you stop." : "Listening for words…"}
                </span>
              )}
            </p>
          ) : (
            <label className={styles.edit}>
              <span className={`${styles.editLabel} bit`}>{settling ? "Writing it down…" : "What you said"}</span>
              <textarea
                ref={box}
                className={styles.text}
                value={text}
                rows={2}
                disabled={settling}
                placeholder={typed ? "Type what you said" : "No words came through. Type them, or save it as it is."}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
          )}
        </div>

        <footer className={styles.sheetFoot}>
          <span className={styles.footNote}>{phase === "review" ? "Kept in this browser" : ""}</span>
          <button type="button" className={styles.saveBtn} disabled={phase !== "review" || !take || settling} onClick={save}>
            Save to map
          </button>
        </footer>
      </div>
    </div>
  );
}
