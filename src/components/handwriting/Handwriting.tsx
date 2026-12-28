"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { hand, shapes, strokesOf, useInk, type Mark } from "./useInk";
import { inkFilter, useDials } from "./dials";
import styles from "./handwriting.module.css";

const FIRST = "Karima";
const MAX = 160;
/** The px one word is set at on a desktop. */
const WORD = 170;

const TYPES: Record<string, string> = {
  "Editorial Old": "var(--font-display)",
  "Neue Montreal": "var(--font-text)",
  "NeueBit": "var(--font-bit)",
  "Handtype": "var(--hand)",
};

/** The sheet: every key under the line. */
const SHEET = ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789.,!?'\"-:;&()"].map((row) => [...row]);

/** A letter being written: its own shape, let through where the pen has been. */
function Writing({ mark, shape, uid }: { mark: Mark; shape: string; uid: string }) {
  const g = hand[shape];
  const id = `${uid}-${mark.id}`;
  const turns = strokesOf(shape, mark.lift);
  return (
    <svg viewBox={`0 -900 ${g.w} 1350`} style={{ width: `${g.w / 1000}em` }}>
      <mask id={id} maskUnits="userSpaceOnUse" x={-600} y={-1100} width={g.w + 1200} height={1900}>
        {g.lines.map((l, i) => (
          <polyline
            key={i}
            points={l.join(" ")}
            pathLength={1}
            strokeWidth={g.pen * 1.9 + 20}
            style={{
              animationDelay: `${(mark.wait ?? 0) + turns[i].at / mark.pace}ms`,
              animationDuration: `${turns[i].for / mark.pace}ms`,
            } as CSSProperties}
          />
        ))}
      </mask>
      <text fontSize={1000} mask={`url(#${id})`}>{shape}</text>
    </svg>
  );
}

/**
 * Day 29 — Handtype, a typeface from my handwriting.
 *
 * The letters are KarimaInk's, which join, gone over in pencil
 * (scripts/handwriting).
 * What you type into is a real text field set in the face, so the caret,
 * selection and wrapping are the browser's own; the ink is a copy laid
 * under it, where new letters are written stroke by stroke.
 */
export default function Handwriting({ embedded = false }: { embedded?: boolean }) {
  const replay = useRef(() => {});
  const d = useDials(() => replay.current());
  const { marks, write, again } = useInk(FIRST, d.motion);
  const uid = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const text = marks.map((m) => m.ch).join("");

  useEffect(() => {
    replay.current = again;
  }, [again]);

  const [ready, setReady] = useState(false);

  /* Written out once on arrival, when the face is there to write in. */
  useEffect(() => {
    let live = true;
    void document.fonts.load('1em "Karima Hand"').then(() => {
      if (!live) return;
      setReady(true);
      replay.current();
    });
    return () => {
      live = false;
    };
  }, []);

  /* The filter counts in px, so it is told how big the writing is. */
  const [grown, setGrown] = useState(1);
  const long = marks.length > 26 ? "long" : marks.length > 11 ? "line" : "word";
  useEffect(() => {
    const f = field.current;
    if (!f) return;
    const measure = () => setGrown(parseFloat(getComputedStyle(f).fontSize) / WORD);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [long, d.writing.size]);

  /* The sheet writes on from the end until the caret is put elsewhere. */
  useEffect(() => {
    field.current?.setSelectionRange(FIRST.length, FIRST.length);
  }, []);

  /** From the sheet: goes in at the caret, and leaves a phone's keyboard down. */
  const tap = (ch: string) => {
    const f = field.current;
    if (!f) return;
    const { selectionStart: a, selectionEnd: b } = f;
    if (text.length - (b - a) >= MAX) return;
    write(text.slice(0, a) + ch + text.slice(b));
    requestAnimationFrame(() => f.setSelectionRange(a + ch.length, a + ch.length));
  };

  const back = () => {
    const f = field.current;
    if (!f) return;
    const { selectionStart: a, selectionEnd: b } = f;
    const from = a === b ? Math.max(0, a - 1) : a;
    write(text.slice(0, from) + text.slice(b));
    requestAnimationFrame(() => f.setSelectionRange(from, from));
  };

  /* Only the face itself has the shapes, so until it is here they are letters. */
  const chars = marks.map((m) => m.ch);
  const shaped = ready ? shapes(chars) : chars;
  const runs: (string | { mark: Mark; shape: string })[] = [];
  marks.forEach((mark, i) => {
    const last = runs.length - 1;
    const shape = shaped[i];
    if (mark.wait !== undefined && hand[shape]) runs.push({ mark, shape });
    else if (typeof runs[last] === "string") runs[last] += shape;
    else runs.push(shape);
  });

  const filter = inkFilter(d.pencil);

  return (
    <main
      className={styles.page}
      data-embedded={embedded ? "" : undefined}
      style={{
        "--lead": d.colours.pencil,
        "--sheet": d.colours.paper,
        "--type": d.colours.type,
        "--scale": d.writing.size,
        "--tilt": `${d.writing.tilt}deg`,
        "--lean": `${-d.writing.lean}deg`,
        "--leading": d.writing.lineHeight,
        "--track": `${d.writing.letterSpace}em`,
        "--gap": `${d.writing.wordSpace}em`,
        "--align": d.writing.align,
        "--across": `${d.writing.across}%`,
        "--down": `${d.writing.down}%`,
        "--bold": `${d.pencil.weight / 1000}em`,
        "--bold-units": d.pencil.weight,
        "--press": d.pencil.pressure,
        "--serif": TYPES[d.page.typeface],
        "--small": d.page.smallType,
        "--keys": d.page.alphabetSize,
      } as CSSProperties}
    >
      {filter ? (
        <svg className="visually-hidden" aria-hidden="true">
          <filter id={`${uid}-lead`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={filter.fine} numOctaves={1} seed={3} result="tooth" />
            <feDisplacementMap in="SourceGraphic" in2="tooth" scale={filter.rough * grown} xChannelSelector="R" yChannelSelector="G" result="edge" />
            <feColorMatrix in="tooth" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  12 0 0 0 ${filter.cut}`} result="holes" />
            <feComposite in="edge" in2="holes" operator="in" result="worn" />
            <feGaussianBlur in="worn" stdDeviation={filter.soft * grown} />
          </filter>
        </svg>
      ) : null}
      <header className={styles.head}>
        <div>{embedded ? null : <BackLink />}</div>
        <p>
          <i>{d.words.label}</i>
          <span>{d.words.called}</span>
        </p>
        <p>
          <i>{d.words.medium}</i>
          <span>{d.words.date}</span>
        </p>
      </header>
      <h1 className="visually-hidden">Handtype, a typeface from my handwriting</h1>

      <div className={styles.paper}>
        <div className={styles.line} data-long={long}>
          <div className={styles.ink} aria-hidden="true" style={filter ? { filter: `url(#${uid}-lead)` } : undefined}>
            {runs.map((r, i) =>
              typeof r === "string" ? (
                <span key={`s${i}`}>{r}</span>
              ) : (
                <span key={r.mark.id} className={styles.wet}>
                  {r.shape}
                  <Writing mark={r.mark} shape={r.shape} uid={uid} />
                </span>
              ),
            )}
            {"\u200b"}
          </div>
          <textarea
            ref={field}
            value={text}
            maxLength={MAX}
            rows={1}
            spellCheck={false}
            autoComplete="off"
            aria-label="Write something"
            placeholder="Write"
            onChange={(e) => write(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.foot}>
        <div className={styles.tools}>
          <button type="button" onClick={again} disabled={!text}>Write it again</button>
          <button type="button" onClick={() => { write(""); field.current?.focus(); }} disabled={!text}>Clear</button>
        </div>
        {d.page.alphabet ? <div className={styles.sheet}>
          {SHEET.map((row, r) => (
            <div key={r} className={styles.row}>
              {row.map((ch) => (
                <button key={ch} type="button" onClick={() => tap(ch)} aria-label={`Write ${ch}`}>{ch}</button>
              ))}
              {r === SHEET.length - 1 ? (
                <>
                  <button type="button" className={styles.wide} onClick={() => tap(" ")}>Space</button>
                  <button type="button" className={styles.wide} onClick={back}>Delete</button>
                </>
              ) : null}
            </div>
          ))}
        </div> : null}
      </div>
    </main>
  );
}
