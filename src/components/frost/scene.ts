/**
 * What is on the other side of the glass: a valley at the blue hour.
 *
 * One SVG, kept as a string so it can be drawn into a canvas twice —
 * once sharp, for where the glass has been wiped, and once smudged to
 * almost nothing, for the frost to sit over. A warm cabin and a moon
 * are there for the frost to blur into two soft lights, which is what
 * makes a fogged window worth wiping: you can tell something is there.
 */
export const SCENE_W = 400;
export const SCENE_H = 480;

/* Pines as a row of stacked triangles with a cap of snow on each tier.
   Generated rather than drawn so a forest is a few numbers. */
function pine(x: number, base: number, h: number, ink: string, snow: string) {
  const w = h * 0.42;
  const tiers = 4;
  let out = `<rect x="${(x - h * 0.025).toFixed(1)}" y="${(base - h * 0.12).toFixed(1)}" width="${(h * 0.05).toFixed(1)}" height="${(h * 0.12).toFixed(1)}" fill="#2a2522"/>`;
  for (let i = 0; i < tiers; i++) {
    const top = base - h + (i * h * 0.78) / tiers;
    const bot = top + h * 0.38;
    const half = (w / 2) * (0.45 + (i / (tiers - 1)) * 0.55);
    out += `<path d="M${x} ${top.toFixed(1)}L${(x + half).toFixed(1)} ${bot.toFixed(1)}L${(x - half).toFixed(1)} ${bot.toFixed(1)}Z" fill="${ink}"/>`;
    const sh = half * 0.55;
    const sb = top + (bot - top) * 0.5;
    out += `<path d="M${x} ${top.toFixed(1)}L${(x + sh).toFixed(1)} ${sb.toFixed(1)}Q${x} ${(sb - 3).toFixed(1)} ${(x - sh).toFixed(1)} ${sb.toFixed(1)}Z" fill="${snow}"/>`;
  }
  return out;
}

function forest(seed: number, count: number, y0: number, y1: number, h0: number, h1: number, ink: string, snow: string, x0 = -10, x1 = 410) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const trees: { x: number; y: number; h: number }[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    trees.push({
      x: x0 + t * (x1 - x0) + (rnd() - 0.5) * 18,
      y: y0 + (y1 - y0) * rnd(),
      h: h0 + (h1 - h0) * rnd(),
    });
  }
  trees.sort((a, b) => a.y - b.y);
  return trees.map((t) => pine(t.x, t.y, t.h, ink, snow)).join("");
}

function stars() {
  let s = 7;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  let out = "";
  for (let i = 0; i < 34; i++) {
    const x = rnd() * 400;
    const y = rnd() * 150;
    const r = 0.4 + rnd() * 0.9;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${(0.35 + rnd() * 0.55).toFixed(2)}"/>`;
  }
  return out;
}

export const sceneSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCENE_W} ${SCENE_H}" width="${SCENE_W}" height="${SCENE_H}">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#14203a"/>
    <stop offset="0.42" stop-color="#34507e"/>
    <stop offset="0.7" stop-color="#8a8fb0"/>
    <stop offset="0.86" stop-color="#e7b49a"/>
  </linearGradient>
  <radialGradient id="moonGlow" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#fff6e0" stop-opacity="0.55"/>
    <stop offset="1" stop-color="#fff6e0" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="warm" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffcf7a" stop-opacity="0.7"/>
    <stop offset="1" stop-color="#ffb35c" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="far" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9aa6c6"/>
    <stop offset="1" stop-color="#c9c4d4"/>
  </linearGradient>
  <linearGradient id="field" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#dfe6f1"/>
    <stop offset="1" stop-color="#b9c7dc"/>
  </linearGradient>
  <linearGradient id="near" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f4f7fb"/>
    <stop offset="1" stop-color="#cbd6e6"/>
  </linearGradient>
</defs>
<rect width="${SCENE_W}" height="${SCENE_H}" fill="url(#sky)"/>
${stars()}
<circle cx="296" cy="96" r="58" fill="url(#moonGlow)"/>
<circle cx="296" cy="96" r="17" fill="#fbf4e4"/>
<circle cx="290" cy="92" r="3" fill="#ece2cc"/>
<circle cx="301" cy="103" r="2.2" fill="#ece2cc"/>
<path d="M0 268 L40 232 L70 248 L118 196 L150 222 L182 204 L230 250 L268 214 L300 236 L336 200 L372 238 L400 222 L400 300 L0 300Z" fill="url(#far)"/>
<path d="M118 196 L104 212 L114 210 L122 218 L130 207 L138 212Z M336 200 L322 216 L332 214 L340 221 L348 211 L356 216Z M268 214 L256 228 L266 226 L272 232 L280 224Z M40 232 L30 242 L40 241 L46 246 L52 240Z" fill="#f1f1f6"/>
<path d="M0 292 Q80 262 160 284 T320 278 T400 284 L400 340 L0 340Z" fill="url(#field)"/>
${forest(11, 18, 292, 306, 26, 40, "#3d5560", "#dfe7ef")}
<circle cx="268" cy="318" r="62" fill="url(#warm)"/>
<g>
  <rect x="240" y="300" width="58" height="36" fill="#5a3d33"/>
  <path d="M232 302 L269 274 L306 302Z" fill="#3e2a25"/>
  <path d="M229 304 Q232 296 238 298 L269 272 L300 298 Q306 296 309 304 Q300 300 296 302 L269 280 L242 302 Q236 300 229 304Z" fill="#f6f8fb"/>
  <rect x="284" y="278" width="9" height="16" fill="#4a332d"/>
  <rect x="283" y="275" width="11" height="4" rx="2" fill="#f6f8fb"/>
  <path d="M289 272 q-8 -12 2 -22 q10 -10 0 -24 q-6 -10 4 -20" stroke="#c8cbd8" stroke-opacity="0.5" stroke-width="5" fill="none" stroke-linecap="round"/>
  <rect x="248" y="310" width="14" height="12" fill="#ffc96b"/>
  <rect x="276" y="310" width="14" height="12" fill="#ffc96b"/>
  <path d="M255 310v12M248 316h14M283 310v12M276 316h14" stroke="#5a3d33" stroke-width="1.5"/>
  <rect x="264" y="318" width="9" height="18" fill="#3a2621"/>
</g>
<path d="M0 334 Q100 318 200 332 T400 326 L400 480 L0 480Z" fill="url(#near)"/>
<path d="M210 480 Q232 410 262 368 Q268 352 268 338 L272 338 Q276 360 268 380 Q246 420 246 480Z" fill="#dbe3ee"/>
${forest(29, 7, 350, 372, 60, 92, "#2c434b", "#eef3f8", -20, 150)}
${forest(41, 5, 356, 380, 70, 104, "#2a3f47", "#eef3f8", 330, 420)}
<g stroke="#5b4a42" stroke-width="2.4" stroke-linecap="round">
  <path d="M150 404 L150 380M178 400 L178 376M206 397 L206 373M234 395 L234 371"/>
  <path d="M146 388 L238 379M146 397 L238 388" stroke-width="1.6"/>
</g>
<g fill="#f6f8fb">
  <rect x="146.5" y="377" width="7" height="3" rx="1.5"/><rect x="174.5" y="373" width="7" height="3" rx="1.5"/><rect x="202.5" y="370" width="7" height="3" rx="1.5"/><rect x="230.5" y="368" width="7" height="3" rx="1.5"/>
</g>
<circle cx="322" cy="414" r="40" fill="url(#warm)"/>
<rect x="320.5" y="386" width="3" height="66" fill="#2b2a2e"/>
<rect x="315" y="380" width="14" height="10" rx="2" fill="#ffd894"/>
<path d="M313 380 L331 380 L326 374 L318 374Z" fill="#2b2a2e"/>
<path d="M312 375 Q322 368 332 375Z" fill="#f6f8fb"/>
<path d="M0 452 Q120 430 220 448 T400 440 L400 480 L0 480Z" fill="#f7f9fc"/>
</svg>`;
