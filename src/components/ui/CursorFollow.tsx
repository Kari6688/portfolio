"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import styles from "./cursorFollow.module.css";

const SPRING = { stiffness: 380, damping: 32, mass: 0.5 };

/**
 * Positions its child at the pointer inside `containerRef`, trailing it on
 * a spring so the badge follows rather than sticks. It jumps to the cursor
 * on entry — springing in from wherever it was last would read as the
 * label flying across the card.
 */
export default function CursorFollow({
  containerRef,
  children,
  className = "",
  offset,
}: {
  containerRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
  /**
   * Nudge off the pointer, in px. On a large target the badge can sit
   * under the cursor; on a small one — a nav link the width of its word —
   * it would cover the thing it is naming, so it steps aside instead.
   */
  offset?: { x?: number; y?: number };
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover)").matches) {
      setShown(true);
      return;
    }

    const place = (e: PointerEvent, jump: boolean) => {
      const r = el.getBoundingClientRect();
      const nx = e.clientX - r.left;
      const ny = e.clientY - r.top;
      x.set(nx);
      y.set(ny);
      if (jump) {
        sx.jump(nx);
        sy.jump(ny);
      }
    };

    const onEnter = (e: PointerEvent) => {
      place(e, true);
      setShown(true);
    };
    const onMove = (e: PointerEvent) => place(e, false);
    const onLeave = () => setShown(false);

    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [containerRef, x, y, sx, sy]);

  return (
    <motion.span
      className={`${styles.follow} ${shown ? styles.on : ""} ${className}`}
      style={{ x: sx, y: sy }}
      aria-hidden="true"
    >
      <span
        className={styles.inner}
        style={
          offset
            ? {
                transform: `translate(calc(-50% + ${offset.x ?? 0}px), calc(-50% + ${
                  offset.y ?? 0
                }px))`,
              }
            : undefined
        }
      >
        {children}
      </span>
    </motion.span>
  );
}
