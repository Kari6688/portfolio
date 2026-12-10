/**
 * Everything about the frosted window's look that can be tuned, and what
 * it is tuned to now. The dials panel (?dials on a deployed build) moves
 * these live on /frost and on the day 9 door; the wall's tile always uses
 * the defaults.
 */
export type Look = {
  /* The view. 1, 1, 1, 0 is the picture as it is. */
  exposure: number;
  saturation: number;
  contrast: number;
  /* -1 cold, 1 warm. */
  warmth: number;

  /* The snow. Amount and size are shares of the default. */
  snow: number;
  flake: number;
  /* How fast it falls, and how hard the wind pushes it. Shares. */
  fall: number;
  wind: number;
  /* How far a flake turns as it tumbles, 0 not at all. */
  tumble: number;
  /* How far it smears down its fall, in seconds of the fall. */
  smear: number;
  /* How strongly it shows, outside and through the fog. Shares. */
  opacity: number;
  behind: number;

  /* The frost. veil is how much the fog lifts the view towards its
     colour; edges is how much thicker it gets towards the frame; blur
     is how far the view is smudged. Drops, regrowth and brush are
     shares; returns is seconds before the fog starts coming back. */
  veil: number;
  edges: number;
  blur: number;
  drops: number;
  returns: number;
  regrow: number;
  brush: number;

  /* The light. bloom is how much the view's lights glow through the
     fog; glass is the fog's brightness, 0.5 as it is, 0 dark, 1 white;
     tint is -1 cold light on the glass, 1 warm; vignette is the shadow
     where the glass meets the frame. */
  bloom: number;
  glass: number;
  tint: number;
  vignette: number;

  /* The grain. grain is the fog's own grain, as a share; grainSize is
     its size in screen pixels; film is a grain over the view itself. */
  grain: number;
  grainSize: number;
  film: number;
};

export const DEFAULT_LOOK: Look = {
  exposure: 0.74,
  saturation: 1.43,
  contrast: 1.18,
  warmth: -0.38,

  snow: 1.1,
  flake: 0.8,
  fall: 0.5,
  wind: 0.45,
  tumble: 0.22,
  smear: 0.018,
  opacity: 1.1,
  behind: 1,

  veil: 0.4,
  edges: 0.7,
  blur: 1.15,
  drops: 0.5,
  returns: 0.7,
  regrow: 1.55,
  brush: 1,

  bloom: 0.32,
  glass: 0.5,
  tint: 0,
  vignette: 0.28,

  grain: 1,
  grainSize: 1,
  film: 0,
};

/* What a change has to redraw. The view, and everything drawn from it;
   the fog alone; or the snow alone. The rest is read every frame. */
export const viewKey = (l: Look) => [l.exposure, l.saturation, l.contrast, l.warmth, l.film, l.grainSize].join();
export const fogKey = (l: Look) =>
  [l.veil, l.edges, l.blur, l.drops, l.bloom, l.glass, l.tint, l.grain, l.grainSize].join();
export const snowKey = (l: Look) => [l.snow, l.flake].join();
