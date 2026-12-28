"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/data/site";
import CardFront from "./CardFront";
import { works } from "./facts";
import { calm } from "./sound";
import styles from "./card.module.css";
import page from "./hello.module.css";

/** Degrees of turn for a pixel of drag. */
const PULL = 0.55;

/**
 * A card with her name on one side and her work on the other.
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
  const shade = useRef<HTMLSpanElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const pose = useRef({ a: 0, v: 0, to: 0, held: false, tx: 0, ty: 0, wx: 0, wy: 0 });
  const wake = useRef<(() => void) | null>(null);
  const grab = useRef<{ id: number; x: number; y: number; from: number; at: number; last: number; speed: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = card.current;
    const b = body.current;
    const s = shade.current;
    const r = rows.current;
    if (!el || !b || !s || !r) return;
    const p = pose.current;
    let raf = 0;
    let last = 0;

    const draw = () => {
      const front = (el.clientWidth * 208) / 320;
      const cos = Math.cos((p.a * Math.PI) / 180);
      const far = (1 - cos) / 2;
      el.style.height = `${front + (r.offsetHeight - front) * far}px`;
      b.style.transform = `rotateX(${p.tx}deg) rotateY(${p.a + p.ty}deg)`;
      s.style.transform = `scaleX(${Math.max(0.03, Math.abs(cos))})`;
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
          <span ref={shade} className={styles.shade} />
          <div ref={body} className={styles.body}>
            <div className={`${styles.face} ${styles.front}`} inert={back}>
              <CardFront company={company} />
            </div>
            <div className={`${styles.face} ${styles.rear}`} inert={!back}>
              <div ref={rows} className={styles.sheet}>
                <p className={styles.head}>
                  <span>My work</span>
                  <span>{site.name}</span>
                </p>
                <div className={styles.box}>
                  {works.map((w, i) => {
                    const on = open === w.id;
                    return (
                      <section key={w.id} className={styles.work} data-open={on ? "" : undefined}>
                        {w.group !== works[i - 1]?.group ? <p className={styles.group}>{w.group}</p> : null}
                        <h2>
                          <button
                            type="button"
                            id={`work-${w.id}`}
                            aria-expanded={on}
                            aria-controls={`panel-${w.id}`}
                            onClick={(e) => {
                              setOpen(on ? null : w.id);
                              const row = e.currentTarget.closest("section");
                              /* Once it has grown, all of it in view. */
                              if (!on) setTimeout(() => row?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }), 380);
                            }}
                          >
                            <span>{w.name}</span>
                            <span className={styles.peek}>{w.peek}</span>
                            <i aria-hidden="true" />
                          </button>
                        </h2>
                        <div id={`panel-${w.id}`} className={styles.panel} role="region" aria-labelledby={`work-${w.id}`} inert={!on} data-panel="">
                          <div>
                            <div className={styles.inside}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={w.art} alt="" draggable={false} style={{ objectPosition: w.at }} />
                              <dl>
                                <dt>The important part</dt>
                                <dd>{w.point}</dd>
                                <dt>My role</dt>
                                <dd>{w.role}</dd>
                                <dt>Impact</dt>
                                <dd className={styles.impact}>
                                  <strong>{w.figure}</strong> {w.impact}
                                </dd>
                              </dl>
                              <a href={w.href} target="_blank" rel="noreferrer" draggable={false}>
                                {w.cta} <span aria-hidden="true">↗</span>
                              </a>
                            </div>
                          </div>
                        </div>
                      </section>
                    );
                  })}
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
