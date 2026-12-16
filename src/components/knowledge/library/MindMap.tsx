"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Shuffle } from "lucide-react";
import { Button } from "@/components/playground/ui/button";
import { linkTitle } from "../kinds";
import { usePhotoUrl } from "../photo/usePhotoUrl";
import { isMine, tagsOf } from "../tags";
import type { Card, Connection } from "../types";

/**
 * Kept as a mind map: the map arranges itself.
 *
 * Every tag is a hub, and each card hangs off the hubs of its tags, so
 * things about the same idea clump together without being placed, and
 * a card with two tags sits between its two clumps, which is where the
 * unrelated things meet. Threads drawn on the canvas show here too.
 *
 * It is a small spring layout, run in the browser: hubs and cards push
 * each other apart, each tie pulls like a spring, and it settles in a
 * second or two. Drag anything to move it; it stays where it is put
 * (a hub brings its clump with it). Shuffle lets it all go again.
 */

type Node = {
  id: string;
  kind: "tag" | "card";
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Held where it was put. */
  pinned: boolean;
  r: number;
};

type Edge = { a: string; b: string; len: number; strength: number; thread?: boolean };

type ViewBox = { x: number; y: number; k: number };

const THUMB = 60;
const HUB_R = 40;
const CARD_R = 62;

/** Where nodes are kept between renders and filter changes. */
const placed = new Map<string, { x: number; y: number; pinned: boolean }>();

export default function MindMap({
  cards,
  connections,
  focus,
  open,
  pickTag,
}: {
  cards: Card[];
  connections: Connection[];
  focus: string | null;
  open: (id: string) => void;
  pickTag: (tag: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState<ViewBox>({ x: 0, y: 0, k: 1 });
  const [, setFrame] = useState(0);
  const nodes = useRef(new Map<string, Node>());
  const heat = useRef(1);
  const raf = useRef(0);
  const fitted = useRef(false);
  const [hover, setHover] = useState<string | null>(null);

  /* the graph: a hub per tag, a node per card, a tie per tag and per thread */
  const graph = useMemo(() => {
    const tags = new Map<string, number>();
    for (const c of cards) for (const t of tagsOf(c)) tags.set(t, (tags.get(t) ?? 0) + 1);
    const ids = new Set(cards.map((c) => c.id));
    const edges: Edge[] = [];
    for (const c of cards) for (const t of tagsOf(c)) edges.push({ a: c.id, b: `#${t}`, len: 92, strength: 0.06 });
    for (const k of connections)
      if (ids.has(k.from) && ids.has(k.to)) edges.push({ a: k.from, b: k.to, len: 130, strength: 0.03, thread: true });
    return { tags: [...tags].sort((a, b) => b[1] - a[1]), edges };
  }, [cards, connections]);

  /* keep the nodes in step with the cards: new ones start beside their first tag */
  useEffect(() => {
    const next = new Map<string, Node>();
    const ring = (i: number, n: number, r: number) => ({
      x: Math.cos((i / Math.max(1, n)) * Math.PI * 2) * r,
      y: Math.sin((i / Math.max(1, n)) * Math.PI * 2) * r * 0.75,
    });
    graph.tags.forEach(([t], i) => {
      const id = `#${t}`;
      const was = nodes.current.get(id) ?? placed.get(id);
      const at = was ?? ring(i, graph.tags.length, 140 + graph.tags.length * 18);
      next.set(id, { id, kind: "tag", x: at.x, y: at.y, vx: 0, vy: 0, pinned: was?.pinned ?? false, r: HUB_R });
    });
    for (const c of cards) {
      const was = nodes.current.get(c.id) ?? placed.get(c.id);
      const hub = next.get(`#${tagsOf(c)[0]}`);
      const jitter = () => (Math.random() - 0.5) * 80;
      const at = was ?? { x: (hub?.x ?? 0) + jitter(), y: (hub?.y ?? 0) + jitter() };
      next.set(c.id, { id: c.id, kind: "card", x: at.x, y: at.y, vx: 0, vy: 0, pinned: was?.pinned ?? false, r: CARD_R });
    }
    nodes.current = next;
    heat.current = 1;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, cards]);

  /* size of the room */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** One step of the layout. */
  function tick() {
    const list = [...nodes.current.values()];
    const a = heat.current;
    // push apart
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const p = list[i];
        const q = list[j];
        let dx = q.x - p.x;
        let dy = q.y - p.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          d2 = 1;
        }
        const d = Math.sqrt(d2);
        const min = p.r + q.r;
        const both = p.kind === "tag" && q.kind === "tag" ? 3 : 1;
        let f = (2600 * both) / d2;
        if (d < min) f += (min - d) * 0.5;
        const fx = (dx / d) * f * a;
        const fy = (dy / d) * f * a;
        p.vx -= fx;
        p.vy -= fy;
        q.vx += fx;
        q.vy += fy;
      }
    // pull along ties
    for (const e of graph.edges) {
      const p = nodes.current.get(e.a);
      const q = nodes.current.get(e.b);
      if (!p || !q) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - e.len) * e.strength * a;
      p.vx += (dx / d) * f;
      p.vy += (dy / d) * f;
      q.vx -= (dx / d) * f;
      q.vy -= (dy / d) * f;
    }
    // a little gravity, so loose ends don't drift off
    let moving = 0;
    for (const n of list) {
      n.vx -= n.x * 0.004 * a;
      n.vy -= n.y * 0.005 * a;
      n.vx *= 0.82;
      n.vy *= 0.82;
      if (n.pinned) {
        n.vx = n.vy = 0;
        continue;
      }
      n.x += n.vx;
      n.y += n.vy;
      moving += Math.abs(n.vx) + Math.abs(n.vy);
    }
    heat.current = Math.max(0, heat.current * 0.985);
    for (const n of list) placed.set(n.id, { x: n.x, y: n.y, pinned: n.pinned });
    return moving / Math.max(1, list.length);
  }

  function run() {
    cancelAnimationFrame(raf.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      for (let i = 0; i < 400 && heat.current > 0.02; i++) tick();
      setFrame((f) => f + 1);
      return;
    }
    const step = () => {
      const m = tick();
      setFrame((f) => f + 1);
      if (heat.current > 0.02 && (m > 0.02 || drag.current)) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }

  /* the first time it settles enough, frame it */
  const bounds = () => {
    const list = [...nodes.current.values()];
    if (!list.length) return null;
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const n of list) {
      x0 = Math.min(x0, n.x - n.r);
      y0 = Math.min(y0, n.y - n.r);
      x1 = Math.max(x1, n.x + n.r);
      y1 = Math.max(y1, n.y + n.r + 18);
    }
    return { x0, y0, x1, y1 };
  };
  const fit = (animate = true) => {
    const b = bounds();
    if (!b || !size.w) return;
    const pad = size.w < 640 ? 24 : 64;
    const k = Math.min(1.4, (size.w - pad * 2) / (b.x1 - b.x0), (size.h - pad * 2 - 40) / (b.y1 - b.y0));
    const next = { k, x: size.w / 2 - ((b.x0 + b.x1) / 2) * k, y: size.h / 2 - ((b.y0 + b.y1) / 2) * k };
    if (!animate) return setView(next);
    setView(next);
  };
  useEffect(() => {
    if (fitted.current || !size.w || !nodes.current.size) return;
    // let the first few hundred steps happen out of sight, then frame what's there
    for (let i = 0; i < 160; i++) tick();
    fit(false);
    fitted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, graph]);

  /* ---- pointers: drag a node, pan the room, pinch or wheel to zoom ---- */
  const drag = useRef<{ id: string | null; px: number; py: number; moved: number; vx: number; vy: number } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; k: number } | null>(null);

  const toWorld = (cx: number, cy: number) => {
    const r = box.current!.getBoundingClientRect();
    return { x: (cx - r.left - view.x) / view.k, y: (cy - r.top - view.y) / view.k };
  };

  const zoomAt = (cx: number, cy: number, k: number) => {
    const r = box.current!.getBoundingClientRect();
    const nk = Math.min(2.5, Math.max(0.25, k));
    const px = cx - r.left;
    const py = cy - r.top;
    setView((v) => ({ k: nk, x: px - ((px - v.x) / v.k) * nk, y: py - ((py - v.y) / v.k) * nk }));
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > Math.abs(e.deltaX) * 2) {
        const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
        setView((v) => {
          const nk = Math.min(2.5, Math.max(0.25, v.k * factor));
          const px = e.clientX - r.left;
          const py = e.clientY - r.top;
          return { k: nk, x: px - ((px - v.x) / v.k) * nk, y: py - ((py - v.y) / v.k) * nk };
        });
      } else setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  const down = (e: React.PointerEvent, id: string | null) => {
    if (e.button > 0) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [p, q] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(p.x - q.x, p.y - q.y), k: view.k };
      drag.current = null;
      return;
    }
    drag.current = { id, px: e.clientX, py: e.clientY, moved: 0, vx: view.x, vy: view.y };
  };

  const move = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && pointers.current.size === 2) {
      const [p, q] = [...pointers.current.values()];
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      zoomAt((p.x + q.x) / 2, (p.y + q.y) / 2, pinch.current.k * (d / pinch.current.d));
      return;
    }
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.px;
    const dy = e.clientY - g.py;
    g.moved = Math.max(g.moved, Math.hypot(dx, dy));
    if (g.moved < 4) return;
    if (g.id) {
      const n = nodes.current.get(g.id);
      if (!n) return;
      const w = toWorld(e.clientX, e.clientY);
      n.x = w.x;
      n.y = w.y;
      n.pinned = true;
      heat.current = Math.max(heat.current, 0.3);
      if (!raf.current || heat.current > 0.02) run();
      setFrame((f) => f + 1);
    } else setView((v) => ({ ...v, x: g.vx + dx, y: g.vy + dy }));
  };

  const up = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    const g = drag.current;
    drag.current = null;
    if (!g || g.moved >= 4 || !g.id) return;
    if (g.id.startsWith("#")) pickTag(g.id.slice(1));
    else open(g.id);
  };

  const shuffle = () => {
    for (const n of nodes.current.values()) {
      n.pinned = false;
      n.x += (Math.random() - 0.5) * 200;
      n.y += (Math.random() - 0.5) * 200;
    }
    heat.current = 1;
    run();
  };

  const byId = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const near = useMemo(() => {
    if (!hover) return null;
    const s = new Set([hover]);
    for (const e of graph.edges) {
      if (e.a === hover) s.add(e.b);
      if (e.b === hover) s.add(e.a);
    }
    return s;
  }, [hover, graph]);

  const lit = (id: string) => (!near || near.has(id)) && (!focus || id === `#${focus}` || (byId.get(id) && tagsOf(byId.get(id)!).includes(focus)));

  if (!cards.length)
    return (
      <div className="flex h-full items-center justify-center px-6 text-center text-sm text-muted-foreground">
        Nothing to map with that search or tag.
      </div>
    );

  return (
    <div
      ref={box}
      className="absolute inset-0 touch-none overflow-hidden bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-[size:22px_22px] select-none"
      onPointerDown={(e) => down(e, null)}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ backgroundPosition: `${view.x}px ${view.y}px` }}
    >
      <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
        <svg className="absolute top-0 left-0 size-px max-w-none overflow-visible" aria-hidden="true">
          {graph.edges.map((e) => {
            const p = nodes.current.get(e.a);
            const q = nodes.current.get(e.b);
            if (!p || !q) return null;
            const on = lit(e.a) && lit(e.b);
            return (
              <line
                key={`${e.a}-${e.b}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                stroke="currentColor"
                strokeWidth={(e.thread ? 1.6 : 1) / Math.max(0.6, view.k)}
                strokeDasharray={e.thread ? undefined : "3 4"}
                className={`transition-opacity duration-300 ${e.thread ? "text-foreground" : "text-muted-foreground"} ${on ? (e.thread ? "opacity-80" : "opacity-70") : "opacity-10"}`}
              />
            );
          })}
        </svg>

        {graph.tags.map(([t, n]) => {
          const node = nodes.current.get(`#${t}`);
          if (!node) return null;
          const on = focus === t;
          return (
            <button
              key={t}
              type="button"
              onPointerDown={(e) => down(e, `#${t}`)}
              onPointerEnter={() => setHover(`#${t}`)}
              onPointerLeave={() => setHover(null)}
              onKeyDown={(e) => e.key === "Enter" && pickTag(t)}
              aria-label={`${t}, ${n} ${n === 1 ? "card" : "cards"}`}
              className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 cursor-grab items-baseline gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap shadow-xs transition-[opacity,background-color,color] duration-300 active:cursor-grabbing ${on ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"} ${lit(`#${t}`) ? "" : "opacity-30"}`}
              style={{ left: node.x, top: node.y }}
            >
              #{t}
              <span className={`text-[11px] tabular-nums ${on ? "text-background/70" : "text-muted-foreground"}`}>{n}</span>
            </button>
          );
        })}

        {cards.map((c) => {
          const node = nodes.current.get(c.id);
          if (!node) return null;
          return (
            <button
              key={c.id}
              type="button"
              onPointerDown={(e) => down(e, c.id)}
              onPointerEnter={() => setHover(c.id)}
              onPointerLeave={() => setHover(null)}
              onKeyDown={(e) => e.key === "Enter" && open(c.id)}
              aria-label={label(c)}
              className={`group absolute flex w-[120px] -translate-x-1/2 cursor-grab flex-col items-center gap-1.5 transition-opacity duration-300 active:cursor-grabbing ${lit(c.id) ? "" : "opacity-25"}`}
              style={{ left: node.x, top: node.y - (picture(c) ? THUMB / 2 : 20) }}
            >
              {picture(c) ? (
                <>
                  <Thumb card={c} />
                  <span className="line-clamp-2 max-w-full rounded bg-background/80 px-1 text-center text-[11px] leading-tight text-muted-foreground group-hover:text-foreground">
                    {label(c)}
                  </span>
                </>
              ) : (
                <Words card={c} />
              )}
            </button>
          );
        })}
      </div>

      {/* legend and controls */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-3 lg:inset-x-5 lg:bottom-5">
        <p className="pointer-events-auto flex items-center gap-3 rounded-full border border-border bg-card/90 px-3 py-1.5 text-[12px] text-muted-foreground backdrop-blur">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] ring-2 ring-foreground" /> Mine
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px] ring-1 ring-border" /> Others’
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <span className="h-px w-4 bg-foreground/70" /> Thread
          </span>
        </p>
        <div className="pointer-events-auto flex gap-1.5">
          <Button variant="outline" size="icon" className="size-9 cursor-pointer rounded-full bg-card" onClick={shuffle} aria-label="Arrange again" title="Arrange again">
            <Shuffle />
          </Button>
          <Button variant="outline" size="icon" className="size-9 cursor-pointer rounded-full bg-card" onClick={() => fit()} aria-label="Fit" title="Fit">
            <Maximize2 />
          </Button>
        </div>
      </div>
    </div>
  );
}

const label = (c: Card) => {
  const first = (s: string) => (s.length > 48 ? `${s.slice(0, 46).trimEnd()}…` : s);
  switch (c.kind) {
    case "link":
      return first(linkTitle(c));
    case "quote":
      return first(c.title || c.text);
    case "photo":
      return first(c.title || c.caption || "A photo");
    case "voice":
      return first(c.title || c.transcript.trim() || "A thought said out loud");
  }
};

/** Whether a card has a picture to show: a photo, or a link that came with one (an X post, an article). */
const picture = (c: Card) => c.kind === "photo" || (c.kind === "link" && !!c.image);

const ringOf = (card: Card) => (isMine(card) ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : "ring-1 ring-border");

/** A card with no picture is its words on the map: a quote in its reading face, a link by its title. */
function Words({ card }: { card: Card }) {
  const quote = card.kind === "quote" || card.kind === "voice";
  return (
    <span
      className={`block max-w-[150px] rounded-xl bg-card px-2.5 py-1.5 text-left shadow-xs transition-transform duration-200 group-hover:scale-105 ${ringOf(card)}`}
    >
      {card.kind === "link" && <span className="block truncate text-[10px] text-muted-foreground">{card.site}</span>}
      <span className={`line-clamp-3 ${quote ? "quote-face text-[13px] leading-[1.2]" : "text-[12px] leading-snug font-medium"}`}>{label(card)}</span>
    </span>
  );
}

/** The little picture a card is on the mind map. Mine have a dark ring. */
function Thumb({ card }: { card: Card }) {
  const ring = ringOf(card);
  const base = `relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-card shadow-sm transition-transform duration-200 group-hover:scale-105 ${ring}`;
  const style = { width: THUMB, height: THUMB };
  if (card.kind === "photo") return <PhotoThumb card={card} className={base} style={style} />;
  if (card.kind === "link" && card.image)
    return (
      <span className={base} style={style}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.image} alt="" draggable={false} referrerPolicy="no-referrer" className="size-full object-cover" />
      </span>
    );
  if (card.kind === "link")
    return (
      <span className={`${base} bg-muted`} style={style}>
        <span className="quote-face text-[26px] leading-none text-foreground/40">{card.site.replace(/^en\./, "").charAt(0).toUpperCase()}</span>
      </span>
    );
  if (card.kind === "quote")
    return (
      <span className={`${base} items-start justify-start p-1.5`} style={style}>
        <span className="quote-face line-clamp-4 text-left text-[9.5px] leading-[1.15]">{card.text}</span>
      </span>
    );
  return (
    <span className={`${base} gap-[2px] px-2`} style={style}>
      {card.levels.slice(0, 14).map((l, i) => (
        <span key={i} className="w-[2px] rounded-full bg-foreground/60" style={{ height: `${Math.max(10, l * 70)}%` }} />
      ))}
    </span>
  );
}

function PhotoThumb({ card, className, style }: { card: Extract<Card, { kind: "photo" }>; className: string; style: React.CSSProperties }) {
  const stored = usePhotoUrl(card.photoId);
  const src = card.src ?? stored;
  return (
    <span className={className} style={style}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" draggable={false} className="size-full object-cover" />
      )}
    </span>
  );
}
