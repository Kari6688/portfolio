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
 *
 * On a touch screen it does not render at all. There is no pointer for it
 * to ride, and it used to answer that by pinning itself on and sitting at
 * the container's top-left corner — so a phone showed every one of these
 * badges at once, half of them hanging off the side of the screen. A
 * label for a hover state belongs only where hovering exists.
 */
export default function CursorFollow({
  containerRef,
  children,
  className = "",
}: {
  containerRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, SPRING);
  const sy = useSpring(y, SPRING);
  const [shown, setShown] = useState(false);
  /*
    True until proven otherwise: the server has no pointer to ask about, so
    the first client render has to match what it sent. The check below runs
    straight after mount, before paint — and the badge is transparent until
    a pointer enters anyway, so nothing is ever seen on the way out.
  */
  const [hoverable, setHoverable] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setHoverable(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !hoverable) return;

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
  }, [containerRef, hoverable, x, y, sx, sy]);

  if (!hoverable) return null;

  return (
    <motion.span
      className={`${styles.follow} ${shown ? styles.on : ""} ${className}`}
      style={{ x: sx, y: sy }}
      aria-hidden="true"
    >
      <span className={styles.inner}>{children}</span>
    </motion.span>
  );
}
