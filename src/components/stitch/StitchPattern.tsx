"use client";

import { useDialKit } from "dialkit";
import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import {
  blank, bounds, centre, decode, echoes, encode, flosses, motifs, N, STITCHES_PER_SKEIN, tally,
  type Grid, type Symmetry,
} from "./patterns";
import { hexOf, LOOK_DEFAULT, paintChart, paintCloth, paintStitch, paintStitches, PAPER, setLook, type Frame, type Look } from "./draw";
import s from "./stitch.module.css";

/* v2: the 29-square cloth. A piece kept under the old key was saved on
   28 squares, or on 29 in the wrong place for a few minutes while the
   cloth changed, so it is read once from there and centred. */
const KEY = "kari-stitch-17-v2";
const OLD_KEY = "kari-stitch-17";
/* how long a stitch takes to make, both legs */
const MAKE = 170;
const UNPICK = 120;
/* bare cloth round the counted area, in cells */
const EDGE = 1.25;

type Anim = { start: number; floss: number; out: boolean };
type View = "cloth" | "chart";

const symmetries: { id: Symmetry; name: string }[] = [
  { id: "off", name: "No mirror" },
  { id: "mirror", name: "Mirror left and right" },
  { id: "four", name: "Mirror four ways" },
  { id: "eight", name: "Mirror eight ways, like a snowflake" },
];

const cm = (n: number) => ((n / 14) * 2.54).toFixed(1);

/**
 * Day 17 — cross stitch patterns.
 *
 * A square of Aida and eleven skeins. Drag across the cloth and every
 * square you pass gets a cross, made the way a hand makes one: the under
 * leg, then the top leg over it, always leaning the same way. Start a
 * drag on a stitch of the thread you are holding and it unpicks instead.
 * Mirror two, four or eight ways and a snowflake makes itself.
 *
 * Turn it over to the chart and the same piece is a printed pattern:
 * a symbol a colour, a heavier line every ten, arrows on the middle, and
 * the key underneath with how many stitches and skeins of each, and how
 * big it comes out on 14-count. That chart is the thing you download.
 */
export default function StitchPattern({ embedded = false }: { embedded?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const clothRef = useRef<HTMLCanvasElement | null>(null);
  const grid = useRef<Grid>(blank());
  const anims = useRef(new Map<number, Anim>());
  const history = useRef<Grid[]>([]);
  const frame = useRef<Frame & { size: number; dpr: number }>({ cell: 10, ox: 0, oy: 0, size: 0, dpr: 1 });
  const raf = useRef(0);
  const hover = useRef<number | null>(null);
  const cursor = useRef(Math.floor(N / 2) * N + Math.floor(N / 2));
  const focused = useRef(false);
  /* with less motion asked for, a stitch is simply there */
  const still = useRef(false);

  const [floss, setFloss] = useState(0);
  const [sym, setSym] = useState<Symmetry>("off");
  const [view, setView] = useState<View>("cloth");
  const [, setVersion] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [size, setSize] = useState(0);

  const bump = useCallback(() => setVersion((v) => v + 1), []);

  /* ---------------------------------------------------------- dials */
  /* Every thread's colour, and how cloth and thread are drawn. Shown in
     development, and on a deployed build with ?dials. */
  const L = LOOK_DEFAULT;
  const col = (v: string) => ({ type: "color" as const, default: v });
  const dc = useDialKit(
    "Stitch threads",
    {
      ...Object.fromEntries(flosses.map((f) => [`${f.name} ${f.dmc}`, col(f.hex)])),
      cloth: col(L.cloth),
    },
    { id: "stitch-threads", persist: true },
  );
  const dt = useDialKit(
    "Stitch thread look",
    {
      stitch: {
        width: [L.width, 0.15, 0.55, 0.01],
        inset: [L.inset, 0, 0.25, 0.01],
        wobble: [L.wobble, 0, 0.2, 0.005],
      },
      strand: {
        apart: [L.strands, 0.2, 0.8, 0.01],
        edge: [L.edge, 0, 0.8, 0.01],
        sheen: [L.sheen, 0, 0.8, 0.01],
        pinch: [L.pinch, 0, 0.9, 0.01],
        shadow: [L.shadow, 0, 0.6, 0.01],
      },
      twist: {
        spacing: [L.twist, 0.25, 1.6, 0.01],
        slant: [L.slant, 0, 1.6, 0.01],
        groove: [L.groove, 0, 0.9, 0.01],
        grooveWidth: [L.grooveWidth, 0.03, 0.45, 0.01],
        crown: [L.crown, 0, 0.8, 0.01],
      },
      cloth: {
        blocks: [L.blocks, 0, 0.8, 0.01],
        weave: [L.weave, 0, 0.2, 0.005],
        holes: [L.holes, 0, 0.7, 0.01],
        holeSize: [L.holeSize, 0.03, 0.25, 0.005],
      },
    },
    { id: "stitch-look", persist: true },
  );
  const str = (k: string, fallback: string) => {
    const v = (dc as Record<string, unknown>)[k];
    return typeof v === "string" && v ? v : fallback;
  };
  const colours = flosses.map((f) => str(`${f.name} ${f.dmc}`, f.hex));
  const look: Look = {
    cloth: str("cloth", L.cloth),
    width: dt.stitch.width,
    inset: dt.stitch.inset,
    wobble: dt.stitch.wobble,
    strands: dt.strand.apart,
    edge: dt.strand.edge,
    sheen: dt.strand.sheen,
    pinch: dt.strand.pinch,
    shadow: dt.strand.shadow,
    twist: dt.twist.spacing,
    slant: dt.twist.slant,
    groove: dt.twist.groove,
    grooveWidth: dt.twist.grooveWidth,
    crown: dt.twist.crown,
    blocks: dt.cloth.blocks,
    weave: dt.cloth.weave,
    holes: dt.cloth.holes,
    holeSize: dt.cloth.holeSize,
  };
  const lookKey = JSON.stringify(look) + colours.join();
  const appliedKey = useRef("");
  if (appliedKey.current !== lookKey) {
    appliedKey.current = lookKey;
    setLook(look, colours);
  }

  /* ----------------------------------------------------------- draw */
  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const f = frame.current;
    const W = cv.width;
    const now = performance.now();
    const g = grid.current;
    let busy = false;

    if (view === "chart") {
      ctx.fillStyle = PAPER;
      ctx.fillRect(0, 0, W, W);
      paintChart(ctx, f, g);
      anims.current.clear();
    } else {
      if (clothRef.current) ctx.drawImage(clothRef.current, 0, 0);
      else paintCloth(ctx, W, W, f);
      for (let i = 0; i < g.length; i++) {
        const a = anims.current.get(i);
        if (!a) {
          if (g[i] >= 0) paintStitch(ctx, f, i % N, (i / N) | 0, g[i]);
          continue;
        }
        const t = still.current ? 1 : (now - a.start) / (a.out ? UNPICK : MAKE);
        if (t < 0) {
          /* queued and not started: what was there before */
          if (a.out) paintStitch(ctx, f, i % N, (i / N) | 0, a.floss);
          busy = true;
          continue;
        }
        if (t >= 1) {
          anims.current.delete(i);
          if (g[i] >= 0) paintStitch(ctx, f, i % N, (i / N) | 0, g[i]);
          continue;
        }
        busy = true;
        if (a.out) paintStitch(ctx, f, i % N, (i / N) | 0, a.floss, 1 - t, 1 - t * 0.5);
        else paintStitch(ctx, f, i % N, (i / N) | 0, a.floss, 1 - (1 - t) ** 2);
      }
    }

    /* where a mouse would put the next one, and its mirrors */
    const h = hover.current;
    if (h !== null && view === "cloth") {
      for (const [x, y] of echoes(h % N, (h / N) | 0, sym)) {
        if (g[y * N + x] !== floss) paintStitch(ctx, f, x, y, floss, 1, 0.32);
      }
    }
    if (focused.current) {
      const c = cursor.current;
      ctx.strokeStyle = view === "chart" ? "#1c1a1c" : "rgba(40,30,20,0.85)";
      ctx.lineWidth = Math.max(1.5, f.cell * 0.1);
      ctx.strokeRect(f.ox + (c % N) * f.cell, f.oy + ((c / N) | 0) * f.cell, f.cell, f.cell);
    }

    if (busy) raf.current = requestAnimationFrame(draw);
    else raf.current = 0;
  }, [view, sym, floss]);

  const kick = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    kick();
  }, [kick]);

  /* --------------------------------------------------------- sizing */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    /* the box's own size, not its size on screen: the panel opens with
       a scale, and measuring mid-scale would cut the cloth down */
    const fit = () => setSize(Math.max(160, Math.floor(Math.min(el.clientWidth, el.clientHeight))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(size * dpr);
    cv.width = W;
    cv.height = W;
    const cell = W / (N + EDGE * 2);
    frame.current = { cell, ox: cell * EDGE, oy: cell * EDGE, size, dpr };
    const off = document.createElement("canvas");
    off.width = W;
    off.height = W;
    const octx = off.getContext("2d");
    if (octx) paintCloth(octx, W, W, frame.current);
    clothRef.current = off;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    kick();
  }, [size, kick, lookKey]);

  /* ---------------------------------------------------- persistence */
  const save = useCallback(() => {
    try {
      localStorage.setItem(KEY, encode(grid.current));
    } catch {}
  }, []);

  const startFrom = useCallback(
    (g: Grid, stagger: number) => {
      const now = performance.now();
      const prev = grid.current;
      let n = 0;
      for (let i = 0; i < g.length; i++) if (prev[i] !== g[i]) n++;
      /* however much there is, it is all made inside a second and a half */
      stagger = Math.min(stagger, 1500 / Math.max(1, n));
      let k = 0;
      for (let i = 0; i < g.length; i++) {
        if (prev[i] === g[i]) continue;
        if (prev[i] >= 0) anims.current.set(i, { start: now + k * stagger * 0.4, floss: prev[i], out: true });
        if (g[i] >= 0) anims.current.set(i, { start: now + k * stagger, floss: g[i], out: false });
        k++;
      }
      grid.current = g;
      bump();
      kick();
    },
    [bump, kick],
  );

  useEffect(() => {
    let g: Grid | null = null;
    try {
      g = decode(localStorage.getItem(KEY));
      if (!g) {
        const old = decode(localStorage.getItem(OLD_KEY));
        if (old) {
          g = centre(old);
          localStorage.setItem(KEY, encode(g));
          localStorage.removeItem(OLD_KEY);
        }
      }
    } catch {}
    /* a first visit opens on the tree, half the fun is seeing it made */
    startFrom(g ?? new Int8Array(motifs[1].grid), 5);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => cancelAnimationFrame(raf.current);
  }, []);

  const remember = useCallback(() => {
    history.current.push(new Int8Array(grid.current));
    if (history.current.length > 60) history.current.shift();
    setCanUndo(true);
  }, []);

  const undo = () => {
    const g = history.current.pop();
    if (!g) return;
    setCanUndo(history.current.length > 0);
    startFrom(g, 0);
    save();
  };

  const load = (g: Grid) => {
    remember();
    startFrom(new Int8Array(g), 5);
    save();
  };

  /* -------------------------------------------------------- stitching */
  const set = useCallback(
    (cell: number, unpick: boolean) => {
      const g = grid.current;
      const now = performance.now();
      let changed = false;
      for (const [x, y] of echoes(cell % N, (cell / N) | 0, sym)) {
        const i = y * N + x;
        const next = unpick ? -1 : floss;
        if (g[i] === next) continue;
        if (unpick && g[i] !== floss) continue;
        if (g[i] >= 0) anims.current.set(i, { start: now, floss: g[i], out: true });
        if (next >= 0) anims.current.set(i, { start: now, floss: next, out: false });
        g[i] = next;
        changed = true;
      }
      if (changed) {
        bump();
        kick();
      }
      return changed;
    },
    [sym, floss, bump, kick],
  );

  const stroke = useRef<{ id: number; last: number; unpick: boolean } | null>(null);

  const cellAt = (e: React.PointerEvent) => {
    const cv = canvasRef.current!;
    const r = cv.getBoundingClientRect();
    const f = frame.current;
    /* canvas pixels per screen pixel, whatever scale it is shown at */
    const k = cv.width / (r.width || 1);
    const x = Math.floor(((e.clientX - r.left) * k - f.ox) / f.cell);
    const y = Math.floor(((e.clientY - r.top) * k - f.oy) / f.cell);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    return y * N + x;
  };

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const c = cellAt(e);
    if (c === null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const unpick = grid.current[c] === floss;
    remember();
    stroke.current = { id: e.pointerId, last: c, unpick };
    hover.current = null;
    if (set(c, unpick)) buzz();
  };

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = cellAt(e);
    const st = stroke.current;
    if (!st || st.id !== e.pointerId) {
      if (e.pointerType === "mouse" && hover.current !== c) {
        hover.current = c;
        kick();
      }
      return;
    }
    if (c === null || c === st.last) return;
    /* every square between the last and this one, so a quick drag
       leaves a line and not a dotted one */
    let x0 = st.last % N, y0 = (st.last / N) | 0;
    const x1 = c % N, y1 = (c / N) | 0;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let any = false;
    while (!(x0 === x1 && y0 === y1)) {
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
      if (set(y0 * N + x0, st.unpick)) any = true;
    }
    if (any) buzz();
    st.last = c;
  };

  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stroke.current;
    if (!st || st.id !== e.pointerId) return;
    stroke.current = null;
    /* a stroke that changed nothing is not worth an undo */
    const top = history.current[history.current.length - 1];
    if (top && top.every((v, i) => v === grid.current[i])) {
      history.current.pop();
      setCanUndo(history.current.length > 0);
    }
    save();
  };

  const onLeave = () => {
    if (hover.current !== null) {
      hover.current = null;
      kick();
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const c = cursor.current;
    let x = c % N, y = (c / N) | 0;
    if (e.key === "ArrowLeft") x = Math.max(0, x - 1);
    else if (e.key === "ArrowRight") x = Math.min(N - 1, x + 1);
    else if (e.key === "ArrowUp") y = Math.max(0, y - 1);
    else if (e.key === "ArrowDown") y = Math.min(N - 1, y + 1);
    else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      remember();
      set(c, grid.current[c] === floss);
      save();
      return;
    } else if ((e.metaKey || e.ctrlKey) && e.key === "z") {
      e.preventDefault();
      undo();
      return;
    } else return;
    e.preventDefault();
    cursor.current = y * N + x;
    kick();
  };

  /* ------------------------------------------------------- download */
  const download = () => {
    const g = grid.current;
    const b = bounds(g) ?? { x0: 0, y0: 0, x1: N - 1, y1: N - 1, w: N, h: N };
    const rows = tally(g);
    const cell = 34;
    const pad = 70;
    const keyH = 46 + rows.length * 40;
    const W = Math.max(b.w * cell + pad * 2, 640);
    const H = b.h * cell + pad * 2 + keyH + 40;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext("2d")!;
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    const ox = (W - b.w * cell) / 2 - b.x0 * cell;
    paintChart(ctx, { cell, ox, oy: pad - b.y0 * cell }, g, b, false);
    let y = pad + b.h * cell + 50;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#23211e";
    ctx.font = "600 20px system-ui, sans-serif";
    ctx.fillText(`${b.w} × ${b.h} stitches · ${cm(b.w)} × ${cm(b.h)} cm on 14-count Aida`, pad, y);
    y += 46;
    ctx.font = "17px system-ui, sans-serif";
    for (const r of rows) {
      ctx.fillStyle = "#fff";
      ctx.fillRect(pad, y - 14, 28, 28);
      ctx.fillStyle = hexOf(r.i);
      ctx.fillRect(pad, y - 14, 28, 28);
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.strokeRect(pad + 0.5, y - 13.5, 27, 27);
      ctx.fillStyle = "#23211e";
      ctx.textAlign = "center";
      ctx.fillText(r.f.sym, pad + 50, y);
      ctx.textAlign = "left";
      ctx.fillText(`DMC ${r.f.dmc}  ${r.f.name}`, pad + 76, y);
      ctx.textAlign = "right";
      ctx.fillText(`${r.n} stitches · ${Math.max(1, Math.ceil(r.n / STITCHES_PER_SKEIN))} skein`, W - pad, y);
      ctx.textAlign = "left";
      y += 40;
    }
    savePng(cv, "cross-stitch-chart.png");
  };

  /* The piece as stitched: the cloth close round it, a few squares of
     bare Aida on every side, drawn large enough to print or post. */
  const saveImage = () => {
    const g = grid.current;
    const b = bounds(g) ?? { x0: 0, y0: 0, x1: N - 1, y1: N - 1, w: N, h: N };
    const margin = 3;
    const cols = b.w + margin * 2;
    const rows = b.h + margin * 2;
    const cell = Math.max(24, Math.round(1600 / Math.max(cols, rows)));
    const cv = document.createElement("canvas");
    cv.width = cols * cell;
    cv.height = rows * cell;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const f = { cell, ox: (margin - b.x0) * cell, oy: (margin - b.y0) * cell };
    paintCloth(ctx, cv.width, cv.height, f);
    paintStitches(ctx, f, g);
    savePng(cv, "cross-stitch.png");
  };

  /* ---------------------------------------------------------- render */
  const g = grid.current;
  const rows = tally(g);
  const counts = new Map(rows.map((r) => [r.i, r.n]));
  const b = bounds(g);
  const total = rows.reduce((a, r) => a + r.n, 0);
  const fl = flosses[floss];

  return (
    <div className={`${s.root} ${embedded ? s.embedded : ""}`} data-view={view}>
      {!embedded && <BackLink className={s.back} />}
      <div className={s.layout}>
      <div className={s.stage} ref={stageRef}>
        <canvas
          ref={canvasRef}
          className={s.cloth}
          style={{ width: size, height: size, background: view === "chart" ? PAPER : look.cloth }}
          tabIndex={0}
          role="img"
          aria-label={`A ${N} by ${N} square of Aida, ${total} cross stitches in ${rows.length} colours. Arrow keys move, space stitches or unpicks with ${fl.name}.`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
          onKeyDown={onKey}
          onFocus={() => { focused.current = true; kick(); }}
          onBlur={() => { focused.current = false; kick(); }}
        />
      </div>

      <div className={s.controls}>
        <div className={s.line} aria-live="polite">
          {view === "cloth" ? (
            <>
              <strong>DMC {fl.dmc}</strong> {fl.name}
            </>
          ) : b ? (
            <>
              <strong>{b.w} × {b.h}</strong> stitches · {cm(b.w)} × {cm(b.h)} cm on 14-count
            </>
          ) : (
            <>Bare cloth</>
          )}
        </div>

        <fieldset className={s.row}>
          <legend className={s.sr}>Thread</legend>
          <div className={s.flosses}>
            {flosses.map((f, i) => (
              <label key={f.dmc} className={s.flossChip} title={`DMC ${f.dmc} ${f.name}`}>
                <input type="radio" name="floss" className={s.radio} checked={floss === i} onChange={() => setFloss(i)} />
                <span className={s.skein} style={{ ["--c" as string]: colours[i] }} aria-hidden="true">
                  {view === "chart" && <span className={s.sym} style={{ color: lum(colours[i]) > 0.62 ? "#3a352c" : "#fff" }}>{f.sym}</span>}
                </span>
                {view === "chart" && <span className={s.count} aria-hidden="true">{counts.get(i) ?? ""}</span>}
                <span className={s.sr}>DMC {f.dmc} {f.name}{counts.get(i) ? `, ${counts.get(i)} stitches` : ""}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={s.tools}>
          <fieldset className={s.seg}>
            <legend className={s.sr}>Mirror</legend>
            {symmetries.map((m) => (
              <label key={m.id} className={s.segItem} title={m.name}>
                <input type="radio" name="sym" className={s.radio} checked={sym === m.id} onChange={() => setSym(m.id)} />
                <span className={s.segBody}>
                  <SymIcon id={m.id} />
                  <span className={s.sr}>{m.name}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className={s.seg}>
            <legend className={s.sr}>View</legend>
            {(["cloth", "chart"] as const).map((v) => (
              <label key={v} className={s.segItem}>
                <input type="radio" name="view" className={s.radio} checked={view === v} onChange={() => setView(v)} />
                <span className={`${s.segBody} ${s.segText}`}>{v === "cloth" ? "Cloth" : "Chart"}</span>
              </label>
            ))}
          </fieldset>

          <button type="button" className={s.btn} onClick={() => load(centre(grid.current))} disabled={!b} title="Centre the piece">
            <svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="6.5" y="6.5" width="7" height="7" rx="0.5" /><path d="M10 1.5v3M10 15.5v3M1.5 10h3M15.5 10h3" /></svg>
            <span className={s.sr}>Centre the piece</span>
          </button>
          <button type="button" className={s.btn} onClick={undo} disabled={!canUndo} title="Undo">
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7.5 5 3.5 9l4 4M4 9h7.5a5 5 0 0 1 0 10H9" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -2)" /></svg>
            <span className={s.sr}>Undo</span>
          </button>
          <button
            type="button"
            className={s.btn}
            onClick={view === "chart" ? download : saveImage}
            disabled={!b}
            title={view === "chart" ? "Download the chart" : "Save the image"}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10m-4-4 4 4 4-4M4 16.5h12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span className={s.sr}>{view === "chart" ? "Download the chart" : "Save the image"}</span>
          </button>
        </div>

        <fieldset className={s.row}>
          <legend className={s.sr}>Start from</legend>
          <div className={s.motifs}>
            {motifs.map((m) => (
              <button key={m.id} type="button" className={s.motif} onClick={() => load(m.grid)} title={m.name}>
                <MotifIcon grid={m.grid} />
                <span className={s.motifName}>{m.name}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      </div>
    </div>
  );
}

function savePng(cv: HTMLCanvasElement, name: string) {
  cv.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, "image/png");
}

function lum(h: string) {
  const n = parseInt(h.slice(1), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

function buzz() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(3);
    } catch {}
  }
}

function SymIcon({ id }: { id: Symmetry }) {
  const x = (cx: number, cy: number, k: number) => (
    <path key={k} d={`M${cx - 2.2} ${cy - 2.2}l4.4 4.4m0-4.4-4.4 4.4`} />
  );
  return (
    <svg viewBox="0 0 20 20" className={s.symIcon} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      {id === "off" && x(10, 10, 0)}
      {id === "mirror" && (
        <>
          {x(5, 10, 0)}
          {x(15, 10, 1)}
          <path d="M10 3v14" strokeDasharray="1.5 2" strokeWidth="1.1" />
        </>
      )}
      {id === "four" && [x(5, 5, 0), x(15, 5, 1), x(5, 15, 2), x(15, 15, 3)]}
      {id === "eight" && <path d="M10 2.5v15M2.5 10h15M4.7 4.7l10.6 10.6M15.3 4.7 4.7 15.3M10 2.5 8.4 4.3M10 2.5l1.6 1.8M10 17.5l-1.6-1.8M10 17.5l1.6-1.8M2.5 10l1.8-1.6M2.5 10l1.8 1.6M17.5 10l-1.8-1.6M17.5 10l-1.8 1.6" strokeWidth="1.2" />}
    </svg>
  );
}

function MotifIcon({ grid }: { grid: Grid }) {
  const b = bounds(grid);
  if (!b) {
    return (
      <svg viewBox="0 0 10 10" className={s.motifIcon} aria-hidden="true">
        <rect x="1" y="1" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1 1" />
      </svg>
    );
  }
  const side = Math.max(b.w, b.h);
  const ox = b.x0 - (side - b.w) / 2;
  const oy = b.y0 - (side - b.h) / 2;
  const cells: React.ReactNode[] = [];
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      const v = grid[y * N + x];
      if (v >= 0) cells.push(<rect key={y * N + x} x={x - ox} y={y - oy} width="1.02" height="1.02" fill={hexOf(v)} />);
    }
  return (
    <svg viewBox={`0 0 ${side} ${side}`} className={s.motifIcon} aria-hidden="true" shapeRendering="crispEdges">
      {cells}
    </svg>
  );
}
