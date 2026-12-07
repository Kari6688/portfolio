"use client";

import { useEffect, useId, useState } from "react";
import { borders, card, inks, motifs, perforated } from "./art";
import { PRESS, type Press, type StampSettings } from "./defaults";
import PostageStamp from "./PostageStamp";
import styles from "./postage.module.css";

/* The chips' own paper, which is also what a picture's cut lines are
   drawn in on its little icon. Kept in step with --chip in the CSS. */
const CHIP = "#fbf9f4";

/**
 * Day 7 — a stamp you set yourself.
 *
 * Three choices, a border, a picture and an ink, and the stamp in the
 * middle. A choice is not swapped in: the sheet takes a press and the
 * new impression lands, with its own grain, so changing your mind is
 * also printing another one. Tap the stamp itself to pull another print
 * of the same thing — no two come out alike.
 */
export default function StampMaker({
  press = PRESS,
  embedded = false,
  initial,
  onChange,
}: {
  press?: Press;
  embedded?: boolean;
  /** Where to start, for a page that keeps the stamp, such as the letter. */
  initial?: StampSettings;
  /** Every new print, as settings rather than a picture. */
  onChange?: (stamp: StampSettings) => void;
}) {
  const name = useId();
  const [b, setB] = useState(initial?.b ?? 0);
  const [m, setM] = useState(initial?.m ?? 0);
  const [k, setK] = useState(initial?.k ?? 0);
  const [seed, setSeed] = useState(initial?.seed ?? 1);
  useEffect(() => {
    onChange?.({ b, m, k, seed });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b, m, k, seed]);
  const pressAgain = () => setSeed((n) => n + 1);
  const pick = (set: (i: number) => void) => (i: number) => {
    set(i);
    pressAgain();
  };

  const border = borders[b];
  const motif = motifs[m];
  const ink = inks[k];

  return (
    <div className={`${styles.maker} ${embedded ? styles.embedded : ""}`}>
      <div className={styles.stage}>
        <button
          type="button"
          key={seed}
          className={styles.sheet}
          onClick={pressAgain}
          aria-label="Print another"
        >
          <PostageStamp
            border={border}
            motif={motif}
            ink={ink}
            seed={seed}
            press={press}
            className={styles.stamp}
            printClass={styles.print}
          />
        </button>
        <p className={`${styles.hint} bit`} aria-live="polite">
          Tap for another print · No. {String(seed).padStart(3, "0")}
        </p>
      </div>

      <div className={styles.controls}>
        <Choice label="Border" name={`${name}b`} value={b} onPick={pick(setB)}>
          {borders.map((o) => (
            <span key={o.id} className={styles.chipBody}>
              <svg viewBox="0 0 300 380" className={styles.icon} aria-hidden="true">
                <path d={o.perforated ? perforated(20, 64) : card(18)} fill="currentColor" opacity="0.14" />
                <g
                  className={styles.iconFrame}
                  dangerouslySetInnerHTML={{
                    __html: o.frame("currentColor", "transparent").replace(/stroke-width="[\d.]+"/g, 'stroke-width="16"'),
                  }}
                />
              </svg>
              <span className={styles.chipName}>{o.name}</span>
            </span>
          ))}
        </Choice>

        <Choice label="Picture" name={`${name}m`} value={m} onPick={pick(setM)}>
          {motifs.map((o) => (
            <span key={o.id} className={styles.chipBody}>
              <svg viewBox="0 0 200 200" className={styles.icon} aria-hidden="true">
                <g dangerouslySetInnerHTML={{ __html: o.draw("currentColor", CHIP) }} />
              </svg>
              <span className={styles.chipName}>{o.name}</span>
            </span>
          ))}
        </Choice>

        <Choice label="Ink" name={`${name}k`} value={k} onPick={pick(setK)}>
          {inks.map((o) => (
            <span key={o.id} className={styles.chipBody}>
              <span
                className={`${styles.swatch} ${o.blind ? styles.swatchBlind : ""}`}
                style={{ ["--paper" as string]: o.paper, ["--ink" as string]: o.ink }}
                aria-hidden="true"
              />
              <span className={styles.chipName}>{o.name}</span>
            </span>
          ))}
        </Choice>
      </div>
    </div>
  );
}

function Choice({
  label,
  name,
  value,
  onPick,
  children,
}: {
  label: string;
  name: string;
  value: number;
  onPick: (i: number) => void;
  children: React.ReactNode[];
}) {
  return (
    <fieldset className={styles.row}>
      <legend className={`${styles.label} bit`}>{label}</legend>
      <div className={styles.chips}>
        {children.map((child, i) => (
          <label key={i} className={styles.chip}>
            <input
              type="radio"
              name={name}
              checked={value === i}
              onChange={() => onPick(i)}
              className={styles.radio}
            />
            {child}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
