"use client";

import { useState, type CSSProperties } from "react";
import { useDialKit } from "dialkit";
import AsciiKoi from "./AsciiKoi";
import CursorTrail from "./CursorTrail";
import styles from "./hero.module.css";

/**
 * Just the visual: a grainy colour field with ASCII koi swimming around
 * it, rings wherever it is tapped, and a trail behind the mouse. The
 * field fades up as the page loads.
 *
 * Every number here is on a dial (open the page with ?dials): the
 * colours, the shape of the gradient, the entrance and the fish, and how
 * they answer a tap.
 */
export default function Hero() {
  const [run, setRun] = useState(0);

  const d = useDialKit(
    "Hero",
    {
      colours: {
        /* The five blobs, by where they sit, and the ground under them. */
        topRight: { type: "color", default: "#3e7dae" },
        right: { type: "color", default: "#9ed0c0c4" },
        left: { type: "color", default: "#96f4d7" },
        centre: { type: "color", default: "#a6d5ef" },
        topLeft: { type: "color", default: "#f7e4d6" },
        ground: { type: "color", default: "#939de0" },
        /* The koi, the rings and the trail. */
        fish: { type: "color", default: "#ffffff" },
      },
      gradient: {
        /* How far each blob reaches: 1 is as drawn. */
        spread: [1.03, 0.4, 2, 0.01],
        grain: [0.35, 0, 1, 0.01],
        /* The fade into the page, as a share of the height. */
        fade: [25, 0, 70, 1],
        /* Height as a % of the width on desktop, and of the screen on a phone. */
        height: [49, 25, 80, 1],
        phoneHeight: [60, 40, 100, 1],
      },
      animation: {
        /* The entrance: seconds, and how far it rises in px. */
        fadeIn: [1.25, 0, 2.5, 0.05],
        rise: [30, 0, 80, 1],
        replay: { type: "action", label: "Replay entrance" },
        /* Fish on desktop; a phone gets about 60% of them. */
        koi: [6, 1, 12, 1],
        size: [1.6, 0.5, 2.5, 0.05],
        speed: [1.4, 0.2, 3, 0.05],
        tailBeat: [1.5, 0.2, 3, 0.05],
        /* How much they meander. 0 swims dead straight. */
        wander: [1.4, 0, 2, 0.05],
        /* Pixels per character: lower is finer. */
        detail: [5.5, 4, 12, 0.5],
        brightness: [0.9, 0.2, 1, 0.01],
      },
      interaction: {
        /* How hard a touched fish bolts. */
        dart: [0.95, 0, 2, 0.05],
        /* How far away a tap on the water draws fish, as a share of the hero. */
        curiosity: [0.64, 0, 1, 0.01],
        ripple: [1.1, 0.3, 2.5, 0.05],
        trail: true,
        /* px the mouse travels between characters */
        trailSpacing: [17, 6, 60, 1],
        /* seconds each one lasts */
        trailLife: [1.05, 0.2, 2, 0.05],
      },
    },
    {
      id: "hero",
      persist: true,
      onAction: (path: string) => {
        if (path.endsWith("replay")) setRun((n) => n + 1);
      },
    },
  );

  const c = d.colours;
  const vars = {
    "--c-top-right": c.topRight,
    "--c-right": c.right,
    "--c-left": c.left,
    "--c-centre": c.centre,
    "--c-top-left": c.topLeft,
    "--c-ground": c.ground,
    "--koi-ink": c.fish,
    "--koi-opacity": d.animation.brightness,
    "--spread": d.gradient.spread,
    "--grain": d.gradient.grain,
    "--fade": `${d.gradient.fade}%`,
    "--hero-h": d.gradient.height,
    "--hero-h-phone": `${d.gradient.phoneHeight}svh`,
    "--enter-dur": `${d.animation.fadeIn}s`,
    "--enter-rise": `${d.animation.rise}px`,
    "--trail-life": `${d.interaction.trailLife}s`,
  } as CSSProperties;

  return (
    <section
      key={run}
      className={styles.hero}
      style={vars}
      aria-label="ASCII koi swimming over a colour gradient"
    >
      {/* Layer 1: gradient + grain */}
      <div className={`${styles.background} ${styles.enterImage}`} aria-hidden="true">
        <div className={styles.grain} />
        <div className={styles.fade} />
      </div>

      {/* Layer 2: koi + tap ripples */}
      <div className={`${styles.koi} ${styles.enterImage}`}>
        <AsciiKoi
          count={d.animation.koi}
          size={d.animation.size}
          speed={d.animation.speed}
          tailBeat={d.animation.tailBeat}
          wander={d.animation.wander}
          detail={d.animation.detail}
          ink={c.fish}
          dart={d.interaction.dart}
          curiosity={d.interaction.curiosity}
          ripple={d.interaction.ripple}
        />
      </div>

      {/* Layer 3: cursor trail */}
      {d.interaction.trail && <CursorTrail spacing={d.interaction.trailSpacing} />}
    </section>
  );
}
