"use client";

import { useDialKit } from "dialkit";
import FrostWindow from "./FrostWindow";
import { DEFAULT_LOOK as D } from "./look";

/**
 * The frosted window with its dials: the view, the snow, the frost, the
 * light and the grain, all live. Shown in development or behind ?dials;
 * shut, the window looks the way the defaults in look.ts say.
 */
export default function FrostLive({ embedded = false }: { embedded?: boolean }) {
  const d = useDialKit(
    "Frosted window",
    {
      image: {
        exposure: [D.exposure, 0.4, 1.8, 0.01],
        saturation: [D.saturation, 0, 2, 0.01],
        contrast: [D.contrast, 0.5, 1.6, 0.01],
        /* -1 cold, 1 warm. */
        warmth: [D.warmth, -1, 1, 0.01],
      },
      snow: {
        /* Shares of the default. */
        amount: [D.snow, 0, 2.5, 0.05],
        size: [D.flake, 0.4, 2.5, 0.05],
        speed: [D.fall, 0.2, 3, 0.05],
        wind: [D.wind, 0, 4, 0.05],
        /* How far a flake turns as it tumbles. */
        tumble: [D.tumble, 0, 0.6, 0.01],
        /* How far it smears down its fall. */
        smear: [D.smear, 0, 0.08, 0.002],
        opacity: [D.opacity, 0, 1.5, 0.05],
        /* How much shows through the fog. */
        behindFog: [D.behind, 0, 2.5, 0.05],
      },
      frost: {
        /* How thick the fog is. */
        thickness: [D.veil, 0, 0.8, 0.01],
        /* How much thicker towards the frame. */
        edges: [D.edges, 0, 2, 0.05],
        blur: [D.blur, 0.4, 2.5, 0.05],
        drops: [D.drops, 0, 3, 0.05],
        /* Seconds before the fog starts coming back. */
        returnsAfter: [D.returns, 0.2, 6, 0.1],
        regrowSpeed: [D.regrow, 0.2, 4, 0.05],
        brush: [D.brush, 0.5, 2.5, 0.05],
      },
      lighting: {
        /* How much the city's lights glow through the fog. */
        bloom: [D.bloom, 0, 1, 0.01],
        /* The fog's brightness: 0 dark, 1 white. */
        fogBrightness: [D.glass, 0, 1, 0.01],
        /* -1 cold light on the glass, 1 warm. */
        fogTint: [D.tint, -1, 1, 0.01],
        vignette: [D.vignette, 0, 0.9, 0.01],
      },
      grain: {
        /* The fog's own grain. */
        fog: [D.grain, 0, 3, 0.05],
        /* In screen pixels. */
        size: [D.grainSize, 1, 4, 0.5],
        /* A grain over the view itself. */
        film: [D.film, 0, 1, 0.01],
      },
    },
    { id: "frost", persist: true },
  );

  return (
    <FrostWindow
      embedded={embedded}
      look={{
        exposure: d.image.exposure,
        saturation: d.image.saturation,
        contrast: d.image.contrast,
        warmth: d.image.warmth,
        snow: d.snow.amount,
        flake: d.snow.size,
        fall: d.snow.speed,
        wind: d.snow.wind,
        tumble: d.snow.tumble,
        smear: d.snow.smear,
        opacity: d.snow.opacity,
        behind: d.snow.behindFog,
        veil: d.frost.thickness,
        edges: d.frost.edges,
        blur: d.frost.blur,
        drops: d.frost.drops,
        returns: d.frost.returnsAfter,
        regrow: d.frost.regrowSpeed,
        brush: d.frost.brush,
        bloom: d.lighting.bloom,
        glass: d.lighting.fogBrightness,
        tint: d.lighting.fogTint,
        vignette: d.lighting.vignette,
        grain: d.grain.fog,
        grainSize: d.grain.size,
        film: d.grain.film,
      }}
    />
  );
}
