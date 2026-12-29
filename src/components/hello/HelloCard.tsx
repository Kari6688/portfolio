"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDialKit } from "dialkit";
import TiltCard, { METAL } from "@/components/tilt/TiltCard";
import CardFront, { MOVEMENT as M } from "./CardFront";
import Projects from "./Projects";
import { jobs, skills } from "./facts";
import { calm } from "./sound";
import styles from "./card.module.css";
import page from "./hello.module.css";

/** Degrees of turn for a pixel of drag. */
const PULL = 0.55;
/** The pass, height over width. */
const TALL = 1.31;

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
  /* One element for good: the tilt renders every frame and what is
     printed on the card does not. */
  const front = useMemo(() => <CardFront />, []);
  const back = half % 2 !== 0;

  /* On the dials panel: ?dials on the deployed site. */
  const d = useDialKit("Card", {
    glare: {
      strength: [METAL.strength, 0, 1.5, 0.01],
      /* what is left of it when nobody is touching the card */
      atRest: [METAL.rest, 0, 1, 0.01],
      width: [METAL.width, 0.2, 3, 0.01],
      angle: [METAL.angle, 60, 160, 1],
      /* how far it slides as the card tips */
      travel: [METAL.travel, 0, 2, 0.01],
      colour: [METAL.colour, 0, 1, 0.01],
    },
    movement: {
      tilt: [M.tilt, 0, 30, 0.5],
      /* how far it sinks under the pointer */
      press: [M.press, 0, 80, 1],
      /* heavy at 0, lively at 100 */
      spring: [M.spring, 0, 100, 1],
      /* less is more 3D */
      distance: [M.distance, 500, 3000, 10],
      shadow: [M.shadow, 0, 100, 1],
    },
    flip: {
      speed: [128, 20, 300, 1],
      /* 0 stops dead, 1 swings past */
      bounce: [0.35, 0, 0.8, 0.01],
      /* seconds the turn takes to gather pace, from a standstill */
      easeIn: [0.35, 0, 1, 0.01],
    },
  });
  const flip = useRef(d.flip);
  flip.current = d.flip;

  const card = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLDivElement>(null);
  const one = useRef<HTMLDivElement>(null);
  const two = useRef<HTMLDivElement>(null);
  const pose = useRef({ a: 0, v: 0, to: 0, held: false, ease: 1 });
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
      /* Only the side being looked at is there at all. backface-visibility
         should see to this, but Safari forgets it for what is inside a 3D
         card inside this one, and the black front showed through. */
      if (one.current) one.current.style.visibility = cos >= 0 ? "visible" : "hidden";
      if (two.current) two.current.style.visibility = cos < 0 ? "visible" : "hidden";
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
          const { speed, bounce, easeIn } = flip.current;
          /* Tapped, the pull comes on gradually: it eases into the turn. */
          p.ease = easeIn > 0 ? Math.min(1, p.ease + dt / easeIn) : 1;
          const pull = speed * p.ease * p.ease * (3 - 2 * p.ease);
          const drag = 2 * Math.sqrt(speed) * (1 - bounce);
          for (let i = 0; i < 2; i++) {
            p.v += ((p.to - p.a) * pull - p.v * drag) * (dt / 2);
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

  const turnTo = useCallback((n: number, eased = false) => {
    const p = pose.current;
    /* Thrown or caught on the way round it already has its pace. */
    p.ease = eased && Math.abs(p.v) < 1 ? 0 : 1;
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
            } else if (!(e.target as HTMLElement).closest("a, button, [data-panel]")) turnTo(half + 1, true);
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
            <div ref={one} className={styles.face} inert={back}>
              <TiltCard
                greet
                corner="5.3cqw"
                tilt={d.movement.tilt}
                sink={d.movement.press}
                spring={d.movement.spring}
                depth={d.movement.distance}
                shade={d.movement.shadow}
                metal={{
                  strength: d.glare.strength,
                  rest: d.glare.atRest,
                  width: d.glare.width,
                  angle: d.glare.angle,
                  travel: d.glare.travel,
                  colour: d.glare.colour,
                }}
              >
                {front}
              </TiltCard>
            </div>
            <div ref={two} className={`${styles.face} ${styles.rear}`} inert={!back}>
              <div ref={rows} className={styles.sheet}>
                <div className={styles.intro}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
                  <p className={styles.who}>
                    <span>Karima Afghoul</span>
                    <span>Product designer</span>
                  </p>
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
      <button type="button" className={`visually-hidden ${page.flip}`} onClick={() => turnTo(half + 1, true)}>
        {back ? "Flip it back" : "Flip it over"}
      </button>
    </>
  );
}
