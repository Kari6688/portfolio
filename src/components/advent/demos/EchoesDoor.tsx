"use client";

import { useEffect, useRef, useState } from "react";
import { ECHOES_URL } from "@/lib/echoes";
import styles from "../advent.module.css";
import own from "./echoes-door.module.css";

/**
 * Day 20 — Echoes, the app it grew into.
 *
 * Echoes is its own site now, so the panel shows it rather than a copy
 * of it: the live app, drawn at a laptop's or a phone's size and scaled
 * to the panel, behind glass. Anywhere on it opens Echoes in a new tab.
 *
 * Days 24 and 26 are the same panel (AppDoor) on another part of the app.
 */
const DESKTOP = 1280;
const PHONE = 390;

export default function EchoesDoor() {
  return <AppDoor src={ECHOES_URL} name="Echoes" />;
}

/** The app at `src`, live behind glass, with one way in. */
export function AppDoor({ src, name }: { src: string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A wide panel shows the laptop layout, a narrow one the phone's.
  const vw = size.w >= 700 ? DESKTOP : PHONE;
  const scale = size.w ? size.w / vw : 1;

  return (
    <div className={styles.knowledgeDoor}>
      <div ref={box} className={own.frame}>
        {size.w > 0 && (
          <iframe
            key={vw}
            src={src}
            title={`${name}, a preview`}
            tabIndex={-1}
            aria-hidden="true"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin"
            style={{ width: vw, height: size.h / scale, transform: `scale(${scale})` }}
          />
        )}
        <a className={own.open} href={src} target="_blank" rel="noreferrer" aria-label={`Open ${name} in a new tab`}>
          <span className={own.pill}>Open {name} ↗</span>
        </a>
      </div>
    </div>
  );
}
