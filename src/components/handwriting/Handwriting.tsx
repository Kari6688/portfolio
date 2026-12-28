"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import BackLink from "@/components/shell/BackLink";
import { hand, strokesOf, useInk, type Mark } from "./useInk";
import styles from "./handwriting.module.css";

const FIRST = "Hello, this is my handwriting.";
const MAX = 160;

/** The sheet, in the order it was written. */
const SHEET = ["ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz", "0123456789", ".,!?'\"-:;()&@/"].map(
  (row) => [...row].filter((ch) => hand[ch]),
);

/** A letter being written: its own shape, let through where the pen has been. */
function Writing({ mark, uid }: { mark: Mark; uid: string }) {
  const g = hand[mark.ch];
  const id = `${uid}-${mark.id}`;
  const turns = strokesOf(mark.ch);
  return (
    <svg viewBox={`0 -900 ${g.w} 1250`} style={{ width: `${g.w / 1000}em` }}>
      <mask id={id} maskUnits="userSpaceOnUse" x={-200} y={-1100} width={g.w + 400} height={1700}>
        {g.lines.map((l, i) => (
          <polyline
            key={i}
            points={l.join(" ")}
            pathLength={1}
            strokeWidth={g.pen * 1.7 + 12}
            style={{
              animationDelay: `${(mark.wait ?? 0) + turns[i].at / mark.pace}ms`,
              animationDuration: `${turns[i].for / mark.pace}ms`,
            } as CSSProperties}
          />
        ))}
      </mask>
      <path d={g.d} mask={`url(#${id})`} />
    </svg>
  );
}

/**
 * Day 28 — a typeface from my handwriting.
 *
 * The letters come from a photo of a written sheet (scripts/handwriting).
 * What you type into is a real text field set in the face, so the caret,
 * selection and wrapping are the browser's own; the ink is a copy laid
 * under it, where new letters are written stroke by stroke.
 */
export default function Handwriting({ embedded = false }: { embedded?: boolean }) {
  const { marks, write, again } = useInk(FIRST);
  const uid = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const text = marks.map((m) => m.ch).join("");

  /* Written out once on arrival, when the face is there to write in. */
  useEffect(() => {
    let live = true;
    void document.fonts.load('1em "Karima Hand"').then(() => live && again());
    return () => {
      live = false;
    };
  }, [again]);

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

  /* Runs of settled letters stay whole, so doubles can form in them. */
  const runs: (string | Mark)[] = [];
  for (const m of marks) {
    const last = runs.length - 1;
    if (m.wait !== undefined && hand[m.ch]) runs.push(m);
    else if (typeof runs[last] === "string") runs[last] += m.ch;
    else runs.push(m.ch);
  }

  return (
    <main className={styles.page} data-embedded={embedded ? "" : undefined}>
      <div className={styles.bar}>{embedded ? null : <BackLink />}</div>
      <h1 className="visually-hidden">A typeface from my handwriting</h1>

      <div className={styles.paper}>
        <div className={styles.line}>
          <div className={styles.ink} aria-hidden="true">
            {runs.map((r, i) =>
              typeof r === "string" ? (
                <span key={`s${i}`}>{r}</span>
              ) : (
                <span key={r.id} className={styles.wet}>
                  {r.ch}
                  <Writing mark={r} uid={uid} />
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
            placeholder="Write something"
            onChange={(e) => write(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.sheet}>
        <div className={styles.tools}>
          <button type="button" onClick={again} disabled={!text}>Write it again</button>
          <button type="button" onClick={() => { write(""); field.current?.focus(); }} disabled={!text}>Clear</button>
        </div>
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
      </div>
    </main>
  );
}
