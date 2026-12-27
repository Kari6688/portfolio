"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { play, wake } from "@/components/stamps/sound";
import { fit, wins } from "./facts";
import { calm, tear } from "./sound";
import styles from "./hello.module.css";

const COUNT = 6;

/**
 * A pack of cards.
 *
 * Tear the strip off the top and six slide out: her, three pieces of
 * work with one number each, this month, and one with the reader's
 * company on it. Flick the top one away and it goes to the back.
 */
export default function CardPack({ company, mail }: { company: string; mail: string }) {
  const [torn, setTorn] = useState(0);
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState(0);
  const pack = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLDivElement>(null);
  const grab = useRef<{ id: number; x: number; y: number; t: number; moved: boolean } | null>(null);
  const busy = useRef(false);
  const live = useRef(true);
  const auto = useRef(0);

  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      cancelAnimationFrame(auto.current);
    };
  }, []);

  const rip = () => {
    tear();
    navigator.vibrate?.(20);
    setTorn(1);
    setOpen(true);
  };

  const ripAlone = () => {
    if (open || auto.current) return;
    wake();
    if (calm()) return rip();
    const t0 = performance.now();
    const run = (t: number) => {
      const k = Math.min(1, (t - t0) / 380);
      setTorn(k);
      if (k < 1) auto.current = requestAnimationFrame(run);
      else rip();
    };
    auto.current = requestAnimationFrame(run);
  };

  /* Off to one side, then in again underneath. */
  const away = async (dir: number, from = 0, fromY = 0) => {
    const el = deck.current?.querySelector<HTMLElement>("[data-top]");
    if (!el || busy.current) return;
    busy.current = true;
    play("slide", 0.35, 0.12);
    if (!calm()) {
      const w = el.offsetWidth;
      await el
        .animate(
          [
            { transform: `translate(${from}px, ${fromY}px) rotate(${from * 0.05}deg)` },
            { transform: `translate(${dir * w * 1.15}px, ${fromY}px) rotate(${dir * 11}deg)` },
          ],
          { duration: 210, easing: "cubic-bezier(.3,.6,.5,1)" },
        )
        .finished.catch(() => null);
    }
    if (!live.current) return;
    el.style.transform = "";
    setTop((v) => (v + 1) % COUNT);
    busy.current = false;
  };

  const cards: { tone: string; key: string; special?: boolean; body: ReactNode }[] = [
    {
      key: "me",
      tone: "#cfdadb",
      body: (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/about/portrait.jpg" alt="Karima" draggable={false} style={{ objectPosition: "50% 72%" }} />
          <p className={styles.author}>Karima Afghoul</p>
          <p className={styles.subject}>Product &amp; interaction designer</p>
        </>
      ),
    },
    ...wins.map((w) => ({
      key: w.id,
      tone: w.tone,
      body: (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={w.art} alt="" draggable={false} style={{ objectPosition: w.at }} />
          <p className={styles.figure}>{w.figure}</p>
          <p className={styles.subject}>
            {w.label}
            <a href={w.href} target="_blank" rel="noreferrer" draggable={false}>{w.name} ↗</a>
          </p>
        </>
      ),
    })),
    {
      key: "month",
      tone: "#9fb9d6",
      body: (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/bill/linocut.jpg" alt="" draggable={false} />
          <p className={styles.figure}>31</p>
          <p className={styles.subject}>
            days, one interaction each
            <a href="/31" target="_blank" rel="noreferrer" draggable={false}>Play ↗</a>
          </p>
        </>
      ),
    },
    {
      key: "you",
      tone: "gold",
      special: true,
      body: (
        <>
          <span className={styles.initial} aria-hidden="true">{[...company][0]?.toUpperCase()}</span>
          <p className={styles.versus} style={{ fontSize: `calc(${fit(company, 30, 18)} * var(--u))` }}>
            {company}
            <span>× Karima</span>
          </p>
          <p className={styles.subject}>
            1 of 1
            <a href={mail} draggable={false}>Say hello ↗</a>
          </p>
        </>
      ),
    },
  ];

  const shine = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", String((e.clientX - r.left) / r.width));
    e.currentTarget.style.setProperty("--my", String((e.clientY - r.top) / r.height));
  };

  return (
    <>
      <div className={styles.stage}>
        <div ref={deck} className={styles.deck} data-open={open ? "" : undefined} inert={!open} onPointerMove={shine}>
          {cards.map((c, i) => {
            const depth = (i - top + COUNT) % COUNT;
            return (
              <article
                key={c.key}
                className={styles.card}
                data-top={depth === 0 ? "" : undefined}
                data-special={c.special ? "" : undefined}
                inert={depth !== 0}
                style={{ "--tone": c.tone, "--n": depth, zIndex: COUNT - depth } as CSSProperties}
                onPointerDown={(e) => {
                  if (busy.current || e.button) return;
                  wake();
                  grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
                }}
                onPointerMove={(e) => {
                  const g = grab.current;
                  if (!g || g.id !== e.pointerId || busy.current) return;
                  const x = e.clientX - g.x;
                  if (!g.moved) {
                    if (Math.abs(x) < 5) return;
                    g.moved = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    e.currentTarget.dataset.held = "";
                  }
                  e.currentTarget.style.transform = `translate(${x}px, ${(e.clientY - g.y) * 0.4}px) rotate(${x * 0.05}deg)`;
                }}
                onPointerUp={(e) => {
                  const g = grab.current;
                  grab.current = null;
                  delete e.currentTarget.dataset.held;
                  if (!g?.moved) return;
                  const x = e.clientX - g.x;
                  const speed = Math.abs(x) / Math.max(1, e.timeStamp - g.t);
                  if (Math.abs(x) > 80 || (speed > 0.5 && Math.abs(x) > 24)) {
                    void away(Math.sign(x), x, (e.clientY - g.y) * 0.4);
                  } else e.currentTarget.style.transform = "";
                }}
                onPointerCancel={(e) => {
                  grab.current = null;
                  delete e.currentTarget.dataset.held;
                  e.currentTarget.style.transform = "";
                }}
              >
                <span className={styles.no}>{i + 1}/{COUNT}</span>
                {c.body}
                <span className={styles.holo} aria-hidden="true" />
              </article>
            );
          })}
        </div>

        <div
          ref={pack}
          className={styles.pack}
          data-open={open ? "" : undefined}
          style={{ "--t": torn } as CSSProperties}
          aria-hidden="true"
          onPointerDown={(e) => {
            if (open || auto.current) return;
            wake();
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: false };
          }}
          onPointerMove={(e) => {
            const g = grab.current;
            if (!g || g.id !== e.pointerId || open) return;
            const d = Math.abs(e.clientX - g.x) / e.currentTarget.offsetWidth;
            if (d > 0.02) g.moved = true;
            /* Foil does not mend: the tear only ever grows. */
            const next = Math.min(1, d * 1.25);
            setTorn((v) => Math.max(v, next));
            if (next >= 0.92) {
              grab.current = null;
              rip();
            }
          }}
          onPointerUp={() => {
            const g = grab.current;
            grab.current = null;
            if (g && !g.moved) ripAlone();
          }}
          onPointerCancel={() => {
            grab.current = null;
          }}
        >
          <div className={styles.strip}>
            <span className={styles.stripOn} />
            <span className={styles.stripOff} />
          </div>
          <div className={styles.foil}>
            <small>Season 2027</small>
            <strong>Karima</strong>
            <span className={styles.window}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/about/portrait.jpg" alt="" draggable={false} />
            </span>
            <small>6 cards for {company}</small>
          </div>
        </div>
      </div>
      <div className={styles.act}>
        <button type="button" onClick={open ? () => void away(1) : ripAlone}>
          {open ? "Next card" : "Tear it open"}
        </button>
      </div>
    </>
  );
}
