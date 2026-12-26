"use client";

import { useEffect, useRef } from "react";
import { asciiFont } from "@/components/hero/font";
import { SCENES, type SceneId } from "./scenes";
import { FOOTER_DEFAULTS, runStage, type FooterSettings } from "./stage";
import styles from "./footer.module.css";

/**
 * A strip of ASCII for the foot of a page. It fills its parent. `still`
 * draws one settled frame, for a tile; so does reduced motion.
 */
export default function AsciiFooter({
  scene = "papago",
  settings = FOOTER_DEFAULTS,
  still = false,
}: {
  scene?: SceneId;
  settings?: FooterSettings;
  still?: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  /* Read live, so a dial changes the scene without starting it over. */
  const live = useRef(settings);
  useEffect(() => {
    live.current = settings;
  });

  const entry = SCENES.find((s) => s.id === scene) ?? SCENES[0];

  useEffect(() => {
    if (!wrap.current || !canvas.current) return;
    return runStage({
      wrap: wrap.current,
      canvas: canvas.current,
      scene: entry.make(),
      settings: () => live.current,
      still: still || window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, [entry, still]);

  return (
    <div ref={wrap} className={`${styles.strip} ${asciiFont.variable}`} role="img" aria-label={entry.alt}>
      <canvas key={entry.id} ref={canvas} className={styles.canvas} />
    </div>
  );
}
