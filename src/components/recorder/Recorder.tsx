"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import Scope from "./Scope";
import type { Face } from "./faces";
import { useRecorder, type Recorder as Rec, type Take } from "./useRecorder";
import styles from "./recorder.module.css";

/**
 * The recorder, with a face on it.
 *
 * Reusable: give it a face and, if the take should go somewhere, an
 * `onKeep`. Day 23 saves voice notes to the canvas with it. Pass `rec`
 * to share one recorder between several faces, as the day 22 study does.
 *
 * Three things are always on it, whatever the face: a status line that
 * says in words what the face says in shape, the time, and the buttons.
 * The status line is the one that does not need to be looked at hard.
 */

export const clock = (s: number, tenths = true) => {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  const sec = Math.floor(r);
  return `${m}:${String(sec).padStart(2, "0")}${tenths ? `.${Math.floor((r - sec) * 10)}` : ""}`;
};

const QUIET_MS = 4000;

export default function Recorder({
  face,
  rec: shared,
  onKeep,
  keepLabel = "Keep",
  still,
}: {
  face: Face;
  rec?: Rec;
  onKeep?: (t: Take) => void;
  keepLabel?: string;
  still?: boolean;
}) {
  const own = useRecorder();
  const rec = shared ?? own;
  const { phase, denied, take, playing, live } = rec;
  const root = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const lastSource = useRef<"mic" | "sample">("mic");

  /* The words and the time change many times a second: written straight
     into the page rather than through React. */
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const loop = () => {
      const L = live.current;
      const now = performance.now();
      let say = "Ready";
      let mood = "idle";
      if (L.phase === "asking") say = "Asking for the microphone…";
      else if (L.phase === "recording") {
        if (L.voiced || now - L.lastVoice < 250) {
          say = "Hearing you";
          mood = "hearing";
        } else if (L.source === "mic" && now - Math.max(L.lastVoice, L.startedAt) > QUIET_MS) {
          say = "Nothing coming through. Is the mic muted?";
          mood = "quiet";
        } else {
          say = "Listening";
          mood = "listening";
        }
      } else if (L.phase === "paused") {
        say = "Paused";
        mood = "paused";
      } else if (L.phase === "review") {
        say = L.playing ? "Playing back" : "Ready to review";
        mood = "review";
      } else if (denied) {
        say = "The microphone is off for this page";
        mood = "quiet";
      }
      if (status.current && status.current.textContent !== say) status.current.textContent = say;
      if (root.current && root.current.dataset.mood !== mood) root.current.dataset.mood = mood;
      const t =
        L.phase === "review"
          ? `${clock(L.playhead, false)} / ${clock(L.duration, false)}`
          : clock(L.elapsed);
      if (time.current && time.current.textContent !== t) time.current.textContent = t;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [denied, live, still]);

  const startWith = (s: "mic" | "sample") => {
    lastSource.current = s;
    void rec.start(s);
  };

  /* In review, the face is a scrubber: along it for the tape and the
     line, round it for the ring. */
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    if (phase !== "review" || face === "dot") return;
    const r = e.currentTarget.getBoundingClientRect();
    let at: number;
    if (face === "ring") {
      const a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      at = (((a + Math.PI / 2) / (Math.PI * 2)) % 1 + 1) % 1;
    } else at = (e.clientX - r.left) / r.width;
    rec.seek(Math.max(0, Math.min(1, at)) * live.current.duration);
  };

  /* The ring is a button: press it to record, to stop, to start again. */
  const ringPress = () => {
    if (face !== "ring") return;
    if (phase === "idle") startWith(denied ? "sample" : "mic");
    else if (phase === "recording") rec.pause();
    else if (phase === "paused") rec.resume();
  };

  const st = still ? "recording" : phase;
  /* On the ring the face is the record button, so the row under it only
     holds what the ring cannot: throw away, and finish. */
  const ringy = face === "ring";

  return (
    <div ref={root} className={styles.recorder} data-phase={st} data-face={face} data-mood={still ? "hearing" : "idle"}>
      <div className={styles.head}>
        <span className={styles.status}>
          <i className={styles.light} aria-hidden="true" />
          <span ref={status}>{still ? "Hearing you" : "Ready"}</span>
        </span>
        <span ref={time} className={styles.time}>
          {still ? "0:07.4" : "0:00.0"}
        </span>
      </div>
      <span className={styles.sr} aria-live="polite">
        {phase === "recording"
          ? "Recording"
          : phase === "paused"
            ? "Paused"
            : phase === "review"
              ? "Recorded. Ready to review."
              : ""}
      </span>

      <div
        className={styles.stage}
        onPointerDown={(e) => {
          if (phase === "review") {
            e.currentTarget.setPointerCapture(e.pointerId);
            scrub(e);
          }
        }}
        onPointerMove={(e) => {
          if (e.buttons && phase === "review") scrub(e);
        }}
        onClick={phase !== "review" ? ringPress : undefined}
        role={ringy && phase !== "review" ? "button" : undefined}
        tabIndex={ringy && phase !== "review" ? 0 : undefined}
        aria-label={
          ringy && phase !== "review"
            ? phase === "recording"
              ? "Pause"
              : phase === "paused"
                ? "Resume"
                : "Record"
            : undefined
        }
        onKeyDown={(e) => {
          if (ringy && phase !== "review" && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            ringPress();
          }
        }}
        data-scrub={phase === "review" && face !== "dot" ? "" : undefined}
      >
        <Scope face={face} live={still ? undefined : live} still={still} className={styles.canvas} />
      </div>

      <div className={styles.controls}>
        {(st === "idle" || st === "asking") && (
          <>
            <span className={styles.side} />
            <button
              type="button"
              className={`${styles.main} ${styles.rec}`}
              hidden={ringy}
              onClick={() => startWith("mic")}
              disabled={phase === "asking"}
              aria-label="Record"
            >
              <i />
            </button>
            <span className={styles.side}>
              <button type="button" className={styles.text} onClick={() => startWith("sample")}>
                {denied ? "Use a sample voice" : "No mic? Sample voice"}
              </button>
            </span>
          </>
        )}
        {(st === "recording" || st === "paused") && (
          <>
            <span className={styles.side}>
              <button type="button" className={styles.small} onClick={rec.reset} aria-label="Discard">
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M5 5l10 10M15 5L5 15" />
                </svg>
              </button>
            </span>
            <button
              type="button"
              className={`${styles.main} ${styles.stop}`}
              hidden={ringy}
              onClick={() => rec.stop()}
              aria-label="Stop and review"
            >
              <i />
            </button>
            <span className={styles.side}>
              {ringy ? (
                <button type="button" className={styles.text} onClick={() => rec.stop()}>
                  Done
                </button>
              ) : st === "recording" ? (
                <button type="button" className={styles.small} onClick={rec.pause} aria-label="Pause">
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M7 5v10M13 5v10" />
                  </svg>
                </button>
              ) : (
                <button type="button" className={`${styles.small} ${styles.resume}`} onClick={rec.resume} aria-label="Resume">
                  <i />
                </button>
              )}
            </span>
          </>
        )}
        {st === "review" && (
          <>
            <span className={styles.side}>
              <button type="button" className={styles.text} onClick={() => startWith(lastSource.current)}>
                Record again
              </button>
            </span>
            <button
              type="button"
              className={`${styles.main} ${styles.play}`}
              onClick={() => (playing ? rec.pausePlayback() : rec.play())}
              aria-label={playing ? "Pause playback" : "Play"}
              data-playing={playing ? "" : undefined}
            >
              <i />
            </button>
            <span className={styles.side}>
              {onKeep && take && (
                <button type="button" className={`${styles.text} ${styles.keep}`} onClick={() => onKeep(take)}>
                  {keepLabel}
                </button>
              )}
            </span>
          </>
        )}
      </div>
    </div>
  );
}
