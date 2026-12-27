"use client";

import { useEffect, useRef, useState } from "react";
import { fit, wins } from "./facts";
import { beep, calm } from "./sound";
import styles from "./hello.module.css";

type P = { x: number; y: number; ox: number; oy: number };
const LINKS = 9;

/**
 * A staff badge, already made out for the company.
 *
 * It hangs on its lanyard and swings: a chain of points held apart, with
 * the badge as one last, longer link, so its lean is where that link
 * points. Bring it down to the reader and it lets you in; the badge
 * stops saying pending and turns over to what she would bring.
 */
export default function StaffBadge({ company }: { company: string; mail: string }) {
  const [inside, setInside] = useState(false);
  const [back, setBack] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const reader = useRef<HTMLDivElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const hold = useRef<{ x: number; y: number } | null>(null);
  const kick = useRef<(() => void) | null>(null);
  const done = useRef(false);
  const grab = useRef<{ id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const auto = useRef(0);

  const enter = useRef(() => {});
  enter.current = () => {
    if (done.current) return;
    done.current = true;
    beep();
    navigator.vibrate?.([14, 40, 14]);
    setInside(true);
    timers.current.push(window.setTimeout(() => setBack(true), 1100));
  };

  useEffect(() => {
    const el = stage.current;
    const b = badge.current;
    if (!el || !b) return;
    let raf = 0;
    let pts: P[] = [];
    let seg = 0;
    let arm = 0;
    let still = 0;
    /* How far past its length the strap is pulled, as a share of it. */
    let give = 1;
    const quiet = calm();

    const lay = () => {
      const w = el.clientWidth;
      arm = b.offsetHeight / 2;
      /* From the hook, with more strap where there is more room. */
      const top = 12;
      const drop = Math.max(44, el.clientHeight * 0.11);
      seg = drop / (LINKS - 1);
      pts = Array.from({ length: LINKS + 1 }, (_, i) => {
        const y = i < LINKS ? top + seg * i : top + drop + arm;
        /* Let go from one side, so it arrives swinging. */
        const x = w / 2 + (quiet ? 0 : (i / LINKS) * w * 0.1);
        return { x, y, ox: x, oy: y };
      });
      pts[0].x = pts[0].ox = w / 2;
      still = 0;
    };

    const draw = () => {
      const p = pts[LINKS - 1];
      const q = pts[LINKS];
      const a = Math.atan2(p.x - q.x, q.y - p.y);
      const cx = p.x - Math.sin(a) * arm;
      const cy = p.y + Math.cos(a) * arm;
      b.style.transform = `translate(${cx - b.offsetWidth / 2}px, ${cy - b.offsetHeight / 2}px) rotate(${a}rad)`;
      let d = `M${pts[0].x},${pts[0].y}`;
      for (let i = 1; i < LINKS - 1; i++) {
        const n = pts[i + 1];
        d += ` Q${pts[i].x},${pts[i].y} ${(pts[i].x + n.x) / 2},${(pts[i].y + n.y) / 2}`;
      }
      d += ` L${p.x},${p.y}`;
      strap.current?.setAttribute("d", d);
      edge.current?.setAttribute("d", d);
    };

    const step = () => {
      const h = hold.current;
      let moving = 0;
      for (let i = 1; i <= LINKS; i++) {
        const p = pts[i];
        let vx = (p.x - p.ox) * 0.985;
        let vy = (p.y - p.oy) * 0.985;
        /* A stretched strap let go would throw the badge off the screen. */
        const v = Math.hypot(vx, vy);
        if (v > 9) {
          vx *= 9 / v;
          vy *= 9 / v;
        }
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx;
        p.y += vy + 0.55;
        moving += Math.abs(vx) + Math.abs(vy);
      }
      /* Held, it stretches to reach; let go, it winds back in. */
      if (h) {
        const reach = Math.hypot(h.x - pts[0].x, h.y - pts[0].y) - arm;
        give = Math.max(1, reach / (seg * (LINKS - 1)));
      } else give = 1 + (give - 1) * 0.88;
      for (let k = 0; k < 24; k++) {
        if (h) {
          pts[LINKS].x = h.x;
          pts[LINKS].y = h.y;
        }
        for (let i = 0; i < LINKS; i++) {
          const p = pts[i];
          const q = pts[i + 1];
          const len = i === LINKS - 1 ? arm : seg * give;
          const dx = q.x - p.x;
          const dy = q.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          const f = (dist - len) / dist;
          /* The badge outweighs the strap, and the peg does not move. */
          const wp = i === 0 ? 0 : 1;
          const wq = i === LINKS - 1 ? (h ? 0 : 0.25) : 1;
          const s = wp + wq || 1;
          p.x += dx * f * (wp / s);
          p.y += dy * f * (wp / s);
          q.x -= dx * f * (wq / s);
          q.y -= dy * f * (wq / s);
        }
      }
      return moving;
    };

    const check = () => {
      if (!hold.current || !reader.current) return;
      const r = reader.current.getBoundingClientRect();
      const c = b.getBoundingClientRect();
      const ox = Math.min(r.right, c.right) - Math.max(r.left, c.left);
      const oy = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top);
      if (ox > r.width * 0.4 && oy > r.height * 0.4) enter.current();
    };

    let last = 0;
    let owed = 0;
    const tick = (t: number) => {
      /* The same swing on a 60 and a 120Hz screen. */
      owed = Math.min(owed + (last ? t - last : 16.7), 50);
      last = t;
      while (owed >= 16.6) {
        owed -= 16.6;
        still = step() < 0.25 && !hold.current ? still + 1 : 0;
      }
      draw();
      check();
      raf = still > 40 ? 0 : requestAnimationFrame(tick);
    };
    const go = () => {
      still = 0;
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    kick.current = go;

    lay();
    if (quiet) for (let i = 0; i < 200; i++) step();
    draw();
    go();
    let seen = `${el.clientWidth}x${el.clientHeight}`;
    const ro = new ResizeObserver(() => {
      const size = `${el.clientWidth}x${el.clientHeight}`;
      if (size === seen) return;
      seen = size;
      lay();
      go();
    });
    ro.observe(el);
    const pending = timers.current;
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(auto.current);
      raf = 0;
      ro.disconnect();
      kick.current = null;
      hold.current = null;
      pending.forEach(clearTimeout);
    };
  }, []);

  const centre = () => {
    const s = stage.current!.getBoundingClientRect();
    const c = badge.current!.getBoundingClientRect();
    return { x: c.left + c.width / 2 - s.left, y: c.top + c.height / 2 - s.top, s };
  };

  /* The button's way in: the badge is carried to the reader and let go. */
  const tapIn = () => {
    if (hold.current || !reader.current) return;
    const from = centre();
    const r = reader.current.getBoundingClientRect();
    const half = badge.current!.offsetHeight / 2;
    const below = r.top > from.s.top + from.y + half * 0.5;
    const to = {
      x: r.left + r.width / 2 - from.s.left - (below ? 0 : badge.current!.offsetWidth * 0.3),
      y: below ? r.top + r.height * 0.75 - from.s.top - half : r.top + r.height / 2 - from.s.top,
    };
    if (calm()) {
      enter.current();
      return;
    }
    const t0 = performance.now();
    const run = (t: number) => {
      const k = Math.min(1, (t - t0) / 480);
      const e = 1 - (1 - k) ** 3;
      hold.current = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
      kick.current?.();
      if (t - t0 < 640) auto.current = requestAnimationFrame(run);
      else {
        hold.current = null;
        enter.current();
      }
    };
    auto.current = requestAnimationFrame(run);
  };

  return (
    <>
      <div ref={stage} className={styles.stage}>
        <div ref={reader} className={styles.reader} data-on={inside ? "" : undefined}>
          <span className={styles.led} />
          <span className={styles.readout} role="status">{inside ? "Welcome, Karima" : "Tap badge here"}</span>
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M12 14q6 6 0 12M18 10q10 10 0 20M24 6q14 14 0 28" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
        <span className={styles.hook} aria-hidden="true" />
        <svg className={styles.strap} aria-hidden="true">
          <path ref={edge} className={styles.strapEdge} />
          <path ref={strap} id="hello-strap" className={styles.strapFace} />
          <text className={styles.strapText} dy="4">
            <textPath href="#hello-strap" startOffset="8">KARIDESIGN.STUDIO ✶ KARIDESIGN.STUDIO ✶ KARIDESIGN.STUDIO ✶ KARIDESIGN.STUDIO</textPath>
          </text>
        </svg>
        <div
          ref={badge}
          className={styles.badge}
          onPointerDown={(e) => {
            if (auto.current) cancelAnimationFrame(auto.current);
            const c = centre();
            grab.current = {
              id: e.pointerId,
              dx: c.x - (e.clientX - c.s.left),
              dy: c.y - (e.clientY - c.s.top),
              x: e.clientX,
              y: e.clientY,
              moved: false,
            };
          }}
          onPointerMove={(e) => {
            const g = grab.current;
            if (!g || g.id !== e.pointerId) return;
            if (!g.moved) {
              if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
              g.moved = true;
              /* Taken only once it is a drag, so a link on the back still
                 gets its click. */
              e.currentTarget.setPointerCapture(e.pointerId);
            }
            const s = stage.current!.getBoundingClientRect();
            hold.current = { x: e.clientX - s.left + g.dx, y: e.clientY - s.top + g.dy };
            kick.current?.();
          }}
          onPointerUp={(e) => {
            const g = grab.current;
            grab.current = null;
            hold.current = null;
            kick.current?.();
            if (g && !g.moved && !(e.target as HTMLElement).closest("a")) setBack((v) => !v);
          }}
          onPointerCancel={() => {
            grab.current = null;
            hold.current = null;
            kick.current?.();
          }}
        >
          <span className={styles.clip} aria-hidden="true" />
          <div className={styles.badgeTurn} data-back={back ? "" : undefined}>
            <div className={styles.badgeFace} inert={back}>
              <p className={styles.employer} style={{ fontSize: `calc(${fit(company, 30, 17)} * var(--u))` }}>{company}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/about/portrait.jpg" alt="Karima" draggable={false} />
              <p className={styles.author}>Karima Afghoul</p>
              <p className={styles.subject}>Product designer</p>
              <span className={styles.sticker} data-on={inside ? "" : undefined}>
                {inside ? "Day one" : "Pending"}
              </span>
            </div>
            <div className={`${styles.badgeFace} ${styles.badgeBack}`} inert={!back}>
              <p className={styles.cols}><span>What I’d bring</span></p>
              {wins.map((w) => (
                <a key={w.id} href={w.href} target="_blank" rel="noreferrer" draggable={false}>
                  <strong>{w.figure}</strong>
                  <span>{w.label}</span>
                </a>
              ))}
              <p className={styles.langs}><span>EN</span><span>FR</span><span>RU</span></p>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.act}>
        {inside ? (
          <button type="button" onClick={() => setBack((v) => !v)}>Turn it over</button>
        ) : (
          <button type="button" onClick={tapIn}>Tap me in</button>
        )}
      </div>
    </>
  );
}
