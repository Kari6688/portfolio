"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue, useSpring } from "motion/react";
import styles from "./cursor.module.css";

/* The ring trails; the dot does not. Loose enough to read as a trail,
   tight enough that it has caught up by the time the pointer stops. */
const TRAIL = { stiffness: 520, damping: 40, mass: 0.6 };

type State = "default" | "link" | "grab" | "grabbing" | "callout" | "text";

/*
  Reads the state off the element under the pointer. `data-cursor` is the
  explicit opt-in — a component that already says something at the pointer
  marks itself and this stands down — and anything clickable falls back to
  the link state.
*/
function stateFor(el: Element | null): State {
  if (!el) return "default";
  const marked = el.closest<HTMLElement>("[data-cursor]");
  if (marked) {
    const v = marked.dataset.cursor;
    if (v === "callout" || v === "grab" || v === "link") return v;
  }
  /* Text keeps the native I-beam: a dot cannot show where a caret will
     land, and selecting by eye needs the real thing. */
  if (el.closest("input, textarea, [contenteditable='true']")) return "text";
  if (el.closest("a, button, [role='button'], select")) return "link";
  return "default";
}

/**
 * A pointer of our own: a dot on the cursor with a ring trailing it.
 *
 * Mounted once, at the root. It renders nothing at all unless the device
 * actually has a fine, hovering pointer — a touch screen keeps its native
 * behaviour rather than gaining a dot it can never move.
 */
export default function Cursor() {
  const [fine, setFine] = useState(false);
  const [visible, setVisible] = useState(false);
  const [state, setState] = useState<State>("default");
  const downRef = useRef(false);
  const stateRef = useRef<State>("default");

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const rx = useSpring(x, TRAIL);
  const ry = useSpring(y, TRAIL);

  const dotRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFine(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /*
    The native cursor is only hidden once ours is actually up. If this
    component never mounts — a touch device, or JS that failed — the page
    keeps the pointer it was born with instead of having none at all.
  */
  useEffect(() => {
    if (!fine) return;
    document.documentElement.classList.add("has-custom-cursor");
    return () => document.documentElement.classList.remove("has-custom-cursor");
  }, [fine]);

  useEffect(() => {
    if (!fine) return;

    const move = (e: PointerEvent) => {
      /*
        The dot is written here rather than through a motion subscription.
        Subscribing to x and y meant two paints per move for one position,
        and the dot is not sprung, so there is nothing to subscribe to.
      */
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      x.set(e.clientX);
      y.set(e.clientY);
      if (!visible) setVisible(true);
      /*
        e.target, not elementFromPoint. They agree here, but
        elementFromPoint forces a style and layout flush, and this runs on
        every pointer move — including every frame of a page turn, which is
        the one place on the site that cannot afford one.
      */
      const next = stateFor(e.target as Element | null);
      const resolved = downRef.current && next === "grab" ? "grabbing" : next;
      /*
        Compared against a ref before touching state. React would bail out
        of an identical value anyway, but only after scheduling the update
        — and on a pointer that moves sixty times a second, nearly every
        one of those is identical.
      */
      if (resolved !== stateRef.current) {
        stateRef.current = resolved;
        setState(resolved);
      }
    };
    const down = () => {
      downRef.current = true;
      if (stateRef.current === "grab") {
        stateRef.current = "grabbing";
        setState("grabbing");
      }
    };
    const up = () => {
      downRef.current = false;
      if (stateRef.current === "grabbing") {
        stateRef.current = "grab";
        setState("grab");
      }
    };
    const leave = () => setVisible(false);
    const enter = () => setVisible(true);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.addEventListener("pointerleave", leave);
    document.addEventListener("pointerenter", enter);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerenter", enter);
    };
  }, [fine, visible, x, y]);

  /*
    The ring follows the spring, so it is painted from the spring's own
    tick — once per frame while it is settling, nothing at all once it has.
    Written straight to transform rather than through React: re-rendering
    the tree for a pointer position would cost more than everything it is
    drawn on top of.
  */
  useEffect(() => {
    if (!fine) return;
    const paintRing = () => {
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx.get()}px, ${ry.get()}px, 0)`;
      }
    };
    paintRing();
    const unsubs = [rx.on("change", paintRing), ry.on("change", paintRing)];
    return () => unsubs.forEach((u) => u());
  }, [fine, rx, ry]);

  /* A reduced-motion pointer keeps up with itself: no trail to chase. */
  useEffect(() => {
    if (!fine) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (!mq.matches) return;
      const stop = [
        x.on("change", (v) => animate(rx, v, { duration: 0 })),
        y.on("change", (v) => animate(ry, v, { duration: 0 })),
      ];
      return () => stop.forEach((s) => s());
    };
    return sync();
  }, [fine, x, y, rx, ry]);

  if (!fine) return null;

  return (
    <div
      className={styles.layer}
      data-visible={visible ? "true" : "false"}
      data-state={state}
      aria-hidden="true"
    >
      <span className={styles.ringPos} ref={ringRef}>
        <span className={styles.ringShape} />
      </span>
      <span className={styles.dot} ref={dotRef} />
    </div>
  );
}
