"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * A word that answers back.
 *
 * A passage from Walden. Press and hold any word and a note opens in
 * the margin, level with the line you are reading, rather than in a
 * panel somewhere else. A few words already have notes (dotted
 * underline); any other word takes one of yours, typed into the note
 * as it opens. Notes are kept in this browser.
 *
 * On a narrow screen there is no margin, so the note opens just under
 * the line instead: still where you are reading.
 */

const EXCERPT =
  "I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived. I did not wish to live what was not life, living is so dear.";

/* Keyed by word position, so the same word twice can hold two notes. */
const SAMPLE: Record<number, string> = {
  10: "On purpose, and slowly. He means both at once.",
  12: "Face, as in confront. An older use than the one we have now.",
  57: "Precious, and costly. Living is both.",
};

const KEY = "gravity-lab-margin-notes";
const HOLD = 450;

export default function MarginNotes() {
  const bookRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  const [notes, setNotes] = useState<Record<number, string>>(SAMPLE);
  const [open, setOpen] = useState<{ i: number; top: number } | null>(null);
  const [holding, setHolding] = useState<number | null>(null);
  const timer = useRef(0);
  const startAt = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && typeof saved === "object") setNotes({ ...SAMPLE, ...saved });
    } catch {
      /* A note lost is not worth a broken page. */
    }
  }, []);

  useLayoutEffect(() => {
    const el = bookRef.current;
    if (!el) return;
    const fit = () => setWide(el.offsetWidth >= 480);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const save = (next: Record<number, string>) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* Private mode: the note lasts as long as the page. */
    }
  };

  const openAt = (i: number, el: HTMLElement) => {
    /* Level with the line in the margin; under it without one. */
    let top = 0;
    let n: HTMLElement | null = el;
    while (n && n !== bookRef.current) {
      top += n.offsetTop;
      n = n.offsetParent as HTMLElement | null;
    }
    setOpen({ i, top: wide ? top - 4 : top + el.offsetHeight + 6 });
  };

  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(null);
    startAt.current = null;
  };

  const words = EXCERPT.split(" ");
  const clean = (w: string) => w.replace(/[^\p{L}'-]/gu, "");

  return (
    <div className={styles.sheet} style={{ maxWidth: "50rem" }}>
      <div
        ref={bookRef}
        className={styles.book}
        data-wide={wide || undefined}
        onPointerDown={(e) => {
          if (!(e.target as HTMLElement).closest(`.${styles.w}, .${styles.mnote}`)) setOpen(null);
        }}
      >
        <div>
          <p className={styles.excerpt} onContextMenu={(e) => e.preventDefault()}>
            {words.map((w, i) => (
              <span key={i}>
                <span
                  className={styles.w}
                  data-noted={notes[i] ? "" : undefined}
                  data-open={open?.i === i || undefined}
                  data-holding={holding === i || undefined}
                  tabIndex={0}
                  role="button"
                  aria-label={notes[i] ? `${clean(w)}, has a note` : clean(w)}
                  onPointerDown={(e) => {
                    const el = e.currentTarget;
                    startAt.current = { x: e.clientX, y: e.clientY };
                    setHolding(i);
                    clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => {
                      setHolding(null);
                      openAt(i, el);
                      navigator.vibrate?.(8);
                    }, HOLD);
                  }}
                  onPointerMove={(e) => {
                    const s = startAt.current;
                    if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) cancel();
                  }}
                  onPointerUp={() => {
                    if (holding === i) cancel();
                  }}
                  onPointerLeave={() => {
                    if (holding === i) cancel();
                  }}
                  onPointerCancel={cancel}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openAt(i, e.currentTarget);
                    }
                  }}
                >
                  {w}
                </span>
                {i < words.length - 1 ? " " : null}
              </span>
            ))}
          </p>
          <p className={styles.src}>Henry David Thoreau, Walden (1854). Press and hold a word.</p>
        </div>

        <div className={styles.margin}>
          {open && (
            <div className={styles.mnote} style={{ top: open.top }} key={open.i}>
              <b>{clean(words[open.i])}</b>
              <textarea
                value={notes[open.i] ?? ""}
                placeholder="Your note…"
                autoFocus={!notes[open.i]}
                onChange={(e) => {
                  const next = { ...notes };
                  if (e.target.value) next[open.i] = e.target.value;
                  else delete next[open.i];
                  save(next);
                }}
                aria-label={`Note on ${clean(words[open.i])}`}
              />
              <div className={styles.noteFoot}>
                <span>{SAMPLE[open.i] && notes[open.i] === SAMPLE[open.i] ? "Example note" : "Your note"}</span>
                <button type="button" onClick={() => setOpen(null)}>
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
