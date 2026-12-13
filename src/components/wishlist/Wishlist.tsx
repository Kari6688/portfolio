"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import BackLink from "@/components/shell/BackLink";
import { wishSheets, wishlistYear, type Wish, type WishSheet } from "@/data/wishlist";
import styles from "./wishlist.module.css";

/**
 * A wishlist you mark up by hand.
 *
 * A pad of three sheets — things, things to do, books — and a pen. Tap
 * a wish and the pen goes round it: the ones wanted most. Draw a line
 * through one when it has happened and the pen follows the finger as
 * far as it goes; lift off early and the line lifts with it, so a
 * crossing-off is a decision rather than a slip. Draw back along a
 * crossed-off wish and the line rubs out.
 *
 * The marks and anything written at the bottom of a sheet are kept in
 * this browser, against each wish's id (see src/data/wishlist.ts).
 */

type Mark = { c?: true; s?: string };
type Added = { id: string; sheet: WishSheet["id"]; text: string };
type Store = { marks: Record<string, Mark>; added: Added[] };

const KEY = "kd-wishlist-2027";
const EMPTY: Store = { marks: {}, added: [] };
const MAX_ON_SHEET = 12;

/* The tile's still: one circled, one crossed off, on the first sheet. */
const STILL: Store = {
  marks: {
    [wishSheets[0].wishes[1]?.id ?? ""]: { c: true },
    [wishSheets[0].wishes[3]?.id ?? ""]: { s: "Mar 2" },
  },
  added: [],
};

function load(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const v = JSON.parse(raw) as Partial<Store>;
    return { marks: v.marks ?? {}, added: Array.isArray(v.added) ? v.added : [] };
  } catch {
    return EMPTY;
  }
}

/* --------------------------------------------------------------- pen */

function seeded(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

/** A line through the words, a little uphill and not quite straight. */
function strikePath(id: string, w: number, h: number) {
  const r = seeded(id + "s");
  const rise = 1 + r() * 2.5;
  const y0 = h * 0.56;
  const steps = Math.max(4, Math.round(w / 16));
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = -4 + t * (w + 8);
    const y = y0 + rise * (0.5 - t) + (r() - 0.5) * 1.6 + Math.sin(t * Math.PI) * -0.8;
    pts.push(`${i ? "L" : "M"}${f(x)} ${f(y)}`);
  }
  return pts.join(" ");
}

/** A loop round the words that starts lower left and overshoots its own start. */
function circlePath(id: string, w: number, h: number, pad: number) {
  const r = seeded(id + "c");
  const cx = w / 2 + (r() - 0.5) * 3;
  const cy = h / 2 + (r() - 0.5) * 2;
  const rx = w / 2 + pad * 0.7;
  const ry = h / 2 + pad * 0.7;
  const a0 = Math.PI * (0.8 + r() * 0.15);
  const turn = Math.PI * 2 * (1.1 + r() * 0.08);
  const wob = 0.03 + r() * 0.03;
  const ph = r() * 6;
  const steps = 48;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = a0 + t * turn;
    /* it grows a little as it goes round, so the end lands outside the start */
    const k = 0.96 + t * 0.1 + Math.sin(t * 9 + ph) * wob;
    pts.push(`${i ? "L" : "M"}${f(cx + Math.cos(a) * rx * k)} ${f(cy + Math.sin(a) * ry * k)}`);
  }
  return pts.join(" ");
}

function today() {
  return new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function buzz() {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not here */
  }
}

/* --------------------------------------------------------------- row */

type Drag = {
  id: number;
  x0: number;
  y0: number;
  t0: number;
  mode: "pending" | "strike" | "off";
  from: 0 | 1;
};

function Row({
  wish,
  mark,
  still,
  onCircle,
  onStrike,
  onRemove,
}: {
  wish: Wish;
  mark: Mark;
  still: boolean;
  onCircle: () => void;
  onStrike: (on: boolean) => void;
  onRemove?: () => void;
}) {
  const wordsRef = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const d = useRef<Drag | null>(null);

  useLayoutEffect(() => {
    const el = wordsRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.offsetWidth, h: el.offsetHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const struck = !!mark.s;
  const p = drag ?? (struck ? 1 : 0);
  const pad = Math.max(6, box.h * 0.45);
  const strike = useMemo(() => (box.w ? strikePath(wish.id, box.w, box.h) : ""), [wish.id, box.w, box.h]);
  const circle = useMemo(() => (box.w ? circlePath(wish.id, box.w, box.h, pad) : ""), [wish.id, box.w, box.h, pad]);

  const progressAt = (x: number, dr: Drag) => {
    const el = wordsRef.current;
    if (!el) return dr.from;
    const r = el.getBoundingClientRect();
    if (dr.from === 1) return Math.min(1, Math.max(0, 1 + (x - dr.x0) / r.width));
    return Math.min(1, Math.max(0, (x - r.left) / r.width));
  };

  const down = (e: PointerEvent<HTMLLIElement>) => {
    if (still || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-remove]")) return;
    d.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(), mode: "pending", from: struck ? 1 : 0 };
  };

  const move = (e: PointerEvent<HTMLLIElement>) => {
    const dr = d.current;
    if (!dr || dr.id !== e.pointerId) return;
    const dx = e.clientX - dr.x0;
    const dy = e.clientY - dr.y0;
    if (dr.mode === "pending") {
      if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        dr.mode = "strike";
        e.currentTarget.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 9) {
        dr.mode = "off";
      }
    }
    if (dr.mode === "strike") setDrag(progressAt(e.clientX, dr));
  };

  const up = (e: PointerEvent<HTMLLIElement>) => {
    const dr = d.current;
    if (!dr || dr.id !== e.pointerId) return;
    d.current = null;
    if (dr.mode === "strike") {
      const q = progressAt(e.clientX, dr);
      const on = dr.from === 1 ? q > 0.4 : q > 0.6;
      setDrag(null);
      if (on !== struck) {
        onStrike(on);
        buzz();
      }
      return;
    }
    if (dr.mode === "pending" && performance.now() - dr.t0 < 600) {
      onCircle();
      buzz();
    }
  };

  const cancel = () => {
    d.current = null;
    setDrag(null);
  };

  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "x" || e.key === "X" || e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      onStrike(!struck);
    }
  };

  return (
    <li
      className={styles.row}
      data-struck={struck ? "" : undefined}
      data-circled={mark.c ? "" : undefined}
      data-drag={drag !== null ? "" : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      /* only the row's own capture: a touch starts captured to the words,
         and handing it to the row fires this on them first */
      onLostPointerCapture={(e) => e.target === e.currentTarget && d.current?.mode === "strike" && cancel()}
    >
      <span className={styles.date} aria-hidden="true">
        {mark.s}
      </span>
      <button
        type="button"
        className={styles.wish}
        tabIndex={still ? -1 : 0}
        aria-pressed={!!mark.c}
        aria-label={`${wish.text}${wish.note ? `, ${wish.note}` : ""}${struck ? ", crossed off" : ""}`}
        aria-keyshortcuts="X"
        onClick={(e) => {
          /* pointer taps are handled on the row; this is the keyboard's click */
          if (e.detail === 0) onCircle();
        }}
        onKeyDown={key}
      >
        <span className={styles.wordsWrap}>
          <span ref={wordsRef} className={styles.words}>
            {wish.text}
          </span>
          {box.w > 0 && (
            <svg
              className={styles.ink}
              width={box.w}
              height={box.h}
              viewBox={`0 0 ${box.w} ${box.h}`}
              aria-hidden="true"
            >
              <path className={styles.loop} d={circle} pathLength={1} />
              <path className={styles.line} d={strike} pathLength={1} style={{ strokeDashoffset: 1 - p }} />
            </svg>
          )}
        </span>
        {wish.note && <span className={styles.note}>{wish.note}</span>}
      </button>
      {onRemove && !still && (
        <button type="button" data-remove className={styles.remove} onClick={onRemove} aria-label={`Remove ${wish.text}`}>
          ×
        </button>
      )}
    </li>
  );
}

/* --------------------------------------------------------------- pad */

export default function Wishlist({ embedded = false, still = false }: { embedded?: boolean; still?: boolean }) {
  const [store, setStore] = useState<Store>(still ? STILL : EMPTY);
  const [sheetId, setSheetId] = useState<WishSheet["id"]>(wishSheets[0].id);
  const [draft, setDraft] = useState("");
  const ready = useRef(false);

  useEffect(() => {
    if (still) return;
    setStore(load());
    ready.current = true;
  }, [still]);

  useEffect(() => {
    if (still || !ready.current) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(store));
    } catch {
      /* private mode: the marks last as long as the page */
    }
  }, [store, still]);

  const sheet = wishSheets.find((s) => s.id === sheetId) ?? wishSheets[0];
  const addedHere = store.added.filter((a) => a.sheet === sheet.id);
  const wishes: Wish[] = [...sheet.wishes, ...addedHere.map((a) => ({ id: a.id, text: a.text }))];

  const counts = useCallback(
    (s: WishSheet) => {
      const ids = [...s.wishes.map((w) => w.id), ...store.added.filter((a) => a.sheet === s.id).map((a) => a.id)];
      return { all: ids.length, done: ids.filter((id) => store.marks[id]?.s).length, circled: ids.filter((id) => store.marks[id]?.c).length };
    },
    [store],
  );

  const setMark = (id: string, fn: (m: Mark) => Mark) =>
    setStore((st) => {
      const m = fn(st.marks[id] ?? {});
      const marks = { ...st.marks };
      if (!m.c && !m.s) delete marks[id];
      else marks[id] = m;
      return { ...st, marks };
    });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim().slice(0, 60);
    if (!text || wishes.length >= MAX_ON_SHEET) return;
    setStore((st) => ({ ...st, added: [...st.added, { id: `u-${Date.now().toString(36)}`, sheet: sheet.id, text }] }));
    setDraft("");
  };

  const remove = (id: string) =>
    setStore((st) => {
      const marks = { ...st.marks };
      delete marks[id];
      return { marks, added: st.added.filter((a) => a.id !== id) };
    });

  const c = counts(sheet);
  const anything = Object.keys(store.marks).length > 0 || store.added.length > 0;

  return (
    <div
      className={styles.stage}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
      /* the tile is a picture of the pad, inside a link: nothing in it is a control */
      aria-hidden={still || undefined}
      inert={still || undefined}
    >
      <div className={styles.frame}>
        <div className={styles.tabs} role="tablist" aria-label="Wishlist sheets">
          {wishSheets.map((s) => {
            const k = counts(s);
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                tabIndex={still ? -1 : s.id === sheet.id ? 0 : -1}
                aria-selected={s.id === sheet.id}
                className={styles.tab}
                onClick={() => setSheetId(s.id)}
                onKeyDown={(e) => {
                  const i = wishSheets.findIndex((x) => x.id === sheet.id);
                  const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                  if (!step) return;
                  e.preventDefault();
                  const next = wishSheets[(i + step + wishSheets.length) % wishSheets.length];
                  setSheetId(next.id);
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=tab]");
                  tabs?.[wishSheets.indexOf(next)]?.focus();
                }}
              >
                {s.tab}
                {k.done > 0 && (
                  <span className={styles.tabCount}>
                    {k.done}/{k.all}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className={styles.pad}>
          <section key={sheet.id} className={styles.sheet} role="tabpanel" aria-label={sheet.title}>
            <header className={styles.head}>
              <p className={styles.eyebrow}>Wishlist · {wishlistYear}</p>
              <h2 className={styles.title}>{sheet.title}</h2>
            </header>

            <ul className={styles.list}>
              {wishes.map((w) => (
                <Row
                  key={w.id}
                  wish={w}
                  mark={store.marks[w.id] ?? {}}
                  still={still}
                  onCircle={() => setMark(w.id, (m) => ({ ...m, c: m.c ? undefined : true }))}
                  onStrike={(on) => setMark(w.id, (m) => ({ ...m, s: on ? today() : undefined }))}
                  onRemove={w.id.startsWith("u-") ? () => remove(w.id) : undefined}
                />
              ))}
              {!still && wishes.length < MAX_ON_SHEET && (
                <li className={styles.addRow}>
                  <form onSubmit={add} className={styles.addForm}>
                    <span className={styles.plus} aria-hidden="true">
                      +
                    </span>
                    <input
                      className={styles.add}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Add a wish"
                      aria-label={`Add a wish to ${sheet.title.toLowerCase()}`}
                      maxLength={60}
                      enterKeyHint="done"
                    />
                  </form>
                </li>
              )}
            </ul>

            <footer className={styles.foot}>
              <span>
                {c.done === 0 && c.circled === 0
                  ? "Tap to circle · draw a line through to cross off"
                  : [c.circled ? `${c.circled} circled` : "", c.done ? `${c.done} of ${c.all} crossed off` : ""].filter(Boolean).join(" · ")}
              </span>
              {anything && !still && (
                <button
                  type="button"
                  className={styles.reset}
                  onClick={() => {
                    setStore(EMPTY);
                    setDraft("");
                  }}
                >
                  New pad
                </button>
              )}
            </footer>
          </section>
        </div>
      </div>
      {!embedded && !still && <BackLink className={styles.back} />}
    </div>
  );
}
