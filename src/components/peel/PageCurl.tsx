"use client";
/*
 * Supplied whole, and kept that way: nothing below is ours, so it is left
 * as it arrived rather than edited into the house style. It is wired up at
 * /kitchen/curl, beside the fold this project already has, so the two can
 * be felt against each other on the same two pages.
 *
 * The one difference that matters is the crease. PeelStage holds it at 45°
 * and slides it along the diagonal on a single scalar; this builds it as
 * the perpendicular bisector of corner-to-pointer, so the angle follows
 * where you actually pull. See the note in /kitchen/curl.
 */
/**
 * PageCurl — a React page-peel / page-turn component with no dependencies beyond React.
 * Everything is in this file: there is no separate CSS file to import.
 *
 * Technique (the same flat fold as the vanilla page-curl.js):
 *  - The crease is the perpendicular bisector of the line from the page corner to the pointer.
 *  - The top page is clipped to the flat side of the crease.
 *  - A copy of the page is clipped to the folded side and mirrored across the crease with
 *    one matrix: X' = (I − 2ddᵀ)X + 2(M·d)d.
 *  - Three gradient overlays lined up with the crease do the lighting: the shadow on the page
 *    underneath, the highlight on the flap, and a soft shade on the front page.
 *
 * Movement follows the pointer, so it can't be written as CSS keyframes. Each frame writes
 * clip-path and transform straight onto refs inside requestAnimationFrame. React only re-renders
 * when the pages in the stack change.
 *
 * Usage:
 *   const ref = useRef<PageCurlHandle>(null);
 *   <PageCurl ref={ref} corner="top-left" pages={[<PageA/>, <PageB/>, <PageC/>]}
 *             style={{ position: "fixed", inset: 0 }} />
 *   ref.current?.next();
 *
 * Give the root a size (via style/className). Give each page its own background colour;
 * the back of the turning page uses that colour unless `backColor` is set.
 */
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

export type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";
type Pt = [number, number];

export interface PageCurlProps {
  pages: ReactNode[];
  /** Corner that lifts. The page is hinged on the opposite vertical edge. */
  corner?: Corner;
  loop?: boolean;
  startIndex?: number;
  /** ms for click / button / key turns */
  turnDuration?: number;
  /** ms for finishing or cancelling a drag */
  releaseDuration?: number;
  /** corner lift during an auto turn, as a fraction of the height */
  arc?: number;
  /** resting dog-ear [x, y] px from the corner; null for none */
  restCurl?: Pt | null;
  /** hover / intro peek [x, y] px from the corner */
  peekCurl?: Pt;
  /** px square at the corner that accepts hover, click and drag */
  hotZone?: number;
  hover?: boolean;
  introPeek?: boolean;
  introDelay?: number;
  keyboard?: boolean;
  /** fraction of the width a drag must travel to complete on release */
  commitThreshold?: number;
  /** mirrored see-through content on the back of the page (0 disables) */
  ghostOpacity?: number;
  /** colour of the page's back; defaults to the page's own background */
  backColor?: string;
  /** CSS filter for the flap's shadow; auto by corner when omitted */
  castShadow?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (index: number) => void;
  onTurnStart?: (from: number, to: number) => void;
}

export interface PageCurlHandle {
  next(): Promise<boolean>;
  prev(): Promise<boolean>;
  goTo(index: number): void;
  peek(): Promise<void>;
  readonly current: number;
  readonly count: number;
}

const DEFAULTS = {
  corner: "top-left" as Corner,
  loop: true,
  startIndex: 0,
  turnDuration: 1000,
  releaseDuration: 600,
  arc: 0.22,
  restCurl: [22, 30] as Pt | null,
  peekCurl: [150, 185] as Pt,
  hotZone: 170,
  hover: true,
  introPeek: true,
  introDelay: 800,
  keyboard: true,
  commitThreshold: 0.5,
  ghostOpacity: 0.04,
};

// ---------- pure geometry ----------
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Keep the part of a polygon on one side of the line through M with normal d. */
function clipHalf(poly: Pt[], M: Pt, d: Pt, sign: 1 | -1): Pt[] {
  const s = (p: Pt) => ((p[0] - M[0]) * d[0] + (p[1] - M[1]) * d[1]) * sign;
  const out: Pt[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], sa = s(a), sb = s(b);
    if (sa >= 0) out.push(a);
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
const cssPoly = (pts: Pt[]) =>
  pts.length < 3
    ? "polygon(0 0,0 0,0 0)"
    : `polygon(${pts.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})`;

// ---------- static styles ----------
const layer: CSSProperties = { position: "absolute", inset: 0 };
const pageWrap: CSSProperties = { position: "absolute", inset: 0, display: "grid" }; // grid stretches the page to fill
const strip: CSSProperties = { position: "absolute", transformOrigin: "0 0", pointerEvents: "none" };

export const PageCurl = forwardRef<PageCurlHandle, PageCurlProps>(function PageCurl(props, ref) {
  const optsRef = useRef(props);
  optsRef.current = props;
  const o = () => ({ ...DEFAULTS, ...stripUndefined(optsRef.current) });

  const N = props.pages.length;
  const loop = props.loop ?? DEFAULTS.loop;
  const wrapIdx = (i: number) => ((i % N) + N) % N;

  const [topIdx, setTopIdx] = useState(() => wrapIdx(props.startIndex ?? 0));

  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const topPageRef = useRef<HTMLDivElement>(null);
  const underShadeRef = useRef<HTMLDivElement>(null);
  const underStripRef = useRef<HTMLDivElement>(null);
  const topStripRef = useRef<HTMLDivElement>(null);
  const flapWrapRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const flapStripRef = useRef<HTMLDivElement>(null);

  // Mutable animation state. Kept out of React state so frames don't re-render.
  const st = useRef({
    W: 0, H: 0,
    corner: [0, 0] as Pt,
    P: [0, 0] as Pt,
    index: wrapIdx(props.startIndex ?? 0),
    topIdx: wrapIdx(props.startIndex ?? 0),
    busy: false,
    hovering: false,
    raf: 0,
    drag: null as null | { start: Pt; off: Pt; moved: boolean; vx: number; lx: number; lt: number },
    pending: null as null | (() => void),
  });

  // ---------- engine ----------
  const eng = useRef<ReturnType<typeof makeEngine> | null>(null);
  function makeEngine() {
    const s = st.current;
    const sides = () => {
      const c = o().corner;
      const left = c.includes("left"), topSide = c.includes("top");
      return { left, topSide, sx: left ? 1 : -1, sy: topSide ? 1 : -1 };
    };
    const count = () => optsRef.current.pages.length;
    const wrap = (i: number) => ((i % count()) + count()) % count();
    const canNext = () => o().loop || s.index < count() - 1;
    const canPrev = () => o().loop || s.index > 0;
    const setCorner = () => {
      const { left, topSide } = sides();
      s.corner = [left ? 0 : s.W, topSide ? 0 : s.H];
    };
    const measure = () => {
      const r = rootRef.current!;
      s.W = r.clientWidth;
      s.H = r.clientHeight;
      setCorner();
    };
    const offset = (v: Pt): Pt => {
      const { sx, sy } = sides();
      return [s.corner[0] + sx * v[0], s.corner[1] + sy * v[1]];
    };
    const restPoint = (): Pt => { const r = o().restCurl; return r ? offset(r) : [s.corner[0], s.corner[1]]; };
    const peekPoint = (): Pt => { const p = o().peekCurl; return offset([Math.min(p[0], s.W * 0.2), Math.min(p[1], s.H * 0.26)]); };
    const turnedPoint = (): Pt => [s.corner[0] + sides().sx * 2 * s.W, s.corner[1]];

    /** The paper is attached at the hinge, so the corner can't travel further than the page allows. */
    const constrain = (p: Pt): Pt => {
      let [x, y] = p;
      const hx = sides().left ? s.W : 0;
      const near: Pt = [hx, s.corner[1]], far: Pt = [hx, s.H - s.corner[1]];
      const D = Math.hypot(s.W, s.H);
      let dx = x - near[0], dy = y - near[1], dist = Math.hypot(dx, dy);
      if (dist > s.W) { x = near[0] + (dx * s.W) / dist; y = near[1] + (dy * s.W) / dist; }
      dx = x - far[0]; dy = y - far[1]; dist = Math.hypot(dx, dy);
      if (dist > D) { x = far[0] + (dx * D) / dist; y = far[1] + (dy * D) / dist; }
      return [x, y];
    };

    const placeStrip = (node: HTMLDivElement, M: Pt, ang: number, width: number, bg: string) => {
      const L = (s.W + s.H) * 2;
      Object.assign(node.style, {
        left: `${M[0]}px`, top: `${M[1]}px`, width: `${width}px`, height: `${L}px`,
        transform: `rotate(${ang}rad) translateY(${-L / 2}px)`, background: bg,
      });
    };

    /** Draw one frame with the lifted corner at p. */
    const render = (p: Pt) => {
      const top = topRef.current, flap = flapRef.current, flapWrap = flapWrapRef.current, underShade = underShadeRef.current;
      const topStrip = topStripRef.current, underStrip = underStripRef.current, flapStrip = flapStripRef.current;
      if (!top || !flap || !flapWrap || !underShade || !topStrip || !underStrip || !flapStrip) return;
      const c = s.corner, W = s.W, H = s.H;
      const dx = c[0] - p[0], dy = c[1] - p[1], len = Math.hypot(dx, dy);
      const show = len >= 0.5;
      flapWrap.style.visibility = underShade.style.visibility = topStrip.style.visibility = show ? "visible" : "hidden";
      if (!show) { top.style.clipPath = "none"; return; }

      const d: Pt = [dx / len, dy / len];
      const M: Pt = [(c[0] + p[0]) / 2, (c[1] + p[1]) / 2];
      const rect: Pt[] = [[0, 0], [W, 0], [W, H], [0, H]];
      const front = clipHalf(rect, M, d, -1);
      const fold = clipHalf(rect, M, d, 1);
      top.style.clipPath = cssPoly(front);
      underShade.style.clipPath = cssPoly(fold);
      flap.style.clipPath = cssPoly(fold);

      const k = 2 * (M[0] * d[0] + M[1] * d[1]);
      flap.style.transform = `matrix(${1 - 2 * d[0] * d[0]},${-2 * d[0] * d[1]},${-2 * d[0] * d[1]},${1 - 2 * d[1] * d[1]},${k * d[0]},${k * d[1]})`;

      const ang = Math.atan2(d[1], d[0]);
      const lift = Math.min(1, len / (W * 0.5));
      const sw = Math.max(16, Math.min(len * 0.4, 220));
      placeStrip(underStrip, M, ang, sw * 1.3,
        `linear-gradient(90deg, rgba(0,0,0,${(0.34 * (0.5 + lift / 2)).toFixed(3)}) 0%, rgba(0,0,0,.12) 35%, rgba(0,0,0,0) 100%)`);
      placeStrip(flapStrip, M, ang, Math.max(len / 2, 1),
        "linear-gradient(90deg, rgba(0,0,0,.18) 0%, rgba(255,255,255,0) 16%, rgba(255,255,255,.7) 32%, rgba(255,255,255,0) 58%, rgba(0,0,0,.07) 100%)");
      placeStrip(topStrip, M, ang + Math.PI, Math.min(36, sw * 0.35),
        "linear-gradient(90deg, rgba(0,0,0,.10), rgba(0,0,0,0))");
    };

    const animate = (from: Pt, to: Pt, dur: number, arc: number, easing: (t: number) => number) => {
      cancelAnimationFrame(s.raf);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) dur = Math.min(dur, 120);
      const t0 = performance.now(), sy = sides().sy;
      return new Promise<void>(resolve => {
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / dur), e = easing(t);
          const p: Pt = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + sy * Math.sin(Math.PI * e) * arc];
          s.P = constrain(p);
          render(s.P);
          if (t < 1) s.raf = requestAnimationFrame(step);
          else { s.raf = 0; resolve(); }
        };
        s.raf = requestAnimationFrame(step);
      });
    };

    /** Colour the back of the flap to match the top page. */
    const applyBack = () => {
      const flap = flapRef.current;
      if (!flap) return;
      let bg = o().backColor;
      if (!bg) {
        const page = topPageRef.current?.firstElementChild as HTMLElement | null;
        bg = page ? getComputedStyle(page).backgroundColor : "";
        if (!bg || bg === "transparent" || bg === "rgba(0, 0, 0, 0)") bg = "#fff";
      }
      flap.style.background = bg;
    };

    /** Put page i on top (and i+1 underneath). Resolves once React has committed it. */
    const setup = (i: number) => {
      setCorner();
      if (s.topIdx === i) { applyBack(); return Promise.resolve(); }
      return new Promise<void>(res => { s.pending = res; s.topIdx = i; setTopIdx(i); });
    };

    const rest = async () => {
      await setup(s.index);
      s.P = canNext() ? restPoint() : [s.corner[0], s.corner[1]];
      render(s.P);
    };

    const finish = async (delta: number) => {
      s.index = wrap(s.index + delta);
      s.busy = false;
      await rest();
      optsRef.current.onChange?.(s.index);
      return true;
    };

    const next = async () => {
      if (s.busy || !canNext()) return false;
      s.busy = true;
      await setup(s.index);
      optsRef.current.onTurnStart?.(s.index, wrap(s.index + 1));
      await animate([s.P[0], s.P[1]], turnedPoint(), o().turnDuration, s.H * o().arc, easeInOut);
      return finish(+1);
    };

    const prev = async () => {
      if (s.busy || !canPrev()) return false;
      s.busy = true;
      await setup(s.index - 1);
      s.P = turnedPoint();
      render(s.P); // same tick as the commit, so the previous page never flashes flat
      optsRef.current.onTurnStart?.(s.index, wrap(s.index - 1));
      await animate(turnedPoint(), restPoint(), o().turnDuration, s.H * o().arc, easeInOut);
      return finish(-1);
    };

    const peek = async () => {
      if (s.busy || s.drag || !canNext()) return;
      s.busy = true;
      await setup(s.index);
      await animate([s.P[0], s.P[1]], peekPoint(), 450, 0, easeOut);
      await animate([s.P[0], s.P[1]], restPoint(), 600, 0, easeInOut);
      s.busy = false;
    };

    const goTo = (i: number) => {
      if (s.busy) return;
      s.index = wrap(i);
      rest();
      optsRef.current.onChange?.(s.index);
    };

    // ---------- pointer ----------
    const local = (e: React.PointerEvent): Pt => {
      const r = rootRef.current!.getBoundingClientRect();
      const scale = r.width / rootRef.current!.offsetWidth || 1; // handles CSS-scaled containers
      return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale];
    };
    const onEnter = () => {
      if (!o().hover || s.busy || s.drag || !canNext()) return;
      s.hovering = true;
      animate([s.P[0], s.P[1]], peekPoint(), 360, 0, easeOut);
    };
    const onLeave = () => {
      if (!s.hovering || s.busy || s.drag) return;
      s.hovering = false;
      animate([s.P[0], s.P[1]], restPoint(), 420, 0, easeInOut);
    };
    const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (s.busy || !canNext()) return;
      cancelAnimationFrame(s.raf);
      setCorner();
      const [x, y] = local(e);
      s.drag = { start: [x, y], off: [s.P[0] - x, s.P[1] - y], moved: false, vx: 0, lx: x, lt: performance.now() };
      e.currentTarget.setPointerCapture(e.pointerId);
      rootRef.current!.style.cursor = "grabbing";
    };
    const onMove = (e: React.PointerEvent) => {
      const d = s.drag;
      if (!d) return;
      const [x, y] = local(e);
      if (Math.hypot(x - d.start[0], y - d.start[1]) > 5) d.moved = true;
      if (!d.moved) return;
      const now = performance.now();
      d.vx = (x - d.lx) / Math.max(1, now - d.lt); d.lx = x; d.lt = now;
      s.P = constrain([x + d.off[0], y + d.off[1]]);
      render(s.P);
    };
    const onUp = () => {
      const d = s.drag;
      if (!d) return;
      s.drag = null;
      s.hovering = false;
      rootRef.current!.style.cursor = "";
      if (!d.moved) { next(); return; }
      s.busy = true;
      const travelled = Math.abs(s.P[0] - s.corner[0]) / s.W;
      const commit = travelled > o().commitThreshold || d.vx * sides().sx > 0.6;
      if (commit) {
        optsRef.current.onTurnStart?.(s.index, wrap(s.index + 1));
        animate([s.P[0], s.P[1]], turnedPoint(), o().releaseDuration, 0, easeOut).then(() => finish(+1));
      } else {
        animate([s.P[0], s.P[1]], restPoint(), o().releaseDuration * 0.8, 0, easeOut).then(() => { s.busy = false; });
      }
    };

    return { measure, rest, next, prev, peek, goTo, applyBack, canNext, onEnter, onLeave, onDown, onMove, onUp };
  }
  if (!eng.current) eng.current = makeEngine();
  const e = eng.current;

  // React has committed a new top page: recolour the back, then let the waiting turn continue.
  useLayoutEffect(() => {
    e.applyBack();
    const res = st.current.pending;
    st.current.pending = null;
    res?.();
  }, [topIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mount: measure, draw the resting curl, watch size, keys, intro peek.
  useLayoutEffect(() => {
    e.measure();
    e.rest();
    const ro = new ResizeObserver(() => { e.measure(); if (!st.current.busy) e.rest(); });
    ro.observe(rootRef.current!);
    return () => { ro.disconnect(); cancelAnimationFrame(st.current.raf); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!(props.keyboard ?? DEFAULTS.keyboard)) return;
    const onKey = (ev: KeyboardEvent) => {
      const t = ev.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (ev.key === "ArrowRight") { ev.preventDefault(); e.next(); }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); e.prev(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [props.keyboard]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!(props.introPeek ?? DEFAULTS.introPeek)) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setTimeout(() => e.peek(), props.introDelay ?? DEFAULTS.introDelay);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    next: e.next,
    prev: e.prev,
    goTo: e.goTo,
    peek: e.peek,
    get current() { return st.current.index; },
    get count() { return optsRef.current.pages.length; },
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- render ----------
  const corner = props.corner ?? DEFAULTS.corner;
  const left = corner.includes("left"), topSide = corner.includes("top");
  const ghostOpacity = props.ghostOpacity ?? DEFAULTS.ghostOpacity;
  const hotZone = props.hotZone ?? DEFAULTS.hotZone;
  const castShadow = props.castShadow ?? `drop-shadow(${left ? 5 : -5}px ${topSide ? 6 : -6}px 12px rgba(0,0,0,.25))`;

  const page = (i: number) =>
    !loop && (i < 0 || i >= N) ? <div style={{ background: "#fff" }} /> : props.pages[wrapIdx(i)];

  return (
    <div
      ref={rootRef}
      className={props.className}
      style={{ position: "relative", overflow: "hidden", touchAction: "none", userSelect: "none", ...props.style }}
    >
      <div style={layer}><div style={pageWrap}>{page(topIdx + 1)}</div></div>
      <div ref={underShadeRef} style={{ ...layer, pointerEvents: "none", visibility: "hidden" }}>
        <div ref={underStripRef} style={strip} />
      </div>
      <div ref={topRef} style={layer}>
        <div ref={topPageRef} style={pageWrap}>{page(topIdx)}</div>
        <div ref={topStripRef} style={{ ...strip, visibility: "hidden" }} />
      </div>
      <div ref={flapWrapRef} style={{ ...layer, pointerEvents: "none", filter: castShadow, visibility: "hidden" }}>
        <div ref={flapRef} style={{ ...layer, overflow: "hidden", transformOrigin: "0 0" }}>
          {ghostOpacity > 0 && (
            <div style={{ ...layer, opacity: ghostOpacity }} aria-hidden="true">
              <div style={pageWrap}>{page(topIdx)}</div>
            </div>
          )}
          <div ref={flapStripRef} style={strip} />
        </div>
      </div>
      <div
        title="Drag or click to turn the page"
        onPointerEnter={e.onEnter}
        onPointerLeave={e.onLeave}
        onPointerDown={e.onDown}
        onPointerMove={e.onMove}
        onPointerUp={e.onUp}
        onPointerCancel={e.onUp}
        style={{
          position: "absolute", zIndex: 10, cursor: "grab", width: hotZone, height: hotZone,
          [left ? "left" : "right"]: 0, [topSide ? "top" : "bottom"]: 0,
        }}
      />
    </div>
  );
});

function stripUndefined<T extends object>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const k in obj) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

export default PageCurl;
