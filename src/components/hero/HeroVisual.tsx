"use client";

import type { CSSProperties } from "react";
import AsciiKoi from "./AsciiKoi";
import CursorTrail from "./CursorTrail";
import { asciiFont } from "./font";
import styles from "./hero.module.css";

/** Every value the hero is drawn from, flat. Defaults are Karima's tuned set. */
export const HERO_DEFAULTS = {
  topRight: "#111b23",
  right: "#1d8870c4",
  left: "#83dac0",
  centre: "#7b9eb1",
  topLeft: "#dbeae4",
  ground: "#a9b2e5",
  fish: "#ffffff",
  spread: 1.52,
  grain: 0.54,
  fade: 0,
  height: 65,
  phoneHeight: 56,
  fadeIn: 1.25,
  rise: 30,
  koi: 10,
  size: 2.2,
  speed: 1.85,
  tailBeat: 1.5,
  wander: 1.4,
  detail: 5.5,
  brightness: 0.9,
  dart: 0.95,
  curiosity: 0.42,
  ripple: 1.65,
  chars: "classic" as string,
  trail: true,
  trailSpacing: 22,
  trailLife: 1.35,
};

export type HeroSettings = typeof HERO_DEFAULTS;

/** A plain 10px square in the fish colour, no outline, as a cursor. */
const squareCursor = (fill: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect x='3' y='3' width='10' height='10' fill='${fill}'/></svg>`,
  )}") 8 8, auto`;

/**
 * The visual: a grainy colour field with ASCII koi swimming around it,
 * rings wherever it is tapped, and a trail behind the mouse.
 *
 * `embedded` fills its parent instead of keeping the page hero's
 * proportions. `still` draws one settled frame and does nothing else,
 * for the tile on the advent wall.
 */
export default function HeroVisual({
  s = HERO_DEFAULTS,
  embedded = false,
  still = false,
}: {
  s?: HeroSettings;
  embedded?: boolean;
  still?: boolean;
}) {
  const vars = {
    "--c-top-right": s.topRight,
    "--c-right": s.right,
    "--c-left": s.left,
    "--c-centre": s.centre,
    "--c-top-left": s.topLeft,
    "--c-ground": s.ground,
    "--koi-ink": s.fish,
    "--hero-cursor": squareCursor(s.fish),
    "--koi-opacity": s.brightness,
    "--spread": s.spread,
    "--grain": s.grain,
    "--fade": `${s.fade}%`,
    "--hero-h": s.height,
    "--hero-h-phone": `${s.phoneHeight}svh`,
    "--enter-dur": `${s.fadeIn}s`,
    "--enter-rise": `${s.rise}px`,
    "--trail-life": `${s.trailLife}s`,
  } as CSSProperties;

  const enter = still ? "" : styles.enterImage;

  return (
    <section
      className={`${styles.hero} ${asciiFont.variable} ${embedded ? styles.embedded : ""} ${still ? styles.still : ""}`}
      style={vars}
      aria-label="ASCII koi swimming over a colour gradient"
    >
      {/* Layer 1: gradient + grain */}
      <div className={`${styles.background} ${enter}`} aria-hidden="true">
        <div className={styles.grain} />
        <div className={styles.fade} />
      </div>

      {/* Layer 2: koi + tap ripples */}
      <div className={`${styles.koi} ${enter}`}>
        <AsciiKoi
          count={s.koi}
          size={s.size}
          speed={s.speed}
          tailBeat={s.tailBeat}
          wander={s.wander}
          detail={s.detail}
          ink={s.fish}
          dart={s.dart}
          curiosity={s.curiosity}
          ripple={s.ripple}
          chars={s.chars}
          still={still}
        />
      </div>

      {/* Layer 3: cursor trail */}
      {s.trail && !still && <CursorTrail spacing={s.trailSpacing} chars={s.chars} />}
    </section>
  );
}
