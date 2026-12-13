"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import { gifts } from "@/data/gifts";
import Parcel, { type Phase } from "./Parcel";
import s from "./gifts.module.css";

const STORE = "gifts-2026-opened";
/* how far the loose end comes out before the knot gives, in parcel widths */
const GIVE = 0.36;
/* each parcel was set down a little crooked, and keeps it */
const TILT = [-3, 2, -1.5, 3.5, 1, -2.5, 2.5, -1];

const pad = (n: number) => String(n).padStart(2, "0");
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOutBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Favourite things of 2026, as a table of parcels.
 *
 * Eight presents, each in its own paper, and the tag on each one says who
 * it is for before it says what it is. Pick one up and it comes off the
 * table into your hands; pull the loose end of the string and the bow
 * draws tight, then gives, and the paper falls open to the thing and a
 * line on why it is worth giving. Put it back and it stays opened, on the
 * table and the next time you come.
 *
 * A tap pulls the string for you. So does Enter.
 */
export default function GiftGuide({ embedded = false }: { embedded?: boolean }) {
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const [focus, setFocus] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("wrapped");
  const [tail, setTail] = useState({ x: 0, y: 0 });
  const [angle, setAngle] = useState(45);
  const [closing, setClosing] = useState(false);
  /* bumped on prev/next, so the new parcel comes in rather than swaps */
  const [turn, setTurn] = useState(0);

  const cells = useRef<(HTMLDivElement | null)[]>([]);
  const held = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; t: number; size: number; moved: boolean; id: number } | null>(null);
  const tween = useRef(0);
  const flip = useRef<"in" | null>(null);
  const tailRef = useRef(tail);
  useEffect(() => {
    tailRef.current = tail;
  }, [tail]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "[]");
      if (Array.isArray(saved)) setOpened(new Set(saved.filter((id) => gifts.some((g) => g.id === id))));
    } catch {}
  }, []);

  const save = (next: Set<string>) => {
    setOpened(next);
    try {
      localStorage.setItem(STORE, JSON.stringify([...next]));
    } catch {}
  };

  const gift = focus === null ? null : gifts[focus];
  const isOpen = !!gift && (opened.has(gift.id) || phase === "open");
  const shownPhase: Phase = gift && opened.has(gift.id) ? "open" : phase;
  const tension = Math.min(1, Math.hypot(tail.x, tail.y) / (GIVE * 100));

  /* ------------------------------------------------------------ pick up */

  const pickUp = (i: number) => {
    if (focus !== null) return;
    flip.current = "in";
    setPhase(opened.has(gifts[i].id) ? "open" : "wrapped");
    setTail({ x: 0, y: 0 });
    setClosing(false);
    setFocus(i);
  };

  /* from where it lay on the table to where it is held: the held parcel
     is drawn in place and played back from the table's rect */
  useLayoutEffect(() => {
    if (flip.current !== "in" || focus === null) return;
    flip.current = null;
    const from = cells.current[focus];
    const to = held.current;
    if (!from || !to || reduced()) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    to.animate(
      [
        {
          transform: `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}) rotate(${TILT[focus % TILT.length]}deg)`,
        },
        { transform: "none" },
      ],
      { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }, [focus]);

  const putDown = useCallback(() => {
    if (focus === null || closing) return;
    cancelAnimationFrame(tween.current);
    drag.current = null;
    const from = held.current;
    const to = cells.current[focus];
    setClosing(true);
    const done = () => {
      setFocus(null);
      setClosing(false);
      setTail({ x: 0, y: 0 });
    };
    if (!from || !to || reduced()) {
      window.setTimeout(done, reduced() ? 0 : 200);
      return;
    }
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    const run = from.animate(
      [
        { transform: "none" },
        {
          transform: `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(${b.width / a.width}) rotate(${TILT[focus % TILT.length]}deg)`,
        },
      ],
      { duration: 460, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
    );
    run.onfinish = done;
  }, [focus, closing]);

  const step = useCallback(
    (by: number) => {
      if (focus === null || closing) return;
      cancelAnimationFrame(tween.current);
      drag.current = null;
      const i = (focus + by + gifts.length) % gifts.length;
      setPhase(opened.has(gifts[i].id) ? "open" : "wrapped");
      setTail({ x: 0, y: 0 });
      setTurn(by);
      setFocus(i);
    },
    [focus, closing, opened],
  );

  /* ------------------------------------------------------------ untie */

  const untie = useCallback(
    (deg: number) => {
      if (!gift) return;
      cancelAnimationFrame(tween.current);
      drag.current = null;
      setAngle(deg);
      setPhase("untied");
      try {
        navigator.vibrate?.(12);
      } catch {}
      const id = gift.id;
      window.setTimeout(
        () => {
          setPhase((p) => (p === "untied" ? "open" : p));
          setOpened((prev) => {
            const next = new Set(prev).add(id);
            try {
              localStorage.setItem(STORE, JSON.stringify([...next]));
            } catch {}
            return next;
          });
        },
        reduced() ? 0 : 240,
      );
    },
    [gift],
  );

  const animateTail = (to: { x: number; y: number }, ms: number, ease: (t: number) => number, then?: () => void) => {
    cancelAnimationFrame(tween.current);
    const from = { ...tailRef.current };
    const t0 = performance.now();
    const frame = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = ease(k);
      setTail({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e });
      if (k < 1) tween.current = requestAnimationFrame(frame);
      else then?.();
    };
    tween.current = requestAnimationFrame(frame);
  };

  /* the string pulls itself: out along the way it hangs, then it gives */
  const pullForMe = () => {
    if (!gift || shownPhase !== "wrapped") return;
    if (reduced()) return untie(40);
    const r = GIVE * 100;
    animateTail({ x: Math.cos(0.7) * r, y: Math.sin(0.7) * r }, 420, easeInOut, () => untie(40));
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shownPhase !== "wrapped" || closing || e.button > 0) return;
    cancelAnimationFrame(tween.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now(), size: r.width, moved: false, id: e.pointerId };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    const x = (dx / d.size) * 100;
    const y = (dy / d.size) * 100;
    if (Math.hypot(x, y) >= GIVE * 100) {
      untie((Math.atan2(y, x) * 180) / Math.PI);
      return;
    }
    setTail({ x, y });
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved && performance.now() - d.t < 400) return pullForMe();
    /* let go too soon: the string goes back to how it hung */
    animateTail({ x: 0, y: 0 }, 420, easeOutBack);
  };

  /* ------------------------------------------------------------ keys */

  useEffect(() => {
    if (focus === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") putDown();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [focus, putDown, step]);

  useEffect(() => {
    if (focus !== null) held.current?.focus({ preventScroll: true });
  }, [focus]);

  useEffect(() => () => cancelAnimationFrame(tween.current), []);

  /* ------------------------------------------------------------ draw */

  const count = opened.size;
  const nudge = tension * 2.2;
  const len = Math.hypot(tail.x, tail.y) || 1;

  return (
    <Shell embedded={embedded}>
      {!embedded && <BackLink className={s.back} />}

      <header className={s.head} data-dim={focus !== null || undefined}>
        <p className="bit">Day 14 · Gift guide</p>
        <h1 className={s.title}>Favourite things of 2026</h1>
        <p className={s.sub}>
          {count === 0
            ? "Eight parcels, each with a tag that says who it is for. Pick one up and pull the string."
            : count === gifts.length
              ? "All eight open. That is the list."
              : `${count} of ${gifts.length} opened.`}
          {count > 0 && (
            <>
              {" "}
              <button type="button" className={s.rewrap} onClick={() => save(new Set())}>
                Wrap them back up
              </button>
            </>
          )}
        </p>
      </header>

      <div className={s.table} data-dim={focus !== null || undefined} inert={focus !== null || undefined}>
        {gifts.map((g, i) => {
          const done = opened.has(g.id);
          return (
            <button
              key={g.id}
              type="button"
              className={s.cell}
              onClick={() => pickUp(i)}
              aria-label={done ? `Opened: ${g.name}` : `Parcel ${i + 1}, for ${g.forWhom.toLowerCase()}. Pick it up.`}
            >
              <div
                ref={(el) => {
                  cells.current[i] = el;
                }}
                className={s.slot}
                data-away={focus === i || undefined}
                style={{ ["--tilt" as string]: `${TILT[i % TILT.length]}deg` }}
              >
                <Parcel gift={g} phase={done ? "open" : "wrapped"} flat={done} />
              </div>
              <span className={s.label}>
                <span className="bit">No. {pad(i + 1)}</span>
                <span className={s.labelText}>{done ? g.name : g.forWhom}</span>
              </span>
            </button>
          );
        })}
      </div>

      {gift && focus !== null && (
        <div className={s.hands} data-closing={closing || undefined} data-open={isOpen || undefined}>
          <div className={s.scrim} onClick={putDown} aria-hidden="true" />
          <button type="button" className={`${s.close} bit`} onClick={putDown}>
            Put it back ✕
          </button>

          <div className={s.holdArea}>
            <div
              key={`${gift.id}-${turn}`}
              ref={held}
              className={s.held}
              data-turn={turn > 0 ? "next" : turn < 0 ? "prev" : undefined}
              role="button"
              tabIndex={0}
              aria-label={isOpen ? `${gift.name}, unwrapped` : `Parcel ${focus + 1}. Pull the string to unwrap it.`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pullForMe();
                }
              }}
              style={{
                transform: tension > 0 && shownPhase === "wrapped" ? `translate(${(tail.x / len) * nudge}%, ${(tail.y / len) * nudge}%)` : undefined,
              }}
            >
              <Parcel gift={gift} phase={shownPhase} tail={tail} tension={tension} pullAngle={angle} className={s.big} />
            </div>
            <p className={`${s.hint} bit`} data-hide={shownPhase !== "wrapped" || undefined}>
              Pull the loose end · or tap
            </p>
          </div>

          <aside className={s.tag} key={`tag-${gift.id}`} aria-live="polite">
            <span className={s.hole} aria-hidden="true" />
            <p className="bit">
              No. {pad(focus + 1)} of {pad(gifts.length)}
              {gift.placeholder && <span className={s.placeholder}>Placeholder</span>}
            </p>
            <p className={s.to}>
              <span className="bit">For</span> {gift.forWhom.toLowerCase()}
            </p>
            <div className={s.reveal} data-show={isOpen || undefined}>
              <div>
              <h2 className={s.name}>{gift.name}</h2>
              <p className={s.maker}>{gift.maker}</p>
              <p className={s.why}>{gift.why}</p>
              <p className={s.price}>
                <span>{gift.price}</span>
                {gift.href && (
                  <a href={gift.href} target="_blank" rel="noreferrer" className="bit">
                    Where to find it ↗
                  </a>
                )}
              </p>
              </div>
            </div>
            <nav className={s.steps}>
              <button type="button" className="bit" onClick={() => step(-1)}>
                ← Previous
              </button>
              <button type="button" className="bit" onClick={() => step(1)}>
                Next →
              </button>
            </nav>
          </aside>
        </div>
      )}
    </Shell>
  );
}

function Shell({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const style: CSSProperties = {};
  return embedded ? (
    <div className={s.stage} data-embedded style={style}>
      {children}
    </div>
  ) : (
    <main className={s.stage} style={style}>
      {children}
    </main>
  );
}
