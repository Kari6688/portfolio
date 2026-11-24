"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import styles from "./about.module.css";

export type ScatterItem = {
  id: string;
  /** Where it lies at rest, as a percentage of the band. */
  x: number;
  y: number;
  /** Tilt, in degrees — nothing in a pile is square to the page. */
  tilt: number;
  /**
   * Width, as a percentage of the band — the same unit x and y are in.
   *
   * This was a rem measurement said to scale with the band, and it did
   * not: the root font-size bottoms out at 16px below 1512px wide, so on
   * a narrower display the band kept shrinking while the cards stayed
   * the size they were and the pile closed up on itself.
   */
  w: number;
  /**
   * Where it lies in the pile, scattered.
   *
   * Order in this array is the deck's order on a phone — the first card
   * is the one you meet — and it was doing double duty as depth, so a
   * card could not be both the first one met and underneath the one
   * next to it. Scattered, this wins; left unset, array order still
   * decides, which is what every card but two wants.
   */
  lift?: number;
  node: ReactNode;
};

const SLOP = 6;
/* How long each picture stays on top of the deck. */
const FLIP_MS = 3400;
/* How far sideways a press has to travel before it is a flip and not a
   tap. Short enough to feel willing, long enough that a scroll that
   wanders a few pixels does not count. */
const SWIPE = 28;
/* Below this the pile has nowhere to scatter and becomes a deck. */
const DECK_AT = "(max-width: 860px)";

/**
 * A pile you can push around.
 *
 * Each card lies where it was dropped, tilted, and comes to the top of
 * the pile while it is being moved. The drag is written straight to the
 * element's transform rather than through state — a card being dragged
 * is the one thing on the page that cannot wait for a render.
 *
 * Below the band's breakpoint it becomes a deck instead: the same cards
 * squared up on one another and flipping through on their own, a few
 * seconds apiece. There is no room to scatter anything on a phone, a
 * drag there fights the page for the same gesture, and a row you scroll
 * sideways leaves most of the pictures off the edge of the screen.
 *
 * The deck flips on its own, but it is also yours to flip: tap it, swipe
 * it either way, use the arrow keys, or go straight to one from the row
 * of marks underneath. Taking hold of it restarts the clock, so the
 * thing you just asked for stays up for its full turn.
 */
export default function Scatter({ items }: { items: ScatterItem[] }) {
  const pos = useRef(new Map<string, { x: number; y: number }>());
  const [deck, setDeck] = useState(false);
  /* Which card is on top, then the one behind it, and so on. */
  const [order, setOrder] = useState(() => items.map((i) => i.id));

  useEffect(() => {
    const mq = window.matchMedia(DECK_AT);
    const sync = () => setDeck(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* Bumped by every flip you ask for, which restarts the effect below
     and so the clock with it. */
  const [nudge, setNudge] = useState(0);

  const flip = (dir: 1 | -1) => {
    setOrder((o) =>
      dir > 0 ? [...o.slice(1), o[0]] : [o[o.length - 1], ...o.slice(0, -1)],
    );
    setNudge((n) => n + 1);
  };

  const flipTo = (id: string) => {
    setOrder((o) => {
      const i = o.indexOf(id);
      return i < 0 ? o : [...o.slice(i), ...o.slice(0, i)];
    });
    setNudge((n) => n + 1);
  };

  useEffect(() => {
    if (!deck) return;
    /* Someone who has asked for less motion gets the deck standing
       still; the cards are all still reachable, the top one is just the
       top one — and the flipping is theirs to do by hand. */
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tick = window.setInterval(
      () => setOrder((o) => [...o.slice(1), o[0]]),
      FLIP_MS,
    );
    return () => window.clearInterval(tick);
  }, [deck, nudge]);

  /*
    The deck's own gesture. A press that goes nowhere is a flip forward;
    one that travels sideways flips the way it was thrown. Vertical is
    left alone — the page is still the page, and touch-action keeps the
    scroll with it.
  */
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const onDeckDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onDeckUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1);
    else if (Math.hypot(dx, dy) <= SLOP) flip(1);
  };
  const top = useRef(1);
  const drag = useRef<{
    id: string;
    el: HTMLElement;
    fromX: number;
    fromY: number;
    startX: number;
    startY: number;
    moved: number;
    captured: boolean;
  } | null>(null);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>, id: string) => {
    const el = e.currentTarget;
    const at = pos.current.get(id) ?? { x: 0, y: 0 };
    /*
      No pointer capture yet. Capturing on the press retargets the
      compatibility click to the capture target, so a card with a link
      inside it stops opening — the press has to pass the slop first.
    */
    drag.current = {
      id,
      el,
      fromX: at.x,
      fromY: at.y,
      startX: e.clientX,
      startY: e.clientY,
      moved: 0,
      captured: false,
    };
    top.current += 1;
    el.style.zIndex = String(top.current);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    d.moved = Math.max(d.moved, Math.hypot(dx, dy));
    if (!d.captured) {
      if (d.moved <= SLOP) return;
      d.el.setPointerCapture(e.pointerId);
      d.el.dataset.dragging = "true";
      d.captured = true;
    }
    const x = d.fromX + dx;
    const y = d.fromY + dy;
    pos.current.set(d.id, { x, y });
    d.el.style.setProperty("--dx", `${x}px`);
    d.el.style.setProperty("--dy", `${y}px`);
  };

  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    /* A press that went nowhere is a click on whatever is inside; a drag
       is not, so swallow it. */
    if (d.captured) {
      const swallow = (ev: Event) => ev.stopPropagation();
      d.el.addEventListener("click", swallow, { capture: true, once: true });
      window.setTimeout(() => d.el.removeEventListener("click", swallow, true), 0);
    }
    if (d.captured) d.el.releasePointerCapture?.(e.pointerId);
    delete d.el.dataset.dragging;
    drag.current = null;
  };

  const onTop = order[0];

  return (
    <>
    <div
      /* One class at every width now. The phone's layout is the
         stylesheet's business, not a class JavaScript has to arrive and
         add — see the note in about.module.css. */
      className={styles.band}
      role={deck ? "group" : undefined}
      aria-label={deck ? "Photographs" : undefined}
      tabIndex={deck ? 0 : undefined}
      onPointerDown={deck ? onDeckDown : undefined}
      onPointerUp={deck ? onDeckUp : undefined}
      onPointerCancel={deck ? () => { swipe.current = null; } : undefined}
      onKeyDown={
        deck
          ? (e) => {
              if (e.key === "ArrowRight") { e.preventDefault(); flip(1); }
              if (e.key === "ArrowLeft") { e.preventDefault(); flip(-1); }
            }
          : undefined
      }
    >
      {items.map((item) => {
        /*
          Depth is everything in the deck: it sets the scale, the lift and
          what is still visible. The cards keep their place in the DOM and
          only their depth changes, so the browser eases them between
          slots instead of re-mounting a new top card.

          Written whether or not the deck is on, because the deck is not
          on until JavaScript says so. `order` starts as the DOM order, so
          before hydration this is simply each card's place in the list —
          which is what the phone's stylesheet needs to stack them, and
          what the scatter ignores.
        */
        const depth = Math.max(0, order.indexOf(item.id));
        return (
          <div
            key={item.id}
            className={styles.item}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              width: `${item.w}%`,
              ["--tilt" as string]: `${item.tilt}deg`,
              ["--d" as string]: String(depth),
              /* Two orders, and the stylesheet picks. Scattered, a card
                 sits where its own lift puts it; stacked, the one on top
                 of the deck is the one in front. */
              ["--z-lift" as string]: String(item.lift ?? 1),
              ["--z-deck" as string]: String(items.length - depth),
            }}
            /* Past the third card there is nothing to see; the attribute
               is what the phone's stylesheet fades out, and the scatter
               has no rule for it. */
            data-deep={depth > 2 ? "" : undefined}
            /* And the one that is up carries its caption, since a deck
               has no pointer to wait under. */
            data-top={depth === 0 ? "" : undefined}
            onPointerDown={deck ? undefined : (e) => onPointerDown(e, item.id)}
            onPointerMove={deck ? undefined : onPointerMove}
            onPointerUp={deck ? undefined : end}
            onPointerCancel={deck ? undefined : end}
          >
            {item.node}
          </div>
        );
      })}
    </div>

    {/* Which one you are on, and a way to any of them. Off the page
        entirely where the cards are scattered and all on show. */}
    {/* Drawn at every width and hidden by the stylesheet where the cards
        are scattered — rendered on the server either way, so the page
        does not jump by the height of a row when JavaScript lands. */}
    {(
      <div className={styles.dots}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${styles.dot} ${item.id === onTop ? styles.dotOn : ""}`}
            aria-label={`Show card ${items.indexOf(item) + 1} of ${items.length}`}
            aria-current={item.id === onTop ? "true" : undefined}
            onClick={() => flipTo(item.id)}
          />
        ))}
      </div>
    )}
    </>
  );
}
