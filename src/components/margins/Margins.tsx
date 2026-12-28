"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { site } from "@/data/site";
import { OVERLAY, anchorFromRange, findSpot, pictureAt, readText, sentenceAt } from "./anchor";
import { handStyle, useDials } from "./dials";
import NoteCard from "./NoteCard";
import { herNotes } from "./notes";
import { HER_NOTES_OPEN, caseStudiesOpen, previewing } from "./open";
import { drawMark } from "./pencil";
import { load, save } from "./store";
import type { Anchor, Mark, Note, Spot } from "./types";
import styles from "./margins.module.css";

/** Under this there is no margin, and a note opens on a slip instead. */
const NARROWEST = 150;
const WIDEST = 300;
const GAP = 26;
const EDGE = 14;

const MARKS: { mark: Mark; label: string; icon: string }[] = [
  { mark: "underline", label: "Underline", icon: "M3 16.5c3-1.2 6 .8 9-.2s4-.6 5-.3M6 4v5a4 4 0 0 0 8 0V4" },
  { mark: "circle", label: "Circle", icon: "M5 5.5C8 2.500 16 3 17.500 8.500S12 17.500 7 16 1.500 8 7.500 4.500" },
  { mark: "bracket", label: "Bracket", icon: "M9 3C6 3 6 3.500 6 6v8c0 2.500 0 3 3 3M12 7h4M12 10h5M12 13h3" },
];

const useClient = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Laid = { spots: Record<string, Spot>; tops: Record<string, number>; room: number };

/**
 * Margins you can write in.
 *
 * Dropped as the last child of any positioned element, it annotates that
 * element: selecting words in it, or tapping a sentence or a picture with
 * the pencil out, leaves a mark there and a note in the margin beside it.
 * It touches none of the markup it sits in. Marks are drawn over the page
 * and found again by the words they were made on.
 */
export default function Margins({
  id,
  gated = false,
  raised = false,
}: {
  /** Whose margins: the key the notes are kept under. */
  id: string;
  /** On a page that only has margins once they are open. */
  gated?: boolean;
  /** Clear of the Before and After buttons on the advent wall. */
  raised?: boolean;
}) {
  const overlay = useRef<HTMLDivElement>(null);
  const cards = useRef(new Map<string, HTMLElement>());
  const marks = useRef(new Map<string, SVGGElement>());
  /* A note growing moves the ones under it. */
  const growth = useRef<ResizeObserver | null>(null);

  const [on, setOn] = useState(false);
  const [hers, setHers] = useState<Note[]>([]);
  const [mine, setMine] = useState<Note[]>([]);
  const [laid, setLaid] = useState<Laid>({ spots: {}, tops: {}, room: 0 });
  const [active, setActive] = useState<string | null>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const [pencil, setPencil] = useState(false);
  const [pending, setPending] = useState<Anchor | null>(null);
  const [erased, setErased] = useState<Note | null>(null);

  const dials = useDials();
  const { pictures } = dials.marks;
  const allowed = MARKS.filter(({ mark }) => dials.marks[mark]);

  const root = () => overlay.current?.parentElement ?? null;
  const wide = laid.room >= NARROWEST;

  /* What is open is only known in the browser: the preview flag is in the
     URL and the reader's notes are in their storage. */
  useEffect(() => {
    const look = previewing();
    if (gated && !caseStudiesOpen() && !look) return;
    setOn(true);
    setHers(HER_NOTES_OPEN || look ? (herNotes[id] ?? []) : []);
    setMine(load(id));
  }, [id, gated]);

  const notes = useMemo(() => [...hers, ...mine], [hers, mine]);

  const update = useCallback(
    (next: Note[]) => {
      setMine(next);
      save(id, next);
    },
    [id],
  );

  /* ------------------------------------------------------------ measuring */
  const notesRef = useRef<Note[]>(notes);
  const pendingRef = useRef(pending);

  const measure = useCallback(() => {
    const el = overlay.current?.parentElement;
    if (!el) return;
    const index = readText(el);
    const spots: Record<string, Spot> = {};
    for (const note of notesRef.current) {
      const s = findSpot(el, index, note.anchor);
      if (s) spots[note.id] = s;
    }
    if (pendingRef.current) {
      const s = findSpot(el, index, pendingRef.current);
      if (s) spots.pending = s;
    }

    /* The margin is what is left between the text and whatever scrolls. */
    let scroller: HTMLElement | null = el.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY))
      scroller = scroller.parentElement;
    const edge =
      scroller && scroller !== document.body
        ? scroller.getBoundingClientRect().left + scroller.clientWidth
        : document.documentElement.clientWidth;
    const room = Math.floor(
      Math.min(WIDEST, edge - el.getBoundingClientRect().right - GAP - EDGE),
    );

    /* Level with the words, or as close under them as the one above lets
       it be. */
    const tops: Record<string, number> = {};
    let floor = -Infinity;
    notesRef.current
      .filter((note) => spots[note.id] && cards.current.has(note.id))
      .sort((a, b) => spots[a.id].lines[0].y - spots[b.id].lines[0].y)
      .forEach((note) => {
        const top = Math.max(spots[note.id].lines[0].y - 2, floor);
        tops[note.id] = Math.round(top);
        floor = top + (cards.current.get(note.id)?.offsetHeight ?? 0) + 18;
      });

    const next = { spots, tops, room };
    setLaid((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
  }, []);

  useClient(() => {
    notesRef.current = notes;
    pendingRef.current = pending;
    if (on) measure();
  }, [on, notes, pending, active, wide, dials.hand, measure]);

  useEffect(() => {
    const el = root();
    if (!on || !el) return;
    let frame = 0;
    const soon = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const size = new ResizeObserver(soon);
    size.observe(el);
    growth.current = size;
    cards.current.forEach((c) => size.observe(c));
    /* A tab switched, a block scrolled in: anything but ourselves. */
    const change = new MutationObserver((records) => {
      if (records.some((r) => !overlay.current?.contains(r.target))) soon();
    });
    change.observe(el, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    el.addEventListener("transitionend", soon);
    el.addEventListener("load", soon, true);
    window.addEventListener("resize", soon);
    void document.fonts?.ready.then(soon);
    /* The advent panel flies in scaled, which nothing above reports. */
    const late = [300, 1200].map((ms) => window.setTimeout(soon, ms));
    return () => {
      cancelAnimationFrame(frame);
      late.forEach(clearTimeout);
      size.disconnect();
      growth.current = null;
      change.disconnect();
      el.removeEventListener("transitionend", soon);
      el.removeEventListener("load", soon, true);
      window.removeEventListener("resize", soon);
    };
  }, [on, measure]);

  /* -------------------------------------------------------------- marking */
  const add = useCallback(
    (anchor: Anchor, mark: Mark) => {
      const note: Note = {
        id: `y-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        by: "you",
        anchor,
        mark,
        text: "",
      };
      update([...mine, note]);
      setFresh(note.id);
      setActive(note.id);
      setPending(null);
      setErased(null);
      window.getSelection()?.removeAllRanges();
    },
    [mine, update],
  );

  /* Words picked out the ordinary way, with or without the pencil. */
  useEffect(() => {
    const el = root();
    if (!on || !el) return;
    let timer = 0;
    let down = false;
    let fromSelection = false;
    const read = () => {
      if (down) return;
      const sel = window.getSelection();
      const range = sel?.rangeCount && !sel.isCollapsed ? sel.getRangeAt(0) : null;
      const inside =
        range && el.contains(range.startContainer) && !overlay.current?.contains(range.startContainer);
      const anchor = inside ? anchorFromRange(el, range) : null;
      if (anchor) {
        fromSelection = true;
        setPending(anchor);
      } else if (fromSelection) {
        fromSelection = false;
        setPending(null);
      }
    };
    const later = () => {
      clearTimeout(timer);
      timer = window.setTimeout(read, 160);
    };
    const press = () => {
      down = true;
    };
    const release = () => {
      down = false;
      later();
    };
    document.addEventListener("selectionchange", later);
    document.addEventListener("pointerdown", press, true);
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", later);
      document.removeEventListener("pointerdown", press, true);
      document.removeEventListener("pointerup", release, true);
      document.removeEventListener("pointercancel", release, true);
    };
  }, [on]);

  /* A tap opens a mark that is there, or, with the pencil out, makes one. */
  useEffect(() => {
    const el = root();
    if (!on || !el) return;
    const tap = (e: MouseEvent) => {
      const t = e.target as Element;
      if (overlay.current?.contains(t)) return;
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed) return;
      if (t.closest("a, button, input, [role='tab'], [role='slider']")) return;
      const o = el.getBoundingClientRect();
      const x = e.clientX - o.left;
      const y = e.clientY - o.top;
      const hit = notes.find((n) => {
        const s = laid.spots[n.id];
        return (
          s?.shown &&
          s.lines.some((l) => x > l.x - 6 && x < l.x + l.w + 6 && y > l.y - 5 && y < l.y + l.h + 5)
        );
      });
      if (hit) {
        setPending(null);
        setActive(hit.id);
        return;
      }
      setActive(null);
      if (!pencil) return;
      const picture = pictures ? pictureAt(el, e.clientX, e.clientY) : null;
      if (picture) add(picture, "circle");
      else setPending(sentenceAt(el, e.clientX, e.clientY));
    };
    el.addEventListener("click", tap);
    return () => el.removeEventListener("click", tap);
  }, [on, notes, laid.spots, pencil, pictures, add]);

  useEffect(() => {
    const el = root();
    if (!el || !pencil) return;
    el.dataset.pencil = "";
    return () => {
      delete el.dataset.pencil;
    };
  }, [pencil]);

  /* Escape puts down one thing at a time, and only then is the page's. */
  useEffect(() => {
    if (!active && !pending && !pencil) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      if (active) setActive(null);
      else if (pending) {
        setPending(null);
        window.getSelection()?.removeAllRanges();
      } else setPencil(false);
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [active, pending, pencil]);

  useEffect(() => {
    if (!erased) return;
    const t = window.setTimeout(() => setErased(null), 6000);
    return () => clearTimeout(t);
  }, [erased]);

  /* A phone's keyboard covers the foot of the page without resizing it. */
  useEffect(() => {
    const vv = window.visualViewport;
    if (!on || !vv) return;
    const fit = () =>
      overlay.current?.style.setProperty(
        "--kb",
        `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`,
      );
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
    };
  }, [on]);

  /* --------------------------------------------------------------- drawing */
  const placed = notes
    .filter((n) => laid.spots[n.id])
    .sort((a, b) => laid.spots[a.id].lines[0].y - laid.spots[b.id].lines[0].y);
  const current = placed.find((n) => n.id === active) ?? null;
  const pend = pending ? laid.spots.pending : undefined;

  const card = (note: Note) => (
    <NoteCard
      key={note.id}
      note={note}
      dials={dials}
      editing={note.by === "you" && active === note.id}
      onChange={(next) => update(mine.map((m) => (m.id === next.id ? next : m)))}
      onErase={() => {
        update(mine.filter((m) => m.id !== note.id));
        setErased(note);
        setActive(null);
      }}
      onDone={() => setActive(null)}
    />
  );

  /* On a slip, going to a note goes to its words as well. */
  const step = (by: number) => {
    const i = placed.findIndex((n) => n.id === active);
    const next = placed[(i + by + placed.length) % placed.length];
    if (!next) return;
    setActive(next.id);
    marks.current.get(next.id)?.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  const send = () => {
    const body = mine
      .map((n) => {
        const what = n.anchor.kind === "text" ? `“${n.anchor.quote}”` : "On a picture";
        return [what, n.text, n.drawing?.length ? "(and a drawing)" : ""]
          .filter(Boolean)
          .join("\n");
      })
      .join("\n\n")
      .slice(0, 1500);
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(
      `Notes in your margins: ${id}`,
    )}&body=${encodeURIComponent(body)}`;
  };

  const picker = (
    <>
      {(allowed.length ? allowed : MARKS.slice(0, 1)).map(({ mark, label, icon }) => (
        <button
          key={mark}
          type="button"
          className={styles.pick}
          /* Keeps the words selected through the press. */
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => pending && add(pending, mark)}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={icon} />
          </svg>
          {label}
        </button>
      ))}
    </>
  );

  return (
    <div ref={overlay} className={styles.overlay} style={handStyle(dials.hand)} {...{ [OVERLAY]: "" }}>
      {on ? (
        <>
          <svg className={styles.marks} aria-hidden="true">
            {pend?.lines.map((l, i) => (
              <rect
                key={i}
                className={styles.pending}
                x={l.x - 2}
                y={l.y}
                width={l.w + 4}
                height={l.h}
                rx={2}
              />
            ))}
            {placed.map((note) => {
              const spot = laid.spots[note.id];
              if (!spot.shown) return null;
              return (
                <g
                  key={note.id}
                  ref={(g) => {
                    if (g) marks.current.set(note.id, g);
                    else marks.current.delete(note.id);
                  }}
                  data-by={note.by}
                  data-active={active === note.id || undefined}
                  data-draw={note.by === "karima" || fresh === note.id || undefined}
                >
                  {drawMark(note.id, note.mark, spot).map((d, i) => (
                    <path
                      key={i}
                      d={d}
                      pathLength={1}
                      style={{ "--i": i } as CSSProperties}
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          {wide
            ? placed.map((note) => {
                const editing = note.by === "you" && active === note.id;
                const blank = !note.text && !note.drawing?.length;
                if (blank && !editing) return null;
                return (
                  <div
                    key={note.id}
                    ref={(el) => {
                      const was = cards.current.get(note.id);
                      if (was === el) return;
                      if (was) growth.current?.unobserve(was);
                      if (el) {
                        cards.current.set(note.id, el);
                        growth.current?.observe(el);
                      } else cards.current.delete(note.id);
                    }}
                    className={styles.note}
                    data-by={note.by}
                    data-shown={laid.spots[note.id].shown || undefined}
                    data-active={active === note.id || undefined}
                    style={{ top: laid.tops[note.id] ?? 0, width: laid.room }}
                    onPointerEnter={(e) => {
                      if (e.pointerType === "mouse")
                        marks.current.get(note.id)?.setAttribute("data-lit", "");
                    }}
                    onPointerLeave={() => marks.current.get(note.id)?.removeAttribute("data-lit")}
                  >
                    {editing || note.by === "karima" ? (
                      card(note)
                    ) : (
                      <button
                        type="button"
                        className={styles.reopen}
                        aria-label={`Edit your note: ${note.text || "a drawing"}`}
                        onClick={() => setActive(note.id)}
                      >
                        {card(note)}
                      </button>
                    )}
                  </div>
                );
              })
            : null}

          {wide && pend ? (
            <div
              className={styles.popover}
              role="toolbar"
              aria-label="Mark this"
              style={{
                left: Math.max(0, pend.lines[0].x),
                top: pend.lines[0].y - 10,
              }}
            >
              {picker}
            </div>
          ) : null}

          <div className={styles.dock} data-raised={raised || undefined}>
            {!wide && current ? (
              <div
                className={styles.slip}
                role="dialog"
                aria-label={current.by === "karima" ? "Karima’s note" : "Your note"}
                data-by={current.by}
              >
                <p className={styles.quote}>
                  {current.anchor.kind === "text" ? current.anchor.quote : "On this picture"}
                </p>
                {card(current)}
                {current.by === "karima" || placed.length > 1 ? (
                  <div className={styles.slipNav}>
                    {placed.length > 1 ? (
                      <>
                        <button type="button" aria-label="Note before" onClick={() => step(-1)}>
                          ‹
                        </button>
                        <span>
                          {placed.indexOf(current) + 1} of {placed.length}
                        </span>
                        <button type="button" aria-label="Note after" onClick={() => step(1)}>
                          ›
                        </button>
                      </>
                    ) : null}
                    {current.by === "karima" ? (
                      <button
                        type="button"
                        className={styles.done}
                        onClick={() => setActive(null)}
                      >
                        Close
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className={styles.bar} role="toolbar" aria-label="Margin notes">
                {!wide && pend ? (
                  picker
                ) : (
                  <>
                    {erased ? (
                      <button
                        type="button"
                        onClick={() => {
                          update([...mine, erased]);
                          setErased(null);
                        }}
                      >
                        Undo erase
                      </button>
                    ) : null}
                    {!pencil && !wide && placed.length ? (
                      <button type="button" onClick={() => step(1)}>
                        {placed.length} {placed.length === 1 ? "note" : "notes"}
                      </button>
                    ) : null}
                    {!pencil && !erased && mine.length ? (
                      <button type="button" onClick={send}>
                        {dials.words.send}
                      </button>
                    ) : null}
                    {pencil ? <span className={styles.hint}>{dials.words.hint}</span> : null}
                    <button
                      type="button"
                      className={styles.pencil}
                      aria-pressed={pencil}
                      onClick={() => {
                        setPencil(!pencil);
                        setPending(null);
                      }}
                    >
                      {pencil ? (
                        "Done"
                      ) : (
                        <>
                          <svg viewBox="0 0 20 20" aria-hidden="true">
                            <path d="M3.500 16.500l1-4L14 3l3 3-9.500 9.500-4 1ZM12 5l3 3" />
                          </svg>
                          {wide || !mine.length ? dials.words.start : "Write"}
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
