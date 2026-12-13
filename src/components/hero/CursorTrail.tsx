"use client";

import { useEffect, useRef } from "react";
import styles from "./CursorTrail.module.css";
import { ramp } from "./charsets";

const MAX = 40;

/** Leaves a trail of fading ASCII characters behind the mouse inside the hero. */
export default function CursorTrail({
  spacing = 18,
  chars = "classic",
}: {
  spacing?: number;
  /** the koi's character set, so the trail is drawn in the same type */
  chars?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  /* px the mouse must travel before dropping another character; read live
     so a dial can change it without tearing the listeners down. */
  const spacingRef = useRef(spacing);
  const charsRef = useRef(ramp(chars).slice(1));
  useEffect(() => {
    spacingRef.current = spacing;
    charsRef.current = ramp(chars).slice(1);
  }, [spacing, chars]);

  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    // only for real mice / trackpads, and not for reduced-motion users
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const section = (layer.closest("section") as HTMLElement) ?? layer;
    const live: HTMLSpanElement[] = [];
    let lastX = 0;
    let lastY = 0;
    let hasLast = false;

    const onMove = (e: PointerEvent) => {
      const r = layer.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (hasLast && Math.hypot(x - lastX, y - lastY) < spacingRef.current) return;
      hasLast = true;
      lastX = x;
      lastY = y;

      const span = document.createElement("span");
      const set = charsRef.current;
      span.textContent = set[Math.floor(Math.random() * set.length)];
      span.className = styles.particle;
      span.style.left = `${x}px`;
      span.style.top = `${y}px`;
      span.style.setProperty("--rotate", `${(Math.random() - 0.5) * 50}deg`);
      span.style.setProperty("--drift", `${(Math.random() - 0.5) * 20}px`);
      layer.appendChild(span);
      live.push(span);
      if (live.length > MAX) live.shift()?.remove();
      span.addEventListener("animationend", () => {
        span.remove();
        const i = live.indexOf(span);
        if (i !== -1) live.splice(i, 1);
      });
    };
    const onLeave = () => {
      hasLast = false;
    };

    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    return () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      live.forEach((s) => s.remove());
    };
  }, []);

  return <div ref={ref} className={styles.layer} aria-hidden="true" />;
}
