"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import { Lock, Mic, Square, Trash2, X } from "lucide-react";
import { useRecorder, type Take } from "@/components/recorder/useRecorder";
import { PHRASE } from "@/components/voice/synth";
import { uid } from "../store";
import Bars, { fit } from "./Bars";
import ClipPlayer from "./ClipPlayer";
import { dropClip, keepClip } from "./clips";
import { clock } from "./context";
import { canTranscribe, hear, tidy, type Hearing } from "./transcribe";
import styles from "./voice.module.css";

/**
 * Saying a thought onto the map, from the composer.
 *
 * The microphone is a button you hold. Hold it and the composer becomes
 * a dark pill with the voice running through it as it comes in. Let go
 * to keep it; slide left first to throw it away; slide right to lock it
 * on and talk hands-free, then tap to finish. A quick tap locks it too,
 * for a mouse. On the keyboard: hold Space or Enter, Right Arrow locks,
 * Escape throws it away.
 *
 * What you said comes up above the composer as you let go: the bars
 * leave the pill and fall into a small note, with the words written
 * under them for you to fix before it goes on the map.
 */

export type Said = { transcript: string; take: Take };

type Mode = "idle" | "held" | "locked" | "review";

/** Pointer travel, in screen pixels, that throws away or locks. */
const SLIDE = 70;
/** A press shorter than this, that did not slide, is a tap: it locks. */
const TAP_MS = 280;
/** Shorter than this is nothing worth keeping. */
const MIN_SECONDS = 0.4;
const FLIGHT_BARS = 9;
const SPRING = { type: "spring", stiffness: 500, damping: 40 } as const;

const glue = (...p: string[]) => p.map((s) => s.trim()).filter(Boolean).join(" ");

export default function RecordPill({ onSave }: { onSave: (s: Said) => void }) {
  const rec = useRecorder();
  const { phase, take, denied, live } = rec;
  const reduced = useReducedMotion();

  const [mode, setMode] = useState<Mode>("idle");
  const modeRef = useRef<Mode>("idle");
  const setModeBoth = useCallback((m: Mode) => {
    modeRef.current = m;
    setMode(m);
  }, []);

  /* How far the hold has slid: left toward the bin is positive, right
     toward the lock negative, each 1 once it would take effect. */
  const [pull, setPull] = useState(0);
  const armed = pull >= 1;
  const press = useRef({ x: 0, at: 0, moved: false });

  const mic = useRef<HTMLButtonElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const flightFrom = useRef<DOMRect | null>(null);

  /* ---- what it hears ------------------------------------------------- */

  const [tail, setTail] = useState<number[]>([]);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (phase !== "recording" && phase !== "paused") return;
    const t = window.setInterval(() => {
      const L = live.current;
      if (L.phase === "recording") setTail((a) => [...a.slice(-80), L.level]);
      setElapsed(L.elapsed);
    }, 70);
    return () => window.clearInterval(t);
  }, [phase, live]);

  /* ---- the words ------------------------------------------------------ */

  const [sure, setSure] = useState("");
  const [guess, setGuess] = useState("");
  const [text, setText] = useState("");
  const [settling, setSettling] = useState(false);
  const [deaf, setDeaf] = useState(false);
  const hearing = useRef<Hearing | null>(null);
  const source = useRef<"mic" | "sample">("mic");
  const [src, setSrc] = useState<"mic" | "sample">("mic");

  /* The words to show while recording, for the sample voice: they come up
     in step with it, as the recogniser's would. */
  const sampleWords = src === "sample" ? PHRASE.slice(0, Math.max(0, Math.floor((elapsed - 0.5) / 0.42))).join(" ") : "";

  /* ---- the take, kept -------------------------------------------------- */

  const [kept, setKept] = useState<{ key: string; stored: boolean } | null>(null);

  const forget = useCallback(() => {
    setKept((k) => {
      if (k) void dropClip(k.key);
      return null;
    });
  }, []);

  /* Follow the recorder: start listening when it starts, and when it stops,
     keep the sound, gather up the words and open the note. */
  const prevPhase = useRef(phase);
  const reset = rec.reset;
  useEffect(() => {
    const was = prevPhase.current;
    prevPhase.current = phase;
    if (phase === "recording" && was !== "paused") {
      setTail([]);
      setElapsed(0);
      setSure("");
      setGuess("");
      setText("");
      setDeaf(false);
      hearing.current?.abort();
      hearing.current = null;
      if (source.current === "mic") {
        hearing.current = hear(
          (s, g) => {
            setSure(s);
            setGuess(g);
          },
          () => setDeaf(true),
        );
        if (!hearing.current) setDeaf(true);
      }
    }
    if (phase === "review" && was !== "review" && take) {
      if (take.duration < MIN_SECONDS) {
        hearing.current?.abort();
        hearing.current = null;
        reset();
        setModeBoth("idle");
        return;
      }
      setModeBoth("review");
      const key = `pending-${uid()}`;
      setKept({ key, stored: false });
      void keepClip(key, take.samples, take.rate).then((ok) =>
        setKept((k) => (k && k.key === key ? { key, stored: ok } : k)),
      );
      if (source.current === "sample") {
        setText(PHRASE.join(" "));
        return;
      }
      const h = hearing.current;
      hearing.current = null;
      if (!h) return;
      setSettling(true);
      void h.finish().then((said) => {
        setText(tidy(said));
        setSettling(false);
      });
    }
    if (phase === "idle" && was !== "idle") {
      hearing.current?.abort();
      hearing.current = null;
    }
  }, [phase, take, reset, setModeBoth]);

  useEffect(() => () => hearing.current?.abort(), []);

  /* ---- the gesture ------------------------------------------------------ */

  const begin = (from: "mic" | "sample") => {
    // A new recording replaces a note that was never saved.
    clearNote();
    source.current = from;
    setSrc(from);
    setPull(0);
    void rec.start(from);
  };

  /** Ends a recording: kept, or thrown away. */
  const finish = useCallback(
    (keep: boolean) => {
      setPull(0);
      flightFrom.current = pill.current?.getBoundingClientRect() ?? null;
      const p = live.current.phase;
      if (keep && (p === "recording" || p === "paused")) {
        rec.stop();
        // The phase effect opens the note; until then the pill stays put.
        return;
      }
      rec.reset();
      setModeBoth("idle");
    },
    [live, rec, setModeBoth],
  );

  const lock = () => {
    setPull(0);
    setModeBoth("locked");
  };

  function clearNote() {
    forget();
    setText("");
    setSettling(false);
  }

  function discardNote() {
    clearNote();
    rec.reset();
    setModeBoth("idle");
  }

  const save = () => {
    if (!take) return;
    onSave({ transcript: tidy(text), take });
    forget();
    setText("");
    rec.reset();
    setModeBoth("idle");
    mic.current?.focus({ preventScroll: true });
  };

  // Denied: nothing is recording, so the pill goes and the note says why.
  useEffect(() => {
    if (denied && (mode === "held" || mode === "locked") && phase !== "recording") setModeBoth("idle");
  }, [denied, mode, phase, setModeBoth]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const m = modeRef.current;
    const go = e.key === " " || e.key === "Enter";
    if (go && !e.repeat && (m === "idle" || m === "review")) {
      e.preventDefault();
      press.current = { x: 0, at: performance.now(), moved: false };
      setModeBoth("held");
      begin("mic");
    } else if (go && m === "locked") {
      e.preventDefault();
      finish(true);
    } else if (e.key === "ArrowRight" && m === "held") {
      lock();
    } else if (e.key === "Escape" && (m === "held" || m === "locked")) {
      finish(false);
    }
  };

  const onKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && modeRef.current === "held") {
      e.preventDefault();
      if (performance.now() - press.current.at < TAP_MS || live.current.phase === "asking") lock();
      else finish(true);
    }
  };

  const recording = mode === "held" || mode === "locked";
  /* Where the slide is heading, shown at the right end of the pill. */
  const shown = mode === "locked" ? 1 : Math.min(1, Math.abs(pull));

  /* The pill grows out of the microphone: its clip starts as the button's
     box and opens to the whole composer. */
  useLayoutEffect(() => {
    const el = pill.current;
    const b = mic.current;
    if (!recording || !el || !b || el.dataset.grown) return;
    el.dataset.grown = "1";
    if (reduced) return;
    const parent = el.getBoundingClientRect();
    const btn = b.getBoundingClientRect();
    const t = btn.top - parent.top;
    const l = btn.left - parent.left;
    const r = parent.right - btn.right;
    const bt = parent.bottom - btn.bottom;
    void animate(
      el,
      { clipPath: [`inset(${t}px ${r}px ${bt}px ${l}px round 13px)`, "inset(0px 0px 0px 0px round 14px)"] },
      { duration: 0.32, ease: [0.3, 1.2, 0.5, 1] },
    );
  }, [recording, reduced]);

  const hint =
    mode === "locked"
      ? "Tap to finish"
      : phase === "asking"
        ? "Allow the microphone"
        : armed
          ? "Let go to throw it away"
          : "‹ Slide to cancel · Slide to lock ›";

  return (
    <>
      <button
        ref={mic}
        type="button"
        className={styles.mic}
        data-on={recording || undefined}
        aria-label={
          mode === "locked"
            ? "Recording, locked. Press to finish, Escape to throw it away."
            : mode === "held"
              ? "Recording. Let go to keep it, Escape to throw it away."
              : "Hold to record a voice note"
        }
        title="Hold to record, or tap"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button > 0) return;
          if (modeRef.current === "locked") return finish(true);
          if (modeRef.current === "held") return;
          e.currentTarget.setPointerCapture(e.pointerId);
          press.current = { x: e.clientX, at: performance.now(), moved: false };
          setModeBoth("held");
          begin("mic");
        }}
        onPointerMove={(e) => {
          if (modeRef.current !== "held") return;
          const slid = (press.current.x - e.clientX) / SLIDE;
          if (Math.abs(slid) > 0.15) press.current.moved = true;
          if (slid <= -1) return lock();
          setPull(Math.max(-1, Math.min(1, slid)));
        }}
        onPointerUp={() => {
          if (modeRef.current !== "held") return;
          const quick = performance.now() - press.current.at < TAP_MS && !press.current.moved;
          // Let go while the browser is still asking for the microphone:
          // it records hands-free once it is allowed.
          if (quick || live.current.phase === "asking") return lock();
          finish(!armed);
        }}
        onPointerCancel={() => modeRef.current === "held" && finish(true)}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
      >
        <Mic size={19} strokeWidth={1.8} aria-hidden />
      </button>

      {recording && (
        <>
          <motion.p
            key={hint}
            className={`${styles.pillHint} bit`}
            initial={{ opacity: 0, y: 4, filter: "blur(3px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.2 }}
            aria-hidden
          >
            {hint}
          </motion.p>
          <div
            ref={pill}
            className={styles.pill}
            data-armed={armed || undefined}
            data-locked={mode === "locked" || undefined}
            onPointerDown={(e) => {
              if (modeRef.current !== "locked") return;
              e.stopPropagation();
              finish(true);
            }}
          >
            {mode === "locked" && (
              <button
                type="button"
                className={styles.pillBin}
                aria-label="Throw it away"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  finish(false);
                }}
              >
                <X size={15} strokeWidth={2.4} aria-hidden />
              </button>
            )}
            <span className={styles.pillDot} aria-hidden />
            <span className={`${styles.pillTime} bit`}>{clock(elapsed)}</span>
            <Bars levels={tail} show="tail" className={styles.pillBars} />
            <motion.span
              className={styles.pillEnd}
              aria-hidden
              initial={false}
              animate={{ opacity: shown, x: (1 - shown) * 10, scale: armed || mode === "locked" ? 1.12 : 0.85 + shown * 0.15 }}
              transition={SPRING}
            >
              {mode === "locked" ? (
                <Square size={14} fill="currentColor" />
              ) : pull < 0 ? (
                <Lock size={16} />
              ) : (
                <Trash2 size={17} />
              )}
            </motion.span>
            <span className={styles.sr} aria-live="polite">
              {src === "sample" ? sampleWords : glue(sure, guess)}
            </span>
          </div>
        </>
      )}

      {mode === "review" && take && (
        <Note
          take={take}
          clipKey={kept?.key}
          stored={!!kept?.stored}
          from={flightFrom.current}
          text={text}
          settling={settling}
          typed={src === "mic" && (deaf || !canTranscribe())}
          onText={setText}
          onDiscard={discardNote}
          onSave={save}
        />
      )}

      {mode === "idle" && denied && (
        <div className={styles.note} role="group" aria-label="Microphone">
          <p className={styles.noteText}>The microphone is off for this page.</p>
          <button type="button" className={styles.noteLink} onClick={() => {
            setModeBoth("locked");
            begin("sample");
          }}>
            Use a sample voice
          </button>
        </div>
      )}
    </>
  );
}

/* ---- the note: what was said, before it goes on the map ---------------- */

function Note({
  take,
  clipKey,
  stored,
  from,
  text,
  settling,
  typed,
  onText,
  onDiscard,
  onSave,
}: {
  take: Take;
  clipKey?: string;
  stored: boolean;
  from: DOMRect | null;
  text: string;
  settling: boolean;
  typed: boolean;
  onText: (t: string) => void;
  onDiscard: () => void;
  onSave: () => void;
}) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const [flight, setFlight] = useState<{ x: number; y: number } | null>(null);
  const flying = fit(take.levels, FLIGHT_BARS);

  /* The bars leave the pill one after another, swing out and fall into
     the note's waveform, which forms as the first of them reach it. */
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const parts = el.querySelectorAll("[data-pop]");
    if (!from || reduced) {
      void animate(parts, { opacity: [0, 1] }, { duration: 0.2 });
      return;
    }
    const target = el.querySelector("[data-land]")?.getBoundingClientRect() ?? el.getBoundingClientRect();
    setFlight({
      x: from.left + from.width / 2 - (target.left + 24),
      y: from.top + from.height / 2 - (target.top + target.height / 2),
    });
    void animate(parts, { opacity: [0, 1], scale: [0.94, 1] }, { delay: 0.3, type: "spring", stiffness: 420, damping: 26 });
    // Once, when the note opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text, settling]);

  useEffect(() => {
    if (!settling) box.current?.focus({ preventScroll: true });
  }, [settling]);

  return (
    <div ref={root} className={styles.note} data-review role="group" aria-label="New voice note">
      <div className={styles.noteLand} data-land>
        {flight && (
          <span className={styles.flight} aria-hidden>
            {flying.map((v, i) => {
              const h = 6 + v * 18;
              const timing = { duration: 0.46, delay: i * 0.042 };
              return (
                <motion.span
                  key={i}
                  style={{ height: h, top: -h / 2 }}
                  animate={{
                    x: [flight.x + (i - (FLIGHT_BARS - 1) / 2) * 6, flight.x / 2 - 30, i * 8],
                    y: [flight.y, flight.y * 0.25 - 26, 0],
                    rotate: [0, -38, 0],
                    scaleY: [1, 1, 0.4],
                    opacity: [1, 1, 0],
                  }}
                  transition={{
                    x: { ...timing, times: [0, 0.5, 1], ease: "easeInOut" },
                    y: { ...timing, times: [0, 0.4, 1], ease: "easeIn" },
                    rotate: { ...timing, ease: "easeInOut" },
                    scaleY: { ...timing, times: [0, 0.6, 1] },
                    opacity: { ...timing, times: [0, 0.85, 1] },
                  }}
                  onAnimationComplete={i === FLIGHT_BARS - 1 ? () => setFlight(null) : undefined}
                />
              );
            })}
          </span>
        )}
        <div data-pop style={{ opacity: 0 }}>
          {clipKey && stored ? (
            <ClipPlayer id={clipKey} levels={take.levels} duration={take.duration} audio />
          ) : (
            <div className={styles.player}>
              <span className={styles.play} data-wait aria-hidden>
                <i />
              </span>
              <Bars levels={take.levels} show="whole" className={styles.playerBars} />
              <span className={`${styles.time} bit`}>{clock(take.duration)}</span>
            </div>
          )}
        </div>
      </div>
      <textarea
        ref={box}
        data-pop
        style={{ opacity: 0 }}
        className={styles.noteBox}
        value={text}
        rows={1}
        disabled={settling}
        placeholder={
          settling ? "Writing it down…" : typed ? "Type what you said" : "No words came through. Type them, or save it as is."
        }
        aria-label="What you said"
        onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSave();
          }
          if (e.key === "Escape") onDiscard();
        }}
      />
      <div className={styles.noteFoot} data-pop style={{ opacity: 0 }}>
        <button type="button" className={styles.noteLink} onClick={onDiscard}>
          Throw away
        </button>
        <button type="button" className={styles.noteSave} disabled={settling} onClick={onSave}>
          Save to map
        </button>
      </div>
    </div>
  );
}
