"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./lab.module.css";

/**
 * The cursor as a carving tool.
 *
 * A block with a big K on it, cut in relief and back to front the way
 * a printing block has to be. Drag across it and the cursor is a gouge:
 * it cuts the ink away and leaves a pale groove in the block. Lift, and
 * the cut you just made lights up for a moment so you can see the mark
 * you left. Then press the block onto the sheet beside it, and the
 * letter comes out the right way round, with whatever you carved out
 * of it printing as paper.
 */

const R = 640;
const INK = "#1b1a18";
const BLOCK = "#c2b59c";
const GROOVE = "#e3d8c2";
const WALL = "rgba(90, 74, 50, 0.45)";
const GOUGE = 15;

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

/* A deterministic scatter, so a block looks the same each visit. */
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

export default function CarveLetter() {
  const blockRef = useRef<HTMLCanvasElement>(null);
  const paperRef = useRef<HTMLCanvasElement>(null);
  const layers = useRef<{ base: HTMLCanvasElement; cut: HTMLCanvasElement; ink: HTMLCanvasElement } | null>(null);
  const stroke = useRef<{ x: number; y: number }[]>([]);
  const last = useRef<{ pts: { x: number; y: number }[]; at: number } | null>(null);
  const raf = useRef(0);
  const [press, setPress] = useState(false);
  const [printed, setPrinted] = useState(false);
  const [cuts, setCuts] = useState(0);

  const draw = () => {
    const c = blockRef.current;
    const L = layers.current;
    if (!c || !L) return;
    const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.scale(c.width / R, c.height / R);
    g.drawImage(L.base, 0, 0);
    g.drawImage(L.cut, 0, 0);
    g.drawImage(L.ink, 0, 0);
    /* The mark just made, lit for a moment after lifting. */
    const m = last.current;
    if (m) {
      const a = 1 - (performance.now() - m.at) / 900;
      if (a > 0 && m.pts.length) {
        g.strokeStyle = `rgba(47, 84, 214, ${(a * 0.85).toFixed(3)})`;
        g.lineWidth = GOUGE + 6;
        g.lineCap = g.lineJoin = "round";
        g.beginPath();
        m.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
        if (m.pts.length === 1) g.lineTo(m.pts[0].x + 0.1, m.pts[0].y);
        g.globalCompositeOperation = "source-atop";
        g.stroke();
        g.globalCompositeOperation = "source-over";
        raf.current = requestAnimationFrame(draw);
      } else last.current = null;
    }
    g.restore();
  };

  const fresh = () => {
    const base = canvas(R, R);
    const cut = canvas(R, R);
    const ink = canvas(R, R);
    /* The block: lino, with a fine grain to it. */
    const b = base.getContext("2d")!;
    b.fillStyle = BLOCK;
    b.fillRect(0, 0, R, R);
    const r = rng(7);
    for (let i = 0; i < 2600; i++) {
      b.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(60,45,25,0.07)";
      b.fillRect(r() * R, r() * R, 1 + r() * 3, 1);
    }
    /* The letter, back to front, inked. */
    const k = ink.getContext("2d")!;
    k.save();
    k.translate(R, 0);
    k.scale(-1, 1);
    k.fillStyle = INK;
    k.font = `400 ${R * 0.84}px "PP Editorial Old", "Times New Roman", serif`;
    k.textAlign = "center";
    k.textBaseline = "alphabetic";
    k.fillText("K", R / 2, R * 0.8);
    k.restore();
    layers.current = { base, cut, ink };
    setCuts(0);
    setPrinted(false);
    const p = paperRef.current;
    p?.getContext("2d")?.clearRect(0, 0, p.width, p.height);
    draw();
  };

  useEffect(() => {
    const fit = () => {
      for (const c of [blockRef.current, paperRef.current]) {
        if (!c) continue;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(c.offsetWidth * dpr);
        if (w && c.width !== w) {
          c.width = w;
          c.height = w;
        }
      }
      draw();
    };
    const font = document.fonts?.load(`400 100px "PP Editorial Old"`) ?? Promise.resolve();
    font.then(() => {
      fresh();
      fit();
    });
    const ro = new ResizeObserver(fit);
    if (blockRef.current) ro.observe(blockRef.current);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const at = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * R, y: ((e.clientY - r.top) / r.height) * R };
  };

  const cut = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const L = layers.current;
    if (!L) return;
    const c = L.cut.getContext("2d")!;
    c.lineCap = c.lineJoin = "round";
    /* The groove: a shadowed wall, then the pale floor of the cut. */
    c.strokeStyle = WALL;
    c.lineWidth = GOUGE + 3;
    c.beginPath();
    c.moveTo(a.x, a.y + 1.5);
    c.lineTo(b.x + 0.01, b.y + 1.5);
    c.stroke();
    c.strokeStyle = GROOVE;
    c.lineWidth = GOUGE;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x + 0.01, b.y);
    c.stroke();
    const k = L.ink.getContext("2d")!;
    k.globalCompositeOperation = "destination-out";
    k.lineCap = k.lineJoin = "round";
    k.lineWidth = GOUGE + 2;
    k.beginPath();
    k.moveTo(a.x, a.y);
    k.lineTo(b.x + 0.01, b.y);
    k.stroke();
    k.globalCompositeOperation = "source-over";
  };

  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = null;
    const p = at(e);
    stroke.current = [p];
    cut(p, p);
    draw();
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = stroke.current;
    if (!s.length) return;
    const p = at(e);
    const q = s[s.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) < 2) return;
    cut(q, p);
    s.push(p);
    draw();
  };
  const up = () => {
    if (!stroke.current.length) return;
    last.current = { pts: stroke.current, at: performance.now() };
    stroke.current = [];
    setCuts((n) => n + 1);
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(draw);
  };

  const print = () => {
    const L = layers.current;
    const p = paperRef.current;
    if (!L || !p) return;
    setPress(true);
    setTimeout(() => {
      setPress(false);
      const g = p.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, p.width, p.height);
      /* The block, turned over onto the sheet: the right way round,
         a hair off square, and not quite every bit of ink taken. */
      const t = canvas(R, R);
      const tg = t.getContext("2d")!;
      tg.translate(R, 0);
      tg.scale(-1, 1);
      tg.drawImage(L.ink, 0, 0);
      tg.setTransform(1, 0, 0, 1, 0, 0);
      tg.globalCompositeOperation = "destination-out";
      const r = rng(Date.now() % 100000);
      for (let i = 0; i < 1800; i++) {
        tg.fillStyle = `rgba(0,0,0,${(0.25 + r() * 0.6).toFixed(2)})`;
        const s = 0.6 + r() * 2.2;
        tg.fillRect(r() * R, r() * R, s, s);
      }
      const k = p.width / R;
      g.save();
      g.translate(p.width / 2, p.height / 2);
      g.rotate((r() - 0.5) * 0.03);
      g.translate(-p.width / 2 + (r() - 0.5) * 6 * k, -p.height / 2 + (r() - 0.5) * 6 * k);
      g.scale(k * 0.92, k * 0.92);
      g.translate(R * 0.04, R * 0.04);
      g.globalAlpha = 0.9;
      g.drawImage(t, 0, 0);
      g.restore();
      setPrinted(true);
    }, 260);
  };

  return (
    <>
      <div className={styles.carveRow}>
        <div className={styles.blockWrap}>
          <canvas
            ref={blockRef}
            className={styles.block}
            data-press={press || undefined}
            style={{ width: "100%", height: "100%" }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            role="img"
            aria-label={`A printing block with a reversed letter K on it${cuts ? `, carved ${cuts} time${cuts === 1 ? "" : "s"}` : ""}. Drag across it to carve.`}
          />
        </div>
        <div className={styles.paperWrap}>
          <div className={styles.paper} data-printed={printed || undefined}>
            <canvas ref={paperRef} style={{ width: "100%", height: "100%", display: "block" }} aria-hidden="true" />
          </div>
          {!printed && <span className={styles.paperLabel}>Paper</span>}
        </div>
      </div>
      <div className={styles.carveTools}>
        <button type="button" className={styles.press} onClick={print}>
          Print
        </button>
        <button type="button" className={styles.toggle} onClick={fresh}>
          New block
        </button>
      </div>
    </>
  );
}
