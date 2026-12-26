/**
 * The page's foot, as a grid of characters.
 *
 * A scene says how solid each cell is (`tone`), whether it is in the
 * accent (`blue`), and, where the shape of the character matters more
 * than its weight, which one (`glyph`). Everything else is shared: the
 * wake. The pointer and the koi leave heat in the grid, heat thickens
 * the character in a cell, and it cools back to a dot behind them.
 */
import { CHARSET_NAMES, ramp } from "@/components/hero/charsets";
import { hexOf, isDark, mix, onDark, vivid } from "./colour";

/** Characters a scene can ask for by name, past the end of the ramp. */
export const MARKS = ["|", "/", "\\", "'", ",", "*", "+", "o", "·"] as const;
export type Mark = (typeof MARKS)[number];

/** Samples per cell, each way, when a scene draws shapes. */
export const SS = 2;

export type FooterSettings = {
  /** Which character set: one of SETS. */
  chars: string;
  /** Characters of her own, lightest to darkest. Wins over the set. */
  custom: string;
  /** px, the height of a character on a desktop. */
  size: number;
  /** 1 is as drawn; more pushes light and dark apart. */
  contrast: number;
  /** -0.5..0.5, how heavy the characters run overall. */
  weight: number;
  /** Where colour goes: see COLOURING. */
  colouring: string;
  ink: string;
  accent: string;
  paper: string;
  /** 0 is grey, 1 the photo's own colours, 2 twice as strong. */
  vivid: number;
  /** 0..100, the width of the wake. */
  reach: number;
  /** Seconds the wake takes to cool. */
  trail: number;
  /** 0..100, how far characters lean toward the pointer. */
  pull: number;
  /** Koi on a desktop; a phone gets fewer. */
  koi: number;
  /** Speed of everything that moves by itself. */
  speed: number;
  /** The patch of sun that crosses a photo by itself. */
  sun: boolean;
  /** 0..100, how many stars are out over Griffith. */
  stars: number;
  /** 0..2, how much they flicker. */
  twinkle: number;
  /** Whether one falls now and then. */
  shooting: boolean;
};

/** The hero's sets, and two that only hold together here, where every
    character is centred in its own cell. */
const OWN_SETS: Record<string, string> = {
  blocks: " ·░▒▓█",
  digits: " .1742509368",
};
export const SETS = [...CHARSET_NAMES, ...Object.keys(OWN_SETS)];

const setFor = (cfg: FooterSettings) => {
  const mine = Array.from(cfg.custom.replace(/\s/g, "")).slice(0, 24);
  if (mine.length) return [" ", ...mine];
  return OWN_SETS[cfg.chars] ? Array.from(OWN_SETS[cfg.chars]) : ramp(cfg.chars);
};

export const COLOURING = [
  { value: "wake", label: "Photo, in the wake" },
  { value: "photo", label: "Photo, everywhere" },
  { value: "accent", label: "Accent, in the wake" },
  { value: "ink", label: "Ink only" },
];

export const FOOTER_DEFAULTS: FooterSettings = {
  chars: "classic",
  custom: "",
  size: 11,
  contrast: 1,
  weight: 0,
  colouring: "wake",
  ink: "#000000",
  accent: "#2600ff",
  paper: "#fcfcfc",
  vivid: 1,
  reach: 45,
  trail: 1.4,
  pull: 40,
  koi: 5,
  speed: 1,
  sun: true,
  stars: 55,
  twinkle: 1,
  shooting: true,
};

export type Stage = {
  W: number;
  H: number;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  tone: Float32Array;
  blue: Uint8Array;
  /** 0 for the ramp, or 1 + an index into MARKS. */
  glyph: Uint8Array;
  /** 0 for ink, or 1 + an index into the scene's own palette. */
  tint: Uint8Array;
  heat: Float32Array;
  /** px radius of the pointer's wake. */
  reach: number;
  pointer: { x: number; y: number; vx: number; vy: number; on: number };
  cfg: FooterSettings;
  /** Light type on dark paper, so a denser character is a brighter one. */
  dark: boolean;
  mono: string;
  /** Leave heat around a point. */
  warm: (x: number, y: number, r: number, amount: number) => void;
  /** Send a ring of heat out from a point. */
  ring: (x: number, y: number, size?: number) => void;
};

export type Scene = {
  /** Extra colours it draws in, past the inks. */
  palette?: readonly string[];
  /** Type size against the setting, for a scene with more detail in it. */
  fine?: number;
  /** Anything it has to load before it can be measured. */
  ready?: Promise<unknown>;
  resize?: (s: Stage) => void;
  step: (s: Stage, dt: number, t: number) => void;
  /** Fill tone, blue, tint and glyph. They arrive cleared. */
  paint: (s: Stage, t: number) => void;
  press?: (s: Stage, x: number, y: number, t: number) => void;
};

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** The same number every time for the same cell. */
export const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** A solid cell with some life in it: scales, rather than a flat fill. */
export const scales = (cover: number, i: number, cols: number) =>
  cover < 0.95 ? cover * 0.8 : 0.66 + hash(i % cols, Math.floor(i / cols)) * 0.32;

/** A small canvas, SS samples per cell, that scenes draw shapes onto. */
export function makeField() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  return {
    ctx,
    begin(s: Stage) {
      const w = s.cols * SS;
      const h = s.rows * SS;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(SS / s.cellW, 0, 0, SS / s.cellH, 0, 0);
    },
    /** Calls back for every cell with ink in it: how much, and how blue. */
    read(s: Stage, each: (i: number, cover: number, blue: number) => void) {
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const fw = canvas.width;
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          let cover = 0;
          let blue = 0;
          for (let y = 0; y < SS; y++) {
            for (let x = 0; x < SS; x++) {
              const k = ((r * SS + y) * fw + c * SS + x) * 4;
              const a = data[k + 3];
              cover += a;
              // white is ink; a marking is painted pure blue
              blue += a * (1 - data[k] / 255);
            }
          }
          if (cover > 0) each(r * s.cols + c, cover / (SS * SS * 255), blue / cover);
        }
      }
    },
  };
}

/* Lightest to darkest, then the accent, light and full. */
const INKS = 5;

/** Runs one scene in one element until it is stopped. */
export function runStage(opts: {
  wrap: HTMLElement;
  canvas: HTMLCanvasElement;
  scene: Scene;
  settings: () => FooterSettings;
  /** One settled frame, and nothing that moves or listens. */
  still: boolean;
}) {
  const { wrap, canvas, scene, settings, still } = opts;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  const css = getComputedStyle(wrap);
  let shades: string[] = [];
  /* The scene's own colours start here, after the inks and the accent. */
  const own = INKS + 2;

  const s: Stage = {
    W: 0,
    H: 0,
    cols: 0,
    rows: 0,
    cellW: 0,
    cellH: 0,
    tone: new Float32Array(0),
    blue: new Uint8Array(0),
    glyph: new Uint8Array(0),
    tint: new Uint8Array(0),
    heat: new Float32Array(0),
    reach: 0,
    pointer: { x: -9999, y: -9999, vx: 0, vy: 0, on: 0 },
    cfg: settings(),
    dark: false,
    mono: css.fontFamily,
    warm(x, y, r, amount) {
      const c0 = Math.max(0, Math.floor((x - r) / s.cellW));
      const c1 = Math.min(s.cols - 1, Math.ceil((x + r) / s.cellW));
      const r0 = Math.max(0, Math.floor((y - r) / s.cellH));
      const r1 = Math.min(s.rows - 1, Math.ceil((y + r) / s.cellH));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const d = Math.hypot((i + 0.5) * s.cellW - x, (j + 0.5) * s.cellH - y) / r;
          if (d >= 1) continue;
          const k = j * s.cols + i;
          const h = amount * (1 - d * d);
          if (h > s.heat[k]) s.heat[k] = h;
        }
      }
    },
    ring(x, y, size = 1) {
      rings.push({ x, y, age: 0, size });
    },
  };

  let rings: { x: number; y: number; age: number; size: number }[] = [];
  let sheet: HTMLCanvasElement | null = null;
  let set: string[] = [];
  let dpr = 1;
  let made = "";
  let size = 0;
  let sw = 0;
  let sh = 0;

  /** Everything the sheet is drawn from, so a change to any of it redraws it. */
  const look = () => {
    const { chars, custom, ink, accent, paper, vivid: strength } = s.cfg;
    return [chars, custom, ink, accent, paper, strength].join("/");
  };

  /** Every character in every shade, drawn once and copied from then on. */
  const makeSheet = () => {
    const { ink, accent, paper } = s.cfg;
    s.dark = isDark(paper);
    shades = [
      ...[0.14, 0.24, 0.45, 0.65, 1].map((k) => mix(paper, ink, k)),
      mix(paper, accent, 0.55),
      hexOf(accent),
      ...(scene.palette ?? []).map((c) => vivid(s.dark ? onDark(c) : c, s.cfg.vivid)),
    ];
    set = setFor(s.cfg);
    made = look();
    const all = [...set, ...MARKS];
    sw = Math.ceil(s.cellW * dpr) + 4;
    sh = Math.ceil(s.cellH * dpr) + 4;
    sheet = document.createElement("canvas");
    sheet.width = sw * all.length;
    sheet.height = sh * shades.length;
    const c = sheet.getContext("2d")!;
    c.font = `500 ${s.cellH * 1.04 * dpr}px ${s.mono}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    shades.forEach((shade, row) => {
      c.fillStyle = shade;
      all.forEach((ch, col) => c.fillText(ch, (col + 0.5) * sw, (row + 0.5) * sh));
    });
  };

  const measure = () => {
    s.cfg = settings();
    s.W = wrap.clientWidth;
    s.H = wrap.clientHeight;
    if (!s.W || !s.H) return false;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    // a phone gets finer type, or a koi is four characters long
    s.cellH = s.cfg.size * (scene.fine ?? 1) * clamp(0.62 + s.W / 2600, 0.72, 1.25);
    const cols = Math.round(s.W / (s.cellH * 0.6));
    s.cellW = s.W / cols;
    const rows = Math.ceil(s.H / s.cellH);
    if (cols !== s.cols || rows !== s.rows) {
      s.cols = cols;
      s.rows = rows;
      s.tone = new Float32Array(cols * rows);
      s.blue = new Uint8Array(cols * rows);
      s.glyph = new Uint8Array(cols * rows);
      s.tint = new Uint8Array(cols * rows);
      s.heat = new Float32Array(cols * rows);
    }
    canvas.width = Math.round(s.W * dpr);
    canvas.height = Math.round(s.H * dpr);
    size = s.cfg.size;
    makeSheet();
    scene.resize?.(s);
    return true;
  };

  let t = 0;

  const step = (dt: number) => {
    s.cfg = settings();
    s.reach = (0.35 + s.cfg.reach / 60) * clamp(s.W * 0.06, 44, 90);

    const cool = Math.exp((-dt * 2.6) / s.cfg.trail);
    for (let i = 0; i < s.heat.length; i++) s.heat[i] *= cool;

    for (const r of rings) {
      r.age += dt;
      const R = Math.min(s.reach * 3.6, s.W * 0.3) * r.size * (1 - Math.pow(1 - r.age / 1.3, 2.4));
      const amount = 0.95 * Math.pow(1 - r.age / 1.3, 1.1);
      if (r.age >= 1.3) continue;
      const band = s.cellH * 1.5;
      const c0 = Math.max(0, Math.floor((r.x - R - band) / s.cellW));
      const c1 = Math.min(s.cols - 1, Math.ceil((r.x + R + band) / s.cellW));
      const r0 = Math.max(0, Math.floor((r.y - R - band) / s.cellH));
      const r1 = Math.min(s.rows - 1, Math.ceil((r.y + R + band) / s.cellH));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const d = Math.abs(Math.hypot((i + 0.5) * s.cellW - r.x, (j + 0.5) * s.cellH - r.y) - R);
          if (d > band) continue;
          const k = j * s.cols + i;
          s.heat[k] = Math.max(s.heat[k], amount * (1 - d / band));
        }
      }
    }
    rings = rings.filter((r) => r.age < 1.3);

    s.pointer.vx *= Math.exp(-dt * 8);
    s.pointer.vy *= Math.exp(-dt * 8);
    s.pointer.on += ((inside ? 1 : 0) - s.pointer.on) * Math.min(1, dt * 7);

    t += dt * s.cfg.speed;
    scene.step(s, dt * s.cfg.speed, t);
  };

  const draw = () => {
    s.tone.fill(0);
    s.blue.fill(0);
    s.glyph.fill(0);
    s.tint.fill(0);
    scene.paint(s, t);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!sheet) return;
    const { colouring, contrast, weight } = s.cfg;
    const top = set.length - 1;
    const p = s.pointer;
    const leanR = s.reach * 1.5;
    const lean = (s.cfg.pull / 100) * s.cellH * 1.6 * p.on;

    for (let r = 0; r < s.rows; r++) {
      for (let c = 0; c < s.cols; c++) {
        const k = r * s.cols + c;
        let tone = s.tone[k];
        const mark = s.glyph[k];
        if (tone < 0.03) continue;
        if (!mark) tone = clamp((tone - 0.5) * contrast + 0.5 + weight, 0.05, 1);
        const col = mark ? top + mark : clamp(Math.ceil(tone * top), 1, top);
        const tint = colouring === "ink" ? 0 : s.tint[k];
        const accent = colouring !== "ink" && (s.blue[k] || (tint && colouring === "accent"));
        const ink = accent
          ? INKS + (tone > 0.45 ? 1 : 0)
          : tint
            ? own + tint - 1
            : clamp(Math.floor(tone * INKS * 1.15), 0, INKS - 1);

        let x = (c + 0.5) * s.cellW;
        let y = (r + 0.5) * s.cellH;
        if (lean > 0.05) {
          const dx = p.x - x;
          const dy = p.y - y;
          const d = Math.hypot(dx, dy);
          if (d < leanR && d > 1) {
            const f = (lean * Math.sin((d / leanR) * Math.PI)) / d;
            x += dx * f;
            y += dy * f;
          }
        }
        ctx.drawImage(
          sheet, col * sw, ink * sh, sw, sh,
          Math.round(x * dpr - sw / 2), Math.round(y * dpr - sh / 2), sw, sh,
        );
      }
    }
  };

  /* ---- the pointer ---- */

  let inside = false;
  const at = (e: PointerEvent) => {
    const r = wrap.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const onMove = (e: PointerEvent) => {
    const { x, y } = at(e);
    const p = s.pointer;
    if (inside) {
      // fill in between events, so a quick sweep is a stroke and not beads
      const dx = x - p.x;
      const dy = y - p.y;
      const n = Math.min(24, Math.ceil(Math.hypot(dx, dy) / (s.reach * 0.35)));
      for (let i = 1; i <= n; i++) s.warm(p.x + (dx * i) / n, p.y + (dy * i) / n, s.reach, 1);
      p.vx += dx;
      p.vy += dy;
    }
    inside = true;
    p.x = x;
    p.y = y;
  };
  const onLeave = () => {
    inside = false;
  };
  const onUp = (e: PointerEvent) => {
    // a finger that lifts has gone; a mouse is still there
    if (e.pointerType !== "mouse") inside = false;
  };
  const onClick = (e: MouseEvent) => {
    // a click and not a press, so a thumb scrolling past sets nothing off
    const r = wrap.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    s.ring(x, y);
    scene.press?.(s, x, y, t);
  };

  /* ---- the loop ---- */

  let raf = 0;
  let last = 0;
  const loop = (now: number) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    s.cfg = settings();
    if (s.cfg.size !== size) measure();
    else if (look() !== made) makeSheet();
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const ro = new ResizeObserver(() => {
    if (!measure()) return;
    if (!t) for (let i = 0; i < 100; i++) step(1 / 30);
    draw();
  });
  const io = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
    else if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });

  let gone = false;
  Promise.allSettled([document.fonts.load(`500 20px ${s.mono}`), scene.ready])
    .then(() => {
      if (gone) return;
      ro.observe(wrap);
      if (still) return;
      io.observe(wrap);
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerleave", onLeave);
      wrap.addEventListener("pointerup", onUp);
      wrap.addEventListener("pointercancel", onLeave);
      wrap.addEventListener("click", onClick);
    });

  return () => {
    gone = true;
    stop();
    ro.disconnect();
    io.disconnect();
    wrap.removeEventListener("pointermove", onMove);
    wrap.removeEventListener("pointerleave", onLeave);
    wrap.removeEventListener("pointerup", onUp);
    wrap.removeEventListener("pointercancel", onLeave);
    wrap.removeEventListener("click", onClick);
  };
}
