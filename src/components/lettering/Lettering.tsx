"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import BackLink from "@/components/shell/BackLink";
import { base, lay, normalise, ROWS, type Font, type Laid } from "./font";
import { cloth, cross, needle, pixel, screen, threads, tip, type Stitch, type ThreadId } from "./draw";
import styles from "./lettering.module.css";

/**
 * Type, set in squares, that you can have two ways: lit on a screen or
 * sewn into cloth.
 *
 * It is the same letter either way, seven squares tall, and that is the
 * point: a pixel face and a cross-stitch alphabet are one idea in two
 * materials. Switch between them and each square goes over one at a
 * time, in the order a hand would sew it. Type and the new letter is
 * sewn in, cross by cross, with a needle at the end of the thread.
 *
 * And the letters are yours. Tap a square of one and you redraw it, and
 * every other one of that letter on the cloth changes with it, because
 * what you are editing is the face, not the text. Tap the same square
 * again and it becomes a half stitch, one leg only, which is how a
 * sampler softens a diagonal; again, the other way; again, gone. It
 * keeps what you drew for next time.
 */

type Mode = "pixel" | "stitch";

/* What a tap on a square makes it next: a cross, a half stitch one way,
   the other way, then cloth again. */
const NEXT: Record<string, string> = { ".": "#", "#": "/", "/": "\\", "\\": "." };

type Cell = {
  gi: number; // which character of the text
  gx: number;
  gy: number;
  kind: Stitch;
  s: number; // 0..2, how much of the cross is sewn (0..1 for a half)
  p: number; // 0..1, how far on the pixel is
  wait: number; // not before this time
  alive: boolean;
};

type Pos = { x: number; y: number; tx: number; ty: number };

const MAX = 40;
const STORE = "lettering:v1";
const FIRST = "Merry & bright";

/* How fast things go, per second. */
const SEW = 1 / 0.085; // a leg
const UNPICK = 1 / 0.05;
const LIGHT = 1 / 0.11;
const DIM = 1 / 0.07;

type Saved = { text?: string; mode?: Mode; thread?: ThreadId; font?: Font };

function load(): Saved {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "{}") as Saved;
  } catch {
    return {};
  }
}

export default function Lettering({ embedded = false }: { embedded?: boolean }) {
  const [text, setText] = useState(FIRST);
  const [mode, setMode] = useState<Mode>("stitch");
  const [thread, setThread] = useState<ThreadId>("red");
  const [edits, setEdits] = useState<Font>({});
  const [focus, setFocus] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const wrap = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const run = useRef({
    cells: new Map<string, Cell>(),
    pos: new Map<number, Pos>(),
    laid: { glyphs: [], cols: 0, rows: 0, broke: false } as Laid,
    cell: 12,
    ox: 0,
    oy: 0,
    w: 0,
    h: 0,
    dpr: 1,
    blend: 1, // 0 screen, 1 cloth
    hover: null as string | null,
    raf: 0,
    last: 0,
    still: false,
    bg: null as HTMLCanvasElement | null,
    bgFor: "",
  });
  const live = useRef({ text, mode, thread, font: base as Font });

  const font: Font = { ...base, ...edits };
  live.current = { text, mode, thread, font };

  /* What was left last time. */
  useEffect(() => {
    const s = load();
    if (typeof s.text === "string") setText(s.text.slice(0, MAX));
    if (s.mode === "pixel" || s.mode === "stitch") setMode(s.mode);
    if (s.thread && threads.some((t) => t.id === s.thread)) setThread(s.thread);
    if (s.font && typeof s.font === "object") setEdits(s.font);
    run.current.still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ text, mode, thread, font: edits }));
    } catch {}
  }, [ready, text, mode, thread, edits]);

  /* ---- the loop ------------------------------------------------------ */

  const frame = useCallback((now: number) => {
    const r = run.current;
    const c = canvas.current;
    r.raf = 0;
    if (!c || !r.w || !r.h) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dt = Math.min(0.05, r.last ? (now - r.last) / 1000 : 0.016);
    r.last = now;
    const { mode, thread: tid } = live.current;
    const hex = threads.find((t) => t.id === tid)!.hex;
    const fast = r.still ? 1e6 : 1;
    let moving = false;

    /* The ground crossfades between screen and cloth. */
    const want = mode === "stitch" ? 1 : 0;
    if (r.blend !== want) {
      const step = dt * 3 * fast;
      r.blend = r.blend < want ? Math.min(want, r.blend + step) : Math.max(want, r.blend - step);
      moving = true;
    }

    /* Letters slide to where the layout has them. */
    const k = r.still ? 1 : 1 - Math.exp(-dt * 16);
    for (const p of r.pos.values()) {
      if (Math.abs(p.tx - p.x) > 0.01 || Math.abs(p.ty - p.y) > 0.01) {
        p.x += (p.tx - p.x) * k;
        p.y += (p.ty - p.y) * k;
        moving = true;
      } else {
        p.x = p.tx;
        p.y = p.ty;
      }
    }

    /* Each square works toward what it should be, once its turn comes:
       a cross is unpicked before its pixel lights, and the other way. */
    for (const [key, q] of r.cells) {
      if (now < q.wait) {
        moving = true;
        continue;
      }
      const s0 = q.s;
      const p0 = q.p;
      if (!q.alive) {
        q.s = Math.max(0, q.s - dt * UNPICK * 2 * fast);
        q.p = Math.max(0, q.p - dt * DIM * fast);
        if (q.s === 0 && q.p === 0) r.cells.delete(key);
      } else if (mode === "stitch") {
        if (q.p > 0) q.p = Math.max(0, q.p - dt * DIM * fast);
        else q.s = Math.min(q.kind === "#" ? 2 : 1, q.s + dt * SEW * fast);
      } else {
        if (q.s > 0) q.s = Math.max(0, q.s - dt * UNPICK * fast);
        else q.p = Math.min(1, q.p + dt * LIGHT * fast);
      }
      if (q.s !== s0 || q.p !== p0) moving = true;
    }

    /* ---- draw ---- */
    const { w, h, cell, ox, oy, dpr } = r;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bgKey = `${w}x${h}@${cell},${ox},${oy},${dpr}`;
    if (r.bgFor !== bgKey) {
      r.bg = r.bg ?? document.createElement("canvas");
      r.bg.width = Math.round(w * dpr);
      r.bg.height = Math.round(h * dpr);
      const b = r.bg.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      cloth(b, w, h, cell, ox, oy);
      r.bgFor = bgKey;
    }
    screen(ctx, w, h, cell, ox, oy);
    if (r.blend > 0) {
      ctx.globalAlpha = r.blend;
      ctx.drawImage(r.bg!, 0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    /* Which letter the pointer is on, and every other one like it. */
    const glyphs = r.laid.glyphs;
    if (r.hover) {
      for (const g of glyphs) {
        if (g.ch !== r.hover) continue;
        const p = r.pos.get(g.index);
        if (!p) continue;
        const x = ox + p.x * cell;
        const y = oy + p.y * cell;
        ctx.strokeStyle = r.blend > 0.5 ? "rgba(112,92,60,0.45)" : "rgba(20,18,26,0.28)";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(x - cell * 0.5 + 0.5, y - cell * 0.5 + 0.5, (g.w + 1) * cell, (ROWS + 1) * cell);
        ctx.setLineDash([]);
      }
    }

    let sewing: { x: number; y: number; dx: number; dy: number; wait: number } | null = null;
    for (const [key, q] of r.cells) {
      const p = r.pos.get(q.gi);
      if (!p) continue;
      const x = ox + (p.x + q.gx) * cell;
      const y = oy + (p.y + q.gy) * cell;
      if (q.p > 0) pixel(ctx, x, y, cell, q.p, hex, q.kind);
      if (q.s > 0) {
        cross(ctx, x, y, cell, q.s, hex, key, q.kind);
        const full = q.kind === "#" ? 2 : 1;
        if (q.alive && q.s < full && mode === "stitch" && now >= q.wait && (!sewing || q.wait >= sewing.wait)) {
          const t = tip(x, y, cell, q.s, key, q.kind);
          sewing = { ...t, wait: q.wait };
        }
      }
    }
    if (sewing && !r.still) needle(ctx, sewing.x, sewing.y, sewing.dx, sewing.dy, cell, hex);

    if (moving) r.raf = requestAnimationFrame(frame);
    else r.last = 0;
  }, []);

  const kick = useCallback(() => {
    const r = run.current;
    if (!r.raf) r.raf = requestAnimationFrame(frame);
  }, [frame]);

  /* ---- layout -------------------------------------------------------- */

  /**
   * Set the text as big as it will go and still fit, then work out
   * which squares should be filled and reconcile the cloth with that:
   * new squares are queued to be sewn, gone ones unpicked.
   */
  const sync = useCallback(
    (how: "type" | "all" | "edit") => {
      const r = run.current;
      const el = wrap.current;
      const c = canvas.current;
      if (!el || !c) return;
      const { text, font } = live.current;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (r.w !== w || r.h !== h || r.dpr !== dpr) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
        r.w = w;
        r.h = h;
        r.dpr = dpr;
      }

      /* The cloth runs under the line at the top and the controls at the
         bottom; the letters are set in the room between them. */
      const top = hintRef.current ? hintRef.current.offsetTop + hintRef.current.offsetHeight : 0;
      const bottom = barRef.current ? h - barRef.current.offsetTop : 0;
      const room = Math.max(40, h - top - bottom);

      /* The biggest square that fits it all, with a margin of cloth. */
      const t = normalise(text);
      const most = Math.min(34, Math.floor(Math.min(w, room * 1.4) / 11));
      /* Biggest first, and a word is only broken across lines when it
         would not fit whole at any size. */
      let cell = 4;
      let laid: Laid = lay(t, font, Math.floor(w / 4) - 4);
      search: for (const whole of [true, false])
        for (let s = most; s >= 4; s--) {
          const cols = Math.floor(w / s) - 4;
          const rows = Math.floor(room / s) - 3;
          const l = lay(t, font, cols);
          if (l.rows <= rows && l.cols <= cols && (!whole || !l.broke)) {
            cell = s;
            laid = l;
            break search;
          }
        }
      const resized = cell !== r.cell;
      r.cell = cell;
      /* The grid is the whole cloth's, centred on it, and the block sits
         on it in whole squares, so every cross lands on its holes. */
      const totalCols = Math.floor(w / cell);
      const gx0 = (w - totalCols * cell) / 2;
      const gy0 = (h - Math.floor(h / cell) * cell) / 2;
      const bx = Math.floor((totalCols - laid.cols) / 2);
      const by = Math.max(
        Math.ceil((top - gy0) / cell + 0.5),
        Math.round((top + (room - laid.rows * cell) / 2 - gy0) / cell),
      );
      r.ox = gx0 + bx * cell;
      r.oy = gy0 + by * cell;
      r.laid = laid;

      /* Where each letter goes; a letter already down slides there. */
      const seen = new Set<number>();
      for (const g of laid.glyphs) {
        seen.add(g.index);
        const p = r.pos.get(g.index);
        if (!p || resized || how === "all") r.pos.set(g.index, { x: g.x, y: g.y, tx: g.x, ty: g.y });
        else {
          p.tx = g.x;
          p.ty = g.y;
        }
      }

      /* Which squares should be filled, in the order they would be sewn:
         letter by letter, each row of a letter left to right. */
      const now = performance.now();
      const want = new Map<string, { gi: number; gx: number; gy: number; n: number; ch: string; kind: Stitch }>();
      let n = 0;
      for (const g of laid.glyphs) {
        const rows = font[g.ch];
        rows.forEach((row, gy) =>
          [...row].forEach((v, gx) => {
            if (v === "#" || v === "/" || v === "\\")
              want.set(`${g.index}:${g.ch}:${gx}:${gy}:${v}`, { gi: g.index, gx, gy, n: n++, ch: g.ch, kind: v });
          }),
        );
      }
      const step = Math.min(16, 1100 / Math.max(1, want.size));
      let fresh = 0;
      for (const [key, v] of want) {
        const q = r.cells.get(key);
        if (q) {
          q.alive = true;
          if (how === "all") q.wait = now + v.n * step;
        } else {
          r.cells.set(key, {
            gi: v.gi,
            gx: v.gx,
            gy: v.gy,
            kind: v.kind,
            s: 0,
            p: 0,
            wait: now + (how === "edit" ? 0 : how === "all" ? v.n * step : fresh++ * 9),
            alive: true,
          });
        }
      }
      for (const [key, q] of r.cells) {
        if (!want.has(key)) {
          q.alive = false;
          q.wait = now;
        }
      }
      for (const i of r.pos.keys()) if (!seen.has(i)) r.pos.delete(i);
      kick();
    },
    [kick],
  );

  /* First sight: sew it all in, in order. */
  useEffect(() => {
    if (!ready) return;
    sync("all");
    const ro = new ResizeObserver(() => sync("type"));
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const firstText = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (firstText.current) {
      firstText.current = false;
      return;
    }
    sync("type");
  }, [text, ready, sync]);

  const firstMode = useRef(true);
  useEffect(() => {
    if (!ready) return;
    if (firstMode.current) {
      firstMode.current = false;
      return;
    }
    sync("all");
  }, [mode, ready, sync]);

  useEffect(() => {
    kick();
  }, [thread, kick]);

  useEffect(() => {
    const r = run.current;
    return () => {
      cancelAnimationFrame(r.raf);
      r.raf = 0;
    };
  }, []);

  /* ---- drawing the letters yourself ---------------------------------- */

  const at = (e: RPointerEvent) => {
    const r = run.current;
    const rect = canvas.current!.getBoundingClientRect();
    const sx = (e.clientX - rect.left - r.ox) / r.cell;
    const sy = (e.clientY - rect.top - r.oy) / r.cell;
    for (const g of r.laid.glyphs) {
      if (sx >= g.x - 0.5 && sx < g.x + g.w + 0.5 && sy >= g.y - 0.5 && sy < g.y + ROWS + 0.5) {
        const gx = Math.floor(sx - g.x);
        const gy = Math.floor(sy - g.y);
        const inside = gx >= 0 && gx < g.w && gy >= 0 && gy < ROWS;
        return { ch: g.ch, gx, gy, inside };
      }
    }
    return null;
  };

  const paint = useRef<{ value: string; last: string } | null>(null);

  const setSquare = (ch: string, gx: number, gy: number, value: string) => {
    const f = live.current.font;
    const rows = f[ch];
    if (rows[gy][gx] === value) return;
    const next = rows.map((row, y) =>
      y === gy ? row.slice(0, gx) + value + row.slice(gx + 1) : row,
    );
    live.current.font = { ...f, [ch]: next };
    setEdits((e) => {
      const out = { ...e, [ch]: next };
      if (next.join() === base[ch].join()) delete out[ch];
      return out;
    });
    sync("edit");
    navigator.vibrate?.(4);
  };

  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    const hit = at(e);
    if (!hit) return;
    run.current.hover = hit.ch;
    setFocus(hit.ch);
    kick();
    if (!hit.inside) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const value = NEXT[live.current.font[hit.ch][hit.gy][hit.gx]] ?? "#";
    paint.current = { value, last: `${hit.ch}${hit.gx},${hit.gy}` };
    setSquare(hit.ch, hit.gx, hit.gy, value);
  };

  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const hit = at(e);
    const r = run.current;
    const ch = hit?.ch ?? null;
    if (ch !== r.hover && (e.pointerType === "mouse" || paint.current)) {
      r.hover = ch;
      if (ch) setFocus(ch);
      kick();
    }
    const pt = paint.current;
    if (!pt || !hit?.inside) return;
    const id = `${hit.ch}${hit.gx},${hit.gy}`;
    if (id === pt.last) return;
    pt.last = id;
    setSquare(hit.ch, hit.gx, hit.gy, pt.value);
  };

  const onUp = () => {
    paint.current = null;
  };

  const onLeave = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType !== "mouse" || paint.current) return;
    run.current.hover = null;
    kick();
  };

  const reset = () => {
    live.current.font = base;
    setEdits({});
    sync("edit");
  };

  const edited = Object.keys(edits).length > 0;
  const shown = normalise(text);

  return (
    <div className={styles.stage} data-embedded={embedded || undefined} data-mode={mode}>
      {!embedded && <BackLink className={styles.back} />}
      <p ref={hintRef} className={styles.hint} aria-live="polite">
        {focus ? (
          <>
            Tap a square to redraw it, again for a half stitch. Every <b>{focus === " " ? "space" : focus}</b> changes with it.
          </>
        ) : (
          <>Tap a square of any letter to redraw it.</>
        )}
      </p>
      <div ref={wrap} className={styles.canvasWrap}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          role="img"
          aria-label={`${shown || "Nothing"}, ${mode === "stitch" ? "cross-stitched" : "in pixels"}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onPointerLeave={onLeave}
        />
        {!shown.trim() && <p className={styles.empty}>Type something below</p>}
      </div>

      <div ref={barRef} className={styles.bar}>
        <input
          className={styles.field}
          value={text}
          maxLength={MAX}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          placeholder="Type something"
          aria-label="Text to set"
          spellCheck={false}
          autoComplete="off"
          enterKeyHint="done"
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
        />
        <div className={styles.row}>
          <div className={styles.seg} role="radiogroup" aria-label="Material" data-on={mode}>
            <span className={styles.thumb} aria-hidden="true" />
            {(["pixel", "stitch"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                className={styles.segItem}
                onClick={() => setMode(m)}
              >
                {m === "pixel" ? "Pixel" : "Stitch"}
              </button>
            ))}
          </div>
          <div className={styles.swatches} role="radiogroup" aria-label={mode === "stitch" ? "Thread" : "Colour"}>
            {threads.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={thread === t.id}
                aria-label={t.name}
                className={styles.swatch}
                style={{ ["--c" as string]: t.hex }}
                onClick={() => setThread(t.id)}
              />
            ))}
          </div>
          {edited && (
            <button type="button" className={styles.reset} onClick={reset}>
              Reset letters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
