"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CardFront from "./CardFront";
import Clock from "./Clock";
import WorkRow from "./WorkRow";
import { works } from "./facts";
import { calm } from "./sound";
import styles from "./card.module.css";
import page from "./hello.module.css";

/** Degrees of turn for a pixel of drag. */
const PULL = 0.55;
/** The pass, height over width. */
const TALL = 1.42;

/**
 * A pass on one side, and on the other who she is and her work.
 *
 * It turns in the hand: drag it round and it follows, let go and it
 * settles on the nearer side; tap it and it goes over by itself. The two
 * sides are not the same height, and a project opening on the back makes
 * that side taller still, so the card's height is read off the angle: the
 * front's face on, the back's at half a turn, in between on the way.
 */
export default function HelloCard({ company }: { company: string }) {
  /* Half turns, counted up or down without end. Odd is the back. */
  const [half, setHalf] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const back = half % 2 !== 0;

  const card = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const pose = useRef({ a: 0, v: 0, to: 0, held: false, tx: 0, ty: 0, wx: 0, wy: 0 });
  const wake = useRef<(() => void) | null>(null);
  const grab = useRef<{ id: number; x: number; y: number; from: number; at: number; last: number; speed: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = card.current;
    const b = body.current;
    const r = rows.current;
    if (!el || !b || !r) return;
    const p = pose.current;
    let raf = 0;
    let last = 0;

    const draw = () => {
      const front = el.clientWidth * TALL;
      const cos = Math.cos((p.a * Math.PI) / 180);
      const far = (1 - cos) / 2;
      el.style.height = `${front + (r.offsetHeight - front) * far}px`;
      b.style.transform = `rotateX(${p.tx}deg) rotateY(${p.a + p.ty}deg)`;
    };

    const tick = (t: number) => {
      const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016);
      last = t;
      if (!p.held) {
        if (calm()) {
          p.a = p.to;
          p.v = 0;
        } else {
          /* Two half-steps: steady at 60Hz without looking slack. */
          for (let i = 0; i < 2; i++) {
            p.v += ((p.to - p.a) * 95 - p.v * 15) * (dt / 2);
            p.a += p.v * (dt / 2);
          }
        }
      }
      p.tx += (p.wx - p.tx) * Math.min(1, dt * 10);
      p.ty += (p.wy - p.ty) * Math.min(1, dt * 10);
      const rest =
        !p.held &&
        Math.abs(p.to - p.a) < 0.05 &&
        Math.abs(p.v) < 0.5 &&
        Math.abs(p.wx - p.tx) + Math.abs(p.wy - p.ty) < 0.02;
      if (rest) {
        p.a = p.to;
        p.tx = p.wx;
        p.ty = p.wy;
      }
      draw();
      raf = rest ? 0 : requestAnimationFrame(tick);
    };
    const go = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    wake.current = go;

    draw();
    /* The back growing under an open project, and the page changing size. */
    const ro = new ResizeObserver(draw);
    ro.observe(r);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      wake.current = null;
    };
  }, []);

  const turnTo = useCallback((n: number) => {
    const p = pose.current;
    p.to = n * 180;
    p.wx = p.wy = 0;
    setHalf(n);
    wake.current?.();
  }, []);

  const settle = () => {
    const g = grab.current;
    grab.current = null;
    pose.current.held = false;
    return g;
  };

  return (
    <>
      <div className={page.stage}>
        <div
          ref={card}
          className={styles.card}
          data-back={back ? "" : undefined}
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pose.current.a, at: e.timeStamp, last: e.clientX, speed: 0, moved: false };
          }}
          onPointerMove={(e) => {
            const p = pose.current;
            const g = grab.current;
            if (!g || g.id !== e.pointerId) {
              /* Only the front leans to the pointer: the back is for reading. */
              if (e.pointerType === "mouse" && !back && !calm()) {
                const r = e.currentTarget.getBoundingClientRect();
                p.wy = ((e.clientX - r.left) / r.width - 0.5) * 14;
                p.wx = (0.5 - (e.clientY - r.top) / r.height) * 10;
                wake.current?.();
              }
              return;
            }
            if (!g.moved) {
              if (Math.abs(e.clientX - g.x) < 6) return;
              g.moved = true;
              g.x = e.clientX;
              g.from = p.a;
              p.held = true;
              p.v = 0;
              p.wx = p.wy = 0;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            const dt = e.timeStamp - g.at;
            if (dt > 0) g.speed = g.speed * 0.6 + ((e.clientX - g.last) / dt) * 0.4;
            g.at = e.timeStamp;
            g.last = e.clientX;
            p.a = g.from + (e.clientX - g.x) * PULL;
            wake.current?.();
          }}
          onPointerUp={(e) => {
            const g = settle();
            if (!g || g.id !== e.pointerId) return;
            if (g.moved) {
              /* Where it was headed, a flick included, and never more than
                 one side on from where it was picked up. */
              const speed = e.timeStamp - g.at > 80 ? 0 : g.speed;
              const p = pose.current;
              p.v = speed * PULL * 1000;
              const n = Math.round((p.a + speed * PULL * 180) / 180);
              const was = Math.round(g.from / 180);
              turnTo(Math.max(was - 1, Math.min(was + 1, n)));
            } else if (!(e.target as HTMLElement).closest("a, button, [data-panel]")) turnTo(half + 1);
          }}
          onPointerCancel={() => {
            if (settle()?.moved) turnTo(half);
          }}
          onPointerLeave={() => {
            /* A press that wanders off before it is a drag is dropped. */
            if (grab.current && !grab.current.moved) grab.current = null;
            pose.current.wx = pose.current.wy = 0;
            wake.current?.();
          }}
        >
          <div ref={body} className={styles.body}>
            <div className={`${styles.face} ${styles.front}`} inert={back}>
              <CardFront company={company} />
            </div>
            <div className={`${styles.face} ${styles.rear}`} inert={!back}>
              <div ref={rows} className={styles.sheet}>
                <div className={styles.intro}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
                  <p className={styles.who}>
                    <span>Karima Afghoul</span>
                    <span>Product designer</span>
                  </p>
                  <Clock className={styles.clock} />
                  <p className={styles.say}>
                    Hello {company === "Your team" ? "there" : company}. I’m a product designer in Toronto, on the growth team at Super.com. I came to it from brand design, and I build small things of my own on the side.
                  </p>
                </div>
                <div className={styles.rows}>
                  {works.map((w) => (
                    <WorkRow key={w.id} work={w} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={page.act}>
        <button type="button" onClick={() => turnTo(half + 1)}>{back ? "Flip it back" : "Flip it over"}</button>
      </div>
    </>
  );
}
