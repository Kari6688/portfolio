"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { Player, type Feel } from "@/components/haptics/engine";
import { starts, type Pulse } from "@/components/haptics/patterns";
import { CardFace, labels, startLinks, stillLinks, startNarrow, startWide, type Card } from "./cards";
import { TRAVEL, fire, wordFor, words, type WordId } from "./feel";
import { between, inside, reverse, toPoint, type Pt, type Rect } from "./geometry";
import styles from "./connect.module.css";

/**
 * Day 24 — what if you could feel two ideas connect?
 *
 * Cards on a board, each with a dot on its edge. Pull a thread out of
 * the dot and it follows your finger; bring it over another card and
 * it catches with a flick. Let go and the line is drawn, and a pulse
 * runs down it from the card you started at to the one you chose, with
 * a soft knock as you let go and a firm one as it lands.
 *
 * Tap a card and it fires: a pulse leaves down every line it has, and
 * each card it reaches fires on in turn, fainter each ring out, like a
 * neuron passing a signal along. Tap a line to cut it.
 *
 * Every one of those has its own buzz on a phone that can (see
 * ./feel.ts), and a quiet click where it cannot.
 */

type Link = { id: string; from: string; to: string; createdAt: number };
type Thread = { from: string; at: Pt; target: string | null };
type Spark = { key: number; d: string; delay: number; strength: number };
type Ghost = { key: number; d: string; kind: "cut" | "letgo" };

const feelLine: Record<Feel, string> = {
  buzz: "Your phone buzzes with each one.",
  tick: "Your iPhone ticks with each one.",
  none: "Nothing here can buzz, so each one clicks instead.",
};

const DEPTH = 4;
let keys = 0;

export default function ConnectBoard({
  embedded = false,
  still = false,
}: {
  embedded?: boolean;
  /** For the tile on the wall: no hands, and it fires itself now and then. */
  still?: boolean;
}) {
  const boardRef = useRef<HTMLDivElement>(null);
  const cardEls = useRef(new Map<string, HTMLDivElement>());
  const player = useRef<Player | null>(null);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [cards, setCards] = useState<Card[] | null>(null);
  const [links, setLinks] = useState<Link[]>(still ? stillLinks : startLinks);
  const [thread, setThread] = useState<Thread | null>(null);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [feel, setFeel] = useState<Feel>("none");
  const [sound, setSound] = useState(false);
  const [said, setSaid] = useState<{ id: WordId; key: number } | null>(null);
  const [touched, setTouched] = useState(false);

  const narrow = size.w > 0 && size.w < 620;
  const cardW = narrow ? Math.min(190, size.w * 0.44) : Math.min(224, Math.max(150, size.w * 0.2));

  /* ---- the room ----------------------------------------------------- */

  useEffect(() => {
    if (still) return;
    const p = new Player();
    player.current = p;
    setFeel(p.feel);
    p.sound = p.feel === "none";
    setSound(p.sound);
    return () => p.dispose();
  }, [still]);

  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize({ w: width, h: height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The layout is picked once, from the first size the board has, and
     from then on the cards are wherever they were put. */
  useEffect(() => {
    if (cards || size.w === 0) return;
    setCards((size.w < 620 ? startNarrow : startWide).map((c) => ({ ...c })));
  }, [cards, size.w]);

  /* Heights come from the cards themselves, since a quote is taller
     than a link and the lines have to meet their real edges. */
  useEffect(() => {
    const ro = new ResizeObserver((entries) => {
      setHeights((h) => {
        const next = { ...h };
        let changed = false;
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.id!;
          const v = (e.target as HTMLElement).offsetHeight;
          if (next[id] !== v) {
            next[id] = v;
            changed = true;
          }
        }
        return changed ? next : h;
      });
    });
    cardEls.current.forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, [cards === null, cardW]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Once every card has a height, the starting layout is settled so
     no two overlap, however short the board: overlapping pairs are
     pushed apart along whichever way they overlap least. Only once;
     after that, where a card goes is up to you. */
  const settled = useRef(false);
  useEffect(() => {
    if (settled.current || !cards || size.w === 0) return;
    if (cards.some((c) => !heights[c.id])) return;
    settled.current = true;
    const gap = 14;
    const rs = cards.map((c) => {
      const h = heights[c.id];
      return { x: c.fx * size.w - cardW / 2, y: c.fy * size.h - h / 2, w: cardW, h };
    });
    const clamp = (r: Rect) => {
      r.x = Math.min(Math.max(r.x, 8), size.w - r.w - 8);
      r.y = Math.min(Math.max(r.y, 8), size.h - r.h - 8);
    };
    for (let it = 0; it < 40; it++) {
      let moved = false;
      for (let i = 0; i < rs.length; i++)
        for (let j = i + 1; j < rs.length; j++) {
          const a = rs[i];
          const b = rs[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + gap;
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + gap;
          if (ox <= 0 || oy <= 0) continue;
          moved = true;
          if (ox < oy) {
            const s = (a.x < b.x ? -1 : 1) * (ox / 2 + 0.5);
            a.x += s;
            b.x -= s;
          } else {
            const s = (a.y < b.y ? -1 : 1) * (oy / 2 + 0.5);
            a.y += s;
            b.y -= s;
          }
          clamp(a);
          clamp(b);
        }
      if (!moved) break;
    }
    setCards(cards.map((c, i) => ({ ...c, fx: (rs[i].x + rs[i].w / 2) / size.w, fy: (rs[i].y + rs[i].h / 2) / size.h })));
  }, [cards, heights, size, cardW]);

  const rectOf = useCallback(
    (c: Card): Rect => {
      const h = heights[c.id] ?? 120;
      const pad = 8;
      const x = Math.min(Math.max(c.fx * size.w - cardW / 2, pad), size.w - cardW - pad);
      const y = Math.min(Math.max(c.fy * size.h - h / 2, pad), size.h - h - pad);
      return { x, y, w: cardW, h };
    },
    [heights, size, cardW],
  );

  const rectById = (id: string) => {
    const c = cards?.find((k) => k.id === id);
    return c ? rectOf(c) : null;
  };

  /* ---- what you feel, hear and see ---------------------------------- */

  const say = useCallback((id: WordId, pulses?: Pulse[]) => {
    player.current?.play(pulses ?? wordFor(id).pulses);
    setSaid({ id, key: ++keys });
  }, []);

  const flash = (id: string, delay: number, strength: number) => {
    const el = cardEls.current.get(id);
    if (!el || typeof el.animate !== "function") return;
    el.animate(
      [
        { boxShadow: "0 0 0 0 rgba(38, 0, 255, 0)", offset: 0 },
        {
          boxShadow: `0 0 0 ${2 + strength * 2}px rgba(38, 0, 255, ${0.18 + strength * 0.3}), 0 0 ${18 + strength * 22}px rgba(38, 0, 255, ${0.12 + strength * 0.2})`,
          offset: 0.25,
        },
        { boxShadow: "0 0 0 0 rgba(38, 0, 255, 0)", offset: 1 },
      ],
      { duration: 620, delay, easing: "ease-out" },
    );
  };

  const send = useCallback((d: string, delay: number, strength: number) => {
    setSparks((s) => [...s, { key: ++keys, d, delay, strength }]);
  }, []);

  /** A pulse leaves this card down every line, and on from each card
      it reaches, once each, a ring at a time. */
  const fireFrom = useCallback(
    (id: string, quiet = false) => {
      if (!cards) return;
      const seen = new Set([id]);
      let ring = [id];
      const rings: number[] = [];
      flash(id, 0, 1);
      for (let depth = 0; depth < DEPTH && ring.length; depth++) {
        const next: string[] = [];
        for (const from of ring) {
          for (const l of links) {
            const to = l.from === from ? l.to : l.to === from ? l.from : null;
            if (!to || seen.has(to)) continue;
            seen.add(to);
            next.push(to);
            const a = rectById(from);
            const b = rectById(to);
            if (!a || !b) continue;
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
    [cards, links, say, send], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* The tile fires a card every few seconds, round the board. */
  useEffect(() => {
    if (!still || !cards || !heights.book) return;
    const order = ["book", "voice", "quote", "link"];
    let i = 0;
    const t = window.setInterval(() => fireFrom(order[i++ % order.length], true), 2600);
    const first = window.setTimeout(() => fireFrom("book", true), 600);
    return () => {
      clearInterval(t);
      clearTimeout(first);
    };
  }, [still, cards, heights.book, fireFrom]);

  /* ---- hands --------------------------------------------------------- */

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const targetAt = (p: Pt, from: string) => {
    if (!cards) return null;
    for (let i = cards.length - 1; i >= 0; i--) {
      const c = cards[i];
      if (c.id !== from && inside(rectOf(c), p, 14)) return c.id;
    }
    return null;
  };

  /* Pulling a thread out of a card's dot. */
  const portDown = (id: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setTouched(true);
    setThread({ from: id, at: local(e), target: null });
    say("grab");
  };

  const portMove = (e: React.PointerEvent) => {
    if (!thread) return;
    const at = local(e);
    const target = targetAt(at, thread.from);
    if (target && target !== thread.target) say("find");
    setThread({ ...thread, at, target });
  };

  const portUp = () => {
    if (!thread) return;
    const t = thread;
    setThread(null);
    const a = rectById(t.from);
    if (!a) return;
    const exists =
      t.target && links.some((l) => (l.from === t.from && l.to === t.target) || (l.to === t.from && l.from === t.target));
    if (!t.target || exists) {
      // Nothing caught, or these two were already joined: the thread
      // runs back into its dot.
      setGhosts((g) => [...g, { key: ++keys, d: toPoint(a, t.at).d, kind: "letgo" }]);
      say("letgo");
      if (exists) {
        // …but the line that is already there gives a small pulse, to
        // show where it is.
        const l = links.find((k) => (k.from === t.from && k.to === t.target) || (k.to === t.from && k.from === t.target))!;
        const c = between(rectById(l.from)!, rectById(l.to)!);
        send(l.from === t.from ? c.d : reverse(c), 0, 0.5);
        flash(t.target!, TRAVEL, 0.4);
      }
      return;
    }
    const b = rectById(t.target)!;
    setLinks((ls) => [...ls, { id: `l${++keys}`, from: t.from, to: t.target!, createdAt: Date.now() }]);
    send(between(a, b).d, 0, 1);
    flash(t.target, TRAVEL, 1);
    say("connect");
  };

  /* Moving a card, or tapping it to fire. */
  const held = useRef<{ id: string; start: Pt; off: Pt; moved: boolean } | null>(null);

  const cardDown = (c: Card) => (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const p = local(e);
    const r = rectOf(c);
    held.current = { id: c.id, start: p, off: { x: p.x - (r.x + r.w / 2), y: p.y - (r.y + r.h / 2) }, moved: false };
    setTouched(true);
    // The card being handled comes to the top.
    setCards((cs) => (cs ? [...cs.filter((k) => k.id !== c.id), cs.find((k) => k.id === c.id)!] : cs));
  };

  const cardMove = (e: React.PointerEvent) => {
    const h = held.current;
    if (!h) return;
    const p = local(e);
    if (!h.moved && Math.hypot(p.x - h.start.x, p.y - h.start.y) < 6) return;
    h.moved = true;
    setCards((cs) =>
      cs
        ? cs.map((k) =>
            k.id === h.id ? { ...k, fx: (p.x - h.off.x) / size.w, fy: (p.y - h.off.y) / size.h } : k,
          )
        : cs,
    );
  };

  const cardUp = () => {
    const h = held.current;
    held.current = null;
    if (!h) return;
    if (!h.moved) {
      fireFrom(h.id);
      return;
    }
    // Keep it on the board, measured from where it was drawn.
    setCards((cs) => {
      if (!cs) return cs;
      return cs.map((k) => {
        if (k.id !== h.id) return k;
        const r = rectOf(k);
        return { ...k, fx: (r.x + r.w / 2) / size.w, fy: (r.y + r.h / 2) / size.h };
      });
    });
  };

  const cut = (l: Link) => {
    const a = rectById(l.from);
    const b = rectById(l.to);
    setLinks((ls) => ls.filter((k) => k.id !== l.id));
    if (a && b) setGhosts((g) => [...g, { key: ++keys, d: between(a, b).d, kind: "cut" }]);
    say("cut");
  };

  const reset = () => {
    settled.current = false;
    setCards((size.w < 620 ? startNarrow : startWide).map((c) => ({ ...c })));
    setLinks(startLinks);
    setSparks([]);
    setGhosts([]);
  };

  const toggleSound = () => {
    const p = player.current;
    if (!p) return;
    p.sound = !p.sound;
    setSound(p.sound);
  };

  /* ---- drawing ------------------------------------------------------- */

  const threadCurve = (() => {
    if (!thread) return null;
    const a = rectById(thread.from);
    if (!a) return null;
    const b = thread.target ? rectById(thread.target) : null;
    return b ? between(a, b) : toPoint(a, thread.at);
  })();

  return (
    <div
      className={styles.stage}
      data-embedded={embedded || still || undefined}
      data-still={still || undefined}
      data-narrow={narrow || undefined}
    >
      {!embedded && !still && <BackLink className={styles.back} href="/31" />}

      {!still && (
        <header className={styles.top}>
          <h1 className={styles.title}>Feel two ideas connect</h1>
          <p className={styles.hint} data-gone={touched || undefined}>
            Drag from a dot to another card. Tap a card to fire it, tap a line to cut it.
          </p>
        </header>
      )}

      <div ref={boardRef} className={styles.board} aria-label="Cards and the lines between them">
        <svg className={styles.lines} width={size.w} height={size.h} aria-hidden={still || undefined}>
          <defs>
            <filter id="connect-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>

          {cards &&
            links.map((l) => {
              const a = rectById(l.from);
              const b = rectById(l.to);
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
                      aria-label={`Cut the line from ${l.from} to ${l.to}`}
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

          {threadCurve && (
            <path d={threadCurve.d} className={styles.thread} data-caught={thread?.target ? true : undefined} />
          )}

          {sparks.map((s) => (
            <g
              key={s.key}
              className={styles.spark}
              style={
                {
                  "--delay": `${s.delay}ms`,
                  "--travel": `${TRAVEL}ms`,
                  "--strength": s.strength,
                } as React.CSSProperties
              }
              onAnimationEnd={(e) => {
                if (e.target === e.currentTarget.lastChild)
                  setSparks((all) => all.filter((k) => k.key !== s.key));
              }}
            >
              <path d={s.d} pathLength={1} className={styles.sparkTrail} />
              <path d={s.d} pathLength={1} className={styles.sparkGlow} filter="url(#connect-glow)" />
              <path d={s.d} pathLength={1} className={styles.sparkHead} />
            </g>
          ))}
        </svg>

        {cards?.map((c) => {
          const r = rectOf(c);
          const caught = thread?.target === c.id;
          return (
            <div
              key={c.id}
              ref={(el) => {
                if (el) cardEls.current.set(c.id, el);
                else cardEls.current.delete(c.id);
              }}
              data-id={c.id}
              data-kind={c.kind}
              data-caught={caught || undefined}
              data-source={thread?.from === c.id || undefined}
              className={styles.card}
              style={{ width: cardW, transform: `translate(${r.x}px, ${r.y}px)` }}
              role={still ? undefined : "button"}
              tabIndex={still ? undefined : 0}
              aria-label={still ? undefined : `${labels[c.kind]}. Press to fire.`}
              onPointerDown={still ? undefined : cardDown(c)}
              onPointerMove={still ? undefined : cardMove}
              onPointerUp={still ? undefined : cardUp}
              onPointerCancel={still ? undefined : () => (held.current = null)}
              onKeyDown={(e) => {
                if (!still && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  fireFrom(c.id);
                }
              }}
            >
              <CardFace kind={c.kind} />
              {!still && (
                <span
                  className={styles.port}
                  onPointerDown={portDown(c.id)}
                  onPointerMove={portMove}
                  onPointerUp={portUp}
                  onPointerCancel={() => setThread(null)}
                  aria-hidden="true"
                >
                  <i />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {!still && (
        <footer className={styles.bottom}>
          <ul className={styles.words}>
            {words.map((w) => (
              <li key={w.id}>
                <button
                  type="button"
                  className={styles.word}
                  data-said={said?.id === w.id || undefined}
                  onClick={() => say(w.id)}
                  title={w.says}
                >
                  <span key={said?.id === w.id ? said.key : 0} className={styles.wordDot} aria-hidden="true" />
                  <span className={styles.wordName}>{w.name}</span>
                  <MiniWave pulses={w.pulses} />
                </button>
              </li>
            ))}
          </ul>
          <div className={styles.foot}>
            <p className={styles.feel}>
              {said ? wordFor(said.id).says : feelLine[feel]}
            </p>
            <div className={styles.switches}>
              {feel === "none" && (
                <button type="button" className={styles.switch} aria-pressed={sound} onClick={toggleSound}>
                  Sound {sound ? "on" : "off"}
                </button>
              )}
              <button type="button" className={styles.switch} onClick={reset}>
                Start over
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

/** A word drawn as its pulses, on its own time scale. */
function MiniWave({ pulses }: { pulses: Pulse[] }) {
  const at = starts(pulses);
  const total = Math.max(120, at[at.length - 1] + pulses[pulses.length - 1].on);
  return (
    <svg className={styles.wave} viewBox={`0 0 ${total} 10`} preserveAspectRatio="none" aria-hidden="true">
      <line x1={0} x2={total} y1={5} y2={5} />
      {pulses.map((q, i) => {
        const h = 3 + q.amp * 7;
        return <rect key={i} x={at[i]} y={(10 - h) / 2} width={Math.max(q.on, total / 40)} height={h} rx={0.5} />;
      })}
    </svg>
  );
}
