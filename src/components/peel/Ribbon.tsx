"use client";

import { useEffect, useRef } from "react";
import { bindDrag, dragThreshold } from "@ui-sdk/core";
import {
  createVelocityTracker,
  projectDistance,
  rubberBand,
  solveSpring,
} from "@ui-sdk/core/gesture";
import styles from "./ribbon.module.css";

type Props = {
  /** Called every frame with how far the ribbon is pulled, in px. */
  onPull: (px: number) => void;
  /** Pulled far enough, or pressed: turn the page. */
  onTurn: () => void;
  label: string;
  disabled?: boolean;
};

/* How far the ribbon gives freely before it starts to resist, and how far
   (with a throw counted in) it has to go before letting go turns the page. */
const FREE = 150;
const TURN_AT = 110;

/**
 * A bookmark ribbon hanging off the top of the sheet. Grab it and pull: it
 * stretches, the corner lifts with it, and past a point letting go turns
 * the page. Short of that it springs back like fabric. Enter or a click
 * turns the page; Down gives it a tug.
 *
 * The pointer tracking and the physics are ui-sdk's: bindDrag follows the
 * press, the velocity tracker reads the throw, rubberBand resists past
 * the free length and solveSpring brings it home.
 */
export default function Ribbon({ onPull, onTurn, label, disabled }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pullRef = useRef(0);
  const frameRef = useRef(0);
  const stopDragRef = useRef<(() => void) | undefined>(undefined);
  const trackerRef = useRef(createVelocityTracker());
  const onPullRef = useRef(onPull);
  onPullRef.current = onPull;

  const set = (px: number) => {
    pullRef.current = px;
    wrapRef.current?.style.setProperty("--pull", `${px.toFixed(2)}px`);
    onPullRef.current(Math.max(0, px));
  };

  const springHome = (velocity: number) => {
    cancelAnimationFrame(frameRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(0);
      return;
    }
    const spring = solveSpring(0.42, 0.42, pullRef.current, velocity);
    const start = performance.now();
    const tick = () => {
      const t = performance.now() - start;
      const x = spring.position(t);
      if (Math.abs(x) < 0.3 && Math.abs(spring.velocity(t)) < 0.01) {
        set(0);
        return;
      }
      set(x);
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
  };

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current);
      stopDragRef.current?.();
    },
    [],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    cancelAnimationFrame(frameRef.current);
    stopDragRef.current?.();
    const from = e.clientY - pullRef.current;
    const tracker = trackerRef.current;
    tracker.reset();
    wrapRef.current?.setAttribute("data-held", "");
    stopDragRef.current = bindDrag(e.currentTarget, e.nativeEvent, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onMove: ({ y, event }) => {
        tracker.add(event.timeStamp, y);
        const raw = y - from;
        set(
          raw < 0
            ? -rubberBand(-raw, 60)
            : raw <= FREE
              ? raw
              : FREE + rubberBand(raw - FREE, 260),
        );
      },
      onEnd: (event, canceled) => {
        wrapRef.current?.removeAttribute("data-held");
        const v = canceled ? 0 : tracker.velocity(event.timeStamp);
        const reach = pullRef.current + projectDistance(Math.max(0, v), 0.994);
        if (!canceled && pullRef.current > 4 && reach > TURN_AT) {
          onTurn();
          return;
        }
        springHome(v);
      },
    });
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || e.key !== "ArrowDown") return;
    e.preventDefault();
    springHome(0.9);
  };

  return (
    <div className={styles.wrap} ref={wrapRef} data-disabled={disabled ? "" : undefined}>
      <button
        type="button"
        className={styles.ribbon}
        aria-label={label}
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onClick={() => {
          /* bindDrag swallows the click that ends a real drag, so this is
             only a tap or the keyboard. */
          if (!disabled) onTurn();
        }}
      >
        <span className={styles.weave} aria-hidden="true" />
      </button>
      <span className={styles.hint} aria-hidden="true">
        Pull, or press Enter
      </span>
    </div>
  );
}
