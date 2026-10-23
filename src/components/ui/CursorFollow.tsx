"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import styles from "./cursorFollow.module.css";

const SPRING = { stiffness: 380, damping: 32, mass: 0.5 };

/* Where the badge sits relative to the pointer, and how close to the
   edge of the window it is allowed to get. */
const OFFSET_X = 14;
const OFFSET_Y = 16;
const EDGE = 10;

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
  const innerRef = useRef<HTMLSpanElement | null>(null);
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

    /*
      The badge trails the pointer, but it is a label and has to stay
      readable: against the right or bottom edge of the window it flips
      to the other side of the cursor rather than running off the page.
      The peel corner is the case that showed it — the zone it rides in
      is pinned to the top right, so half the label was always outside
      the frame.
    */
    const place = (e: PointerEvent, jump: boolean) => {
      const r = el.getBoundingClientRect();
      const box = innerRef.current?.getBoundingClientRect();
      const w = box?.width ?? 0;
      const h = box?.height ?? 0;

      let ax = e.clientX + OFFSET_X;
      let ay = e.clientY + OFFSET_Y;
      if (ax + w > window.innerWidth - EDGE) ax = e.clientX - OFFSET_X - w;
      if (ay + h > window.innerHeight - EDGE) ay = e.clientY - OFFSET_Y - h;
      ax = Math.max(EDGE, ax);
      ay = Math.max(EDGE, ay);

      const nx = ax - r.left;
      const ny = ay - r.top;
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
      <span className={styles.inner} ref={innerRef}>
        {children}
      </span>
    </motion.span>
  );
}
