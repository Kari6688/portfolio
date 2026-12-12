// Define a prototype's tunable parameters once; get the panel, persistence,
// Reset and Randomize for free. Pure: no React, safe to unit test.

export type SliderControl = { type: "slider"; label: string; min: number; max: number; step: number; default: number; unit?: string };
export type ToggleControl = { type: "toggle"; label: string; default: boolean };
export type SelectControl<O extends string = string> = { type: "select"; label: string; options: readonly O[]; default: O };
/** For a prototype's own subject (a particle, a shape). Never for UI chrome: that uses tokens. */
export type ColorControl = { type: "color"; label: string; default: string };

export type Control = SliderControl | ToggleControl | SelectControl | ColorControl;
export type Schema = Record<string, Control>;

export type ValueOf<C extends Control> = C extends SliderControl
  ? number
  : C extends ToggleControl
    ? boolean
    : C extends SelectControl<infer O>
      ? O
      : string;
export type Values<S extends Schema> = { [K in keyof S]: ValueOf<S[K]> };

/**
 * Identity helper that keeps literal types, so `values.speed` is a number
 * and a select's value is the union of its options.
 */
export function defineControls<const S extends Schema>(schema: S): S {
  return schema;
}

export function defaults<S extends Schema>(schema: S): Values<S> {
  const out: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(schema)) out[k] = c.default;
  return out as Values<S>;
}

function snap(v: number, c: SliderControl): number {
  const n = Math.round((v - c.min) / c.step) * c.step + c.min;
  const clamped = Math.min(c.max, Math.max(c.min, n));
  return Number(clamped.toFixed(6));
}

export function randomValue(c: Control, rand: () => number = Math.random): unknown {
  switch (c.type) {
    case "slider":
      return snap(c.min + rand() * (c.max - c.min), c);
    case "toggle":
      return rand() < 0.5;
    case "select":
      return c.options[Math.floor(rand() * c.options.length)] ?? c.default;
    case "color": {
      const h = Math.floor(rand() * 360);
      return hslToHex(h, 70, 60);
    }
  }
}

export function randomize<S extends Schema>(schema: S, rand: () => number = Math.random): Values<S> {
  const out: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(schema)) out[k] = randomValue(c, rand);
  return out as Values<S>;
}

/** Keeps only valid stored values, so a schema change never breaks a returning visitor. */
export function sanitize<S extends Schema>(schema: S, stored: unknown): Values<S> {
  const base = defaults(schema) as Record<string, unknown>;
  if (!stored || typeof stored !== "object") return base as Values<S>;
  const s = stored as Record<string, unknown>;
  for (const [k, c] of Object.entries(schema)) {
    const v = s[k];
    if (c.type === "slider" && typeof v === "number" && Number.isFinite(v)) base[k] = snap(v, c);
    if (c.type === "toggle" && typeof v === "boolean") base[k] = v;
    if (c.type === "select" && typeof v === "string" && c.options.includes(v)) base[k] = v;
    if (c.type === "color" && typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) base[k] = v;
  }
  return base as Values<S>;
}

function hslToHex(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(c * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
