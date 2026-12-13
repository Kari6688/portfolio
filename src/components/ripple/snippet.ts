// Builds a standalone, copy-paste version of the field from the current
// settings, as plain HTML or as a React component. No dependencies. Pure
// string work.
//
// The maths here mirrors simulation.ts and draw-element.ts (and field.ts). When either
// changes, change this too, and check the output still runs.
import { AUTO_INTERVAL, GLYPHS, MAX_RIPPLES, RIPPLE_LIFETIME } from "./constants";
import type { FieldParams } from "./types";

export const SNIPPET_FORMATS = ["HTML", "React"] as const;
export type SnippetFormat = (typeof SNIPPET_FORMATS)[number];

const DRAW: Record<FieldParams["element"], string[]> = {
  dots: ["ctx.beginPath();", "ctx.arc(x, y, size, 0, Math.PI * 2);", "ctx.fill();"],
  squares: ["ctx.fillRect(x - size, y - size, size * 2, size * 2);"],
  lines: [
    "const len = P.spacing * (0.25 + 0.45 * lift);",
    "const m = Math.hypot(dx, dy);",
    "const ux = m > 0.01 ? dx / m : 1;",
    "const uy = m > 0.01 ? dy / m : 0;",
    "ctx.lineWidth = Math.max(1, size * 0.6);",
    "ctx.beginPath();",
    "ctx.moveTo(x - (ux * len) / 2, y - (uy * len) / 2);",
    "ctx.lineTo(x + (ux * len) / 2, y + (uy * len) / 2);",
    "ctx.stroke();",
  ],
  particles: ["ctx.beginPath();", "ctx.arc(x, y, size * (0.35 + d.seed * 0.9), 0, Math.PI * 2);", "ctx.fill();"],
  ascii: [
    "const i = GLYPHS.length === 2",
    "  ? (d.seed + lift > 0.9 ? 1 : 0)",
    "  : Math.min(GLYPHS.length - 1, Math.floor(lift * GLYPHS.length));",
    "ctx.fillText(GLYPHS[i], x, y);",
  ],
};

/** The animation itself, given a `canvas` in scope. Ends with a `stop()` function. */
function body(p: FieldParams, ts: boolean): string[] {
  const t = (type: string) => (ts ? `: ${type}` : "");
  const settings = {
    element: p.element,
    spacing: p.spacing,
    size: p.dotSize,
    amplitude: p.amplitude,
    speed: p.speed,
    wavelength: p.wavelength,
    drift: p.drift,
    autoRipple: p.autoRipple,
  };
  const ascii = p.element === "ascii";
  const lines: string[] = [];
  const add = (...l: string[]) => lines.push(...l.flatMap((s) => s.split("\n")));

  add(`const P = ${JSON.stringify(settings, null, 2).replace(/"(\w+)":/g, "$1:")};`);
  if (ascii) add(`const GLYPHS = ${JSON.stringify(GLYPHS[p.glyphs])};`);
  add(
    `const LIFETIME = ${RIPPLE_LIFETIME};`,
    `const AUTO = ${AUTO_INTERVAL};`,
    `const MAX = ${MAX_RIPPLES};`,
    ts ? `const ctx = canvas.getContext("2d")!;` : `const ctx = canvas.getContext("2d");`,
    `const still = matchMedia("(prefers-reduced-motion: reduce)").matches;`,
    `const start = performance.now();`,
    `const now = () => (performance.now() - start) / 1000;`,
    `let ripples${t("{ x: number; y: number; born: number }[]")} = [];`,
    `let lastAuto = -Infinity;`,
    `let raf = 0;`,
    ``,
    `// Stable random per grid cell.`,
    `const hash = (a${t("number")}, b${t("number")}) => {`,
    `  let h = (a * 374761393 + b * 668265263) | 0;`,
    `  h = Math.imul(h ^ (h >>> 13), 1274126177);`,
    `  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;`,
    `};`,
    ``,
    `function grid(w${t("number")}, h${t("number")}) {`,
    `  const s = P.spacing;`,
    `  const cols = Math.floor(w / s);`,
    `  const rows = Math.floor(h / s);`,
    `  const ox = (w - (cols - 1) * s) / 2;`,
    `  const oy = (h - (rows - 1) * s) / 2;`,
    `  const out = [];`,
    `  for (let r = 0; r < rows; r++) {`,
    `    for (let c = 0; c < cols; c++) {`,
    `      const seed = hash(c, r);`,
    `      let x = ox + c * s;`,
    `      let y = oy + r * s;`,
  );
  if (p.element === "particles") {
    add(
      `      x += (hash(Math.floor(seed * 1e6), 1) - 0.5) * s * 0.9;`,
      `      y += (hash(Math.floor(seed * 1e6), 2) - 0.5) * s * 0.9;`,
    );
  }
  add(
    `      out.push({ x, y, seed });`,
    `    }`,
    `  }`,
    `  return out;`,
    `}`,
    ``,
    `// How far every live ripple pushes a point, and how strongly it is lit.`,
    `function push(d${t("{ x: number; y: number }")}, t${t("number")}) {`,
    `  let dx = 0, dy = 0, lift = 0;`,
    `  for (const r of ripples) {`,
    `    const age = t - r.born;`,
    `    if (age < 0 || age > LIFETIME) continue;`,
    `    const vx = d.x - r.x, vy = d.y - r.y;`,
    `    const dist = Math.hypot(vx, vy) || 1;`,
    `    const off = dist - age * P.speed;`,
    `    const env = Math.exp(-(off * off) / (2 * P.wavelength * P.wavelength));`,
    `    const fade = 1 - age / LIFETIME;`,
    `    const wave = Math.sin((off / P.wavelength) * Math.PI) * env * fade;`,
    `    dx += (vx / dist) * wave * P.amplitude;`,
    `    dy += (vy / dist) * wave * P.amplitude;`,
    `    lift += env * fade;`,
    `  }`,
    `  return { dx, dy, lift: Math.min(1, lift) };`,
    `}`,
    ``,
    `function draw() {`,
    `  const dpr = Math.min(devicePixelRatio || 1, 2);`,
    `  const w = canvas.clientWidth, h = canvas.clientHeight;`,
    `  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {`,
    `    canvas.width = Math.round(w * dpr);`,
    `    canvas.height = Math.round(h * dpr);`,
    `  }`,
    `  const t = still ? 0.6 : now();`,
    `  if (!still && P.autoRipple && t - lastAuto > AUTO) {`,
    `    lastAuto = t;`,
    `    ripples.push({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.2 + Math.random() * 0.6), born: t });`,
    `  }`,
    `  if (!still) ripples = ripples.filter((r) => t - r.born <= LIFETIME).slice(-MAX);`,
    ``,
    `  // Colour follows the canvas's CSS \`color\`.`,
    `  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);`,
    `  ctx.clearRect(0, 0, w, h);`,
    `  ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;`,
  );
  if (ascii) {
    add(
      `  ctx.font = Math.round(P.spacing * 0.7 + P.size * 2) + "px ui-monospace, monospace";`,
      `  ctx.textAlign = "center";`,
      `  ctx.textBaseline = "middle";`,
    );
  }
  add(`  for (const d of grid(w, h)) {`);
  if (p.drift > 0) {
    add(
      `    const a = d.seed * Math.PI * 2;`,
      `    d.x += Math.sin(t * 0.7 + a) * P.drift * P.spacing * 0.5;`,
      `    d.y += Math.cos(t * 0.53 + a * 1.7) * P.drift * P.spacing * 0.5;`,
    );
  }
  add(
    `    const { dx, dy, lift } = push(d, t);`,
    `    const x = d.x + dx, y = d.y + dy;`,
    `    const size = P.size * (1 + lift * 0.6);`,
    `    ctx.globalAlpha = 0.25 + 0.75 * lift;`,
    ...DRAW[p.element].map((l) => `    ${l}`),
    `  }`,
    `  ctx.globalAlpha = 1;`,
    `  if (!still) raf = requestAnimationFrame(draw);`,
    `}`,
    ``,
    `// Tap or click to start a ripple.`,
    `const onDown = (e${t("PointerEvent")}) => {`,
    `  const b = canvas.getBoundingClientRect();`,
    `  ripples = [...ripples, { x: e.clientX - b.left, y: e.clientY - b.top, born: still ? 0 : now() }].slice(-MAX);`,
    `  if (still) draw();`,
    `};`,
    `canvas.addEventListener("pointerdown", onDown);`,
    `draw();`,
  );
  return lines;
}

const indent = (lines: string[], n: number) => lines.map((l) => (l ? " ".repeat(n) + l : l)).join("\n");

export function generateSnippet(p: FieldParams, format: SnippetFormat = "HTML"): string {
  if (format === "React") {
    return `"use client";

import { useEffect, useRef } from "react";

// Ripple Field. Colour follows the canvas's CSS \`color\`.
export function RippleField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const canvas: HTMLCanvasElement = el;

${indent(body(p, true), 4)}

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className={className}
      style={{ display: "block", width: "100%", height: "100vh", touchAction: "manipulation" }}
    />
  );
}
`;
  }

  return `<canvas
  id="ripple-field"
  style="display:block;width:100%;height:100vh;touch-action:manipulation"
></canvas>

<script>
  // Ripple Field. Colour follows the canvas's CSS \`color\`.
  (() => {
    const canvas = document.getElementById("ripple-field");

${indent(body(p, false), 4)}
  })();
</script>
`;
}
