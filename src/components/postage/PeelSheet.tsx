"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./peel.module.css";

type Pt = { x: number; y: number };

/* The part of a convex polygon on one side of a line: Sutherland–
   Hodgman against a single edge. `side(p)` ≥ 0 is kept. */
function clipHalf(poly: Pt[], side: (p: Pt) => number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

const poly = (pts: Pt[]) =>
  pts.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${pts.map((p) => `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`).join(", ")})`;

/** How far, as a share of the stamp's short side, a corner is pulled
 *  before the whole stamp lets go of the sheet. */
const LET_GO = 0.95;

/**
 * A stamp on a sticker sheet that peels.
 *
 * Grab it anywhere and the nearest corner comes up with the pointer.
 * The fold is the line halfway between where that corner was and where
 * it is now, square to the pull. On one side of it the stamp is still
 * stuck down, so the front is clipped to that side; the other side has
 * lifted and turned over, so it is drawn as the stamp's back — its own
 * outline in gummed paper — mirrored across the fold and clipped to
 * the same shape. Under both, the sheet's waxy liner shows where the
 * stamp has come away.
 *
 * Let go early and it lies back down. Pull far enough and the whole
 * stamp comes off: `onPeelOff` gets the pointer, and the page carries
 * it from there. A press with no pull is a tap, and goes through to
 * whatever is inside as a click.
 */
export default function PeelSheet({
  outline,
  back,
  gone = false,
  onPeelOff,
  children,
  className,
}: {
  /** The stamp's outline in its 300 × 380 sheet, for the back and the liner. */
  outline: string;
  /** The colour of the stamp's back. */
  back: string;
  /** Peeled and away: only the liner shows. */
  gone?: boolean;
  onPeelOff?: (e: { clientX: number; clientY: number; pointerId: number; grab: Pt }) => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const grad = `peel${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const drag = useRef<{ id: number; p0: Pt; corner: Pt; size: Pt; moved: boolean; local0: Pt } | null>(null);
  const swallowClick = useRef(false);
  const settle = useRef(0);
  /* The corner's pull, in px, and the sheet's size. */
  const [pull, setPull] = useState<{ corner: Pt; d: Pt; size: Pt } | null>(null);
  const pullRef = useRef(pull);
  pullRef.current = pull;

  useEffect(() => () => cancelAnimationFrame(settle.current), []);

  const onDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0 || !ref.current) return;
    cancelAnimationFrame(settle.current);
    const r = ref.current.getBoundingClientRect();
    const lx = e.clientX - r.left;
    const ly = e.clientY - r.top;
    const corner = { x: lx < r.width / 2 ? 0 : r.width, y: ly < r.height / 2 ? 0 : r.height };
    drag.current = { id: e.pointerId, p0: { x: e.clientX, y: e.clientY }, corner, size: { x: r.width, y: r.height }, moved: false, local0: { x: lx, y: ly } };
    swallowClick.current = false;
  }, []);

  const onMove = useCallback(
    (e: React.PointerEvent) => {
      const g = drag.current;
      if (!g || g.id !== e.pointerId) return;
      const d = { x: e.clientX - g.p0.x, y: e.clientY - g.p0.y };
      if (!g.moved) {
        if (Math.hypot(d.x, d.y) < 5) return;
        g.moved = true;
        swallowClick.current = true;
        ref.current?.setPointerCapture(e.pointerId);
      }
      if (Math.hypot(d.x, d.y) > LET_GO * Math.min(g.size.x, g.size.y)) {
        drag.current = null;
        setPull(null);
        ref.current?.releasePointerCapture(e.pointerId);
        onPeelOff?.({ clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, grab: g.local0 });
        return;
      }
      setPull({ corner: g.corner, d, size: g.size });
    },
    [onPeelOff],
  );

  const onUp = useCallback((e: React.PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    if (!g.moved) return;
    /* Lies back down: the pull eases to nothing. */
    const p = pullRef.current;
    if (!p) return;
    const from = p.d;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 260);
      const ease = 1 - Math.pow(1 - k, 3);
      if (k >= 1) setPull(null);
      else {
        setPull({ ...p, d: { x: from.x * (1 - ease), y: from.y * (1 - ease) } });
        settle.current = requestAnimationFrame(step);
      }
    };
    settle.current = requestAnimationFrame(step);
  }, []);

  let front: string | undefined;
  let flap: { clip: string; matrix: string; shade: number } | null = null;
  if (pull && (pull.d.x || pull.d.y)) {
    const { corner: C, d, size } = pull;
    const len = Math.hypot(d.x, d.y);
    const n = { x: d.x / len, y: d.y / len };
    const M = { x: C.x + d.x / 2, y: C.y + d.y / 2 };
    const side = (p: Pt) => (p.x - M.x) * n.x + (p.y - M.y) * n.y;
    const rect = [
      { x: 0, y: 0 },
      { x: size.x, y: 0 },
      { x: size.x, y: size.y },
      { x: 0, y: size.y },
    ];
    /* The front keeps the stuck side, with room round it for whatever
       hangs off the stamp (a postmark), which stays where it was. */
    const pad = Math.max(size.x, size.y);
    const wide = [
      { x: -pad, y: -pad },
      { x: size.x + pad, y: -pad },
      { x: size.x + pad, y: size.y + pad },
      { x: -pad, y: size.y + pad },
    ];
    front = poly(clipHalf(wide, side));
    const lifted = clipHalf(rect, (p) => -side(p));
    /* Reflection across the fold: I − 2nnᵀ, and back out to M. */
    const mn = M.x * n.x + M.y * n.y;
    const a = 1 - 2 * n.x * n.x;
    const b = -2 * n.x * n.y;
    const dd = 1 - 2 * n.y * n.y;
    flap = {
      clip: poly(lifted),
      matrix: `matrix(${a}, ${b}, ${b}, ${dd}, ${2 * mn * n.x}, ${2 * mn * n.y})`,
      shade: Math.min(1, len / Math.min(size.x, size.y)),
    };
  }

  return (
    <div
      ref={ref}
      className={`${styles.sheet} ${className ?? ""}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (swallowClick.current) {
          e.stopPropagation();
          e.preventDefault();
          swallowClick.current = false;
        }
      }}
    >
      {/* the liner: where the stamp came away, a little glossy */}
      <svg className={styles.liner} viewBox="0 0 300 380" preserveAspectRatio="none" aria-hidden="true">
        <path d={outline} />
      </svg>
      <div className={styles.front} style={{ clipPath: front, visibility: gone ? "hidden" : undefined }}>
        {children}
      </div>
      {flap && !gone && (
        <div className={styles.flapShade} style={{ ["--lift" as string]: flap.shade }}>
        <svg
          className={styles.flap}
          viewBox="0 0 300 380"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ clipPath: flap.clip, transform: flap.matrix }}
        >
          <defs>
            <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
              <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <path d={outline} fill={back} />
          <path d={outline} fill={`url(#${grad})`} />
        </svg>
        </div>
      )}
    </div>
  );
}
