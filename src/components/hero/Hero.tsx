"use client";

import { useState } from "react";
import { useDialKit } from "dialkit";
import HeroVisual, { HERO_DEFAULTS as D } from "./HeroVisual";
import { CHARSET_NAMES } from "./charsets";

/**
 * The hero with its dials (open the page with ?dials): the colours, the
 * shape of the gradient, the entrance and the fish, and how they answer
 * a tap. Defaults live in HeroVisual, so the wall's still tile draws
 * from the same numbers.
 */
export default function Hero({ embedded = false }: { embedded?: boolean }) {
  const [run, setRun] = useState(0);

  const d = useDialKit(
    "Hero",
    {
      colours: {
        /* The five blobs, by where they sit, and the ground under them. */
        topRight: { type: "color", default: D.topRight },
        right: { type: "color", default: D.right },
        left: { type: "color", default: D.left },
        centre: { type: "color", default: D.centre },
        topLeft: { type: "color", default: D.topLeft },
        ground: { type: "color", default: D.ground },
        /* The koi, the rings and the trail. */
        fish: { type: "color", default: D.fish },
      },
      gradient: {
        /* How far each blob reaches: 1 is as drawn. */
        spread: [D.spread, 0.4, 2, 0.01],
        grain: [D.grain, 0, 1, 0.01],
        /* The fade into the page, as a share of the height. */
        fade: [D.fade, 0, 70, 1],
        /* Height as a % of the width on desktop, and of the screen on a phone. */
        height: [D.height, 25, 80, 1],
        phoneHeight: [D.phoneHeight, 40, 100, 1],
      },
      animation: {
        /* The entrance: seconds, and how far it rises in px. */
        fadeIn: [D.fadeIn, 0, 2.5, 0.05],
        rise: [D.rise, 0, 80, 1],
        replay: { type: "action", label: "Replay entrance" },
        /* Fish on desktop; a phone gets about 60% of them. */
        koi: [D.koi, 1, 12, 1],
        size: [D.size, 0.5, 2.5, 0.05],
        speed: [D.speed, 0.2, 3, 0.05],
        tailBeat: [D.tailBeat, 0.2, 3, 0.05],
        /* How much they meander. 0 swims dead straight. */
        wander: [D.wander, 0, 2, 0.05],
        /* Pixels per character: lower is finer. */
        detail: [D.detail, 4, 12, 0.5],
        brightness: [D.brightness, 0.2, 1, 0.01],
        /* The type the fish are drawn in, darkest to brightest. */
        chars: { type: "select", options: CHARSET_NAMES, default: D.chars },
      },
      interaction: {
        /* How hard a touched fish bolts. */
        dart: [D.dart, 0, 2, 0.05],
        /* How far away a tap on the water draws fish, as a share of the hero. */
        curiosity: [D.curiosity, 0, 1, 0.01],
        ripple: [D.ripple, 0.3, 2.5, 0.05],
        trail: D.trail,
        /* px the mouse travels between characters */
        trailSpacing: [D.trailSpacing, 6, 60, 1],
        /* seconds each one lasts */
        trailLife: [D.trailLife, 0.2, 2, 0.05],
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

  return (
    <HeroVisual
      key={run}
      embedded={embedded}
      s={{ ...d.colours, ...d.gradient, ...d.animation, ...d.interaction }}
    />
  );
}
