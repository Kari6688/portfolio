"use client";

import { useEffect, useRef, useState } from "react";
import BadgeObject from "./BadgeObject";
import { calm } from "./sound";
import styles from "./hello.module.css";

type P = { x: number; y: number; ox: number; oy: number };
const LINKS = 9;

/**
 * A staff badge on a clip, already made out for the company.
 *
 * It hangs by a short strap: a chain of points held apart, with the badge
 * as one last, longer link, so its lean is where that link points. Drag
 * it and the strap gives, let go and it swings; tap it and it turns over
 * to the work.
 */
export default function StaffBadge({ company }: { company: string; mail: string }) {
  const [back, setBack] = useState<boolean | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLSpanElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const shade = useRef<SVGPathElement>(null);
  const hold = useRef<{ x: number; y: number } | null>(null);
  const kick = useRef<(() => void) | null>(null);
  const grab = useRef<{ id: number; dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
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
      /* The strap's last 14 of the badge's 208 is stiff, over its edge. */
      arm = (b.offsetHeight * (104 + 14)) / 208;
      /* From the foot of the clip, tucked a little way in. */
      const c = clip.current!;
      const top = c.offsetTop + c.offsetHeight - 6;
      const drop = (b.offsetHeight * 62) / 208 + 6;
      seg = drop / (LINKS - 1);
      pts = Array.from({ length: LINKS + 1 }, (_, i) => {
        const y = i < LINKS ? top + seg * i : top + drop + arm;
        /* Let go from one side, so it arrives swinging. */
        const x = w / 2 + (quiet ? 0 : (y - top) * 0.2);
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
      /* On past the join, under the badge's own end of it. */
      d += ` L${p.x},${p.y} l${-Math.sin(a) * 5},${Math.cos(a) * 5}`;
      strap.current?.setAttribute("d", d);
      shade.current?.setAttribute("d", d);
    };

    const step = () => {
      const h = hold.current;
      let moving = 0;
      for (let i = 1; i <= LINKS; i++) {
        const p = pts[i];
        let vx = (p.x - p.ox) * 0.97;
        let vy = (p.y - p.oy) * 0.97;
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
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      kick.current = null;
      hold.current = null;
    };
  }, []);

  const centre = () => {
    const s = stage.current!.getBoundingClientRect();
    const c = badge.current!.getBoundingClientRect();
    return { x: c.left + c.width / 2 - s.left, y: c.top + c.height / 2 - s.top, s };
  };

  return (
    <>
      <div ref={stage} className={styles.stage}>
        <svg className={styles.strap} aria-hidden="true">
          <path ref={shade} className={styles.strapShade} />
          <path ref={strap} className={styles.strapFace} />
        </svg>
        <span ref={clip} className={styles.clip} aria-hidden="true" />
        <div
          ref={badge}
          className={styles.hang}
          onPointerDown={(e) => {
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
          <BadgeObject company={company} back={back} />
        </div>
      </div>
      <div className={styles.act}>
        <button type="button" onClick={() => setBack((v) => !v)}>{back ? "Flip it back" : "Flip it over"}</button>
      </div>
    </>
  );
}
