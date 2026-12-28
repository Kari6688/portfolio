"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import TiltCard from "@/components/tilt/TiltCard";
import CardFront from "./CardFront";
import Clock from "./Clock";
import Projects from "./Projects";
import { jobs, skills } from "./facts";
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
 * settles on the nearer side; tap it and it goes over by itself. The tip
 * and the glare on the front are TiltCard's. The two
 * sides are not the same height, and the projects opening on the back make
 * that side taller still, so the card's height is read off the angle: the
 * front's face on, the back's at half a turn, in between on the way.
 */
export default function HelloCard({ company }: { company: string }) {
  /* Half turns, counted up or down without end. Odd is the back. */
  const [half, setHalf] = useState(0);
  /* One element for as long as the name is the same: the tilt renders
     every frame and what is printed on the card does not. */
  const front = useMemo(() => <CardFront company={company} />, [company]);
  const back = half % 2 !== 0;

  const card = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const pose = useRef({ a: 0, v: 0, to: 0, held: false });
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
      b.style.transform = `rotateY(${p.a}deg)`;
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
      const rest = !p.held && Math.abs(p.to - p.a) < 0.05 && Math.abs(p.v) < 0.5;
      if (rest) p.a = p.to;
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
            if (!g || g.id !== e.pointerId) return;
            if (!g.moved) {
              if (Math.abs(e.clientX - g.x) < 6) return;
              g.moved = true;
              g.x = e.clientX;
              g.from = p.a;
              p.held = true;
              p.v = 0;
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
          }}
        >
          <div ref={body} className={styles.body}>
            <div className={styles.face} inert={back}>
              <TiltCard metal greet corner="5.3cqw">
                {front}
              </TiltCard>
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
                <section className={styles.part}>
                  <h2>Skills</h2>
                  <ul className={styles.skills}>
                    {skills.map((k) => (
                      <li key={k}>{k}</li>
                    ))}
                  </ul>
                </section>
                <section className={styles.part}>
                  <h2>Experience</h2>
                  <ul className={styles.jobs}>
                    {[...jobs].reverse().map((j) => (
                      <li key={j.place + j.role}>
                        <span>{j.role}</span>
                        <span>{j.place}</span>
                        <span>
                          20{j.out.slice(4)} – {j.back ? `20${j.back.slice(4)}` : "now"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
                <Projects />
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
