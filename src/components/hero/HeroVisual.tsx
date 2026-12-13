"use client";

import type { CSSProperties } from "react";
import AsciiKoi from "./AsciiKoi";
import CursorTrail from "./CursorTrail";
import { asciiFont } from "./font";
import styles from "./hero.module.css";

/** Every value the hero is drawn from, flat. Defaults are Karima's tuned set. */
export const HERO_DEFAULTS = {
  topRight: "#3e7dae",
  right: "#9ed0c0c4",
  left: "#96f4d7",
  centre: "#a6d5ef",
  topLeft: "#f7e4d6",
  ground: "#939de0",
  fish: "#ffffff",
  spread: 1.03,
  grain: 0.39,
  fade: 25,
  height: 49,
  phoneHeight: 60,
  fadeIn: 1.25,
  rise: 30,
  koi: 6,
  size: 1.6,
  speed: 1.6,
  tailBeat: 1.4,
  wander: 1.4,
  detail: 5.5,
  brightness: 0.64,
  dart: 0.9,
  curiosity: 0.65,
  ripple: 1.1,
  trail: true,
  trailSpacing: 17,
  trailLife: 1.05,
};

export type HeroSettings = typeof HERO_DEFAULTS;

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
          still={still}
        />
      </div>

      {/* Layer 3: cursor trail */}
      {s.trail && !still && <CursorTrail spacing={s.trailSpacing} />}
    </section>
  );
}
