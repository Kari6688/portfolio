// Builds a standalone, copy-paste version of the field from the current
// settings: one <canvas> and one <script>, no dependencies. Pure string work.
//
// The maths here mirrors simulation.ts and draw-element.ts. When either
// changes, change this too, and check the output still runs.
import { AUTO_INTERVAL, GLYPHS, MAX_RIPPLES, RIPPLE_LIFETIME } from "./data";
import type { FieldParams } from "./types";

const DRAW: Record<FieldParams["element"], string> = {
  dots: `ctx.beginPath(); ctx.arc(x, y, size, 0, Math.PI * 2); ctx.fill();`,
  squares: `ctx.fillRect(x - size, y - size, size * 2, size * 2);`,
  lines: `const len = P.spacing * (0.25 + 0.45 * lift);
        const m = Math.hypot(dx, dy), ux = m > 0.01 ? dx / m : 1, uy = m > 0.01 ? dy / m : 0;
        ctx.lineWidth = Math.max(1, size * 0.6);
        ctx.beginPath(); ctx.moveTo(x - ux * len / 2, y - uy * len / 2); ctx.lineTo(x + ux * len / 2, y + uy * len / 2); ctx.stroke();`,
  particles: `ctx.beginPath(); ctx.arc(x, y, size * (0.35 + d.seed * 0.9), 0, Math.PI * 2); ctx.fill();`,
  ascii: `const i = GLYPHS.length === 2 ? (d.seed + lift > 0.9 ? 1 : 0) : Math.min(GLYPHS.length - 1, Math.floor(lift * GLYPHS.length));
        ctx.fillText(GLYPHS[i], x, y);`,
};

export function generateSnippet(p: FieldParams): string {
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

  return `<!-- Ripple Field. Colours follow the canvas's CSS \`color\`. -->
<canvas id="ripple-field" style="display:block;width:100%;height:100vh;color:currentColor;touch-action:manipulation"></canvas>
<script>
(() => {
  const P = ${JSON.stringify(settings)};${ascii ? `\n  const GLYPHS = ${JSON.stringify(GLYPHS[p.glyphs])};` : ""}
  const LIFETIME = ${RIPPLE_LIFETIME}, AUTO = ${AUTO_INTERVAL}, MAX = ${MAX_RIPPLES};
  const canvas = document.getElementById("ripple-field");
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ripples = [], lastAuto = -Infinity;
  const start = performance.now(), now = () => (performance.now() - start) / 1000;

  const hash = (a, b) => {
    let h = (a * 374761393 + b * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  function grid(w, h) {
    const s = P.spacing, cols = Math.floor(w / s), rows = Math.floor(h / s);
    const ox = (w - (cols - 1) * s) / 2, oy = (h - (rows - 1) * s) / 2, out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const seed = hash(c, r);
      let x = ox + c * s, y = oy + r * s;${p.element === "particles" ? `
      x += (hash(Math.floor(seed * 1e6), 1) - 0.5) * s * 0.9;
      y += (hash(Math.floor(seed * 1e6), 2) - 0.5) * s * 0.9;` : ""}
      out.push({ x, y, seed });
    }
    return out;
  }

  function push(d, t) {
    let dx = 0, dy = 0, lift = 0;
    for (const r of ripples) {
      const age = t - r.born;
      if (age < 0 || age > LIFETIME) continue;
      const vx = d.x - r.x, vy = d.y - r.y, dist = Math.hypot(vx, vy) || 1;
      const off = dist - age * P.speed;
      const env = Math.exp(-(off * off) / (2 * P.wavelength * P.wavelength));
      const fade = 1 - age / LIFETIME;
      const wave = Math.sin((off / P.wavelength) * Math.PI) * env * fade;
      dx += (vx / dist) * wave * P.amplitude;
      dy += (vy / dist) * wave * P.amplitude;
      lift += env * fade;
    }
    return { dx, dy, lift: Math.min(1, lift) };
  }

  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const t = still ? 0.6 : now();
    if (!still && P.autoRipple && t - lastAuto > AUTO) {
      lastAuto = t;
      ripples.push({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.2 + Math.random() * 0.6), born: t });
    }
    if (!still) ripples = ripples.filter((r) => t - r.born <= LIFETIME).slice(-MAX);
    const color = getComputedStyle(canvas).color;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ctx.strokeStyle = color;${ascii ? `
    ctx.font = Math.round(P.spacing * 0.7 + P.size * 2) + "px ui-monospace, monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";` : ""}
    for (const d of grid(w, h)) {${p.drift > 0 ? `
      const a = d.seed * Math.PI * 2, wr = P.drift * P.spacing * 0.5;
      d.x += Math.sin(t * 0.7 + a) * wr; d.y += Math.cos(t * 0.53 + a * 1.7) * wr;` : ""}
      const { dx, dy, lift } = push(d, t);
      const x = d.x + dx, y = d.y + dy, size = P.size * (1 + lift * 0.6);
      ctx.globalAlpha = 0.25 + 0.75 * lift;
      ${DRAW[p.element]}
    }
    ctx.globalAlpha = 1;
    if (!still) requestAnimationFrame(draw);
  }

  canvas.addEventListener("pointerdown", (e) => {
    const b = canvas.getBoundingClientRect();
    ripples = [...ripples, { x: e.clientX - b.left, y: e.clientY - b.top, born: still ? 0 : now() }].slice(-MAX);
    if (still) draw();
  });
  draw();
})();
</script>`;
}
