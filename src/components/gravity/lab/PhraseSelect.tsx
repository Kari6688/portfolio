"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * Grab a whole phrase.
 *
 * Drag across the text and the selection snaps outwards to whole
 * words, so a sloppy drag still takes what you meant. Hold Option (Alt)
 * and it lets go of the words and follows the hand letter by letter;
 * on a phone, where there is no key to hold, a toggle does the same.
 * A thin line under the highlight shows where the hand really is, so
 * the snap is something you can see happen.
 */

const TEXT =
  "A selection is a guess about what you meant. Most of the time you meant whole words, so the edges should find them for you; once in a while you need one letter exactly, and then they should get out of the way.";

type Box = { x: number; y: number; w: number; h: number; word: number };

export default function PhraseSelect() {
  const boxRef = useRef<HTMLDivElement>(null);
  const boxes = useRef<Box[]>([]);
  const words = useRef<{ start: number; end: number }[]>([]);
  const [, bump] = useState(0);
  const [range, setRange] = useState<{ a: number; b: number } | null>(null);
  const [alt, setAlt] = useState(false);
  const [letters, setLetters] = useState(false);
  const drag = useRef<number | null>(null);

  /* Letters, with the word each one is in. */
  const chars: { c: string; word: number }[] = [];
  TEXT.split(" ").forEach((w, i) => {
    for (const c of w) chars.push({ c, word: i });
  });

  const measure = () => {
    const box = boxRef.current;
    if (!box) return;
    const list: Box[] = [];
    box.querySelectorAll<HTMLSpanElement>("[data-c]").forEach((el) => {
      list.push({
        x: el.offsetLeft,
        y: el.offsetTop,
        w: el.offsetWidth,
        h: el.offsetHeight,
        word: Number(el.dataset.w),
      });
    });
    boxes.current = list;
    const ws: { start: number; end: number }[] = [];
    list.forEach((b, i) => {
      if (!ws[b.word]) ws[b.word] = { start: i, end: i + 1 };
      else ws[b.word].end = i + 1;
    });
    words.current = ws;
    bump((n) => n + 1);
  };

  useLayoutEffect(() => {
    measure();
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => setAlt(e.altKey);
    const blur = () => setAlt(false);
    window.addEventListener("keydown", k);
    window.addEventListener("keyup", k);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", k);
      window.removeEventListener("keyup", k);
      window.removeEventListener("blur", blur);
    };
  }, []);

  /* The caret nearest (x, y): 0 is before the first letter, n after
     the last. */
  const caretAt = (x: number, y: number) => {
    const list = boxes.current;
    if (!list.length) return 0;
    let bestLine = list[0].y;
    let bestDy = Infinity;
    for (const b of list) {
      const dy = y < b.y ? b.y - y : y > b.y + b.h ? y - b.y - b.h : 0;
      if (dy < bestDy) {
        bestDy = dy;
        bestLine = b.y;
      }
    }
    let best = 0;
    let bestDx = Infinity;
    list.forEach((b, i) => {
      if (b.y !== bestLine) return;
      const dl = Math.abs(x - b.x);
      const dr = Math.abs(x - (b.x + b.w));
      if (dl < bestDx) {
        bestDx = dl;
        best = i;
      }
      if (dr < bestDx) {
        bestDx = dr;
        best = i + 1;
      }
    });
    return best;
  };

  const local = (e: React.PointerEvent) => {
    const box = boxRef.current!;
    const r = box.getBoundingClientRect();
    const s = r.width / (box.offsetWidth || r.width) || 1;
    return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setAlt(e.altKey);
    const p = local(e);
    const c = caretAt(p.x, p.y);
    drag.current = c;
    setRange({ a: c, b: c });
  };
  const move = (e: React.PointerEvent) => {
    if (drag.current === null) return;
    setAlt(e.altKey);
    const p = local(e);
    setRange({ a: drag.current, b: caretAt(p.x, p.y) });
  };
  const up = () => {
    drag.current = null;
  };

  const precise = letters || alt;
  let lo = range ? Math.min(range.a, range.b) : 0;
  let hi = range ? Math.max(range.a, range.b) : 0;
  const rawLo = lo;
  const rawHi = hi;
  const list = boxes.current;
  if (range && !precise && hi > lo && list.length) {
    /* Out to the edges of the words the drag touches. */
    lo = words.current[list[lo].word].start;
    hi = words.current[list[hi - 1].word].end;
  }

  /* One rectangle per line the selection covers. */
  const lines = (from: number, to: number) => {
    const out: { x: number; y: number; w: number; h: number }[] = [];
    for (let i = from; i < to; i++) {
      const b = list[i];
      if (!b) continue;
      const last = out[out.length - 1];
      if (last && last.y === b.y) last.w = b.x + b.w - last.x;
      else out.push({ x: b.x, y: b.y, w: b.w, h: b.h });
    }
    return out;
  };
  const hl = range && hi > lo ? lines(lo, hi) : [];
  const raw = range && rawHi > rawLo && !precise ? lines(rawLo, rawHi) : [];

  let picked = "";
  if (hi > lo) {
    const first = list[lo]?.word ?? 0;
    const lastW = list[hi - 1]?.word ?? 0;
    if (precise) {
      let s = "";
      for (let i = lo; i < hi; i++) {
        if (i > lo && list[i].word !== list[i - 1].word) s += " ";
        s += chars[i]?.c ?? "";
      }
      picked = s;
    } else picked = TEXT.split(" ").slice(first, lastW + 1).join(" ");
  }
  const count = picked ? picked.split(/\s+/).filter(Boolean).length : 0;

  let n = 0;
  return (
    <div className={styles.sheet}>
      <div
        ref={boxRef}
        className={`${styles.prose} ${styles.selectBox}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label={TEXT}
        role="textbox"
        aria-readonly="true"
      >
        {hl.map((r, i) => (
          <span
            key={`h${i}`}
            className={styles.hl}
            style={{ left: r.x - 1, top: r.y, width: r.w + 2, height: r.h }}
          />
        ))}
        {raw.map((r, i) => (
          <span
            key={`r${i}`}
            className={styles.raw}
            style={{ left: r.x, top: r.y + r.h - 1, width: r.w }}
          />
        ))}
        {TEXT.split(" ").map((w, wi, all) => (
          <span key={wi}>
            {[...w].map((c) => {
              const i = n++;
              return (
                <span key={i} data-c="" data-w={wi}>
                  {c}
                </span>
              );
            })}
            {wi < all.length - 1 ? " " : null}
          </span>
        ))}
      </div>

      <div className={styles.readout} aria-live="polite">
        {picked ? (
          <>
            <q>{picked}</q>{" "}
            <span className={styles.small}>
              {precise ? `${picked.replace(/\s/g, "").length} letters` : `${count} word${count === 1 ? "" : "s"}`}
            </span>
          </>
        ) : (
          <span className={styles.small}>Nothing selected yet.</span>
        )}
      </div>

      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={precise}
          onClick={() => setLetters((v) => !v)}
        >
          {precise ? "Letters" : "Words"}
        </button>
        <span className={styles.small}>
          Hold <kbd>⌥</kbd> / <kbd>Alt</kbd> for letters
        </span>
      </div>
    </div>
  );
}
