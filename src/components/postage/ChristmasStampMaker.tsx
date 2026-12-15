"use client";

import { useEffect, useId, useState } from "react";
import { borders, card, perforated } from "./art";
import ChristmasStamp from "./ChristmasStamp";
import { christmasInks, christmasMotifs, WORDS_MAX, XMAS_DEFAULT, type XmasStamp } from "./christmas";
import { XMAS_TUNE, type XmasTune } from "./christmasTune";
import Postmark from "./Postmark";
import styles from "./postage.module.css";
import xmas from "./christmas.module.css";

/* The chips' own paper, which is what a picture's cut lines are drawn
   in on its little icon. Kept in step with --chip in the CSS. */
const CHIP = "#f1eee6";

/**
 * Day 19 — a Christmas stamp of your own.
 *
 * The press from day 15, with a drawer of Christmas pictures and inks,
 * and two things a stamp of your own should have: your own words along
 * the bottom, and a postmark. A picture, an ink or a border is a new
 * press; the words are set into the plate as you type and printed when
 * you are done with them. Tap the stamp for another print of the same.
 *
 * Everything it makes is settings (see ./christmas.ts), handed out
 * through `onChange`, so the postcard can take the stamp with it.
 */
export default function ChristmasStampMaker({
  tune = XMAS_TUNE,
  embedded = false,
  initial,
  onChange,
}: {
  /** The presets' numbers: the dials on /christmas-stamps pass theirs. */
  tune?: XmasTune;
  embedded?: boolean;
  initial?: XmasStamp;
  onChange?: (stamp: XmasStamp) => void;
}) {
  const name = useId();
  const [stamp, setStamp] = useState<XmasStamp>(initial ?? XMAS_DEFAULT);
  /* The postmark lands once per time it is put on, not on every print. */
  const [markKey, setMarkKey] = useState(0);

  useEffect(() => {
    onChange?.(stamp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);

  const set = (patch: Partial<XmasStamp>, print = true) =>
    setStamp((s) => ({ ...s, ...patch, seed: print ? s.seed + 1 : s.seed }));
  const pressAgain = () => set({});

  const motif = christmasMotifs[stamp.m];
  const words = stamp.words ?? motif.caption;

  return (
    <div className={`${styles.maker} ${embedded ? styles.embedded : xmas.page}`}>
      <div className={styles.stage}>
        <div className={xmas.holder}>
          <button
            type="button"
            key={`print${stamp.seed}`}
            className={`${styles.sheet} ${xmas.sheet}`}
            onClick={pressAgain}
            aria-label="Print another"
            title="Print another"
          >
            <ChristmasStamp stamp={stamp} tune={tune} className={styles.stamp} printClass={styles.print} />
          </button>
          {stamp.mark && (
            <Postmark
              key={`mark${markKey}`}
              seed={markKey + 1}
              town={tune.mark.town}
              line={tune.mark.line}
              ink={tune.mark.ink}
              className={xmas.postmark}
              style={{
                ["--mark-w" as string]: `${tune.mark.width}%`,
                ["--mark-right" as string]: `${tune.mark.right}%`,
                ["--mark-top" as string]: `${tune.mark.top}%`,
                ["--mark-turn" as string]: `${tune.mark.angle}deg`,
              }}
            />
          )}
        </div>
      </div>

      <div className={styles.controls}>
        <Choice label="Picture" name={`${name}m`} value={stamp.m} onPick={(m) => set({ m })}>
          {christmasMotifs.map((o) => (
            <span key={o.id} className={`${styles.chipBody} ${xmas.chip}`} title={o.name}>
              <svg viewBox="0 0 200 200" className={`${styles.icon} ${xmas.icon}`} aria-hidden="true">
                <g dangerouslySetInnerHTML={{ __html: o.draw("currentColor", CHIP) }} />
              </svg>
              <span className={styles.chipName}>{o.name}</span>
            </span>
          ))}
        </Choice>

        <Choice label="Ink" name={`${name}k`} value={stamp.k} onPick={(k) => set({ k })}>
          {christmasInks.map((o) => (
            <span key={o.id} className={`${styles.chipBody} ${xmas.chip}`} title={o.name}>
              <span
                className={styles.swatch}
                style={{ ["--paper" as string]: o.paper, ["--ink" as string]: o.ink }}
                aria-hidden="true"
              />
              <span className={styles.chipName}>{o.name}</span>
            </span>
          ))}
        </Choice>

        <Choice label="Border" name={`${name}b`} value={stamp.b} onPick={(b) => set({ b })}>
          {borders.map((o) => (
            <span key={o.id} className={`${styles.chipBody} ${xmas.chip}`} title={o.name}>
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

        <div className={xmas.line}>
          <label className={xmas.words}>
            <span className={styles.chipName}>Words on the stamp</span>
            <input
              type="text"
              value={words}
              maxLength={WORDS_MAX}
              spellCheck={false}
              autoComplete="off"
              enterKeyHint="done"
              placeholder={motif.caption}
              onChange={(e) => set({ words: e.target.value }, false)}
              onBlur={() => {
                /* Done with the words: an empty line goes back to the
                   picture's own, and the plate is printed again. */
                set({ words: stamp.words !== null && stamp.words.trim() === "" ? null : stamp.words });
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
            />
          </label>
          <label className={styles.chip} title="Postmark">
            <input
              type="checkbox"
              checked={stamp.mark}
              onChange={(e) => {
                setMarkKey((n) => n + 1);
                set({ mark: e.target.checked }, false);
              }}
              className={styles.radio}
            />
            <span className={`${styles.chipBody} ${xmas.chip}`}>
              <svg viewBox="0 0 40 40" className={xmas.markIcon} aria-hidden="true">
                <circle cx="25" cy="20" r="11" fill="none" stroke="currentColor" strokeWidth="2.4" />
                <path d="M2 14 q3 -3 6 0 t6 0 M2 20 q3 -3 6 0 t6 0 M2 26 q3 -3 6 0 t6 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
              <span className={styles.chipName}>Postmark</span>
            </span>
          </label>
        </div>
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
    <fieldset className={`${styles.row} ${xmas.row}`}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.chips}>
        {children.map((child, i) => (
          <label key={i} className={styles.chip}>
            <input type="radio" name={name} checked={value === i} onChange={() => onPick(i)} className={styles.radio} />
            {child}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
