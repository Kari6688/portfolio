"use client";

import { useLayoutEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * Text that moves out of your way.
 *
 * A floating toolbar over a paragraph. Drag it and, in Reflow, the
 * paragraph is laid out again round it on every move, words sliding to
 * their new places, so nothing is ever under it. In Jump, the text
 * stays put and the toolbar refuses to cover it: it jumps to above the
 * paragraph or below it, whichever is nearer the hand, which is what
 * most toolbars do. Try both and see which one you would rather use.
 *
 * The line breaking is done here rather than by the browser, because
 * the browser can wrap text round a float but not round a box with
 * text on both sides of it.
 */

const TEXT =
  "A toolbar that floats over text has to go somewhere, and wherever it goes it covers something. The usual answer is to move the toolbar: up above the selection, or down below it when there is no room. The other answer is to move the text. Let the paragraph part round the toolbar like water round a stone, so what you were reading is still there, just a little to one side. Drag the toolbar over these lines and see whether that feels calmer or busier than the jump.";

const MARGIN = 10;

type Fmt = "bold" | "italic" | "underline" | "strike";

const BUTTONS: { id: Fmt; label: string; name: string }[] = [
  { id: "bold", label: "B", name: "Bold" },
  { id: "italic", label: "I", name: "Italic" },
  { id: "underline", label: "U", name: "Underline" },
  { id: "strike", label: "S", name: "Strikethrough" },
];

type Place = { x: number; y: number };

export default function ToolbarFlow() {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const widths = useRef<number[]>([]);
  const space = useRef(5);
  const lh = useRef(24);
  const [W, setW] = useState(0);
  const [bar, setBar] = useState<Place>({ x: 60, y: 50 });
  const [mode, setMode] = useState<"reflow" | "jump">("reflow");
  const [drag, setDrag] = useState(false);
  const [smooth, setSmooth] = useState(false);
  /* The buttons work: they set the paragraph, which reflows to suit. */
  const [fmt, setFmt] = useState<Set<Fmt>>(new Set());
  const barRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 150, h: 38 });
  const BAR_W = size.w;
  const BAR_H = size.h;
  const grab = useRef<{ dx: number; dy: number; s: number } | null>(null);

  const words = TEXT.split(" ");

  useLayoutEffect(() => {
    const box = boxRef.current;
    const m = measureRef.current;
    if (!box || !m) return;
    const measure = () => {
      const spans = m.querySelectorAll<HTMLSpanElement>("span");
      widths.current = [...spans].slice(0, words.length).map((s) => s.offsetWidth);
      space.current = spans[words.length]?.offsetWidth || 5;
      lh.current = parseFloat(getComputedStyle(box).lineHeight) || 24;
      setW(box.offsetWidth);
      const b = barRef.current;
      if (b) setSize({ w: b.offsetWidth, h: b.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    document.fonts?.ready.then(measure);
    /* Animate only once the first layout is down. */
    const t = setTimeout(() => setSmooth(true), 100);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fmt]);

  /* ---- the line breaker ---- */
  const L = lh.current;
  const layout = (avoid: Place | null) => {
    const out: Place[] = [];
    let y = 0;
    let i = 0;
    let guard = 0;
    while (i < words.length && guard++ < 400) {
      /* The free stretches of this line. */
      let segs: [number, number][] = [[0, W]];
      if (avoid) {
        const top = avoid.y - MARGIN;
        const bot = avoid.y + BAR_H + MARGIN;
        if (y < bot && y + L > top) {
          const a = avoid.x - MARGIN;
          const b = avoid.x + BAR_W + MARGIN;
          segs = [
            [0, Math.max(0, a)],
            [Math.min(W, b), W],
          ].filter(([s, e]) => e - s > 0) as [number, number][];
        }
      }
      for (const [s, e] of segs) {
        let x = s;
        let placed = 0;
        while (i < words.length) {
          const w = widths.current[i] ?? 40;
          if (x + w > e && !(placed === 0 && s === 0 && e === W)) break;
          out[i] = { x, y };
          x += w + space.current;
          i++;
          placed++;
        }
      }
      y += L;
    }
    return { out, height: y };
  };

  const reflow = mode === "reflow";
  const flow = layout(reflow && W ? bar : null);
  const H = Math.max(flow.height, reflow ? bar.y + BAR_H : 0);

  /* Jump: never over the text; above or below, whichever is nearer. */
  let shown = bar;
  if (!reflow && W) {
    const textH = flow.height;
    const mid = bar.y + BAR_H / 2;
    if (bar.y + BAR_H > -MARGIN && bar.y < textH + MARGIN) {
      shown = {
        x: bar.x,
        y: mid < textH / 2 ? -BAR_H - MARGIN : textH + MARGIN,
      };
    }
  }

  /* A press on a button is a press until it travels; then it is a
     drag, and the button lets it go without toggling. On a phone the
     buttons are most of the bar, so a drag has to be able to start on one. */
  const pending = useRef<{ x: number; y: number; id: number } | null>(null);
  const swallow = useRef(false);
  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    swallow.current = false;
    if ((e.target as HTMLElement).closest("button")) {
      pending.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      return;
    }
    begin(e);
  };
  const begin = (e: React.PointerEvent<HTMLDivElement>) => {
    pending.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = boxRef.current!;
    const r = box.getBoundingClientRect();
    const s = r.width / (box.offsetWidth || r.width) || 1;
    grab.current = {
      dx: (e.clientX - r.left) / s - shown.x,
      dy: (e.clientY - r.top) / s - shown.y,
      s,
    };
    setBar(shown);
    setDrag(true);
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pending.current;
    if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) {
      swallow.current = true;
      begin(e);
    }
    const g = grab.current;
    if (!g) return;
    const box = boxRef.current!;
    const r = box.getBoundingClientRect();
    const x = (e.clientX - r.left) / g.s - g.dx;
    const y = (e.clientY - r.top) / g.s - g.dy;
    setBar({
      x: Math.max(-8, Math.min(W - BAR_W + 8, x)),
      y: Math.max(-BAR_H * 2, Math.min(flow.height + BAR_H, y)),
    });
  };
  const up = () => {
    pending.current = null;
    grab.current = null;
    setDrag(false);
  };
  const key = (e: React.KeyboardEvent) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!k) return;
    e.preventDefault();
    const n = e.shiftKey ? 40 : 12;
    setBar((b) => ({
      x: Math.max(-8, Math.min(W - BAR_W + 8, b.x + k[0] * n)),
      y: Math.max(-BAR_H * 2, Math.min(flow.height + BAR_H, b.y + k[1] * n)),
    }));
  };

  return (
    <div className={styles.sheet}>
      <div
        ref={boxRef}
        className={styles.flowBox}
        data-smooth={(smooth && reflow) || undefined}
        data-bold={fmt.has("bold") || undefined}
        data-italic={fmt.has("italic") || undefined}
        data-underline={fmt.has("underline") || undefined}
        data-strike={fmt.has("strike") || undefined}
        style={{ height: H }}
        aria-label={TEXT}
        role="group"
      >
        <div ref={measureRef} className={styles.measure} aria-hidden="true">
          {words.map((w, i) => (
            <span key={i}>{w}</span>
          ))}
          <span> </span>
        </div>
        {W > 0 &&
          words.map((w, i) => (
            <span
              key={i}
              className={styles.flowWord}
              aria-hidden="true"
              style={{ transform: `translate(${flow.out[i]?.x ?? 0}px, ${flow.out[i]?.y ?? 0}px)` }}
            >
              {w}
            </span>
          ))}
        <div
          ref={barRef}
          className={styles.bar}
          data-drag={drag || undefined}
          data-follow={shown === bar || undefined}
          style={{ transform: `translate(${shown.x}px, ${shown.y}px)` }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onKeyDown={key}
          tabIndex={0}
          role="toolbar"
          aria-label="Formatting. Drag the toolbar, or use the arrow keys on it, to move it over the text."
        >
          <span className={styles.barGrip} aria-hidden="true" />
          {BUTTONS.map((btn) => (
            <button
              key={btn.id}
              type="button"
              className={styles.barBtn}
              data-fmt={btn.id}
              aria-pressed={fmt.has(btn.id)}
              aria-label={btn.name}
              onClick={() => {
                if (swallow.current) {
                  swallow.current = false;
                  return;
                }
                setFmt((f) => {
                  const next = new Set(f);
                  if (next.has(btn.id)) next.delete(btn.id);
                  else next.add(btn.id);
                  return next;
                });
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.toolbar} role="radiogroup" aria-label="When the toolbar is over text">
        <button
          type="button"
          role="radio"
          className={styles.toggle}
          aria-checked={reflow}
          onClick={() => setMode("reflow")}
        >
          Text reflows
        </button>
        <button
          type="button"
          role="radio"
          className={styles.toggle}
          aria-checked={!reflow}
          onClick={() => setMode("jump")}
        >
          Toolbar jumps
        </button>
      </div>
    </div>
  );
}
