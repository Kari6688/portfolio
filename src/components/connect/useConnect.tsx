"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { Player } from "@/components/haptics/engine";
import type { Pulse } from "@/components/haptics/patterns";
import { TRAVEL, fire, wordFor, type WordId } from "./feel";
import { between, inside, reverse, toPoint, type Pt, type Rect } from "./geometry";
import styles from "./connect.module.css";

/**
 * Day 25 on the knowledge map: joining cards by hand.
 *
 * The same gestures as the study at /connect, in the map's own world
 * coordinates so they pan and zoom with it. Every card gets a dot on
 * its right edge:
 *
 * - drag from the dot to another card to join them: a pulse runs down
 *   the new line, a soft knock as you let go and a firm one as it lands;
 * - tap the dot to fire the card: a pulse leaves down every line it
 *   has and on from each card it reaches, a ring at a time, fainter
 *   each ring, like a neuron passing a signal along;
 * - tap a line to cut it.
 *
 * The map keeps the lines itself, in its `connections`.
 */

export type Conn = { id: string; from: string; to: string; createdAt: number };
type Thread = { from: string; at: Pt; target: string | null; start: Pt; moved: boolean; pointerId: number };
type Spark = { key: number; d: string; delay: number; strength: number };
type Ghost = { key: number; d: string; kind: "cut" | "letgo" };

const DEPTH = 4;
let keys = 0;

export function useConnect({
  enabled,
  still,
  cards,
  width,
  heightOf,
  connections,
  setConnections,
  toWorld,
}: {
  enabled: boolean;
  still: boolean;
  cards: readonly { id: string; x: number; y: number }[];
  width: number;
  heightOf: (id: string) => number;
  connections: readonly Conn[];
  setConnections: (fn: (all: Conn[]) => Conn[]) => void;
  toWorld: (clientX: number, clientY: number) => Pt;
}) {
  const player = useRef<Player | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!enabled || still) return;
    const p = new Player();
    // Where nothing buzzes, a quiet click stands in for the knock.
    p.sound = p.feel === "none";
    player.current = p;
    return () => p.dispose();
  }, [enabled, still]);

  const rectOf = useCallback(
    (id: string): Rect | null => {
      const c = cards.find((k) => k.id === id);
      return c ? { x: c.x, y: c.y, w: width, h: heightOf(id) } : null;
    },
    [cards, width, heightOf],
  );

  const say = useCallback((id: WordId, pulses?: Pulse[]) => {
    player.current?.play(pulses ?? wordFor(id).pulses);
  }, []);

  const flash = useCallback((id: string, delay: number, strength: number) => {
    const el = svgRef.current?.parentElement?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`);
    if (!el || typeof el.animate !== "function") return;
    // A glow round the card, as a filter so it leaves the card's own
    // edge and shadow alone.
    const glow = (a: number, r: number) => `drop-shadow(0 0 ${r}px rgba(38, 0, 255, ${a}))`;
    el.animate(
      [
        { filter: glow(0, 0) },
        { filter: glow(0.25 + strength * 0.45, 6 + strength * 12), offset: 0.25 },
        { filter: glow(0, 0) },
      ],
      { duration: 620, delay, easing: "ease-out" },
    );
  }, []);

  const send = useCallback((d: string, delay: number, strength: number) => {
    setSparks((s) => [...s, { key: ++keys, d, delay, strength }]);
  }, []);

  const fireFrom = useCallback(
    (id: string, quiet = false) => {
      const seen = new Set([id]);
      let ring = [id];
      const rings: number[] = [];
      flash(id, 0, 1);
      for (let depth = 0; depth < DEPTH && ring.length; depth++) {
        const next: string[] = [];
        for (const from of ring) {
          for (const l of connections) {
            const to = l.from === from ? l.to : l.to === from ? l.from : null;
            if (!to || seen.has(to)) continue;
            const a = rectOf(from);
            const b = rectOf(to);
            if (!a || !b) continue;
            seen.add(to);
            next.push(to);
            const strength = 0.85 * 0.78 ** depth;
            send(between(a, b).d, depth * TRAVEL, strength);
            flash(to, (depth + 1) * TRAVEL, strength);
          }
        }
        if (next.length) rings.push(next.length);
        ring = next;
      }
      if (!quiet) say("fire", fire(rings));
    },
    [connections, rectOf, flash, send, say],
  );

  /* The tile on the wall fires its cards in turn, on its own. */
  const fireRef = useRef(fireFrom);
  fireRef.current = fireFrom;
  const hasLinks = connections.length > 0;
  useEffect(() => {
    if (!enabled || !still || !hasLinks) return;
    let i = 0;
    const t = window.setInterval(() => {
      const ids = [...new Set(connections.map((c) => c.from))];
      if (ids.length) fireRef.current(ids[i++ % ids.length], true);
    }, 2600);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, still, hasLinks]);

  const targetAt = (p: Pt, from: string) => {
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      if (c.id === from) continue;
      const r = rectOf(c.id);
      if (r && inside(r, p, 14)) return c.id;
    }
    return null;
  };

  const linkOf = (a: string, b: string) =>
    connections.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));

  const onPortDown = (id: string) => (e: RPointerEvent<HTMLElement>) => {
    if (e.button > 0) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setTouched(true);
    const at = toWorld(e.clientX, e.clientY);
    setThread({ from: id, at, target: null, start: { x: e.clientX, y: e.clientY }, moved: false, pointerId: e.pointerId });
  };

  const onPortMove = (e: RPointerEvent<HTMLElement>) => {
    if (!thread || thread.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const moved = thread.moved || Math.hypot(e.clientX - thread.start.x, e.clientY - thread.start.y) > 6;
    if (moved && !thread.moved) say("grab");
    const at = toWorld(e.clientX, e.clientY);
    const target = moved ? targetAt(at, thread.from) : null;
    if (target && target !== thread.target) say("find");
    setThread({ ...thread, at, target, moved });
  };

  const onPortUp = (e: RPointerEvent<HTMLElement>) => {
    if (!thread || thread.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const t = thread;
    setThread(null);
    if (e.type === "pointercancel") return;
    // A tap on the dot fires the card.
    if (!t.moved) {
      fireFrom(t.from);
      return;
    }
    const a = rectOf(t.from);
    if (!a) return;
    const existing = t.target ? linkOf(t.from, t.target) : undefined;
    if (!t.target || existing) {
      setGhosts((g) => [...g, { key: ++keys, d: toPoint(a, t.at).d, kind: "letgo" }]);
      say("letgo");
      if (existing && t.target) {
        // Already joined: the line that is there gives a small pulse.
        const c = between(rectOf(existing.from)!, rectOf(existing.to)!);
        send(existing.from === t.from ? c.d : reverse(c), 0, 0.5);
        flash(t.target, TRAVEL, 0.4);
      }
      return;
    }
    const b = rectOf(t.target)!;
    const target = t.target;
    setConnections((all) => [
      ...all,
      { id: `c-${Date.now().toString(36)}-${(++keys).toString(36)}`, from: t.from, to: target, createdAt: Date.now() },
    ]);
    send(between(a, b).d, 0, 1);
    flash(target, TRAVEL, 1);
    say("connect");
  };

  const cut = (l: Conn) => {
    const a = rectOf(l.from);
    const b = rectOf(l.to);
    setConnections((all) => all.filter((k) => k.id !== l.id));
    if (a && b) setGhosts((g) => [...g, { key: ++keys, d: between(a, b).d, kind: "cut" }]);
    say("cut");
  };

  if (!enabled) return { under: null, port: () => null, touched: false, caught: null };

  const threadCurve = (() => {
    if (!thread?.moved) return null;
    const a = rectOf(thread.from);
    if (!a) return null;
    const b = thread.target ? rectOf(thread.target) : null;
    return b ? between(a, b) : toPoint(a, thread.at);
  })();

  const under: ReactNode = (
    <svg ref={svgRef} className={styles.mapLines} width="1" height="1">
      <defs>
        <filter id="connect-glow-map" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      {connections.map((l) => {
        const a = rectOf(l.from);
        const b = rectOf(l.to);
        if (!a || !b) return null;
        const c = between(a, b);
        return (
          <g key={l.id} className={styles.link}>
            <path d={c.d} className={styles.line} />
            <circle cx={c.a.x} cy={c.a.y} r={3} className={styles.knot} />
            <circle cx={c.b.x} cy={c.b.y} r={3} className={styles.knot} />
            {!still && (
              <path
                d={c.d}
                className={styles.hit}
                role="button"
                tabIndex={0}
                aria-label="Cut this line"
                onClick={() => cut(l)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && cut(l)}
              />
            )}
          </g>
        );
      })}
      {ghosts.map((g) => (
        <path
          key={g.key}
          d={g.d}
          pathLength={1}
          className={g.kind === "cut" ? styles.cut : styles.letgo}
          onAnimationEnd={() => setGhosts((s) => s.filter((k) => k.key !== g.key))}
        />
      ))}
      {threadCurve && <path d={threadCurve.d} className={styles.thread} data-caught={thread?.target ? true : undefined} />}
      {sparks.map((s) => (
        <g
          key={s.key}
          className={styles.spark}
          style={{ "--delay": `${s.delay}ms`, "--travel": `${TRAVEL}ms`, "--strength": s.strength } as React.CSSProperties}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget.lastChild) setSparks((all) => all.filter((k) => k.key !== s.key));
          }}
        >
          <path d={s.d} pathLength={1} className={styles.sparkTrail} />
          <path d={s.d} pathLength={1} className={styles.sparkGlow} filter="url(#connect-glow-map)" />
          <path d={s.d} pathLength={1} className={styles.sparkHead} />
        </g>
      ))}
    </svg>
  );

  const port = (card: { id: string }) =>
    still ? null : (
      <span
        className={styles.port}
        data-nodrag
        data-source={thread?.from === card.id || undefined}
        data-caught={thread?.target === card.id || undefined}
        onPointerDown={onPortDown(card.id)}
        onPointerMove={onPortMove}
        onPointerUp={onPortUp}
        onPointerCancel={onPortUp}
        role="button"
        tabIndex={0}
        aria-label="Fire this card; drag to another card to join them"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fireFrom(card.id);
          }
        }}
      >
        <i />
      </span>
    );

  return { under, port, touched, caught: thread?.target ?? null };
}
