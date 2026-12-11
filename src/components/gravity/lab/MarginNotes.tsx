"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * A word that answers back.
 *
 * Dieter Rams on good design. Hover a word with a note (dotted underline)
 * and the note opens in the margin, level with the line you are
 * reading, rather than in a panel somewhere else. Click a word, or
 * press and hold it on a touch screen, to keep its note open and write
 * your own. Notes are kept in this browser.
 *
 * On a narrow screen there is no margin, so the note opens just under
 * the line instead: still where you are reading.
 */

const EXCERPT =
  "“Good design is innovative. Good design must be useful. Good design is aesthetic design. Good design makes a product understandable. Good design is honest. Good design is unobtrusive. Good design is long-lasting. Good design is consistent in every detail. Good design is environmentally friendly. And last but not least, good design is as little design as possible.”";

/* Keyed by word position, so the same word twice can hold two notes. */
const SAMPLE: Record<number, string> = {
  3: "New for a reason. Innovation comes with new technology, never as an end in itself.",
  23: "It does not make a product seem more innovative, powerful or valuable than it is.",
  27: "A tool, not a decoration. Neutral and restrained, leaving room for the person using it.",
  31: "It avoids being fashionable, so it never looks dated.",
  53: "Less, but better. Weniger, aber besser.",
};

/* Notes are keyed by word position, so a new text needs a new key. */
const KEY = "gravity-lab-margin-notes-rams";
const HOLD = 450;
const HOVER_IN = 90;
const HOVER_OUT = 220;

export default function MarginNotes() {
  const bookRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  const [notes, setNotes] = useState<Record<number, string>>(SAMPLE);
  const [open, setOpen] = useState<{ i: number; top: number } | null>(null);
  const [holding, setHolding] = useState<number | null>(null);
  const timer = useRef(0);
  const startAt = useRef<{ x: number; y: number } | null>(null);
  /* A note opened by hover closes when the pointer leaves; one opened
     by click or hold stays until dismissed. */
  const pinned = useRef(false);
  const hoverT = useRef(0);
  const areaRef = useRef<HTMLTextAreaElement>(null);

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

  /* The note grows to fit, so a hovered note reads whole. */
  const openI = open?.i;
  const text = openI === undefined ? "" : notes[openI];
  useLayoutEffect(() => {
    const t = areaRef.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight}px`;
  }, [openI, text]);

  const save = (next: Record<number, string>) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* Private mode: the note lasts as long as the page. */
    }
  };

  const openAt = (i: number, el: HTMLElement, pin = true) => {
    pinned.current = pin;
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

  const hoverIn = (i: number, el: HTMLElement) => {
    clearTimeout(hoverT.current);
    if (pinned.current && open) return;
    hoverT.current = window.setTimeout(() => openAt(i, el, false), HOVER_IN);
  };
  const hoverOut = () => {
    clearTimeout(hoverT.current);
    if (pinned.current) return;
    hoverT.current = window.setTimeout(() => setOpen(null), HOVER_OUT);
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
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse" && notes[i]) hoverIn(i, e.currentTarget);
                  }}
                  onPointerDown={(e) => {
                    if (e.pointerType === "mouse") {
                      /* A click keeps the note open, and lets you write one. */
                      clearTimeout(hoverT.current);
                      openAt(i, e.currentTarget);
                      return;
                    }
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
                  onPointerLeave={(e) => {
                    if (e.pointerType === "mouse") hoverOut();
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
          <p className={styles.src}>Dieter Rams</p>
        </div>

        <div className={styles.margin}>
          {open && (
            <div
              className={styles.mnote}
              style={{ top: open.top }}
              key={open.i}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") clearTimeout(hoverT.current);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") hoverOut();
              }}
              onFocus={() => {
                pinned.current = true;
              }}
            >
              <b>{clean(words[open.i])}</b>
              <textarea
                ref={areaRef}
                rows={1}
                value={notes[open.i] ?? ""}
                placeholder="Your note…"
                autoFocus={pinned.current && !notes[open.i]}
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
