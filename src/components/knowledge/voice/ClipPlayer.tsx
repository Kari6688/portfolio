"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { onPlayer, playClip, playerState, stopClip } from "./clips";
import { clock } from "./context";
import styles from "./voice.module.css";

/**
 * Play and a waveform: the original voice behind a card.
 *
 * The bars are the take's loudness; the ones already heard turn blue as
 * it plays, and pressing anywhere along them plays from there. Where the
 * sound was not kept in this browser (a board from elsewhere), it says so
 * rather than offering a button that does nothing.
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
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);
  const missing = !audio || failed;
  const raf = useRef(0);

  useEffect(() => {
    const sync = () => {
      const s = playerState();
      const mine = s.id === id;
      setOn(mine);
      cancelAnimationFrame(raf.current);
      if (mine) {
        const tick = () => {
          const p = playerState();
          if (p.id !== id) return;
          setAt(p.at);
          raf.current = requestAnimationFrame(tick);
        };
        tick();
      }
    };
    sync();
    const off = onPlayer(sync);
    return () => {
      off();
      cancelAnimationFrame(raf.current);
    };
  }, [id]);

  // Stop it if the card goes while it is playing.
  useEffect(() => () => {
    if (playerState().id === id) stopClip();
  }, [id]);

  const go = async (from: number) => {
    const ok = await playClip(id, from);
    if (!ok) setFailed(true);
  };

  const toggle = () => {
    if (on) {
      setAt(playerState().at);
      stopClip();
    } else void go(at >= 0.99 ? 0 : at);
  };

  const [scrubbing, setScrubbing] = useState(false);
  const where = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  };

  const n = levels.length || 1;
  const shown = on || scrubbing ? at : at > 0 && at < 0.99 ? at : 0;
  const elapsed = on || shown > 0 ? shown * duration : duration;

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
      <div
        className={styles.wave}
        onPointerDown={(e) => {
          if (missing) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setScrubbing(true);
          if (on) stopClip();
          setAt(where(e));
        }}
        onPointerMove={(e) => {
          if (scrubbing) setAt(where(e));
        }}
        onPointerUp={(e) => {
          if (!scrubbing) return;
          setScrubbing(false);
          void go(where(e));
        }}
        onPointerCancel={() => setScrubbing(false)}
        aria-hidden="true"
      >
        {levels.map((v, i) => (
          <span
            key={i}
            data-heard={i / n < shown || undefined}
            style={{ height: `${Math.max(8, Math.min(100, v * 100))}%` }}
          />
        ))}
      </div>
      <span className={`${styles.time} bit`}>{missing ? "No sound here" : clock(elapsed)}</span>
    </div>
  );
}
