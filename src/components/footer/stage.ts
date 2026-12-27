/**
 * The page's foot, as a grid of characters.
 *
 * A scene says how solid each cell is (`tone`), which of its own colours
 * it is in (`tint`), and, where the shape of the character matters more
 * than its weight, which one (`glyph`). Everything else is shared: the
 * wake. The pointer leaves heat in the grid, heat thickens and colours
 * the character in a cell, and it cools behind it.
 */
import { ramp } from "@/components/hero/charsets";
import { hexOf, isDark, mix, onDark, vivid } from "./colour";

/** Characters a scene can ask for by name, past the end of the ramp. */
export const MARKS = ["*", "+", "·"] as const;
export type Mark = (typeof MARKS)[number];

export type FooterSettings = {
  /** Which character set: one of the hero's, or OWN_SETS. */
  chars: string;
  /** Characters of her own, lightest to darkest. Wins over the set. */
  custom: string;
  /** px, the height of a character on a desktop. */
  size: number;
  /** 1 is as drawn; more pushes light and dark apart. */
  contrast: number;
  /** -0.5..0.5, how heavy the characters run overall. */
  weight: number;
  /** "wake", "photo" (everywhere), "accent" (in the wake) or "ink". */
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
  /** What characters do when the pointer is near: "pull", "push", "swirl",
      "wave" or "none". */
  effect: string;
  /** 0..100, how far they go. */
  strength: number;
  /** 0..100, how far from the pointer they feel it. */
  field: number;
  /** 0 is a hard edge to the wake, 100 a haze. */
  softness: number;
  /** 0..100, how far characters are thrown before they settle. */
  scatter: number;
  /** -2..2, how much heavier the wake makes a character, or lighter. */
  thicken: number;
  /** 0..1, how much of the colour in the wake covers the ink under it. */
  opacity: number;
  /** 0..100, how far behind the pointer the wake follows. */
  lag: number;
  /** 0..100, how much a fast pointer widens it. */
  rush: number;
  /** Whether a pointer at rest keeps its patch lit. */
  hold: boolean;
  /** 0..2, how far the ring from a click runs. */
  ringSize: number;
  /** 0.3..3, how quickly it gets there. */
  ringSpeed: number;
  /** Speed of everything that moves by itself. */
  speed: number;
  /** The patch of sun that crosses a photo by itself. */
  sun: boolean;
  /** 0..100, how many stars are out, once the paper is dark. */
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

const setFor = (cfg: FooterSettings) => {
  const mine = Array.from(cfg.custom.replace(/\s/g, "")).slice(0, 24);
  if (mine.length) return [" ", ...mine];
  return OWN_SETS[cfg.chars] ? Array.from(OWN_SETS[cfg.chars]) : ramp(cfg.chars);
};

export const FOOTER_DEFAULTS: FooterSettings = {
  chars: "crosses",
  custom: "",
  size: 5,
  contrast: 1.05,
  weight: -0.1,
  colouring: "accent",
  ink: "#f3efe4",
  accent: "#a4caff",
  paper: "#0b1026",
  vivid: 0.2,
  reach: 16,
  trail: 3.1,
  effect: "pull",
  strength: 35,
  field: 35,
  softness: 75,
  scatter: 0,
  thicken: -1.25,
  opacity: 0.5,
  lag: 5,
  rush: 10,
  hold: false,
  ringSize: 0.2,
  ringSpeed: 1.8,
  speed: 0.5,
  sun: false,
  stars: 60,
  twinkle: 0.8,
  shooting: true,
};

export type Stage = {
  W: number;
  H: number;
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  /** 1 at about a desktop's width, less on a phone. */
  scale: number;
  tone: Float32Array;
  /** 0 for the ramp, or 1 + an index into MARKS. */
  glyph: Uint8Array;
  /** 0 for ink, or 1 + an index into the scene's own palette. */
  tint: Uint8Array;
  heat: Float32Array;
  /** Heat from the pointer alone, which is what throws characters about. */
  stir: Float32Array;
  /** px radius of the pointer's wake. */
  reach: number;
  /** Where the wake is; it can trail the real pointer. */
  pointer: { x: number; y: number; on: number };
  cfg: FooterSettings;
  /** Light type on dark paper, so a denser character is a brighter one. */
  dark: boolean;
  mono: string;
  /** Leave heat around a point. */
  warm: (x: number, y: number, r: number, amount: number) => void;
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
  /** Fill tone, tint and glyph. They arrive cleared. */
  paint: (s: Stage, t: number) => void;
  press?: (s: Stage, x: number, y: number, t: number) => void;
};

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** The same number every time for the same cell. */
export const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/* Lightest to darkest, then the accent, light and full. */
const SHADES = [0.14, 0.2, 0.3, 0.42, 0.55, 0.7, 0.85, 1];
const INKS = SHADES.length;
/** Steps of see-through the colour can have. */
const WASHES = 12;
/** Steps of tone between nothing and solid. */
const STEPS = 48;
/** A row against the size of the type: tight, so the lines close up into
    a picture. */
const ROW = 0.8;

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
    scale: 1,
    tone: new Float32Array(0),
    glyph: new Uint8Array(0),
    tint: new Uint8Array(0),
    heat: new Float32Array(0),
    stir: new Float32Array(0),
    reach: 0,
    pointer: { x: -9999, y: -9999, on: 0 },
    cfg: settings(),
    dark: false,
    mono: css.fontFamily,
    warm: (x, y, r, amount) => spread(x, y, r, amount, 1, false),
  };

  /** Heat around a point. `edge` below 1 fills out to a hard rim, above 1
      thins to a haze. */
  const spread = (x: number, y: number, r: number, amount: number, edge: number, stir: boolean) => {
    const c0 = Math.max(0, Math.floor((x - r) / s.cellW));
    const c1 = Math.min(s.cols - 1, Math.ceil((x + r) / s.cellW));
    const r0 = Math.max(0, Math.floor((y - r) / s.cellH));
    const r1 = Math.min(s.rows - 1, Math.ceil((y + r) / s.cellH));
    for (let j = r0; j <= r1; j++) {
      for (let i = c0; i <= c1; i++) {
        const d = Math.hypot((i + 0.5) * s.cellW - x, (j + 0.5) * s.cellH - y) / r;
        if (d >= 1) continue;
        const k = j * s.cols + i;
        const h = amount * Math.pow(1 - d * d, edge);
        if (h > s.heat[k]) s.heat[k] = h;
        if (stir && h > s.stir[k]) s.stir[k] = h;
      }
    }
  };

  let rings: { x: number; y: number; age: number }[] = [];
  let sheet: HTMLCanvasElement | null = null;
  let set: string[] = [];
  let dpr = 1;
  let made = "";
  /* The character and shade for each step of tone, as (character, shade). */
  let steps: [number, number][] = [];
  let size = 0;
  let sw = 0;
  let sh = 0;
  /* What each cell has on the canvas now, so only the ones that change
     are drawn again. Empty means nothing on it can be trusted. */
  let shown = new Int32Array(0);
  /* The cells that were moved out of place last time, to clean up after. */
  let loose: [number, number, number, number] | null = null;

  /** Everything the sheet is drawn from, so a change to any of it redraws it. */
  const look = () => {
    const { chars, custom, ink, accent, paper, vivid: strength } = s.cfg;
    return [chars, custom, ink, accent, paper, strength].join("/");
  };

  /** Weigh each character by the ink it really puts down, then find the
      closest pair of character and shade for every step from light to dark.
      This is what makes a slope read as a slope. */
  const grade = (c: CanvasRenderingContext2D) => {
    const row = c.getImageData(0, (INKS - 1) * sh, sw * set.length, sh).data;
    const ink = set.map((_, n) => {
      let sum = 0;
      for (let y = 0; y < sh; y++) {
        for (let x = n * sw; x < (n + 1) * sw; x++) sum += row[(y * sw * set.length + x) * 4 + 3];
      }
      return sum;
    });
    const most = Math.max(...ink, 1);
    // the eye finds a little light on dark brighter than a little dark on light
    const bend = s.dark ? 1.3 : 0.85;
    steps = Array.from({ length: STEPS }, (_, i) => {
      const want = Math.pow((i + 1) / STEPS, bend);
      let best: [number, number] = [set.length - 1, INKS - 1];
      let off = Infinity;
      ink.forEach((v, n) => {
        if (!v) return;
        SHADES.forEach((k, shade) => {
          // full ink where it can be, so the characters stay crisp
          const d = Math.abs((v / most) * k - want) + 0.07 * (1 - k);
          if (d < off) {
            off = d;
            best = [n, shade];
          }
        });
      });
      return best;
    });
  };

  /** Every character in every shade, drawn once and copied from then on. */
  const makeSheet = () => {
    const { ink, accent, paper } = s.cfg;
    s.dark = isDark(paper);
    shades = [
      ...SHADES.map((k) => mix(paper, ink, k)),
      mix(paper, accent, 0.55),
      hexOf(accent),
      ...(scene.palette ?? []).map((c) => vivid(s.dark ? onDark(c) : c, s.cfg.vivid)),
    ];
    set = setFor(s.cfg);
    made = look();
    shown = new Int32Array(0);
    const all = [...set, ...MARKS];
    sw = Math.ceil(s.cellW * dpr) + 4;
    sh = Math.ceil(s.cellH * dpr) + 4;
    sheet = document.createElement("canvas");
    sheet.width = sw * all.length;
    sheet.height = sh * shades.length;
    const c = sheet.getContext("2d", { willReadFrequently: true })!;
    c.font = `500 ${(s.cellH / ROW) * dpr}px ${s.mono}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    shades.forEach((shade, row) => {
      c.fillStyle = shade;
      all.forEach((ch, col) => c.fillText(ch, (col + 0.5) * sw, (row + 0.5) * sh));
    });
    grade(c);
  };

  const measure = () => {
    s.cfg = settings();
    s.W = wrap.clientWidth;
    s.H = wrap.clientHeight;
    if (!s.W || !s.H) return false;
    // a phone has few enough characters to draw each at its full sharpness
    dpr = Math.min(s.W < 700 ? 3 : 2, window.devicePixelRatio || 1);
    // a phone gets finer type, or there is no room for the picture
    s.scale = clamp(0.62 + s.W / 2600, 0.72, 1.25);
    const type = s.cfg.size * (scene.fine ?? 1) * s.scale;
    // whole pixels, or the gaps between small characters come out uneven
    // and draw a grid over the picture
    s.cellW = Math.max(2, Math.round(type * 0.6 * dpr)) / dpr;
    s.cellH = Math.max(2, Math.round((s.cellW / 0.6) * ROW * dpr)) / dpr;
    const cols = Math.ceil(s.W / s.cellW);
    const rows = Math.ceil(s.H / s.cellH);
    if (cols !== s.cols || rows !== s.rows) {
      s.cols = cols;
      s.rows = rows;
      s.tone = new Float32Array(cols * rows);
      s.glyph = new Uint8Array(cols * rows);
      s.tint = new Uint8Array(cols * rows);
      s.heat = new Float32Array(cols * rows);
      s.stir = new Float32Array(cols * rows);
    }
    canvas.width = Math.round(s.W * dpr);
    canvas.height = Math.round(s.H * dpr);
    size = s.cfg.size;
    makeSheet();
    scene.resize?.(s);
    return true;
  };

  let t = 0;
  /* Seconds of real time, for what the pointer does, whatever the speed. */
  let clock = 0;
  /* Where the pointer really is. */
  const aim = { x: 0, y: 0 };
  let inside = false;

  /** Bring the wake along to the pointer, warming everything on the way. */
  const follow = (dt: number) => {
    if (!inside) return;
    const p = s.pointer;
    const { lag, rush, softness, hold } = s.cfg;
    const k = lag ? 1 - Math.exp(-dt / (0.02 + (lag / 100) * 0.6)) : 1;
    const dx = (aim.x - p.x) * k;
    const dy = (aim.y - p.y) * k;
    const moved = Math.hypot(dx, dy);
    if (moved < 0.3 && !hold) return;
    const fast = clamp(moved / Math.max(dt, 0.004) / 1600, 0, 1);
    const r = s.reach * (1 + (rush / 100) * fast * 2);
    const edge = 0.25 + (softness / 100) * 1.9;
    // fill in the way there, so a quick sweep is a stroke and not beads
    const n = clamp(Math.ceil(moved / (r * 0.35)), 1, 24);
    for (let i = 1; i <= n; i++) spread(p.x + (dx * i) / n, p.y + (dy * i) / n, r, 1, edge, true);
    p.x += dx;
    p.y += dy;
  };

  const step = (dt: number) => {
    s.cfg = settings();
    s.reach = (0.35 + s.cfg.reach / 60) * clamp(s.W * 0.06, 44, 90);

    const cool = Math.exp((-dt * 2.6) / s.cfg.trail);
    for (let i = 0; i < s.heat.length; i++) {
      s.heat[i] *= cool;
      s.stir[i] *= cool;
    }
    follow(dt);

    for (const r of rings) {
      r.age += dt * s.cfg.ringSpeed;
      const R = Math.min(s.reach * 3.6, s.W * 0.3) * s.cfg.ringSize * (1 - Math.pow(1 - r.age / 1.3, 2.4));
      const amount = 0.95 * Math.pow(1 - r.age / 1.3, 1.1);
      if (r.age >= 1.3) continue;
      const band = s.scale * 10;
      const c0 = Math.max(0, Math.floor((r.x - R - band) / s.cellW));
      const c1 = Math.min(s.cols - 1, Math.ceil((r.x + R + band) / s.cellW));
      const r0 = Math.max(0, Math.floor((r.y - R - band) / s.cellH));
      const r1 = Math.min(s.rows - 1, Math.ceil((r.y + R + band) / s.cellH));
      for (let j = r0; j <= r1; j++) {
        for (let i = c0; i <= c1; i++) {
          const d = Math.abs(Math.hypot((i + 0.5) * s.cellW - r.x, (j + 0.5) * s.cellH - r.y) - R);
          if (d > band) continue;
          const k = j * s.cols + i;
          const h = amount * (1 - d / band);
          s.heat[k] = Math.max(s.heat[k], h);
          s.stir[k] = Math.max(s.stir[k], h);
        }
      }
    }
    rings = rings.filter((r) => r.age < 1.3);

    s.pointer.on += ((inside ? 1 : 0) - s.pointer.on) * Math.min(1, dt * 7);

    clock += dt;
    t += dt * s.cfg.speed;
    scene.step(s, dt * s.cfg.speed, t);
  };

  const draw = () => {
    s.tone.fill(0);
    s.glyph.fill(0);
    s.tint.fill(0);
    scene.paint(s, t);

    const from = sheet;
    if (!from) return;
    const { colouring, contrast, weight } = s.cfg;
    const top = set.length - 1;
    const p = s.pointer;
    const { effect, field, scatter } = s.cfg;
    const R = (0.25 + field / 50) * clamp(s.W * 0.09, 60, 130);
    const far = effect === "none" ? 0 : (s.cfg.strength / 100) * s.scale * 10 * p.on;
    const thrown = s.stir.some((h) => h > 0.02) ? (scatter / 100) * s.scale * 62 : 0;

    // where characters can be out of place: around the pointer, or anywhere
    // at all once they are being thrown
    let zone: typeof loose = null;
    if (thrown) zone = [0, s.cols - 1, 0, s.rows - 1];
    else if (far > 0.05) {
      const out = R + far + s.cellH * 2;
      zone = [
        clamp(Math.floor((p.x - out) / s.cellW), 0, s.cols),
        clamp(Math.ceil((p.x + out) / s.cellW), -1, s.cols - 1),
        clamp(Math.floor((p.y - out) / s.cellH), 0, s.rows),
        clamp(Math.ceil((p.y + out) / s.cellH), -1, s.rows - 1),
      ];
    }
    const all = shown.length !== s.tone.length;
    if (all) {
      shown = new Int32Array(s.tone.length);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    const left = (c: number) => Math.round(c * s.cellW * dpr);
    const above = (r: number) => Math.round(r * s.cellH * dpr);
    for (const z of [zone, loose]) {
      if (!z || all) continue;
      const [c0, c1, r0, r1] = z;
      if (c1 < c0 || r1 < r0) continue;
      ctx.clearRect(left(c0), above(r0), left(c1 + 1) - left(c0), above(r1 + 1) - above(r0));
      for (let r = r0; r <= r1; r++) shown.fill(0, r * s.cols + c0, r * s.cols + c1 + 1);
    }
    loose = zone;

    for (let r = 0; r < s.rows; r++) {
      const y0 = above(r);
      const h = above(r + 1) - y0;
      for (let c = 0; c < s.cols; c++) {
        const k = r * s.cols + c;
        let tone = s.tone[k];
        const mark = s.glyph[k];
        if (tone < 0.03) {
          if (shown[k]) {
            ctx.clearRect(left(c), y0, left(c + 1) - left(c), h);
            shown[k] = 0;
          }
          continue;
        }
        if (!mark) tone = clamp((tone - 0.5) * contrast + 0.5 + weight, 0.05, 1);
        const step = steps[clamp(Math.ceil(tone * STEPS) - 1, 0, STEPS - 1)];
        const col = mark ? top + mark : step[0];
        const tint = colouring === "ink" ? 0 : s.tint[k];
        const accent = tint && colouring === "accent";
        const ink = mark ? clamp(Math.floor(tone * INKS * 1.15), 0, INKS - 1) : step[1];
        // colour is a wash laid over the ink, fading out with the wake
        const over = accent ? INKS + (tone > 0.45 ? 1 : 0) : own + tint - 1;
        const wash = !tint
          ? 0
          : colouring === "photo"
            ? WASHES
            : Math.round(clamp(s.heat[k] * 1.5, 0, 1) * s.cfg.opacity * WASHES);
        const code = 1 + col + ink * 256 + (wash ? (wash * 64 + over) * 65536 : 0);
        if (shown[k] === code) continue;

        let x = (c + 0.5) * s.cellW;
        let y = (r + 0.5) * s.cellH;
        const homeX = x;
        const homeY = y;
        if (far > 0.05) {
          const dx = p.x - x;
          const dy = p.y - y;
          const d = Math.hypot(dx, dy);
          if (d < R && d > 1) {
            const f = (far * Math.sin((d / R) * Math.PI)) / d;
            if (effect === "swirl") {
              x -= dy * f;
              y += dx * f;
            } else if (effect === "wave") {
              y += Math.sin(d * 0.11 - clock * 7) * far * (1 - d / R);
            } else {
              const way = effect === "push" ? -1 : 1;
              x += dx * f * way;
              y += dy * f * way;
            }
          }
        }
        if (thrown > 0 && s.stir[k] > 0.02) {
          // each one always flies the same way, so it can find its way back
          const go = thrown * s.stir[k] * s.stir[k] * (0.2 + hash(c, r));
          const way = hash(c + 9, r + 5) * Math.PI * 2;
          x += Math.cos(way) * go;
          y += Math.sin(way) * go;
        }
        if (x === homeX && y === homeY) {
          // in its place: keep to the cell, and leave the neighbours alone
          const x0 = left(c);
          const w = left(c + 1) - x0;
          if (shown[k]) ctx.clearRect(x0, y0, w, h);
          const put = (row: number) => ctx.drawImage(
            from, col * sw + ((sw - w) >> 1), row * sh + ((sh - h) >> 1), w, h,
            x0, y0, w, h,
          );
          if (wash < WASHES) put(ink);
          if (wash) {
            ctx.globalAlpha = wash / WASHES;
            put(over);
            ctx.globalAlpha = 1;
          }
          shown[k] = code;
          continue;
        }
        const put = (row: number) => ctx.drawImage(
          from, col * sw, row * sh, sw, sh,
          Math.round(x * dpr - sw / 2), Math.round(y * dpr - sh / 2), sw, sh,
        );
        if (wash < WASHES) put(ink);
        if (wash) {
          ctx.globalAlpha = wash / WASHES;
          put(over);
          ctx.globalAlpha = 1;
        }
      }
    }
  };

  /* ---- the pointer ---- */

  const onMove = (e: PointerEvent) => {
    const box = wrap.getBoundingClientRect();
    aim.x = e.clientX - box.left;
    aim.y = e.clientY - box.top;
    if (!inside) {
      // it came in here, not from wherever it last left
      s.pointer.x = aim.x;
      s.pointer.y = aim.y;
    }
    inside = true;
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
    if (s.cfg.ringSize) rings.push({ x, y, age: 0 });
    scene.press?.(s, x, y, t);
  };

  /* ---- the loop ---- */

  let raf = 0;
  let last = 0;
  let odd = false;
  const loop = (now: number) => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    s.cfg = settings();
    if (s.cfg.size !== size) measure();
    else if (look() !== made) makeSheet();
    step(dt);
    // left alone it only breathes, and half the frames are plenty for that
    odd = !odd;
    if (odd || inside || rings.length || s.pointer.on > 0.02) draw();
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
  // the type is worth a short wait and no more: without it the picture is
  // set in the fallback, and set again once it comes
  const type = document.fonts.load(`500 20px ${s.mono}`).then(
    () => {
      made = "";
    },
    () => {},
  );
  const patience = new Promise((done) => setTimeout(done, 700));
  Promise.all([Promise.race([type, patience]), scene.ready])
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
