"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { borders, card, perforated } from "./art";
import ChristmasStamp from "./ChristmasStamp";
import { christmasInks, christmasMotifs, WORDS_MAX, XMAS_DEFAULT, type XmasStamp } from "./christmas";
import { XMAS_TUNE, type XmasTune } from "./christmasTune";
import PeelSheet from "./PeelSheet";
import Postmark from "./Postmark";
import styles from "./postage.module.css";
import xmas from "./christmas.module.css";

/* The chips' own paper, which is what a picture's cut lines are drawn
   in on its little icon. Kept in step with --chip in the CSS. */
const CHIP = "#f1eee6";

/* The gummed back of a stamp, seen when a corner is turned over. */
const BACK = "#f6f2e9";
/** A peeled stamp, as a share of the big print on the sheet. */
const STUCK_SIZE = 0.42;
const MAX_STUCK = 8;

type Carried = {
  stamp: XmasStamp;
  w: number;
  /* where in it the pointer has hold of it */
  gx: number;
  gy: number;
  x: number;
  y: number;
  rot: number;
  pointerId: number;
  id: number;
  /* the page's size, for keeping it on the page */
  rw: number;
  rh: number;
};
/* Where a carried stamp's box sits, kept inside the page while it is
   carried, so where it is seen in the hand is where it lands. */
const carriedPos = (c: Carried) => {
  const { left, top } = carriedBox(c, c.rw, c.rh);
  return { left, top };
};

function carriedBox(c: Carried, rw: number, rh: number) {
  const h = (c.w * 380) / 300;
  const left = Math.min(rw - c.w - 4, Math.max(4, c.x - c.gx));
  const top = Math.min(rh - h - 4, Math.max(4, c.y - c.gy));
  return { left, top, h };
}

/* Stuck down, by its centre as a share of the maker, so it keeps its
   place when the window changes size. */
type Stuck = { id: number; stamp: XmasStamp; w: number; rot: number; fx: number; fy: number };

/**
 * Day 18 — a Christmas stamp of your own.
 *
 * The press from day 15, with a drawer of Christmas pictures and inks,
 * and two things a stamp of your own should have: your own words along
 * the bottom, and a postmark. A picture, an ink or a border is a new
 * press; the words are set into the plate as you type and printed when
 * you are done with them. Tap the stamp for another print of the same.
 *
 * And it is a sticker: pull a corner and it peels up off its sheet,
 * pull far enough and it comes away in your hand, and wherever you let
 * go it sticks. A fresh one is printed in the gap. Stuck ones can be
 * picked up and moved again; the oldest go once there are too many.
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
  const stampRef = useRef(stamp);
  stampRef.current = stamp;

  useEffect(() => {
    onChange?.(stamp);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp]);

  const root = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const [carry, setCarry] = useState<Carried | null>(null);
  const [stuck, setStuck] = useState<Stuck[]>([]);
  const nextId = useRef(1);
  const refill = useRef(0);
  /* Counts stamps put back on the sheet, so one lands again even when it
     is the very print that was there. */
  const [putBack, setPutBack] = useState(0);

  /* Peeled clean off: the stamp is in the hand, a little smaller than
     the big print on the sheet, held where it was grabbed. */
  const onPeelOff = useCallback(
    (e: { clientX: number; clientY: number; pointerId: number; grab: { x: number; y: number } }) => {
      const r = root.current?.getBoundingClientRect();
      const sr = sheetRef.current?.getBoundingClientRect();
      if (!r || !sr) return;
      const w = sr.width * STUCK_SIZE;
      const k = w / sr.width;
      setGone(true);
      setCarry({
        stamp: { ...stampRef.current },
        w,
        gx: e.grab.x * k,
        gy: e.grab.y * k,
        x: e.clientX - r.left,
        y: e.clientY - r.top,
        rot: (Math.random() - 0.5) * 14,
        pointerId: e.pointerId,
        id: 0,
        rw: r.width,
        rh: r.height,
      });
    },
    [],
  );

  /* Picking up one that is already stuck down. */
  const pickUp = (s: Stuck, e: React.PointerEvent) => {
    const r = root.current?.getBoundingClientRect();
    if (!r || e.button !== 0) return;
    e.preventDefault();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const left = s.fx * r.width - s.w / 2;
    const top = s.fy * r.height - (s.w * 380) / 300 / 2;
    setStuck((all) => all.filter((o) => o.id !== s.id));
    setCarry({ stamp: s.stamp, w: s.w, gx: x - left, gy: y - top, x, y, rot: s.rot, pointerId: e.pointerId, id: s.id, rw: r.width, rh: r.height });
  };

  /* Carrying: follow the pointer anywhere on the page, and stick down
     where it is let go. */
  useEffect(() => {
    if (!carry) return;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== carry.pointerId) return;
      const r = root.current?.getBoundingClientRect();
      if (!r) return;
      setCarry((c) => (c ? { ...c, x: e.clientX - r.left, y: e.clientY - r.top, rw: r.width, rh: r.height } : c));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== carry.pointerId) return;
      const r = root.current?.getBoundingClientRect();
      const sr = sheetRef.current?.getBoundingClientRect();
      const c = carry;
      setCarry(null);
      if (!r) return;
      const { left, top, h } = carriedBox(c, r.width, r.height);
      const cx = left + c.w / 2;
      const cy = top + h / 2;
      /* Dropped back over the sheet: it goes back into its place there,
         rather than sticking down on top of the big print. */
      if (sr && cx + r.left > sr.left && cx + r.left < sr.right && cy + r.top > sr.top && cy + r.top < sr.bottom) {
        window.clearTimeout(refill.current);
        setGone(false);
        setPutBack((n) => n + 1);
        setStamp(c.stamp);
        return;
      }
      const placed: Stuck = {
        id: c.id || nextId.current++,
        stamp: c.stamp,
        w: c.w,
        rot: c.rot,
        /* exactly where it was let go: it was kept on the page while carried */
        fx: cx / r.width,
        fy: cy / r.height,
      };
      setStuck((all) => [...all, placed].slice(-MAX_STUCK));
      /* a fresh print in the gap on the sheet */
      if (gone) {
        refill.current = window.setTimeout(() => {
          setGone(false);
          setStamp((s) => ({ ...s, seed: s.seed + 1 }));
        }, 380);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [carry, gone]);

  const set = (patch: Partial<XmasStamp>, print = true) =>
    setStamp((s) => ({ ...s, ...patch, seed: print ? s.seed + 1 : s.seed }));
  const pressAgain = () => set({});

  const motif = christmasMotifs[stamp.m];
  const words = stamp.words ?? motif.caption;
  const outline = borders[stamp.b]?.perforated ? perforated(tune.press.hole, tune.press.pitch) : card(7);
  const markStyle: CSSProperties = {
    ["--mark-w" as string]: `${tune.mark.width}%`,
    ["--mark-right" as string]: `${tune.mark.right}%`,
    ["--mark-top" as string]: `${tune.mark.top}%`,
    ["--mark-turn" as string]: `${tune.mark.angle}deg`,
  };

  return (
    <div ref={root} className={`${styles.maker} ${embedded ? styles.embedded : xmas.page}`}>
      <div className={styles.stage}>
        <div ref={sheetRef} className={xmas.holder}>
          <PeelSheet outline={outline} back={BACK} gone={gone} onPeelOff={onPeelOff}>
            <button
              type="button"
              key={`print${stamp.seed}-${putBack}`}
              className={`${styles.sheet} ${xmas.sheet}`}
              onClick={pressAgain}
              aria-label="Print another"
              title="Print another, or pull a corner to peel it off"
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
                style={markStyle}
              />
            )}
          </PeelSheet>
        </div>
      </div>

      {stuck.map((s) => (
        <div
          key={s.id}
          className={xmas.stuck}
          style={{
            width: s.w,
            left: `calc(${s.fx * 100}% - ${s.w / 2}px)`,
            top: `calc(${s.fy * 100}% - ${(s.w * 380) / 300 / 2}px)`,
            transform: `rotate(${s.rot}deg)`,
          }}
          onPointerDown={(e) => pickUp(s, e)}
        >
          <ChristmasStamp stamp={s.stamp} tune={tune} className={styles.stamp} />
          {s.stamp.mark && <Postmark seed={s.id} town={tune.mark.town} line={tune.mark.line} ink={tune.mark.ink} className={xmas.stuckMark} style={markStyle} />}
        </div>
      ))}

      {carry && (
        <div
          className={`${xmas.stuck} ${xmas.carried} ${carry.id ? "" : xmas.fresh}`}
          style={{
            width: carry.w,
            ...carriedPos(carry),
            /* turned about its middle, as it will be once stuck down, so
               it does not shift as it lands */
            transform: `rotate(${carry.rot}deg)`,
          }}
        >
          <ChristmasStamp stamp={carry.stamp} tune={tune} className={styles.stamp} />
          {carry.stamp.mark && <Postmark seed={carry.id || 99} town={tune.mark.town} line={tune.mark.line} ink={tune.mark.ink} className={xmas.stuckMark} style={markStyle} />}
        </div>
      )}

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
