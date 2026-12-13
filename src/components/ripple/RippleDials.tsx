"use client";

import { randomize } from "@/components/playground/controls/schema";
import { GLYPH_SETS } from "./constants";
import { SLIDERS, controls } from "./controls";
import { GLYPH_LABELS, WALL_PARAMS } from "./defaults";
import type { FieldParams } from "./types";
import styles from "./ripple.module.css";

type Props = {
  params: FieldParams;
  onChange: (p: FieldParams) => void;
  id: string;
};

function format(v: number, step: number, unit = ""): string {
  const digits = step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return `${v.toFixed(digits)}${unit}`;
}

/** Every dial of the field: native sliders, so a thumb drags under a finger. */
export default function RippleDials({ params, onChange, id }: Props) {
  const set = <K extends keyof FieldParams>(k: K, v: FieldParams[K]) => onChange({ ...params, [k]: v });

  return (
    <div className={styles.dials} id={id} role="group" aria-label="Dials">
      {params.element === "ascii" && (
        <div className={styles.dial}>
          <span className={styles.dialLabel}>ASCII set</span>
          <div className={styles.chips} role="radiogroup" aria-label="ASCII set">
            {GLYPH_SETS.map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={g === params.glyphs}
                className={styles.chip}
                onClick={() => set("glyphs", g)}
              >
                {GLYPH_LABELS[g]}
              </button>
            ))}
          </div>
        </div>
      )}

      {SLIDERS.map((k) => {
        const c = controls[k];
        const v = params[k];
        return (
          <label key={k} className={styles.dial}>
            <span className={styles.dialHead}>
              <span className={styles.dialLabel}>{c.label}</span>
              <span className={styles.dialValue}>{format(v, c.step, "unit" in c ? c.unit : "")}</span>
            </span>
            <input
              type="range"
              className={styles.range}
              min={c.min}
              max={c.max}
              step={c.step}
              value={v}
              style={{ "--fill": `${((v - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties}
              onChange={(e) => set(k, Number(e.currentTarget.value))}
            />
          </label>
        );
      })}

      <label className={styles.toggleRow}>
        <span className={styles.dialLabel}>Auto ripple</span>
        <input
          type="checkbox"
          role="switch"
          className={styles.switch}
          checked={params.autoRipple}
          onChange={(e) => set("autoRipple", e.currentTarget.checked)}
        />
      </label>

      <div className={styles.dialActions}>
        <button type="button" className={styles.pill} onClick={() => onChange({ ...WALL_PARAMS, element: params.element })}>
          Reset
        </button>
        <button
          type="button"
          className={styles.pill}
          onClick={() => {
            // Keep what it is made of: shuffle how it moves.
            const r = randomize(controls);
            onChange({ ...r, element: params.element, glyphs: params.glyphs });
          }}
        >
          Randomize
        </button>
      </div>
    </div>
  );
}
