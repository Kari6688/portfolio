"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Bars from "./Bars";
import { onPlayer, playClip, playerState, stopClip } from "./clips";
import { clock } from "./context";
import styles from "./voice.module.css";

/**
 * Play and a waveform: the original voice behind a card.
 *
 * The bars light up as it plays. The progress goes straight onto the
 * waveform as a CSS variable and into the time label, so playing
 * renders nothing. Press and drag along the bars to scrub, and it plays
 * on from where you let go. Where the sound was not kept in this browser
 * (a board from somewhere else), it says so instead of showing a button
 * that does nothing.
 */
export default function ClipPlayer({
  id,
  levels,
  duration,
  audio,
  big = false,
}: {
  id: string;
  levels: number[];
  duration: number;
  audio?: boolean;
  big?: boolean;
}) {
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);
  const missing = !audio || failed;
  const wave = useRef<HTMLSpanElement | null>(null);
  const time = useRef<HTMLSpanElement | null>(null);
  const at = useRef(0);
  const raf = useRef(0);

  const paint = useCallback(
    (p: number) => {
      at.current = p;
      wave.current?.style.setProperty("--progress", p.toFixed(4));
      if (time.current) time.current.textContent = clock(p > 0 && p < 0.995 ? p * duration : duration);
    },
    [duration],
  );

  useEffect(() => {
    const sync = () => {
      const mine = playerState().id === id;
      setOn(mine);
      cancelAnimationFrame(raf.current);
      if (!mine) return;
      const tick = () => {
        const s = playerState();
        if (s.id !== id) return;
        paint(s.at);
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    };
    sync();
    const off = onPlayer(() => {
      // Played to the end: every bar stays lit until it is played again.
      if (playerState().id !== id && at.current > 0.97) paint(1);
      sync();
    });
    return () => {
      off();
      cancelAnimationFrame(raf.current);
    };
  }, [id, paint]);

  // Stop it if the card goes while it is playing.
  useEffect(
    () => () => {
      if (playerState().id === id) stopClip();
    },
    [id],
  );

  const go = async (from: number) => {
    if (!(await playClip(id, from))) setFailed(true);
  };

  const toggle = () => {
    if (on) stopClip();
    else void go(at.current >= 0.97 ? 0 : at.current);
  };

  return (
    <div
      className={styles.player}
      data-big={big || undefined}
      data-nodrag
      data-missing={missing || undefined}
      // Not a pan of the canvas behind it.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className={styles.play}
        data-on={on || undefined}
        onClick={toggle}
        disabled={missing}
        aria-label={missing ? "The sound is not kept in this browser" : on ? "Pause" : "Play the original"}
      >
        <i />
      </button>
      <Bars
        levels={levels}
        show="whole"
        waveRef={wave}
        className={styles.playerBars}
        onScrub={
          missing
            ? undefined
            : (p) => {
                if (p == null) return;
                if (on) stopClip();
                paint(p);
              }
        }
        onSeek={missing ? undefined : (p) => void go(p >= 0.99 ? 0 : p)}
      />
      <span ref={time} className={`${styles.time} bit`}>
        {missing ? "No sound here" : clock(duration)}
      </span>
    </div>
  );
}
