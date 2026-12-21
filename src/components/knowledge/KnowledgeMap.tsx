"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from "react";
import BackLink from "@/components/shell/BackLink";
import { useConnect } from "@/components/connect/useConnect";
import { conceptsOf, shared, type Concepts, type Shared } from "./concepts";
import { kindOf, type Lit } from "./kinds";
import { asUrl, cardFromText, freeSpot, readLink, siteOf, useMapStore, type NewCard } from "./store";
import { CARD_W, type Card, type CardKind, type View } from "./types";
import styles from "./knowledge.module.css";

/**
 * Day 20 — a knowledge map.
 *
 * Somewhere for the links and quotes you save to land, all on one
 * canvas. Paste a link or a quote, give it a title if you like, and it
 * is a card you can put anywhere. Bring two cards close and what they
 * have in common surfaces between them: a thread drawn from each side,
 * the shared words written on it, and those words lit in both cards.
 * Things that looked unrelated turn out to be talking about the same
 * idea, which is the point of keeping them together.
 *
 * Drag the empty canvas to move around; pinch, or ctrl/⌘ and scroll, to
 * zoom. Everything is kept in this browser.
 *
 * Days 21 to 24 build on this. Kinds of card live in kinds.tsx; the
 * composer takes extra buttons through `composerActions` (a function of
 * `ComposerApi` when the button makes a card); each card
 * takes extra children through `cardExtras`; the SVG under the cards
 * shares the canvas transform and already draws `connections`.
 */

/** How close, edge to edge, two cards have to be before the thread starts. */
const REACH = 150;
const MIN_SCALE = 0.3;
const MAX_SCALE = 1.8;
/** What the tile on the wall is framed on. */
const STILL_FOCUS = ["seed-inspo-yihui-hu", "seed-inspo-maria-wisa", "seed-inspo-thuan-phung"];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Pair = { a: Card; b: Card; strength: number; sh: Shared };

type Drag = {
  id: string;
  pointerId: number;
  offX: number;
  offY: number;
  startX: number;
  startY: number;
  lastX: number;
  moved: boolean;
  /** Pressed on a part of the card that opens it. */
  opens: boolean;
};

type Pan = {
  pointers: Map<number, { x: number; y: number }>;
  start: View;
  startMid: { x: number; y: number };
  startDist: number;
  moved: boolean;
};

/** What a composer action is handed, to put a new card on the map. */
export type ComposerApi = {
  /** Places a card near the middle of the view, where nothing is, and lands it. */
  add: (card: NewCard, height: number) => Card;
  /** Changes a card already on the board (day 23: its words, edited when opened). */
  patch: (id: string, patch: Partial<Card>) => void;
  /** Takes a card off the board, and whatever its kind keeps beside it. */
  remove: (id: string) => void;
};

export type KnowledgeMapProps = {
  /** In the wall's panel: no back link, the panel's height. */
  embedded?: boolean;
  /** The page draws its own way out (Echoes' map view), so no back link. */
  noBack?: boolean;
  /** A still for the wall's tile: the starting board, nothing moves. */
  still?: boolean;
  /** Extra buttons beside Save in the composer (a photo, a recording). */
  composerActions?: ReactNode | ((api: ComposerApi) => ReactNode);
  /**
   * The kinds of card this day's map shows. Each day's page shows the
   * map as it was that day; cards of a later kind are kept, not drawn.
   * All kinds when left out.
   */
  kinds?: readonly CardKind[];
  /** For a still: the cards the tile is framed on. */
  focus?: readonly string[];
  /** A tap on a part of a card marked `data-open` (a photo, to see it big). */
  onOpenCard?: (card: Card) => void;
  /** Image files pasted or dropped on the map. */
  onFiles?: (files: File[]) => void;
  /** Extra children drawn inside each card (a connection dot). */
  cardExtras?: (card: Card) => ReactNode;
  /**
   * Day 24: cards can be joined by hand. Each gets a dot to drag a line
   * from, or tap to fire; a line takes a tap to cut. See
   * components/connect/useConnect.
   */
  connect?: boolean;
  /** Where the full app lives: a way out to it beside Fit (day 20 → Echoes). */
  appHref?: string;
};

/** Where the line between two card centres leaves a card's edge. */
function edgePoint(cx: number, cy: number, hw: number, hh: number, tx: number, ty: number) {
  const dx = tx - cx;
  const dy = ty - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const s = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  return { x: cx + dx * s, y: cy + dy * s };
}

export default function KnowledgeMap({
  embedded = false,
  noBack = false,
  still = false,
  composerActions,
  cardExtras,
  kinds,
  focus = STILL_FOCUS,
  onOpenCard,
  onFiles,
  connect = false,
  appHref,
}: KnowledgeMapProps) {
  const { state, ready, update, addCard, patchCard, moveCard, removeCard: dropCard } = useMapStore({ still });
  const kindKey = kinds?.join(",");
  const cards = useMemo(
    () => (kinds ? state.cards.filter((c) => kinds.includes(c.kind)) : state.cards),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.cards, kindKey],
  );
  const shownIds = useMemo(() => new Set(cards.map((c) => c.id)), [cards]);
  const connections = state.connections.filter((k) => shownIds.has(k.from) && shownIds.has(k.to));
  const removeCard = useCallback(
    (id: string) => {
      const c = state.cards.find((x) => x.id === id);
      if (c) kindOf(c).onRemove?.(c);
      dropCard(id);
    },
    [state.cards, dropCard],
  );
  const [dropping, setDropping] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const fitted = useRef(false);
  const [shown, setShown] = useState(false);

  const [sizes, setSizes] = useState<Map<string, number>>(() => new Map());
  const observer = useRef<ResizeObserver | null>(null);

  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [tilt, setTilt] = useState(0);
  const [fresh, setFresh] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const drag = useRef<Drag | null>(null);
  const pan = useRef<Pan | null>(null);

  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  /* ---- measuring -------------------------------------------------- */

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const getObserver = useCallback(() => {
    if (observer.current || typeof ResizeObserver === "undefined") return observer.current;
    observer.current = new ResizeObserver((entries) => {
      setSizes((prev) => {
        let next: Map<string, number> | null = null;
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.id;
          if (!id) continue;
          const h = (e.target as HTMLElement).offsetHeight;
          if (prev.get(id) !== h) {
            next ??= new Map(prev);
            next.set(id, h);
          }
        }
        return next ?? prev;
      });
    });
    return observer.current;
  }, []);

  useEffect(() => () => observer.current?.disconnect(), []);

  // Refs attach before effects run, so the observer is made on first use.
  const measure = useCallback((el: HTMLDivElement | null) => {
    if (el) getObserver()?.observe(el);
  }, [getObserver]);

  const heightOf = useCallback((id: string) => sizes.get(id) ?? 150, [sizes]);

  /* ---- the view --------------------------------------------------- */

  /** Room the composer takes at the bottom, which a fit leaves clear. */
  const bottomRoom = still ? 0 : 96;

  const fit = useCallback(
    (animate = true, opening = false) => {
      if (!box.w || !box.h) return;
      const el = stageRef.current;
      if (animate && el) {
        el.dataset.easing = "true";
        window.setTimeout(() => delete el.dataset.easing, 420);
      }
      if (!cards.length) {
        setView({ x: box.w / 2, y: (box.h - bottomRoom) / 2, scale: 1 });
        return;
      }
      // The tile is small, so it shows the pair that starts close and
      // one card under them, at a size where the reveal can be seen.
      const shownCards = still ? cards.filter((c) => focus.includes(c.id)) : cards;
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      for (const c of shownCards.length ? shownCards : cards) {
        x0 = Math.min(x0, c.x);
        y0 = Math.min(y0, c.y);
        x1 = Math.max(x1, c.x + CARD_W);
        y1 = Math.max(y1, c.y + heightOf(c.id));
      }
      const pad = still ? 14 : box.w < 640 ? 20 : 56;
      const top = still ? 0 : 56;
      const availW = box.w - pad * 2;
      const availH = box.h - pad * 2 - bottomRoom - top;
      // On a phone the whole board would be too small to read, so it
      // stops at a size where the words still are, and you pan for the rest.
      const floor = still ? 0.05 : box.w < 640 ? 0.62 : MIN_SCALE;
      const whole = Math.min(availW / (x1 - x0), availH / (y1 - y0));
      // A big board opens on its first cards at a size you can read, top
      // left first, rather than all of it too small to; Fit shows it all.
      const readable = box.w < 640 ? 0.62 : 0.8;
      if (opening && !still && whole < readable) {
        setView({ scale: readable, x: Math.max(pad, (box.w - (x1 - x0) * readable) / 2) - x0 * readable, y: top + pad - y0 * readable });
        return;
      }
      const scale = clamp(whole, floor, 1);
      setView({
        scale,
        x: box.w / 2 - ((x0 + x1) / 2) * scale,
        y: top + pad + availH / 2 - ((y0 + y1) / 2) * scale,
      });
    },
    [box, cards, heightOf, bottomRoom, still, focus],
  );

  // Fit once the board and its card heights are known.
  const allMeasured = cards.every((c) => sizes.has(c.id));
  useEffect(() => {
    if (fitted.current || !ready || !box.w || !allMeasured) return;
    fitted.current = true;
    fit(false, true);
    setShown(true);
  }, [ready, box.w, allMeasured, fit]);

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const r = stageRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (clientX - r.left - v.x) / v.scale, y: (clientY - r.top - v.y) / v.scale };
  }, []);

  const joining = useConnect({
    enabled: connect,
    still,
    cards,
    width: CARD_W,
    heightOf,
    connections,
    setConnections: (fn) => update((st) => ({ ...st, connections: fn(st.connections) })),
    toWorld,
  });

  const zoomAt = useCallback((sx: number, sy: number, next: number) => {
    setView((v) => {
      const scale = clamp(next, MIN_SCALE, MAX_SCALE);
      const k = scale / v.scale;
      return { scale, x: sx - (sx - v.x) * k, y: sy - (sy - v.y) * k };
    });
  }, []);

  // Wheel: pan, or zoom with ctrl/⌘ (which is also what a trackpad pinch sends).
  useEffect(() => {
    const el = stageRef.current;
    if (!el || still) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-composer]")) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        zoomAt(e.clientX - r.left, e.clientY - r.top, viewRef.current.scale * Math.exp(-e.deltaY * 0.01));
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [still, zoomAt]);

  /* ---- dragging a card -------------------------------------------- */

  const onCardDown = (e: RPointerEvent<HTMLDivElement>, card: Card) => {
    if (still || e.button > 0) return;
    if ((e.target as HTMLElement).closest("a,button,[data-nodrag]")) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const w = toWorld(e.clientX, e.clientY);
    drag.current = {
      id: card.id,
      pointerId: e.pointerId,
      offX: w.x - card.x,
      offY: w.y - card.y,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      moved: false,
      opens: !!onOpenCard && !!(e.target as HTMLElement).closest("[data-open]"),
    };
  };

  const onCardMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return;
      d.moved = true;
      setDragging(d.id);
      setTouched(true);
    }
    const w = toWorld(e.clientX, e.clientY);
    const vx = e.clientX - d.lastX;
    d.lastX = e.clientX;
    setTilt((t) => t + (clamp(vx * 0.35, -3, 3) - t) * 0.3);
    moveCard(d.id, Math.round(w.x - d.offX), Math.round(w.y - d.offY), true);
  };

  const onCardUp = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (!d.moved && d.opens && e.type === "pointerup") {
      const card = cards.find((c) => c.id === d.id);
      if (card) onOpenCard?.(card);
    } else if (!d.moved) setSelected((s) => (s === d.id ? null : d.id));
    else setSelected(null);
    setDragging(null);
    setTilt(0);
  };

  /* ---- moving the canvas ------------------------------------------ */

  const onStageDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (still || (e.target as HTMLElement).closest("[data-composer],[data-toolbar]")) return;
    const r = stageRef.current!.getBoundingClientRect();
    const p = pan.current ?? {
      pointers: new Map(),
      start: viewRef.current,
      startMid: { x: 0, y: 0 },
      startDist: 0,
      moved: false,
    };
    p.pointers.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    const pts = [...p.pointers.values()];
    p.start = viewRef.current;
    p.startMid = pts.length > 1 ? { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 } : pts[0];
    p.startDist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0;
    pan.current = p;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onStageMove = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || !p.pointers.has(e.pointerId)) return;
    const r = stageRef.current!.getBoundingClientRect();
    p.pointers.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    const pts = [...p.pointers.values()];
    if (pts.length > 1) {
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = clamp((p.start.scale * dist) / (p.startDist || 1), MIN_SCALE, MAX_SCALE);
      const k = scale / p.start.scale;
      p.moved = true;
      setView({
        scale,
        x: mid.x - (p.startMid.x - p.start.x) * k,
        y: mid.y - (p.startMid.y - p.start.y) * k,
      });
    } else {
      const dx = pts[0].x - p.startMid.x;
      const dy = pts[0].y - p.startMid.y;
      if (!p.moved && Math.hypot(dx, dy) < 4) return;
      p.moved = true;
      setView({ ...p.start, x: p.start.x + dx, y: p.start.y + dy });
    }
  };

  const onStageUp = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || !p.pointers.has(e.pointerId)) return;
    p.pointers.delete(e.pointerId);
    if (!p.pointers.size) {
      if (!p.moved) setSelected(null);
      pan.current = null;
      return;
    }
    // One finger left of a pinch: carry on panning from where it is.
    const pts = [...p.pointers.values()];
    p.start = viewRef.current;
    p.startMid = pts[0];
    p.startDist = 0;
  };

  /* ---- what cards share ------------------------------------------- */

  const concepts = useMemo(() => {
    const m = new Map<string, Concepts>();
    for (const c of cards) m.set(c.id, conceptsOf(kindOf(c).text(c)));
    return m;
    // Positions change on every move; the words do not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.map((c) => `${c.id}\u0000${kindOf(c).text(c)}`).join("\u0001")]);

  const pairs = useMemo(() => {
    const out: Pair[] = [];
    for (let i = 0; i < cards.length; i++) {
      const a = cards[i];
      const ah = heightOf(a.id);
      for (let j = i + 1; j < cards.length; j++) {
        const b = cards[j];
        const bh = heightOf(b.id);
        const dx = Math.max(0, Math.abs(a.x + CARD_W / 2 - (b.x + CARD_W / 2)) - CARD_W);
        const dy = Math.max(0, Math.abs(a.y + ah / 2 - (b.y + bh / 2)) - (ah + bh) / 2);
        const gap = Math.hypot(dx, dy);
        if (gap >= REACH) continue;
        const sh = shared(concepts.get(a.id)!, concepts.get(b.id)!);
        if (!sh) continue;
        out.push({ a, b, sh, strength: 1 - gap / REACH });
      }
    }
    return out;
  }, [cards, concepts, heightOf]);

  const lit = useMemo(() => {
    const m = new Map<string, NonNullable<Lit>>();
    for (const p of pairs) {
      if (p.strength < 0.3) continue;
      for (const c of [p.a, p.b]) {
        const l = m.get(c.id) ?? { stems: new Set<string>(), themes: new Set<string>() };
        p.sh.words.forEach((w) => l.stems.add(w));
        p.sh.themes.forEach((t) => l.themes.add(t));
        m.set(c.id, l);
      }
    }
    return m;
  }, [pairs]);

  /** While a card is held, the others it has anything in common with. */
  const kin = useMemo(() => {
    if (!dragging) return new Set<string>();
    const mine = concepts.get(dragging);
    const s = new Set<string>();
    if (!mine) return s;
    for (const c of cards) if (c.id !== dragging && shared(mine, concepts.get(c.id)!)) s.add(c.id);
    return s;
  }, [dragging, cards, concepts]);

  /* ---- adding ----------------------------------------------------- */

  const url = asUrl(text);
  /** A day that shows only links takes only links: a quote would land out of sight. */
  const linksOnly = !!kinds && !kinds.includes("quote");
  const canSave = linksOnly ? !!url : text.trim().length > 0;

  /** Lands a new card near the middle of what is in view. */
  const place = useCallback(
    (card: NewCard, h: number) => {
      const r = stageRef.current!.getBoundingClientRect();
      const mid = toWorld(r.left + r.width / 2, r.top + (r.height - bottomRoom) / 2);
      const made = addCard(card, freeSpot(cards, sizes, mid, h));
      setFresh(made.id);
      window.setTimeout(() => setFresh((f) => (f === made.id ? null : f)), 700);
      return made;
    },
    [addCard, cards, sizes, toWorld, bottomRoom],
  );

  const save = () => {
    const card = cardFromText(text, { title });
    if (!card || (linksOnly && card.kind !== "link")) return;
    const r = stageRef.current!.getBoundingClientRect();
    const centre = toWorld(r.left + box.w / 2, r.top + (box.h - bottomRoom) / 2);
    const made = addCard(card, freeSpot(cards, sizes, centre, card.kind === "link" ? 120 : 140));
    if (made.kind === "link") void readLink(made.url).then((meta) => patchCard(made.id, meta));
    setFresh(made.id);
    window.setTimeout(() => setFresh((f) => (f === made.id ? null : f)), 700);
    setText("");
    setTitle("");
  };

  // Paste anywhere on the page, not only into the box.
  useEffect(() => {
    if (still) return;
    const onPaste = (e: ClipboardEvent) => {
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.isContentEditable)) return;
      if (!stageRef.current?.isConnected) return;
      const images = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith("image/"));
      if (onFiles && images.length) {
        e.preventDefault();
        onFiles(images);
        return;
      }
      const t = e.clipboardData?.getData("text/plain");
      if (!t) return;
      e.preventDefault();
      setText(t.trim());
      inputRef.current?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA")) return;
      if (e.key === "Escape") setSelected(null);
      if ((e.key === "Backspace" || e.key === "Delete") && selected) {
        removeCard(selected);
        setSelected(null);
      }
    };
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKey);
    };
  }, [still, selected, removeCard, onFiles]);

  // The box grows with what is typed, up to a few lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [text]);

  /* ---- drawing ---------------------------------------------------- */

  const centre = (c: Card) => ({ x: c.x + CARD_W / 2, y: c.y + heightOf(c.id) / 2 });
  const ends = (a: Card, b: Card) => {
    const ca = centre(a);
    const cb = centre(b);
    return {
      p: edgePoint(ca.x, ca.y, CARD_W / 2 + 6, heightOf(a.id) / 2 + 6, cb.x, cb.y),
      q: edgePoint(cb.x, cb.y, CARD_W / 2 + 6, heightOf(b.id) / 2 + 6, ca.x, ca.y),
    };
  };
  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const grid = 22 * view.scale;

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-embedded={embedded || undefined}
      data-still={still || undefined}
      data-panning={pan.current?.moved || undefined}
      onPointerDown={onStageDown}
      onPointerMove={onStageMove}
      onPointerUp={onStageUp}
      onPointerCancel={onStageUp}
      data-dropping={dropping || undefined}
      onDragOver={(e) => {
        if (!onFiles || still || ![...e.dataTransfer.types].includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "copy";
        setDropping(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDropping(false);
      }}
      onDrop={(e) => {
        if (!onFiles || still) return;
        e.preventDefault();
        setDropping(false);
        const images = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/"));
        if (images.length) onFiles(images);
      }}
      style={{
        backgroundSize: `${grid}px ${grid}px`,
        backgroundPosition: `${view.x}px ${view.y}px`,
      }}
    >
      {!embedded && !still && !noBack && <BackLink className={styles.back} />}

      <div
        className={styles.world}
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
          visibility: shown ? "visible" : "hidden",
        }}
      >
        <svg className={styles.threads} width="1" height="1" aria-hidden="true">
          {!connect && connections.map((k) => {
            const a = byId.get(k.from);
            const b = byId.get(k.to);
            if (!a || !b) return null;
            const { p, q } = ends(a, b);
            return <line key={k.id} className={styles.connection} x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
          {pairs.map(({ a, b, strength }) => {
            const { p, q } = ends(a, b);
            const mx = (p.x + q.x) / 2;
            const my = (p.y + q.y) / 2;
            const drawn = clamp(strength * 1.6, 0, 1);
            return (
              <g key={`${a.id}-${b.id}`} style={{ opacity: 0.25 + 0.75 * drawn }}>
                {[p, q].map((e, i) => (
                  <line
                    key={i}
                    className={styles.thread}
                    x1={e.x}
                    y1={e.y}
                    x2={mx}
                    y2={my}
                    pathLength={1}
                    strokeDasharray="1 1"
                    strokeDashoffset={1 - drawn}
                  />
                ))}
              </g>
            );
          })}
        </svg>

        {joining.under}

        {cards.map((c) => {
          const K = kindOf(c);
          const held = dragging === c.id;
          return (
            <div
              key={c.id}
              ref={measure}
              data-id={c.id}
              className={styles.card}
              data-kind={c.kind}
              data-held={held || undefined}
              data-selected={selected === c.id || undefined}
              data-kin={kin.has(c.id) || undefined}
              data-lit={lit.has(c.id) || undefined}
              data-fresh={fresh === c.id || undefined}
              data-caught={joining.caught === c.id || undefined}
              style={{
                left: c.x,
                top: c.y,
                width: CARD_W,
                transform: held ? `scale(1.03) rotate(${tilt.toFixed(2)}deg)` : undefined,
              }}
              onPointerDown={(e) => onCardDown(e, c)}
              onPointerMove={onCardMove}
              onPointerUp={onCardUp}
              onPointerCancel={onCardUp}
            >
              <div className={styles.cardHead}>
                <span className={`${styles.kind} bit`}>{K.label}</span>
                <span className={styles.cardActions}>
                  {c.kind === "link" && (
                    <a
                      className={styles.iconBtn}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${c.site}`}
                      tabIndex={still ? -1 : 0}
                    >
                      ↗
                    </a>
                  )}
                  {selected === c.id && !still && (
                    <button
                      type="button"
                      className={styles.iconBtn}
                      aria-label="Remove card"
                      onClick={() => {
                        removeCard(c.id);
                        setSelected(null);
                      }}
                    >
                      ×
                    </button>
                  )}
                </span>
              </div>
              <K.Body
                card={c}
                lit={lit.get(c.id) ?? null}
                open={onOpenCard && !still ? () => onOpenCard(c) : undefined}
              />
              {cardExtras?.(c)}
              {joining.port(c)}
            </div>
          );
        })}

        {pairs.map(({ a, b, strength, sh }) => {
          const show = clamp((strength - 0.2) / 0.35, 0, 1);
          if (show <= 0) return null;
          const { p, q } = ends(a, b);
          // In the gap between them if it fits there; if two cards side
          // by side are too close for it, it sits over the gap instead,
          // so it never covers the words it is pointing at.
          const ah = heightOf(a.id);
          const bh = heightOf(b.id);
          const hGap = Math.abs(a.x - b.x) - CARD_W;
          const vGap = Math.max(b.y - (a.y + ah), a.y - (b.y + bh));
          const above = hGap > vGap && hGap < 190;
          const left = above ? (Math.min(a.x, b.x) + CARD_W + Math.max(a.x, b.x)) / 2 : (p.x + q.x) / 2;
          const top = above ? Math.min(a.y, b.y) - 20 : (p.y + q.y) / 2;
          return (
            <div
              key={`label-${a.id}-${b.id}`}
              className={styles.shared}
              style={{
                left,
                top,
                opacity: show,
                transform: `translate(-50%, -50%) scale(${(0.85 + 0.15 * show) / Math.max(view.scale, 0.6)})`,
              }}
            >
              {sh.labels.map((l) => (
                <span key={l.kind + l.text} className={l.kind === "word" ? styles.sharedWord : styles.sharedTheme}>
                  {l.text}
                </span>
              ))}
            </div>
          );
        })}
      </div>

      {ready && !cards.length && !still && (
        <p className={styles.empty}>
          {linksOnly ? "Paste a link below. It lands here as a card." : "Paste a link or a quote below. It lands here as a card."}
        </p>
      )}

      {!still && (
        <>
          <p className={`${styles.hint} bit`} data-gone={(connect ? joining.touched : touched) || undefined}>
            {connect
              ? "Drag from a dot to join two cards. Tap a dot to fire it"
              : "Drag cards near each other to see what they share"}
          </p>

          <div className={styles.toolbar} data-toolbar>
            <span className={`${styles.count} bit`}>
              {cards.length} {cards.length === 1 ? "card" : "cards"}
            </span>
            <button type="button" className={`${styles.tool} bit`} onClick={() => fit()}>
              Fit
            </button>
            {appHref && (
              <a className={`${styles.tool} ${styles.toolApp} bit`} href={appHref} target="_blank" rel="noreferrer">
                Open Echoes ↗
              </a>
            )}
          </div>

          <form
            className={styles.composer}
            data-composer
            data-open={canSave || (linksOnly && text.trim().length > 0) || undefined}
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div className={styles.composerMain}>
              <textarea
                ref={inputRef}
                className={styles.input}
                rows={1}
                value={text}
                placeholder={linksOnly ? "Paste a link" : "Paste a link or a quote"}
                aria-label={linksOnly ? "A link" : "A link or a quote"}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    save();
                  }
                }}
              />
              {typeof composerActions === "function" ? composerActions({ add: place, patch: patchCard, remove: removeCard }) : composerActions}
              <button type="submit" className={styles.save} disabled={!canSave}>
                Save
              </button>
            </div>
            <div className={styles.composerMore} aria-hidden={!canSave}>
              <div className={styles.composerRow}>
                <span className={`${styles.chip} bit`} data-kind={url ? "link" : "quote"}>
                  {url ? `Link · ${siteOf(url)}` : linksOnly ? "Not a link yet" : "Quote"}
                </span>
                <input
                  className={styles.titleInput}
                  value={title}
                  placeholder="Title (optional)"
                  aria-label="Title, optional"
                  tabIndex={canSave ? 0 : -1}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
