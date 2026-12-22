"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { clock } from "./Recorder";
import Scope from "./Scope";
import type { Recorder as Rec, Live, Source } from "./useRecorder";
import styles from "./recorder.module.css";

/**
 * Ways to record, as against ways to look like recording.
 *
 * The same recorder under each, and a different contract with the hand:
 *
 *   hold   a walkie-talkie: it keeps what you say while you press, and
 *          dragging off the button before you let go throws it away
 *   lock   hold, as above, and slide up onto the lock to go on talking
 *          without a finger on the glass
 *   talk   nothing to press at all: it waits for a voice, keeps from
 *          just before it, and stops itself once you have gone quiet
 *   deck   a tape recorder's keys, which latch the way metal ones did,
 *          with the level on a needle and the tape going round
 *
 * (Tap, the plain one, is the Recorder itself.)
 */

/* ---- what every way shares ----------------------------------------- */

/**
 * The status line and the clock, written straight into the page every
 * frame. `say` can put its own words first: hold says "Let go to throw
 * it away" when your finger has left the button, which nothing else
 * would know.
 */
function useReadout(live: React.MutableRefObject<Live>, say?: () => string | null) {
  const status = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const sayRef = useRef(say);
  sayRef.current = say;
  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const L = live.current;
      const now = performance.now();
      let words = "Ready";
      let mood = "idle";
      if (L.phase === "asking") words = "Asking for the microphone…";
      else if (L.phase === "recording") {
        if (L.voiced || now - L.lastVoice < 250) {
          words = "Hearing you";
          mood = "hearing";
        } else if (L.source === "mic" && now - Math.max(L.lastVoice, L.startedAt) > 4000) {
          words = "Nothing coming through. Is the mic muted?";
          mood = "quiet";
        } else {
          words = "Listening";
          mood = "listening";
        }
      } else if (L.phase === "paused") {
        words = "Paused";
        mood = "paused";
      } else if (L.phase === "review") {
        words = L.playing ? "Playing back" : "Ready to review";
        mood = "review";
      }
      const own = sayRef.current?.();
      if (own) words = own;
      if (status.current && status.current.textContent !== words) status.current.textContent = words;
      if (root.current && root.current.dataset.mood !== mood) root.current.dataset.mood = mood;
      const t = L.phase === "review" ? `${clock(L.playhead, false)} / ${clock(L.duration, false)}` : clock(L.elapsed);
      if (time.current && time.current.textContent !== t) time.current.textContent = t;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [live]);
  return { status, time, root };
}

function Card({
  rec,
  say,
  way,
  children,
}: {
  rec: Rec;
  say?: () => string | null;
  way: string;
  children: ReactNode;
}) {
  const { status, time, root } = useReadout(rec.live, say);
  return (
    <div ref={root} className={styles.recorder} data-phase={rec.phase} data-way={way} data-mood="idle">
      <div className={styles.head}>
        <span className={styles.status}>
          <i className={styles.light} aria-hidden="true" />
          <span ref={status}>Ready</span>
        </span>
        <span ref={time} className={styles.time}>
          0:00.0
        </span>
      </div>
      <span className={styles.sr} aria-live="polite">
        {rec.phase === "recording" ? "Recording" : rec.phase === "review" ? "Recorded. Ready to review." : ""}
      </span>
      {children}
    </div>
  );
}

/** The take, once there is one: the tape to scrub, play, and go again. */
function Review({ rec, again, label = "Record again" }: { rec: Rec; again: () => void; label?: string }) {
  const scrub = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    rec.seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * rec.live.current.duration);
  };
  return (
    <>
      <div
        className={styles.stage}
        data-scrub=""
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          scrub(e);
        }}
        onPointerMove={(e) => e.buttons && scrub(e)}
      >
        <Scope face="tape" live={rec.live} className={styles.canvas} />
      </div>
      <div className={styles.controls}>
        <span className={styles.side}>
          <button type="button" className={styles.text} onClick={again}>
            {label}
          </button>
        </span>
        <button
          type="button"
          className={`${styles.main} ${styles.play}`}
          onClick={() => (rec.playing ? rec.pausePlayback() : rec.play())}
          aria-label={rec.playing ? "Pause playback" : "Play"}
          data-playing={rec.playing ? "" : undefined}
        >
          <i />
        </button>
        <span className={styles.side} />
      </div>
    </>
  );
}

const Mic = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
  </svg>
);
const Bin = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" />
  </svg>
);
const Lock = ({ open }: { open?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="6" y="11" width="12" height="9" rx="2" />
    <path d={open ? "M9 11V8a3 3 0 0 1 6-1" : "M9 11V8a3 3 0 0 1 6 0v3"} />
  </svg>
);

/** Shorter than this was a tap, not a hold. */
const TAP = 0.35;
/** How far a finger goes before it means something else. */
const AWAY = 72;

/* ---- hold, and hold to lock ---------------------------------------- */

/**
 * Press and talk. Let go to keep it. Drag off before you let go and the
 * button turns into a bin; let go there and it is gone. With `lock`, a
 * slide up onto the lock instead lets go of the button and not of the
 * recording, and the button becomes a stop.
 */
export function HoldWay({ rec, source, lock }: { rec: Rec; source: Source; lock?: boolean }) {
  const [drag, setDrag] = useState<"none" | "away" | "up">("none");
  const [locked, setLocked] = useState(false);
  const [hint, setHint] = useState(false);
  const from = useRef<{ x: number; y: number; id: number } | null>(null);
  const pull = useRef<HTMLDivElement>(null);
  const live = rec.phase === "recording" || rec.phase === "asking";

  const begin = () => {
    setHint(false);
    setLocked(false);
    void rec.start(source);
  };
  const finish = (how: "keep" | "bin") => {
    from.current = null;
    setDrag("none");
    if (how === "bin") return rec.reset();
    /* Asking for the mic takes the press: if they let go while the
       browser asked, carry on as if they had locked it. */
    if (rec.live.current.phase === "asking") return setLocked(true);
    if (rec.live.current.elapsed < TAP) {
      rec.reset();
      setHint(true);
      return;
    }
    rec.stop();
  };

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (locked) {
      setLocked(false);
      return rec.stop();
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    begin();
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const f = from.current;
    if (!f || f.id !== e.pointerId) return;
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    const up = lock ? Math.max(0, Math.min(1, -dy / AWAY)) : 0;
    pull.current?.style.setProperty("--pull", up.toFixed(3));
    if (lock && -dy > AWAY && Math.abs(dx) < AWAY) {
      /* Onto the lock: the finger is free and the recording goes on. */
      from.current = null;
      setDrag("none");
      setLocked(true);
      pull.current?.style.setProperty("--pull", "0");
      return;
    }
    /* With a lock, up is the lock's: only sideways or down is away. */
    const away = lock ? Math.abs(dx) > AWAY || dy > AWAY : Math.hypot(dx, dy) > AWAY;
    setDrag(away ? "away" : up > 0.15 ? "up" : "none");
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    if (!from.current || from.current.id !== e.pointerId) return;
    pull.current?.style.setProperty("--pull", "0");
    finish(drag === "away" ? "bin" : "keep");
  };

  /* The keyboard holds too: Space down to talk, up to keep, Escape to bin. */
  const keyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Escape" && live) return finish("bin");
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    if (locked) {
      setLocked(false);
      return rec.stop();
    }
    from.current = { x: 0, y: 0, id: -1 };
    begin();
  };
  const keyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === " " || e.key === "Enter") && from.current?.id === -1) finish("keep");
  };

  useEffect(() => {
    if (rec.phase !== "recording") setDrag("none");
    if (rec.phase === "idle" || rec.phase === "review") setLocked(false);
  }, [rec.phase]);

  const say = () => {
    if (drag === "away") return "Let go to throw it away";
    if (locked) return rec.live.current.voiced ? "Locked · hearing you" : "Locked · tap the square to finish";
    if (hint && rec.phase === "idle") return lock ? "Hold to talk · slide up to lock" : "Hold to talk";
    return null;
  };

  if (rec.phase === "review") return <Card rec={rec} way="hold"><Review rec={rec} again={rec.reset} label="Again" /></Card>;

  return (
    <Card rec={rec} say={say} way="hold">
      <div className={styles.stage}>
        <Scope face="tape" live={rec.live} className={styles.canvas} />
      </div>
      <div className={styles.holdRow}>
        <span className={styles.holdSide} data-on={drag === "away" ? "" : undefined} aria-hidden="true">
          {live && !locked && <Bin />}
        </span>
        <div className={styles.holdWell} ref={pull}>
          {lock && (
            <span className={styles.lockTrack} data-show={live && !locked ? "" : undefined} aria-hidden="true">
              <Lock open={drag !== "up"} />
              <i />
            </span>
          )}
          <button
            type="button"
            className={styles.hold}
            data-held={live && !locked ? "" : undefined}
            data-locked={locked ? "" : undefined}
            data-away={drag === "away" ? "" : undefined}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={() => from.current && finish("bin")}
            onKeyDown={keyDown}
            onKeyUp={keyUp}
            onContextMenu={(e) => e.preventDefault()}
            aria-label={locked ? "Stop and review" : "Hold to record"}
          >
            {locked ? <i className={styles.square} /> : drag === "away" ? <Bin /> : <Mic />}
          </button>
        </div>
        <span className={styles.holdSide}>
          {locked && (
            <button type="button" className={styles.small} onClick={rec.reset} aria-label="Discard">
              <Bin />
            </button>
          )}
        </span>
      </div>
      <p className={styles.howto}>
        {lock
          ? "Hold to talk. Slide up onto the lock to let go and keep talking."
          : "Hold to talk, let go to keep. Drag away before letting go to throw it out."}
      </p>
    </Card>
  );
}

/* ---- just talk ----------------------------------------------------- */

/** How long a silence ends a thought, and how much either side of the voice is kept. */
const DONE_AFTER = 1.6;
const BEFORE = 0.35;
const AFTER = 0.45;

/**
 * Nothing to hold. Switch it on and it waits; it starts keeping when it
 * hears a voice, from a breath before it, and once you have been quiet
 * long enough it stops on its own. The ring round the dot is that
 * patience running out, so you can see it coming and say one more thing.
 */
export function TalkWay({ rec, source }: { rec: Rec; source: Source }) {
  const ring = useRef<HTMLSpanElement>(null);
  const on = rec.phase === "recording" || rec.phase === "asking";

  useEffect(() => {
    if (rec.phase !== "recording") return;
    let raf = 0;
    const loop = () => {
      const L = rec.live.current;
      let left = 1;
      if (L.voiceFrom >= 0) {
        const quiet = L.elapsed - L.voiceTo;
        left = Math.max(0, 1 - quiet / DONE_AFTER);
        if (quiet >= DONE_AFTER) {
          rec.stop([Math.max(0, L.voiceFrom - BEFORE), Math.min(L.elapsed, L.voiceTo + AFTER)]);
          return;
        }
      }
      ring.current?.style.setProperty("--left", left.toFixed(3));
      ring.current?.toggleAttribute("data-started", L.voiceFrom >= 0);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rec, rec.phase]);

  const say = () => {
    const L = rec.live.current;
    if (L.phase !== "recording") return null;
    if (L.voiceFrom < 0) {
      const waited = performance.now() - L.startedAt;
      return L.source === "mic" && waited > 6000 ? "Still waiting. Is the mic muted?" : "Waiting for you to speak";
    }
    if (!L.voiced && L.elapsed - L.voiceTo > 0.6) return "Stopping unless you go on…";
    return null;
  };

  if (rec.phase === "review")
    return (
      <Card rec={rec} way="talk">
        <Review rec={rec} again={() => void rec.start(source)} label="Listen again" />
      </Card>
    );

  return (
    <Card rec={rec} say={say} way="talk">
      <div className={styles.stage}>
        <Scope face="dot" live={rec.live} className={styles.canvas} />
        <span ref={ring} className={styles.patience} data-on={on ? "" : undefined} aria-hidden="true" />
      </div>
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.switch}
          role="switch"
          aria-checked={on}
          onClick={() => (on ? rec.reset() : void rec.start(source))}
        >
          <i />
          <span>{on ? "Listening" : "Off"}</span>
        </button>
      </div>
      <p className={styles.howto}>Switch it on and just talk. It keeps from when you start, and stops itself when you have finished.</p>
    </Card>
  );
}

/* ---- the deck ------------------------------------------------------ */

/** Seconds of tape the reels show going from one side to the other. */
const REEL = 60;

/**
 * A tape recorder's keys. Record takes play down with it, as it did,
 * pause latches on top of either, stop lets everything up. The needle
 * has a needle's weight: it swings past and settles, which is why a VU
 * meter could be read across a studio.
 */
export function DeckWay({ rec, source }: { rec: Rec; source: Source }) {
  const left = useRef<SVGGElement>(null);
  const right = useRef<SVGGElement>(null);
  const packL = useRef<SVGCircleElement>(null);
  const packR = useRef<SVGCircleElement>(null);
  const needle = useRef<SVGLineElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const [pausedPlay, setPausedPlay] = useState(false);

  useEffect(() => {
    let raf = 0;
    let turn = 0;
    let angle = -48;
    let vel = 0;
    let last = performance.now();
    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const L = rec.live.current;
      const rolling = L.phase === "recording" || L.playing;
      const pos = L.phase === "review" ? L.playhead : L.elapsed;
      const f = Math.min(1, pos / REEL);
      /* Tape winds from the left reel onto the right: the full one turns
         slower, as it would, for the same tape speed. */
      const rl = 16 + 22 * Math.sqrt(1 - f);
      const rr = 16 + 22 * Math.sqrt(f);
      if (rolling) turn += dt * 260;
      left.current?.setAttribute("transform", `rotate(${(turn * 30) / rl} 70 62)`);
      right.current?.setAttribute("transform", `rotate(${(turn * 30) / rr} 190 62)`);
      packL.current?.setAttribute("r", rl.toFixed(2));
      packR.current?.setAttribute("r", rr.toFixed(2));
      /* A damped spring toward the level, so it overshoots a little. */
      const target = -48 + (rolling ? L.level : 0) * 96;
      vel += ((target - angle) * 180 - vel * 18) * dt;
      angle += vel * dt;
      needle.current?.setAttribute("transform", `rotate(${angle.toFixed(2)} 130 96)`);
      const s = Math.floor(pos);
      const txt = `${String(Math.floor(s / 60)).padStart(2, "0")}${String(s % 60).padStart(2, "0")}`;
      if (count.current && count.current.textContent !== txt) count.current.textContent = txt;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [rec.live]);

  useEffect(() => {
    if (!rec.playing && rec.phase !== "review") setPausedPlay(false);
  }, [rec.phase, rec.playing]);

  const recording = rec.phase === "recording" || rec.phase === "asking";
  const paused = rec.phase === "paused" || pausedPlay;
  const playing = rec.playing || recording || rec.phase === "paused";

  const press = (k: "rec" | "play" | "rew" | "stop" | "pause") => {
    if (k === "rec" && !recording && rec.phase !== "paused") void rec.start(source);
    if (k === "play" && rec.phase === "review") {
      setPausedPlay(false);
      rec.play();
    }
    if (k === "rew" && rec.phase === "review") {
      rec.pausePlayback();
      setPausedPlay(false);
      rec.seek(0);
    }
    if (k === "stop") {
      if (recording || rec.phase === "paused") rec.stop();
      else if (rec.playing) rec.pausePlayback();
      setPausedPlay(false);
    }
    if (k === "pause") {
      if (rec.phase === "recording") rec.pause();
      else if (rec.phase === "paused") rec.resume();
      else if (rec.playing) {
        rec.pausePlayback();
        setPausedPlay(true);
      } else if (pausedPlay) {
        setPausedPlay(false);
        rec.play();
      }
    }
  };

  const keys: { k: "rec" | "play" | "rew" | "stop" | "pause"; label: string; down: boolean; glyph: ReactNode }[] = [
    { k: "rec", label: "Record", down: recording || rec.phase === "paused", glyph: <i className={styles.keyRec} /> },
    { k: "play", label: "Play", down: playing, glyph: <i className={styles.keyPlay} /> },
    { k: "rew", label: "Rewind", down: false, glyph: <i className={styles.keyRew} /> },
    { k: "stop", label: "Stop", down: false, glyph: <i className={styles.keyStop} /> },
    { k: "pause", label: "Pause", down: paused, glyph: <i className={styles.keyPause} /> },
  ];

  const spokes = (cx: number) =>
    [0, 60, 120, 180, 240, 300].map((a) => (
      <rect key={a} x={cx - 1.6} y={62 - 12} width={3.2} height={7} rx={1.2} transform={`rotate(${a} ${cx} 62)`} />
    ));

  return (
    <Card rec={rec} way="deck">
      <div className={styles.deck}>
        <svg viewBox="0 0 260 124" className={styles.deckArt} aria-hidden="true">
          <rect x="6" y="4" width="248" height="116" rx="12" className={styles.deckShell} />
          <rect x="22" y="18" width="216" height="88" rx="8" className={styles.deckWindow} />
          <circle ref={packL} cx="70" cy="62" r="38" className={styles.deckPack} />
          <circle ref={packR} cx="190" cy="62" r="16" className={styles.deckPack} />
          <g ref={left} className={styles.deckHub}>
            <circle cx="70" cy="62" r="14" />
            <g className={styles.deckSpokes}>{spokes(70)}</g>
          </g>
          <g ref={right} className={styles.deckHub}>
            <circle cx="190" cy="62" r="14" />
            <g className={styles.deckSpokes}>{spokes(190)}</g>
          </g>
          {/* the meter, between the reels */}
          <rect x="104" y="40" width="52" height="64" rx="5" className={styles.deckMeter} />
          {Array.from({ length: 9 }, (_, i) => {
            const a = ((-48 + i * 12) * Math.PI) / 180;
            return (
              <line
                key={i}
                x1={130 + Math.sin(a) * 40}
                y1={96 - Math.cos(a) * 40}
                x2={130 + Math.sin(a) * 46}
                y2={96 - Math.cos(a) * 46}
                className={i >= 7 ? styles.deckRed : styles.deckTick}
              />
            );
          })}
          <line ref={needle} x1="130" y1="96" x2="130" y2="50" className={styles.deckNeedle} transform="rotate(-48 130 96)" />
          <circle cx="130" cy="96" r="3" className={styles.deckPivot} />
        </svg>
        <span className={styles.counter} aria-hidden="true">
          <span ref={count}>0000</span>
        </span>
      </div>
      <div className={styles.keys}>
        {keys.map((key) => (
          <button
            key={key.k}
            type="button"
            className={styles.key}
            data-down={key.down ? "" : undefined}
            data-k={key.k}
            aria-label={key.label}
            aria-pressed={key.k === "rew" || key.k === "stop" ? undefined : key.down}
            onClick={() => press(key.k)}
          >
            {key.glyph}
          </button>
        ))}
      </div>
      <p className={styles.howto}>Record takes play down with it. Stop lets everything up; rewind, then play to hear it.</p>
    </Card>
  );
}
