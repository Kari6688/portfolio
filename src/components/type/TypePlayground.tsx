"use client";

import { useDialKit } from "dialkit";
import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { FACE, PALETTES, clamp, cool, ensure, lut, reveal, table, type Stops } from "./HeatMap";
import styles from "./type.module.css";

/**
 * Day 5 — a type playground.
 *
 * A blank page and one instruction: start typing. Whatever is typed is
 * set as big as it fits in the middle, and then the setting decides
 * what the letters do. Heat map: grey at rest, a heat camera under the
 * hand. Melt: the letters soften and run down the page, faster where
 * the hand is. 3D: they stand up off the page and lean away from the
 * hand. Any of it can be saved as a picture or recorded and downloaded.
 *
 * Everything the letters do is drawn into one canvas, background and
 * all, so a recording of that canvas is exactly what is on the screen.
 * The caret and the controls are the page around it, so they are never
 * in the take.
 */

type Mode = "heat" | "melt" | "depth";

const MODES: { id: Mode; label: string }[] = [
  { id: "heat", label: "Heat map" },
  { id: "melt", label: "Melt" },
  { id: "depth", label: "3D" },
];

/* The melt is the heat map's field cut at a hard edge: below the
   floor nothing, above it a colour by how deep into the stroke the
   pixel is — rim (0) to core (1), the same as the heat palettes. */
const MELTS: Record<string, Stops> = {
  Chrome: [
    [0.0, [34, 34, 40]],
    [0.25, [96, 98, 108]],
    [0.55, [186, 188, 196]],
    [0.8, [236, 238, 244]],
    [1.0, [255, 255, 255]],
  ],
  Honey: [
    [0.0, [128, 56, 6]],
    [0.35, [214, 120, 16]],
    [0.75, [255, 190, 64]],
    [1.0, [255, 228, 150]],
  ],
  Wax: [
    [0.0, [104, 8, 18]],
    [0.45, [196, 26, 36]],
    [1.0, [255, 104, 96]],
  ],
  Ink: [
    [0.0, [40, 38, 36]],
    [1.0, [12, 12, 12]],
  ],
};
const MELT_LUTS = new Map<string, Uint8ClampedArray>();
const meltLut = (name: string) => {
  let t = MELT_LUTS.get(name);
  if (!t) {
    t = table(MELTS[name] ?? MELTS.Chrome, 110, 22);
    MELT_LUTS.set(name, t);
  }
  return t;
};

/* A face and the colour its sides fall off to. */
const SOLIDS: Record<string, { face: string; top: string; side: [number, number, number] }> = {
  Orange: { face: "#ff5b24", top: "#ff8a5c", side: [138, 34, 6] },
  Blue: { face: "#3f6bff", top: "#7c9bff", side: [18, 28, 112] },
  Mint: { face: "#b8f0d0", top: "#e2fff0", side: [36, 112, 80] },
  Chrome: { face: "#f2f2f4", top: "#ffffff", side: [104, 106, 116] },
};

const SWATCHES: Record<Mode, Record<string, string>> = {
  heat: Object.fromEntries(
    Object.entries(PALETTES).map(([k, s]) => [k, `rgb(${s[Math.floor(s.length / 2)][1].join(",")})`]),
  ),
  melt: Object.fromEntries(Object.entries(MELTS).map(([k, s]) => [k, `rgb(${s[Math.floor(s.length / 2)][1].join(",")})`])),
  depth: Object.fromEntries(Object.entries(SOLIDS).map(([k, s]) => [k, s.face])),
};

/* The page: warm off-white, painted into the canvas so the take has it. */
const BG = "#eceae4";
const MAX = 160;
/* Longest take, so a forgotten recording does not fill a disk. */
const MAX_TAKE = 60;

type Glyph = { ch: string; i: number; x: number; y: number; w: number; line: number };
type Layout = {
  size: number;
  glyphs: Glyph[];
  lines: { text: string; x: number; y: number }[];
  caret: { x: number; y: number };
};

const font = (size: number) => `${FACE.weight} ${size}px "${FACE.family}", system-ui, sans-serif`;

/* Lines that fit a width, as [start, end) into the text: broken at
   the last space where there is one, mid-word where there is not, and
   always at a newline. */
function wrap(g: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: [number, number][] = [];
  let start = 0;
  let space = -1;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (i === text.length || ch === "\n") {
      out.push([start, i]);
      start = i + 1;
      space = -1;
      continue;
    }
    if (ch === " ") space = i;
    if (i > start && g.measureText(text.slice(start, i + 1).trimEnd()).width > maxW) {
      if (space > start) {
        out.push([start, space]);
        start = space + 1;
      } else {
        out.push([start, i]);
        start = i;
      }
      space = -1;
    }
  }
  return out;
}

/* As big as it fits: the size steps down until every line is inside
   the box, which is the screen less the room the controls take. */
function layout(g: CanvasRenderingContext2D, text: string, W: number, H: number): Layout {
  const top = 72;
  const bottom = 150;
  const boxW = W * 0.88;
  const boxH = Math.max(H * 0.45, H - top - bottom);
  const LH = 1.0;
  let size = Math.min(boxH * 0.62, W * 0.26, 280);
  let lines: [number, number][] = [];
  for (let n = 0; n < 40; n++) {
    g.font = font(size);
    lines = wrap(g, text, boxW);
    const widest = Math.max(0, ...lines.map(([a, b]) => g.measureText(text.slice(a, b).trimEnd()).width));
    if (widest <= boxW && lines.length * size * LH <= boxH) break;
    size *= 0.92;
  }
  g.font = font(size);
  const blockH = lines.length * size * LH;
  const cy = top + boxH / 2;
  const glyphs: Glyph[] = [];
  const rows: Layout["lines"] = [];
  let caret = { x: W / 2, y: cy };
  lines.forEach(([a, b], li) => {
    const t = text.slice(a, b);
    const tw = g.measureText(t.trimEnd()).width;
    const x0 = W / 2 - tw / 2;
    /* the line's middle, and the baseline a little under it, by half
       the cap height */
    const mid = cy - blockH / 2 + (li + 0.5) * size * LH;
    const base = mid + size * 0.35;
    rows.push({ text: t, x: x0, y: base });
    for (let k = 0; k < t.length; k++) {
      const x = x0 + g.measureText(t.slice(0, k)).width;
      const w = x0 + g.measureText(t.slice(0, k + 1)).width - x;
      glyphs.push({ ch: t[k], i: a + k, x, y: base, w, line: li });
    }
    caret = { x: x0 + g.measureText(t).width, y: mid };
  });
  return { size, glyphs, lines: rows, caret };
}

/* A number per letter and strip that does not change between frames. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const m of ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return null;
}

const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function TypePlayground() {
  const d = useDialKit("Type", {
    heat: {
      heat: [60, 0, 100, 1],
      soft: [40, 0, 100, 1],
      area: [50, 0, 100, 1],
    },
    melt: {
      /* How fast a letter runs, in screen heights a second, at rest. */
      speed: [0.025, 0.005, 0.3, 0.005],
      /* Seconds a new letter holds its shape before it starts to go. */
      hold: [0.8, 0, 4, 0.1],
      /* How much faster it runs under the hand. */
      hand: [4, 0, 12, 0.1],
      /* How liquid: the blur that the edge is cut from. */
      goo: [5, 1, 24, 0.5],
    },
    depth: {
      /* How far back the letters go, as a share of their size. */
      depth: [0.24, 0.02, 0.7, 0.01],
      wave: [1, 0, 3, 0.05],
      /* Seconds for a new letter to stand up. */
      pop: [0.45, 0.1, 1.5, 0.01],
    },
  });

  const [mode, setMode] = useState<Mode>("heat");
  const [colors, setColors] = useState<Record<Mode, string>>({ heat: "Neon", melt: "Chrome", depth: "Orange" });
  const [text, setText] = useState("");
  const [caret, setCaret] = useState({ x: 0, y: 0, h: 0 });
  const [focused, setFocused] = useState(false);
  const [mime, setMime] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [take, setTake] = useState<{ url: string; ext: string; secs: number } | null>(null);

  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const rec = useRef<{ mr: MediaRecorder; stream: MediaStream; chunks: Blob[]; at: number } | null>(null);

  const live = useRef({
    d,
    mode: "heat" as Mode,
    colors: { heat: "Neon", melt: "Chrome", depth: "Orange" } as Record<Mode, string>,
    text: "",
    W: 0,
    H: 0,
    ratio: 1,
    q: 0.5,
    lay: null as Layout | null,
    /* when each letter arrived, and how far each has melted */
    born: [] as number[],
    melt: [] as number[],
    /* the hand, in CSS px, chased by where it is drawn */
    px: 0, py: 0, tx: 0, ty: 0,
    power: 0, want: 0,
    pointer: false,
    lastPointer: 0,
    typedUntil: 0,
    /* the 3D's lean, chased the same way */
    lx: 0.55, ly: 0.75,
    /* the field canvases, at q of the screen */
    ink: null as HTMLCanvasElement | null,
    base: null as HTMLCanvasElement | null,
    work: null as HTMLCanvasElement | null,
    out: null as HTMLCanvasElement | null,
    baseFor: "",
  });
  live.current.d = d;
  live.current.mode = mode;
  live.current.colors = colors;

  /* ---------------------------------------------------------- sizing */

  const relayout = () => {
    const s = live.current;
    const c = canvas.current;
    if (!c || !s.W) return;
    const g = c.getContext("2d")!;
    s.lay = layout(g, s.text, s.W, s.H);
    s.baseFor = "";
    const fw = Math.max(1, Math.round(s.W * s.q));
    const fh = Math.max(1, Math.round(s.H * s.q));
    const make = (old: HTMLCanvasElement | null) => {
      const k = old ?? document.createElement("canvas");
      if (k.width !== fw || k.height !== fh) {
        k.width = fw;
        k.height = fh;
      }
      return k;
    };
    s.ink = make(s.ink);
    s.base = make(s.base);
    s.work = make(s.work);
    s.out = make(s.out);
    /* the letters, crisp, white on nothing: what the melt pulls on */
    const ig = s.ink.getContext("2d")!;
    ig.setTransform(1, 0, 0, 1, 0, 0);
    ig.clearRect(0, 0, fw, fh);
    ig.setTransform(s.q, 0, 0, s.q, 0, 0);
    ig.font = font(s.lay.size);
    ig.fillStyle = "#fff";
    for (const l of s.lay.lines) ig.fillText(l.text, l.x, l.y);
    const { size } = s.lay;
    setCaret({ x: s.lay.caret.x, y: s.lay.caret.y, h: size * 0.78 });
  };

  useEffect(() => {
    const s = live.current;
    const fit = () => {
      const el = stage.current;
      const c = canvas.current;
      if (!el || !c) return;
      const r = el.getBoundingClientRect();
      s.W = r.width;
      s.H = r.height;
      s.ratio = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(s.W * s.ratio);
      c.height = Math.round(s.H * s.ratio);
      /* the heat and the melt are worked a pixel at a time, so their
         field is kept under about half a million of them; it is a
         blur, and scaled up it is still a blur */
      s.q = Math.min(1, Math.sqrt(480000 / Math.max(1, s.W * s.H)));
      if (!s.pointer) {
        s.px = s.tx = s.W / 2;
        s.py = s.ty = s.H / 2;
      }
      relayout();
    };
    let ro: ResizeObserver | null = null;
    let alive = true;
    ensure().then(() => {
      if (!alive) return;
      fit();
      ro = new ResizeObserver(fit);
      if (stage.current) ro.observe(stage.current);
    });
    setMime(pickMime());
    input.current?.focus({ preventScroll: true });
    return () => {
      alive = false;
      ro?.disconnect();
    };
  }, []);

  /* ------------------------------------------------------------ type */

  const onInput = () => {
    const el = input.current;
    if (!el) return;
    const s = live.current;
    const next = el.value.slice(0, MAX);
    const prev = s.text;
    /* what stayed the same at either end keeps its age; what is new
       was born now */
    let a = 0;
    while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
    let b = 0;
    while (b < prev.length - a && b < next.length - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b++;
    const now = performance.now() / 1000;
    const added = next.length - a - b;
    const hold = -s.d.melt.hold;
    s.born = [...s.born.slice(0, a), ...Array(Math.max(0, added)).fill(now), ...s.born.slice(prev.length - b)];
    s.melt = [...s.melt.slice(0, a), ...Array(Math.max(0, added)).fill(hold), ...s.melt.slice(prev.length - b)];
    s.text = next;
    setText(next);
    relayout();
    /* with no hand on the page, the heat goes where the typing is */
    if (s.lay && !s.pointer) {
      s.tx = s.lay.caret.x - s.lay.size * 0.3;
      s.ty = s.lay.caret.y;
      if (!s.power) {
        s.px = s.tx;
        s.py = s.ty;
      }
      s.want = 1;
      s.typedUntil = now + 2.2;
    }
  };

  /* the caret stays at the end: it is a line being written, not a
     document being edited */
  const keepEnd = () => {
    const el = input.current;
    if (el && (el.selectionStart !== el.value.length || el.selectionEnd !== el.value.length)) {
      el.setSelectionRange(el.value.length, el.value.length);
    }
  };

  /* typing anywhere is typing here */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = input.current;
      if (!el || document.activeElement === el) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("button, a, input, select, textarea") || t.isContentEditable)) {
        if (e.key === " " || e.key === "Enter" || e.key === "Tab") return;
      }
      if (e.key.length === 1 || e.key === "Backspace" || e.key === "Enter") el.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);

  /* ------------------------------------------------------------ hand */

  const aim = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const s = live.current;
    s.tx = e.clientX - r.left;
    s.ty = e.clientY - r.top;
    s.lastPointer = performance.now() / 1000;
  };

  /* ----------------------------------------------------------- frame */

  useEffect(() => {
    let raf = 0;
    let prev = performance.now();
    const step = (tms: number) => {
      raf = requestAnimationFrame(step);
      const s = live.current;
      const c = canvas.current;
      if (!c || !s.lay || !s.base || !s.work || !s.out || !s.ink) return;
      const dt = Math.min(0.05, (tms - prev) / 1000);
      prev = tms;
      const now = tms / 1000;
      if (!s.pointer && s.typedUntil && now > s.typedUntil) {
        s.want = 0;
        s.typedUntil = 0;
      }
      const k = 1 - Math.pow(0.002, dt);
      s.px += (s.tx - s.px) * k;
      s.py += (s.ty - s.py) * k;
      s.power += (s.want - s.power) * (1 - Math.pow(0.01, dt));
      if (s.want === 0 && s.power < 0.004) s.power = 0;

      const g = c.getContext("2d")!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.fillStyle = BG;
      g.fillRect(0, 0, c.width, c.height);
      if (!s.text) return;

      if (s.mode === "heat") heatFrame(g, c);
      else if (s.mode === "melt") meltFrame(g, c, dt);
      else depthFrame(g, now, dt);
    };

    /* the size the heat map's numbers were set at: its word at a
       hundred-odd pixels tall, in a 300 by 170 card */
    const unit = () => live.current.lay!.size / 104;

    const heatFrame = (g: CanvasRenderingContext2D, c: HTMLCanvasElement) => {
      const s = live.current;
      const { heat, soft, area } = s.d.heat;
      const q = s.q;
      const base = s.base!, work = s.work!, out = s.out!;
      const w = base.width, h = base.height;
      const u = unit();
      const spread = 0.5 + clamp(area, 0, 100) / 100;
      /* the field, rebuilt only when the words or the softness move */
      const key = `${s.text}|${soft}|${w}x${h}|${s.lay!.size}`;
      if (s.baseFor !== key) {
        s.baseFor = key;
        const bg = base.getContext("2d")!;
        bg.setTransform(1, 0, 0, 1, 0, 0);
        bg.shadowColor = "transparent";
        bg.fillStyle = "#000";
        bg.fillRect(0, 0, w, h);
        const off = w * 3;
        bg.shadowColor = "#fff";
        /* the blur grows slower than the letters do: at the card's
           size it is the card's blur, but a word set three times as
           big as BEND would come out three times as soft and lose its
           counters, so it takes the square root of the scale */
        bg.shadowBlur = (6 + (clamp(soft, 0, 100) / 100) * 16) * Math.sqrt(u) * q;
        bg.shadowOffsetX = off;
        bg.fillStyle = "#fff";
        bg.font = font(s.lay!.size * q);
        for (const l of s.lay!.lines) {
          bg.fillText(l.text, l.x * q - off, l.y * q);
          bg.fillText(l.text, l.x * q - off, l.y * q);
        }
        bg.shadowColor = "transparent";
      }
      const wg = work.getContext("2d", { willReadFrequently: true })!;
      wg.globalCompositeOperation = "source-over";
      wg.fillStyle = "#000";
      wg.fillRect(0, 0, w, h);
      wg.drawImage(base, 0, 0);
      const cx = s.px * q, cy = s.py * q;
      if (s.power > 0.002) {
        const rad = (60 + (heat / 100) * 50) * u * q * spread;
        const amt = s.power * (0.35 + (heat / 100) * 0.55);
        cool(wg, w, h, cx, cy, rad, amt);
      }
      const src = wg.getImageData(0, 0, w, h).data;
      const og = out.getContext("2d")!;
      const img = og.createImageData(w, h);
      const R = (95 + (heat / 100) * 55) * u * q * spread;
      reveal(src, img.data, w, h, cx, cy, R, s.power, lut(s.colors.heat));
      og.putImageData(img, 0, 0);
      g.imageSmoothingQuality = "high";
      g.drawImage(out, 0, 0, c.width, c.height);
    };

    const meltFrame = (g: CanvasRenderingContext2D, c: HTMLCanvasElement, dt: number) => {
      const s = live.current;
      const lay = s.lay!;
      const { speed, hand, goo } = s.d.melt;
      const q = s.q;
      const base = s.base!, work = s.work!, out = s.out!, ink = s.ink!;
      const w = base.width, h = base.height;
      const size = lay.size;
      /* a letter runs on its own, and faster the nearer the hand is */
      const reach = size * 1.4;
      for (const gl of lay.glyphs) {
        const dx = gl.x + gl.w / 2 - s.px;
        const dy = gl.y - size * 0.35 - s.py;
        const near = s.power * Math.exp(-(dx * dx + dy * dy) / (reach * reach));
        s.melt[gl.i] = (s.melt[gl.i] ?? 0) + dt * (1 + near * hand);
      }
      s.baseFor = "";
      /* each letter in thin strips, each strip pulled down by its own
         amount: the top of the letter stays where it was set, the
         bottom sags, and a few strips run much further than the rest.
         Drawn crisp first, then blurred once and cut at a hard edge,
         so neighbouring strips fuse back into one surface and it reads
         as a liquid and not a comb */
      const bg = base.getContext("2d")!;
      bg.setTransform(1, 0, 0, 1, 0, 0);
      bg.clearRect(0, 0, w, h);
      const top = size * 0.95;
      const tall = size * 1.22;
      for (const gl of lay.glyphs) {
        if (gl.ch === " ") continue;
        const m = Math.max(0, s.melt[gl.i] ?? 0);
        const y0 = (gl.y - top) * q;
        if (m <= 0) {
          bg.drawImage(ink, gl.x * q, y0, gl.w * q, tall * q, gl.x * q, y0, gl.w * q, tall * q);
          continue;
        }
        /* how far it has run: slow, then gathering, then all the way
           down to the bottom of the page and no further */
        const room = s.H - (gl.y - top + tall);
        const run = Math.min(room, s.H * speed * Math.pow(m, 1.6));
        const n = Math.max(3, Math.round((gl.w * q) / 2));
        /* whole pixels, so the strips butt rather than overlap */
        const x0 = Math.round(gl.x * q);
        const x1 = Math.round((gl.x + gl.w) * q);
        for (let j = 0; j < n; j++) {
          const a = x0 + Math.round(((x1 - x0) * j) / n);
          const b = x0 + Math.round(((x1 - x0) * (j + 1)) / n);
          if (b <= a) continue;
          const r = hash(gl.i * 31.7 + j * 3.1 + gl.ch.charCodeAt(0));
          const along = Math.sin(((j + 0.5) / n) * Math.PI);
          const share = 0.18 + 0.32 * along + 0.9 * Math.pow(r, 4);
          const L = Math.min(room, run * share);
          bg.drawImage(ink, a, y0, b - a, tall * q, a, y0 + L * 0.12 * q, b - a, (tall + L * 0.88) * q);
        }
      }
      const wg = work.getContext("2d", { willReadFrequently: true })!;
      wg.setTransform(1, 0, 0, 1, 0, 0);
      wg.shadowColor = "transparent";
      wg.fillStyle = "#000";
      wg.fillRect(0, 0, w, h);
      /* the same shadow-thrown blur as the heat map */
      const off = w * 3;
      wg.shadowColor = "#fff";
      wg.shadowBlur = goo * (size / 104) * q;
      wg.shadowOffsetX = off;
      wg.drawImage(base, -off, 0);
      wg.drawImage(base, -off, 0);
      wg.shadowColor = "transparent";
      const src = wg.getImageData(0, 0, w, h).data;
      const og = out.getContext("2d")!;
      const img = og.createImageData(w, h);
      const d = img.data;
      const L = meltLut(s.colors.melt);
      for (let i = 0; i < d.length; i += 4) {
        const v = src[i] * 4;
        d[i] = L[v];
        d[i + 1] = L[v + 1];
        d[i + 2] = L[v + 2];
        d[i + 3] = L[v + 3];
      }
      og.putImageData(img, 0, 0);
      g.imageSmoothingQuality = "high";
      g.drawImage(out, 0, 0, c.width, c.height);
    };

    const depthFrame = (g: CanvasRenderingContext2D, now: number, dt: number) => {
      const s = live.current;
      const lay = s.lay!;
      const { depth, wave, pop } = s.d.depth;
      const solid = SOLIDS[s.colors.depth] ?? SOLIDS.Orange;
      /* the letters lean away from the hand, as if it were the light;
         with no hand they turn slowly on their own */
      const ox = Math.cos(now * 0.45) * 0.75;
      const oy = 0.55 + Math.sin(now * 0.45) * 0.35;
      const hx = clamp((s.W / 2 - s.px) / (s.W / 2), -1, 1);
      const hy = clamp((s.H / 2 - s.py) / (s.H / 2), -1, 1);
      const wantX = ox * (1 - s.power) + hx * s.power;
      const wantY = oy * (1 - s.power) + hy * s.power;
      const k = 1 - Math.pow(0.02, dt);
      s.lx += (wantX - s.lx) * k;
      s.ly += (wantY - s.ly) * k;
      const size = lay.size;
      const len = Math.hypot(s.lx, s.ly) || 1;
      const reach = size * depth * Math.min(1, len);
      const n = clamp(Math.ceil(reach / 1.25), 2, 56);
      const sx = (s.lx / len) * (reach / n);
      const sy = (s.ly / len) * (reach / n);
      g.setTransform(s.ratio, 0, 0, s.ratio, 0, 0);
      g.font = font(size);
      g.textBaseline = "alphabetic";
      /* each letter stands up when it is typed, with a little
         overshoot, and the line breathes after */
      const lift = lay.glyphs.map((gl) => {
        const a = clamp((now - (s.born[gl.i] ?? 0)) / pop, 0, 1);
        const c1 = 1.7;
        const e = a >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(a - 1, 3) + c1 * Math.pow(a - 1, 2);
        const bob = Math.sin(now * 2.1 + gl.i * 0.5) * size * 0.025 * wave;
        return { e, bob };
      });
      const draw = (gl: Glyph, x: number, y: number, e: number) => {
        if (e === 1) {
          g.fillText(gl.ch, x, y);
          return;
        }
        g.save();
        g.translate(x + gl.w / 2, y - size * 0.35);
        g.scale(e, e);
        g.fillText(gl.ch, -gl.w / 2, size * 0.35);
        g.restore();
      };
      const [r, gg, b] = solid.side;
      for (let l = n; l >= 1; l--) {
        /* darker the further back */
        const f = 0.55 + 0.45 * (1 - l / n);
        g.fillStyle = `rgb(${Math.round(r * f)},${Math.round(gg * f)},${Math.round(b * f)})`;
        lay.glyphs.forEach((gl, j) => {
          if (gl.ch === " ") return;
          const { e, bob } = lift[j];
          draw(gl, gl.x + sx * l * e, gl.y + bob + sy * l * e, e);
        });
      }
      const grad = g.createLinearGradient(0, lay.glyphs[0]?.y - size, 0, (lay.glyphs[lay.glyphs.length - 1]?.y ?? 0) + size * 0.2);
      grad.addColorStop(0, solid.top);
      grad.addColorStop(1, solid.face);
      g.fillStyle = grad;
      lay.glyphs.forEach((gl, j) => {
        if (gl.ch === " ") return;
        const { e, bob } = lift[j];
        draw(gl, gl.x, gl.y + bob, e);
      });
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* --------------------------------------------------------- choices */

  const choose = (m: Mode) => {
    const s = live.current;
    /* the same setting again starts it over: the melt sets the
       letters back up, the 3D stands them up again */
    if (m === mode || m === "melt") {
      s.melt = s.melt.map(() => -s.d.melt.hold);
    }
    if (m === mode || m === "depth") {
      const now = performance.now() / 1000;
      s.born = s.born.map((_, i) => now + i * 0.03);
    }
    setMode(m);
    input.current?.focus({ preventScroll: true });
  };

  const clear = () => {
    const el = input.current;
    if (el) el.value = "";
    onInput();
    el?.focus({ preventScroll: true });
  };

  /* --------------------------------------------------- save a still */

  const saveImage = () => {
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `type-${stamp()}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, "image/png");
  };

  /* ---------------------------------------------------------- record */

  const startRec = () => {
    const c = canvas.current;
    if (!c || !mime || rec.current) return;
    const stream = c.captureStream(30);
    const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
    const chunks: Blob[] = [];
    mr.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const at = performance.now();
    mr.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: mime.split(";")[0] });
      const secs = (performance.now() - at) / 1000;
      setTake((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { url: URL.createObjectURL(blob), ext: mime.includes("mp4") ? "mp4" : "webm", secs };
      });
      rec.current = null;
      setRecording(false);
    };
    rec.current = { mr, stream, chunks, at };
    mr.start(250);
    setElapsed(0);
    setRecording(true);
    input.current?.focus({ preventScroll: true });
  };

  const stopRec = () => {
    rec.current?.mr.stop();
    input.current?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      const r = rec.current;
      if (!r) return;
      const s = (performance.now() - r.at) / 1000;
      setElapsed(s);
      if (s >= MAX_TAKE) r.mr.stop();
    }, 200);
    return () => clearInterval(id);
  }, [recording]);

  useEffect(() => () => {
    rec.current?.mr.stop();
  }, []);

  /* ----------------------------------------------------------- page */

  return (
    <div className={styles.page}>
      <div
        ref={stage}
        className={styles.stage}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          aim(e);
          const s = live.current;
          s.pointer = true;
          s.want = 1;
        }}
        onPointerDown={(e) => {
          aim(e);
          const s = live.current;
          if (e.pointerType !== "mouse") {
            s.px = s.tx;
            s.py = s.ty;
          }
          s.pointer = true;
          s.want = 1;
        }}
        onPointerMove={(e) => {
          const s = live.current;
          if (e.pointerType !== "mouse" && !e.buttons) return;
          aim(e);
          s.pointer = true;
          s.want = 1;
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse") return;
          const s = live.current;
          s.pointer = false;
          s.want = 0;
        }}
        onPointerLeave={() => {
          const s = live.current;
          s.pointer = false;
          s.want = 0;
        }}
        onClick={() => input.current?.focus({ preventScroll: true })}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
        {text === "" && (
          <p className={styles.placeholder} aria-hidden="true">
            <span className={styles.blink} data-on={focused ? "" : undefined} />
            Start typing
          </p>
        )}
        {text !== "" && focused && (
          <span
            className={styles.caret}
            aria-hidden="true"
            style={{ left: caret.x + 4, top: caret.y - caret.h / 2, height: caret.h }}
          />
        )}
        <textarea
          ref={input}
          className={styles.input}
          aria-label="Type anything"
          maxLength={MAX}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onInput={onInput}
          onSelect={keepEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{ left: Math.max(0, caret.x), top: Math.max(0, caret.y) }}
        />
      </div>

      <header className={styles.head}>
        <BackLink href="/31/5" />
      </header>

      {text !== "" && (
        <button type="button" className={`${styles.clear} bit`} onClick={clear}>
          Clear
        </button>
      )}

      <div className={styles.foot}>
        <div className={styles.row}>
          <div className={styles.modes} role="radiogroup" aria-label="Setting">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={mode === m.id}
                className={`${styles.mode} bit`}
                onClick={() => choose(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div className={styles.swatches} role="radiogroup" aria-label="Colours">
            {Object.entries(SWATCHES[mode]).map(([name, color]) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={colors[mode] === name}
                aria-label={name}
                title={name}
                className={styles.swatch}
                style={{ "--sw": color } as React.CSSProperties}
                onClick={() => {
                  setColors((c) => ({ ...c, [mode]: name }));
                  input.current?.focus({ preventScroll: true });
                }}
              />
            ))}
          </div>
        </div>
        <div className={styles.row}>
          <button type="button" className={`${styles.button} bit`} onClick={saveImage} disabled={!text}>
            Save image
          </button>
          {mime && (
            <button
              type="button"
              className={`${styles.button} ${styles.rec} bit`}
              aria-pressed={recording}
              onClick={recording ? stopRec : startRec}
            >
              <span className={styles.dot} aria-hidden="true" />
              {recording ? `Stop ${clock(elapsed)}` : "Record"}
            </button>
          )}
          {take && !recording && (
            <a className={`${styles.button} ${styles.primary} bit`} href={take.url} download={`type-${stamp()}.${take.ext}`}>
              Download recording · {clock(take.secs)}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
