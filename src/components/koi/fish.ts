import { blob, canvas, range, type Rand } from "./rand";

/**
 * A koi, seen from above.
 *
 * The body is a skin painted once, straight, the way a fish would lie
 * flat on a table: outline, colour, the pattern a breeder would name it
 * by, scales, the roundness of its back. Each frame the skin is bent
 * along a spine of thirteen points and drawn as a strip of triangles,
 * so the pattern bends with the fish instead of sliding over it. Fins
 * and the tail are drawn fresh every frame, thin and see-through, from
 * where they join the body.
 *
 * The spine is a chain: the head goes where the fish means to go and
 * every point after it follows the one in front, which is what makes a
 * turn travel down the body. A wave runs down it on top of that, small
 * at the head and big at the tail, quicker the faster it swims.
 */

const TAU = Math.PI * 2;
const N = 12;

type RGB = [number, number, number];

type Variety = {
  name: string;
  base: string;
  /* Fin colour at the root, and at the tip. */
  finRoot: RGB;
  finTip: RGB;
  /* The net of scales: dark edges, or (on metallic fish) light ones. */
  net: string;
  netAlpha: number;
  metallic?: boolean;
  paint?: (p: Painter) => void;
};

/* Where a point on the skin is, in skin pixels: t along the body from
   the nose (0) to the root of the tail (1), s across it from one side
   (-1) to the other (1), relative to how wide the body is there. */
type Painter = {
  ctx: CanvasRenderingContext2D;
  L: number;
  half: (t: number) => number;
  mid: number;
  R: Rand;
  patch: (t: number, s: number, lt: number, ls: number, color: string, wobble?: number) => void;
};

const HI = "#c9301b";
const HI2 = "#d2421f";
const SUMI = "#17171a";
const SHIRO = "#f3efe6";

const varieties: Variety[] = [
  {
    name: "kohaku",
    base: SHIRO,
    finRoot: [246, 242, 232],
    finTip: [255, 255, 255],
    net: "rgba(120,40,20,1)",
    netAlpha: 0.07,
    paint: (p) => {
      p.patch(0.14, 0, 0.09, 0.85, HI);
      let t = range(p.R, 0.3, 0.36);
      while (t < 0.86) {
        const lt = range(p.R, 0.07, 0.12);
        p.patch(t + lt * 0.5, range(p.R, -0.35, 0.35), lt, range(p.R, 0.75, 1.15), p.R() < 0.5 ? HI : HI2);
        t += lt + range(p.R, 0.05, 0.13);
      }
    },
  },
  {
    name: "yamabuki ogon",
    base: "#e6a62c",
    finRoot: [236, 170, 52],
    finTip: [255, 222, 140],
    net: "rgba(255,236,170,1)",
    netAlpha: 0.32,
    metallic: true,
  },
  {
    name: "showa",
    base: SUMI,
    finRoot: [18, 18, 22],
    finTip: [250, 246, 238],
    net: "rgba(255,255,255,1)",
    netAlpha: 0.05,
    paint: (p) => {
      p.patch(0.13, 0.1, 0.09, 0.8, HI);
      p.patch(range(p.R, 0.38, 0.46), range(p.R, -0.5, 0.5), 0.1, 1.1, SHIRO, 0.3);
      p.patch(range(p.R, 0.5, 0.6), range(p.R, -0.3, 0.3), 0.1, 0.9, HI);
      p.patch(range(p.R, 0.68, 0.78), range(p.R, -0.5, 0.5), 0.08, 1, SHIRO, 0.3);
      p.patch(range(p.R, 0.82, 0.9), 0, 0.05, 0.7, HI2);
      p.patch(0.2, -0.55, 0.04, 0.3, SUMI, 0.4);
    },
  },
  {
    name: "chagoi",
    base: "#86643f",
    finRoot: [132, 98, 62],
    finTip: [186, 150, 104],
    net: "rgba(40,24,10,1)",
    netAlpha: 0.38,
  },
  {
    name: "sanke",
    base: SHIRO,
    finRoot: [246, 242, 232],
    finTip: [255, 255, 255],
    net: "rgba(120,40,20,1)",
    netAlpha: 0.07,
    paint: (p) => {
      p.patch(0.15, -0.1, 0.08, 0.8, HI);
      p.patch(range(p.R, 0.38, 0.45), 0.2, 0.1, 1, HI2);
      p.patch(range(p.R, 0.6, 0.68), -0.2, 0.09, 0.9, HI);
      for (let i = 0; i < 4; i++)
        p.patch(range(p.R, 0.32, 0.9), range(p.R, -0.6, 0.6), range(p.R, 0.02, 0.045), range(p.R, 0.2, 0.4), SUMI, 0.35);
    },
  },
  {
    name: "asagi",
    base: "#6f8597",
    finRoot: [214, 96, 46],
    finTip: [240, 170, 120],
    net: "rgba(225,235,240,1)",
    netAlpha: 0.32,
    paint: (p) => {
      /* Orange low on the flanks, a pale head. */
      const { ctx, L, mid, half } = p;
      for (const side of [-1, 1]) {
        const g = ctx.createLinearGradient(0, mid + side * half(0.4) * 0.45, 0, mid + side * half(0.4));
        g.addColorStop(0, "rgba(214,92,40,0)");
        g.addColorStop(1, "rgba(214,92,40,0.95)");
        ctx.fillStyle = g;
        ctx.fillRect(L * 0.2, side < 0 ? 0 : mid, L * 0.8, mid);
      }
      const h = ctx.createLinearGradient(0, 0, L * 0.26, 0);
      h.addColorStop(0, "rgba(232,236,236,1)");
      h.addColorStop(0.75, "rgba(232,236,236,0.85)");
      h.addColorStop(1, "rgba(232,236,236,0)");
      ctx.fillStyle = h;
      ctx.fillRect(0, 0, L * 0.3, mid * 2);
    },
  },
  {
    name: "tancho",
    base: SHIRO,
    finRoot: [246, 242, 232],
    finTip: [255, 255, 255],
    net: "rgba(120,40,20,1)",
    netAlpha: 0.06,
    paint: (p) => p.patch(0.13, 0, 0.055, 0.62, HI, 0.06),
  },
  {
    name: "orenji ogon",
    base: "#e4701c",
    finRoot: [230, 112, 34],
    finTip: [255, 186, 120],
    net: "rgba(255,214,160,1)",
    netAlpha: 0.28,
    metallic: true,
  },
  {
    name: "shiro utsuri",
    base: SUMI,
    finRoot: [20, 20, 24],
    finTip: [244, 240, 232],
    net: "rgba(255,255,255,1)",
    netAlpha: 0.05,
    paint: (p) => {
      p.patch(range(p.R, 0.32, 0.4), 0.3, 0.1, 1.1, SHIRO, 0.3);
      p.patch(range(p.R, 0.55, 0.62), -0.3, 0.09, 1, SHIRO, 0.3);
      p.patch(range(p.R, 0.75, 0.84), 0.2, 0.08, 0.9, SHIRO, 0.3);
      p.patch(0.1, 0.35, 0.05, 0.4, SHIRO, 0.3);
    },
  },
  {
    name: "platinum ogon",
    base: "#e9e8e1",
    finRoot: [236, 236, 228],
    finTip: [255, 255, 255],
    net: "rgba(255,255,255,1)",
    netAlpha: 0.4,
    metallic: true,
  },
];

/* How wide the body is at t, as a share of its widest: a round nose,
   full shoulders, a long taper to the root of the tail. */
export function halfWidth(t: number) {
  if (t < 0.12) {
    const u = (0.12 - t) / 0.12;
    return 0.62 * Math.sqrt(Math.max(0, 1 - u * u));
  }
  if (t < 0.36) return 0.62 + 0.38 * Math.sin(((t - 0.12) / 0.24) * (Math.PI / 2));
  const u = Math.min(1, (t - 0.36) / 0.64);
  return 0.15 + 0.85 * Math.pow(Math.cos((u * Math.PI) / 2), 1.25);
}

/** The straight skin: everything about a fish that does not move. */
function paintSkin(v: Variety, Lpx: number, Wpx: number, R: Rand) {
  const pad = 3;
  const c = canvas(Lpx + 2, Wpx + pad * 2);
  const ctx = c.getContext("2d")!;
  const mid = c.height / 2;
  const half = (t: number) => (halfWidth(t) * Wpx) / 2;

  const outline = () => {
    ctx.beginPath();
    const n = 48;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = t * Lpx;
      const y = mid - half(t);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const t = i / n;
      ctx.lineTo(t * Lpx, mid + half(t));
    }
    ctx.closePath();
  };

  outline();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = v.base;
  ctx.fillRect(0, 0, c.width, c.height);

  if (v.metallic) {
    /* A metallic koi is lit from inside: a sheen down the back, brighter
       over the shoulders. */
    const g = ctx.createLinearGradient(0, 0, Lpx, 0);
    g.addColorStop(0, "rgba(255,255,240,0.25)");
    g.addColorStop(0.35, "rgba(255,255,240,0.38)");
    g.addColorStop(1, "rgba(255,255,240,0.05)");
    ctx.fillStyle = g;
    ctx.fillRect(0, mid - Wpx * 0.22, Lpx, Wpx * 0.44);
  }

  const patch = (t: number, s: number, lt: number, ls: number, color: string, wobble = 0.24) => {
    const h = half(t);
    ctx.fillStyle = color;
    blob(ctx, t * Lpx, mid + s * h, lt * Lpx, ls * h, R, wobble, range(R, -0.15, 0.15));
    ctx.fill();
  };
  v.paint?.({ ctx, L: Lpx, half, mid, R, patch });

  /* Scales: rows of arcs opening towards the tail, none on the head.
     A net of dark edges on most, light ones on the metallic fish. */
  const sc = Wpx * 0.1;
  ctx.strokeStyle = v.net;
  ctx.lineWidth = Math.max(0.6, sc * 0.14);
  for (let x = Lpx * 0.22, col = 0; x < Lpx; x += sc * 0.72, col++) {
    const t = x / Lpx;
    const h = half(t);
    const fade = Math.min(1, (t - 0.22) / 0.1);
    ctx.globalAlpha = v.netAlpha * fade;
    for (let y = mid - h + ((col % 2) * sc) / 2; y < mid + h; y += sc) {
      ctx.beginPath();
      ctx.arc(x, y, sc * 0.62, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  /* The roundness of the back: dark at the flanks, where the body turns
     away from the light, and a wet highlight along the spine. */
  const across = ctx.createLinearGradient(0, mid - Wpx / 2, 0, mid + Wpx / 2);
  across.addColorStop(0, "rgba(0,0,0,0.5)");
  across.addColorStop(0.16, "rgba(0,0,0,0.2)");
  across.addColorStop(0.36, "rgba(0,0,0,0)");
  across.addColorStop(0.5, "rgba(255,255,255,0.08)");
  across.addColorStop(0.64, "rgba(0,0,0,0)");
  across.addColorStop(0.84, "rgba(0,0,0,0.2)");
  across.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = across;
  ctx.fillRect(0, 0, c.width, c.height);

  /* The narrow end gets darker as it thins. */
  const along = ctx.createLinearGradient(0, 0, Lpx, 0);
  along.addColorStop(0, "rgba(0,0,0,0.12)");
  along.addColorStop(0.16, "rgba(0,0,0,0)");
  along.addColorStop(0.7, "rgba(0,0,0,0)");
  along.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = along;
  ctx.fillRect(0, 0, c.width, c.height);

  /* The dorsal fin, folded flat along the back: a soft see-through
     ridge with its rays. */
  const d0 = 0.34 * Lpx;
  const d1 = 0.7 * Lpx;
  const dw = Wpx * 0.05;
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.moveTo(d0, mid);
  ctx.quadraticCurveTo((d0 + d1) / 2, mid - dw * 1.4, d1, mid + dw * 0.3);
  ctx.quadraticCurveTo((d0 + d1) / 2, mid + dw, d0, mid);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.14)";
  ctx.lineWidth = Math.max(0.5, Wpx * 0.012);
  ctx.beginPath();
  ctx.moveTo(d0, mid);
  ctx.lineTo(d1, mid + dw * 0.3);
  ctx.stroke();

  /* A head is skin, not scales: smoother and a little shinier. */
  const hg = ctx.createRadialGradient(Lpx * 0.1, mid, 0, Lpx * 0.1, mid, Wpx * 0.36);
  hg.addColorStop(0, "rgba(255,255,255,0.14)");
  hg.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, Lpx * 0.3, c.height);

  /* Eyes, at the sides of the head, and the nostrils ahead of them. */
  for (const side of [-1, 1]) {
    const ex = Lpx * 0.095;
    const ey = mid + side * half(0.095) * 0.8;
    const er = Wpx * 0.042;
    ctx.fillStyle = "rgba(20,16,12,0.85)";
    ctx.beginPath();
    ctx.ellipse(ex, ey, er * 1.15, er, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath();
    ctx.arc(ex - er * 0.3, ey - er * 0.3, er * 0.32, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.arc(Lpx * 0.045, mid + side * half(0.045) * 0.45, Wpx * 0.018, 0, TAU);
    ctx.fill();
  }
  ctx.restore();

  /* A hair of darker edge so a white koi holds its shape on pale
     stones. */
  outline();
  ctx.strokeStyle = "rgba(0,0,0,0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();
  return c;
}

export type Splash = (x: number, y: number, strength: number, radius: number) => void;

export type World = {
  W: number;
  H: number;
  fish: Koi[];
  splash: Splash;
  calm: boolean;
  /* A finger in the water, if there is one. */
  finger: { x: number; y: number; on: boolean };
};

type State = "wander" | "flee" | "come" | "gulp";

const wrap = (a: number) => {
  while (a > Math.PI) a -= TAU;
  while (a < -Math.PI) a += TAU;
  return a;
};

export class Koi {
  x: number;
  y: number;
  a: number;
  v: number;
  L: number;
  Wd: number;
  depth: number;
  tDepth: number;
  phase: number;
  fin = 0;
  turn = 0;
  pts: Float32Array;
  draw: Float32Array;
  seg: number;
  state: State = "wander";
  timer = 0;
  goal = { x: 0, y: 0 };
  fear = 0;
  bold: number;
  cruise: number;
  wanderA = 0;
  restless: number;
  gulps = 0;
  nextGulp = 0;
  burst = 0;
  delay = 0;
  pending: null | { x: number; y: number } = null;
  variety: Variety;
  skin: HTMLCanvasElement;
  scratch: HTMLCanvasElement;
  S: number;
  R: Rand;

  constructor(index: number, x: number, y: number, L: number, S: number, R: Rand) {
    this.R = R;
    this.variety = varieties[index % varieties.length];
    this.x = x;
    this.y = y;
    this.a = R() * TAU;
    this.L = L;
    this.Wd = L * range(R, 0.28, 0.32);
    this.depth = range(R, 0.2, 0.8);
    this.tDepth = this.depth;
    this.phase = R() * TAU;
    this.bold = R();
    this.cruise = L * range(R, 0.32, 0.5);
    this.v = this.cruise;
    this.restless = range(R, 4, 9);
    this.seg = L / N;
    this.pts = new Float32Array((N + 1) * 2);
    this.draw = new Float32Array((N + 1) * 2);
    for (let i = 0; i <= N; i++) {
      this.pts[i * 2] = x - Math.cos(this.a) * this.seg * i;
      this.pts[i * 2 + 1] = y - Math.sin(this.a) * this.seg * i;
    }
    this.S = S;
    this.skin = paintSkin(this.variety, Math.round(L * S), Math.round(this.Wd * S), R);
    const D = Math.ceil(L * 2.3 * S);
    this.scratch = canvas(D, D);
  }

  /** Something touched the water at (px, py). */
  poke(px: number, py: number, strength: number) {
    const R = this.R;
    let near = Infinity;
    for (let i = 0; i <= N; i += 2) {
      near = Math.min(near, Math.hypot(this.pts[i * 2] - px, this.pts[i * 2 + 1] - py));
    }
    const head = Math.hypot(this.x - px, this.y - py);
    const reach = this.Wd * 0.9 + 22;
    if (near < reach) {
      /* Poked: it goes, now. */
      this.fear = Math.min(1, this.fear + 0.7 * strength);
      this.flee(px, py, 1);
      return;
    }
    this.fear = Math.min(1, this.fear + (0.35 * strength * this.L) / Math.max(this.L, near));
    if (near < this.L * 1.4) {
      /* Close by. The nervous ones shy away; a bold one, not yet
         frightened, turns to look. */
      if (this.bold < 0.45 || this.fear > 0.55) this.flee(px, py, 0.55, range(R, 0.03, 0.12));
      else this.come(px, py, range(R, 0.2, 0.5));
      return;
    }
    /* Further off, a tap on the water is the sound of food. */
    const curious = this.bold > 0.3 && this.fear < 0.45 && R() < 0.35 + this.bold * 0.6;
    if (curious && head < this.L * 7) this.come(px, py, range(R, 0.3, 1.3) + head / (this.L * 6));
  }

  /** Another fish bolted nearby. */
  startled(px: number, py: number) {
    if (this.state === "flee") return;
    this.fear = Math.min(1, this.fear + 0.25);
    if (this.fear > 0.3 || this.bold < 0.5) this.flee(px, py, 0.6, range(this.R, 0.08, 0.22));
  }

  flee(px: number, py: number, power: number, delay = 0) {
    if (delay > 0) {
      this.pending = { x: px, y: py };
      this.delay = delay;
      this.burst = power;
      return;
    }
    this.state = "flee";
    this.timer = range(this.R, 1.2, 2) * (0.6 + power * 0.6);
    this.goal.x = px;
    this.goal.y = py;
    this.burst = power;
    /* A C-start: the head snaps round almost at once. */
    const away = Math.atan2(this.y - py, this.x - px) + range(this.R, -0.5, 0.5);
    this.turn = wrap(away - this.a) * 7;
    this.v = Math.max(this.v, this.L * (1.6 + 3.2 * power));
    this.tDepth = Math.min(1, this.depth + 0.25 + 0.2 * power);
  }

  come(px: number, py: number, delay: number) {
    if (this.state === "flee") return;
    this.state = "come";
    this.goal.x = px;
    this.goal.y = py;
    this.timer = 9;
    this.delay = delay;
    this.pending = null;
  }

  update(dt: number, w: World) {
    const R = this.R;
    const L = this.L;
    this.fear = Math.max(0, this.fear - dt * 0.12);

    if (this.pending) {
      this.delay -= dt;
      if (this.delay <= 0) {
        const p = this.pending;
        this.pending = null;
        this.flee(p.x, p.y, this.burst);
      }
    }

    /* Where it means to go. */
    let want = this.a;
    let speed = this.cruise;
    let turnMax = 1.1;
    this.timer -= dt;

    if (this.state === "wander") {
      this.wanderA += (R() - 0.5) * dt * 3;
      this.wanderA *= Math.exp(-dt * 0.4);
      this.wanderA = Math.max(-1, Math.min(1, this.wanderA));
      want = this.a + this.wanderA * 0.9;
      /* Now and then it hangs in the water for a moment, or goes up or
         down. */
      this.restless -= dt;
      if (this.restless < 0) {
        this.restless = range(R, 4, 10);
        this.cruise = L * (R() < 0.22 ? range(R, 0.08, 0.16) : range(R, 0.3, 0.55));
        this.tDepth = range(R, 0.15, 0.85);
      }
      speed = this.cruise;
    } else if (this.state === "flee") {
      want = Math.atan2(this.y - this.goal.y, this.x - this.goal.x);
      turnMax = 5;
      speed = L * (0.7 + 1.6 * this.burst * Math.max(0, this.timer));
      if (this.timer <= 0) {
        this.state = "wander";
        this.cruise = L * range(R, 0.35, 0.6);
        this.restless = range(R, 2, 5);
      }
    } else if (this.state === "come") {
      if (this.delay > 0) {
        this.delay -= dt;
        want = this.a + this.wanderA * 0.5;
      } else {
        want = Math.atan2(this.goal.y - this.y, this.goal.x - this.x);
        const d = Math.hypot(this.goal.x - this.x, this.goal.y - this.y);
        speed = L * Math.min(1.1, 0.25 + d / (L * 2.2));
        turnMax = 1.8;
        this.tDepth = 0.05;
        if (d < L * 0.22) {
          this.state = "gulp";
          this.gulps = 2 + Math.floor(R() * 4);
          this.nextGulp = range(R, 0.1, 0.4);
          this.timer = 6;
        }
      }
      if (this.timer <= 0 || this.fear > 0.7) this.state = "wander";
    } else if (this.state === "gulp") {
      /* Nosing at the surface where the tap was, mouth opening. */
      want = Math.atan2(this.goal.y - this.y, this.goal.x - this.x);
      const d = Math.hypot(this.goal.x - this.x, this.goal.y - this.y);
      speed = L * Math.min(0.3, d / (L * 1.5));
      turnMax = 1.4;
      this.tDepth = 0;
      this.nextGulp -= dt;
      if (this.nextGulp <= 0 && this.gulps > 0) {
        this.gulps--;
        this.nextGulp = range(R, 0.45, 1);
        const mx = this.x + Math.cos(this.a) * this.seg * 0.3;
        const my = this.y + Math.sin(this.a) * this.seg * 0.3;
        w.splash(mx, my, 0.35, this.Wd * 0.35);
      }
      if (this.gulps <= 0 && this.nextGulp < -0.6) {
        this.state = "wander";
        this.tDepth = range(R, 0.3, 0.7);
        this.restless = range(R, 3, 6);
      }
      if (this.timer <= 0) this.state = "wander";
    }

    /* A finger held in the water is something to keep away from. */
    if (w.finger.on) {
      const d = Math.hypot(this.x - w.finger.x, this.y - w.finger.y);
      if (d < L * 1.1 && this.state !== "flee") {
        this.fear = Math.min(1, this.fear + dt);
        this.flee(w.finger.x, w.finger.y, 0.5);
      }
    }

    /* Steering: the walls, then the other fish. */
    let sx = Math.cos(want);
    let sy = Math.sin(want);
    const look = L * (this.state === "flee" ? 1.6 : 1.1);
    const ax = this.x + Math.cos(this.a) * look;
    const ay = this.y + Math.sin(this.a) * look;
    const m = L * 0.45;
    const wallW = this.state === "flee" ? 3 : 1.6;
    if (ax < m) sx += ((m - ax) / m) * wallW;
    if (ax > w.W - m) sx -= ((ax - (w.W - m)) / m) * wallW;
    if (ay < m) sy += ((m - ay) / m) * wallW;
    if (ay > w.H - m) sy -= ((ay - (w.H - m)) / m) * wallW;
    if (this.state !== "gulp") {
      for (const o of w.fish) {
        if (o === this) continue;
        const dx = this.x - o.x;
        const dy = this.y - o.y;
        const d = Math.hypot(dx, dy);
        const r = (this.L + o.L) * 0.45;
        if (d < r && d > 0.01 && Math.abs(o.depth - this.depth) < 0.4) {
          const k = ((r - d) / r) * 0.9;
          sx += (dx / d) * k;
          sy += (dy / d) * k;
        }
      }
    }
    want = Math.atan2(sy, sx);

    const diff = wrap(want - this.a);
    const target = Math.max(-turnMax, Math.min(turnMax, diff * 2.2));
    this.turn += (target - this.turn) * Math.min(1, dt * (this.state === "flee" ? 9 : 3));
    this.a = wrap(this.a + this.turn * dt);

    const ease = speed > this.v ? 2.2 : 1.2;
    this.v += (speed - this.v) * Math.min(1, dt * ease);
    this.x += Math.cos(this.a) * this.v * dt;
    this.y += Math.sin(this.a) * this.v * dt;
    /* Never quite out of the pond. */
    this.x = Math.max(-L * 0.2, Math.min(w.W + L * 0.2, this.x));
    this.y = Math.max(-L * 0.2, Math.min(w.H + L * 0.2, this.y));

    this.depth += (this.tDepth - this.depth) * Math.min(1, dt * 0.5);

    /* Tail beat: slow and lazy cruising, quick when it bolts. */
    const rel = this.v / L;
    this.phase += dt * TAU * (0.55 + rel * 0.85);
    this.fin += dt * TAU * (rel < 0.3 ? 1.6 : 0.8);

    /* A fish bolting near the surface boils it. */
    if (this.state === "flee" && this.burst > 0.5 && this.timer > 1 && this.depth < 0.5 && R() < dt * 6) {
      const tx = this.pts[N * 2];
      const ty = this.pts[N * 2 + 1];
      w.splash(tx, ty, 0.5 * this.burst, this.Wd * 0.6);
    }

    this.follow();
  }

  /** Every point of the spine follows the one ahead, and none bends
      more than a fish can. */
  follow() {
    const p = this.pts;
    p[0] = this.x;
    p[1] = this.y;
    let prev = this.a + Math.PI;
    const maxBend = 0.3;
    for (let i = 1; i <= N; i++) {
      const dx = p[i * 2] - p[i * 2 - 2];
      const dy = p[i * 2 + 1] - p[i * 2 - 1];
      let ang = Math.atan2(dy, dx);
      const d = wrap(ang - prev);
      if (d > maxBend) ang = prev + maxBend;
      else if (d < -maxBend) ang = prev - maxBend;
      p[i * 2] = p[i * 2 - 2] + Math.cos(ang) * this.seg;
      p[i * 2 + 1] = p[i * 2 - 1] + Math.sin(ang) * this.seg;
      prev = ang;
    }
  }

  /** Place it straight away, settled, for a still. */
  settle() {
    for (let i = 0; i < 30; i++) this.follow();
  }

  /**
   * Draw the fish into its own small canvas, at scale S, and say where
   * that canvas goes. Fins and tail first, under the body.
   */
  render() {
    const S = this.S;
    const L = this.L;
    const p = this.pts;
    const q = this.draw;
    const rel = Math.min(1.6, this.v / L);
    const amp = L * (0.03 + 0.045 * Math.min(1, rel));

    /* The swimming wave, sideways to the spine. */
    for (let i = 0; i <= N; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(N, i + 1);
      const tx = p[i1 * 2] - p[i0 * 2];
      const ty = p[i1 * 2 + 1] - p[i0 * 2 + 1];
      const tl = Math.hypot(tx, ty) || 1;
      const u = i / N;
      const env = 0.12 + Math.pow(u, 1.7) * 0.95 - (u < 0.15 ? 0.1 : 0);
      const off = amp * env * Math.sin(this.phase - u * 2.4);
      q[i * 2] = p[i * 2] + (-ty / tl) * off;
      q[i * 2 + 1] = p[i * 2 + 1] + (tx / tl) * off;
    }

    const cx = q[(N / 2) * 2];
    const cy = q[(N / 2) * 2 + 1];
    const c = this.scratch;
    const D = c.width;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, D, D);
    ctx.setTransform(S, 0, 0, S, D / 2 - cx * S, D / 2 - cy * S);

    const v = this.variety;
    const at = (t: number) => {
      const f = t * N;
      const i = Math.min(N - 1, Math.floor(f));
      const k = f - i;
      const x = q[i * 2] + (q[i * 2 + 2] - q[i * 2]) * k;
      const y = q[i * 2 + 1] + (q[i * 2 + 3] - q[i * 2 + 1]) * k;
      /* Direction towards the tail. */
      const a = Math.atan2(q[i * 2 + 3] - q[i * 2 + 1], q[i * 2 + 2] - q[i * 2]);
      return { x, y, a };
    };

    /* Fins spread wide when it hangs still, sculling; folded back when
       it swims. */
    const open = Math.max(0, Math.min(1, 1 - rel / 1.1));
    const scull = Math.sin(this.fin) * 0.22 * (0.3 + open);
    for (const side of [-1, 1]) {
      const pe = at(0.22);
      const hw = (halfWidth(0.22) * this.Wd) / 2;
      const bx = pe.x + Math.cos(pe.a + (side * Math.PI) / 2) * hw * 0.7;
      const by = pe.y + Math.sin(pe.a + (side * Math.PI) / 2) * hw * 0.7;
      const ang = pe.a + side * (0.35 + open * 0.75 + scull * side);
      fin(ctx, bx, by, ang, L * 0.22, L * 0.13, side, v);

      const pv = at(0.52);
      const hv = (halfWidth(0.52) * this.Wd) / 2;
      const vx = pv.x + Math.cos(pv.a + (side * Math.PI) / 2) * hv * 0.6;
      const vy = pv.y + Math.sin(pv.a + (side * Math.PI) / 2) * hv * 0.6;
      fin(ctx, vx, vy, pv.a + side * (0.3 + open * 0.4 - scull * 0.5 * side), L * 0.12, L * 0.07, side, v);
    }

    /* The tail, from the end of the spine, lagging the beat. */
    {
      const i = N;
      const ta = Math.atan2(q[i * 2 + 1] - q[i * 2 - 1], q[i * 2] - q[i * 2 - 2]);
      const swing = Math.cos(this.phase - 2.4) * (0.25 + 0.25 * Math.min(1, rel));
      tail(ctx, q[i * 2], q[i * 2 + 1], ta - swing * 0.6, L * 0.3, L * 0.3, swing, v);
    }

    /* The body: the straight skin bent along the spine. */
    const skin = this.skin;
    const sh = skin.height / S / 2;
    const segS = (skin.width - 2) / N;
    const lx = new Float32Array(N + 1);
    const ly = new Float32Array(N + 1);
    const rx = new Float32Array(N + 1);
    const ry = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(N, i + 1);
      const tx = q[i1 * 2] - q[i0 * 2];
      const ty = q[i1 * 2 + 1] - q[i0 * 2 + 1];
      const tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl;
      const ny = tx / tl;
      lx[i] = q[i * 2] - nx * sh;
      ly[i] = q[i * 2 + 1] - ny * sh;
      rx[i] = q[i * 2] + nx * sh;
      ry[i] = q[i * 2 + 1] + ny * sh;
    }
    /* The nose is round; carry the skin a little past the first point
       so its tip is never cut. */
    const H = skin.height;
    for (let i = 0; i < N; i++) {
      const u0 = i * segS;
      const u1 = (i + 1) * segS + (i === N - 1 ? 2 : 0);
      tri(ctx, skin, lx[i], ly[i], lx[i + 1], ly[i + 1], rx[i], ry[i], u0, 0, u1, 0, u0, H);
      tri(ctx, skin, lx[i + 1], ly[i + 1], rx[i + 1], ry[i + 1], rx[i], ry[i], u1, 0, u1, H, u0, H);
    }

    /* Barbels: two short whiskers at the corners of the mouth. */
    const head = at(0.02);
    ctx.strokeStyle = "rgba(230,220,200,0.45)";
    ctx.lineWidth = Math.max(0.6, L * 0.006);
    for (const side of [-1, 1]) {
      const bx = head.x + Math.cos(head.a + (side * Math.PI) / 2) * this.Wd * 0.08;
      const by = head.y + Math.sin(head.a + (side * Math.PI) / 2) * this.Wd * 0.08;
      const ba = head.a + Math.PI - side * 0.9;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(
        bx + Math.cos(ba) * L * 0.03,
        by + Math.sin(ba) * L * 0.03,
        bx + Math.cos(ba + side * 0.5) * L * 0.045,
        by + Math.sin(ba + side * 0.5) * L * 0.045,
      );
      ctx.stroke();
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return { cx, cy, D };
  }
}

/* One triangle of the skin mapped onto one triangle of the bent body.
   The clip is pushed out half a pixel so neighbours overlap and no
   seam shows between them. */
function tri(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
) {
  const mx = (x0 + x1 + x2) / 3;
  const my = (y0 + y1 + y2) / 3;
  const grow = (x: number, y: number) => {
    const dx = x - mx;
    const dy = y - my;
    const d = Math.hypot(dx, dy) || 1;
    return [x + (dx / d) * 0.6, y + (dy / d) * 0.6];
  };
  const [ax, ay] = grow(x0, y0);
  const [bx, by] = grow(x1, y1);
  const [cx, cy] = grow(x2, y2);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.closePath();
  ctx.clip();
  const det = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
  if (Math.abs(det) < 1e-6) {
    ctx.restore();
    return;
  }
  const a = ((x1 - x0) * (v2 - v0) - (x2 - x0) * (v1 - v0)) / det;
  const b = ((y1 - y0) * (v2 - v0) - (y2 - y0) * (v1 - v0)) / det;
  const c = ((x2 - x0) * (u1 - u0) - (x1 - x0) * (u2 - u0)) / det;
  const d = ((y2 - y0) * (u1 - u0) - (y1 - y0) * (u2 - u0)) / det;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;
  ctx.transform(a, b, c, d, e, f);
  /* Only the strip of skin this triangle covers, not the whole skin. */
  const s0 = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 2);
  const s1 = Math.min(img.width, Math.ceil(Math.max(u0, u1, u2)) + 2);
  ctx.drawImage(img, s0, 0, s1 - s0, img.height, s0, 0, s1 - s0, img.height);
  ctx.restore();
}

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

/* A paired fin: a rounded fan from a narrow root, thin enough to see the
   water through, with its rays. */
function fin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  len: number,
  wid: number,
  side: number,
  v: Variety,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(1, side);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, rgba(v.finRoot, 0.75));
  g.addColorStop(0.55, rgba(v.finRoot, 0.5));
  g.addColorStop(1, rgba(v.finTip, 0.28));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -wid * 0.12);
  ctx.quadraticCurveTo(len * 0.55, -wid * 0.05, len * 0.95, wid * 0.25);
  ctx.quadraticCurveTo(len * 1.05, wid * 0.7, len * 0.7, wid * 0.85);
  ctx.quadraticCurveTo(len * 0.3, wid * 0.7, 0, wid * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(v.finTip, 0.22);
  ctx.lineWidth = Math.max(0.5, len * 0.012);
  for (let k = 0; k < 6; k++) {
    const f = k / 5;
    ctx.beginPath();
    ctx.moveTo(0, wid * 0.03);
    ctx.lineTo(len * (0.95 - f * 0.3), wid * (0.25 + f * 0.6));
    ctx.stroke();
  }
  ctx.restore();
}

/* The tail: two lobes and a notch between them, bending with the beat
   and fluttering at the edges. */
function tail(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  a: number,
  len: number,
  wid: number,
  swing: number,
  v: Variety,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  const bend = swing * wid * 0.5;
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, rgba(v.finRoot, 0.82));
  g.addColorStop(0.45, rgba(v.finRoot, 0.55));
  g.addColorStop(1, rgba(v.finTip, 0.25));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-len * 0.04, -wid * 0.1);
  ctx.bezierCurveTo(len * 0.35, -wid * 0.16 + bend * 0.3, len * 0.7, -wid * 0.42 + bend, len * 1.02, -wid * 0.56 + bend * 1.3);
  ctx.quadraticCurveTo(len * 0.86, -wid * 0.18 + bend, len * 0.66, bend * 0.9);
  ctx.quadraticCurveTo(len * 0.86, wid * 0.18 + bend, len * 1.0, wid * 0.56 + bend * 1.3);
  ctx.bezierCurveTo(len * 0.7, wid * 0.42 + bend, len * 0.35, wid * 0.16 + bend * 0.3, -len * 0.04, wid * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(v.finTip, 0.2);
  ctx.lineWidth = Math.max(0.5, len * 0.01);
  for (let k = -4; k <= 4; k++) {
    if (k === 0) continue;
    const f = k / 4;
    ctx.beginPath();
    ctx.moveTo(0, f * wid * 0.06);
    ctx.quadraticCurveTo(len * 0.5, f * wid * 0.25 + bend * 0.5, len * (0.98 - (1 - Math.abs(f)) * 0.28), f * wid * 0.54 + bend * 1.2);
    ctx.stroke();
  }
  ctx.restore();
}
