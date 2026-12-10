"use client";

import { useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { woodcuts } from "@/data/woodcuts";
import { BAREN, BH, Block, BW, GOUGE, M, PH, PW, ROLLER, type Tool } from "./block";
import * as A from "./sound";
import styles from "./woodcut.module.css";

/**
 * Day 14 — a woodcut, carved, inked, pressed and pulled.
 *
 * The four things a printmaker does, in the order she does them, each
 * with its own tool under the hand. Carve: a gouge pushed through the
 * wood clears what should print white, chips curling off ahead of it.
 * Ink: a brayer rolled over the block leaves ink on what is still
 * standing and none in the cuts, streaky until it has been over a few
 * times. Press: a sheet of washi laid on, and a baren rubbed over the
 * back of it, the print showing through the paper where it has been
 * rubbed and nowhere else. Pull: lift a corner and peel it back, and
 * the print is on the underside, the right way round.
 *
 * What comes out is what was done: a print rubbed in a hurry is pale
 * at the edges, a block inked once is streaked, and the second print
 * off the same inking is a ghost of the first.
 */

type Step = "carve" | "ink" | "press" | "peel" | "pulled";

const INKS = [
  { id: "sumi", name: "Black", css: "#1c1a1b" },
  { id: "shu", name: "Vermilion", css: "#c33a22" },
  { id: "ai", name: "Indigo", css: "#22335c" },
] as const;

const TOOLS: { id: Tool; name: string }[] = [
  { id: "v", name: "V gouge" },
  { id: "u", name: "U gouge" },
  { id: "flat", name: "Flat chisel" },
];

const HINT: Record<Step, string> = {
  carve: "Carve away what should print white",
  ink: "Roll ink over the block",
  press: "Rub the paper with the baren",
  peel: "Lift a corner and peel",
  pulled: "",
};

type Pt = { x: number; y: number };
type Chip = { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; va: number; r: number; age: number };

export default function WoodcutBench({
  embedded = false,
  still = false,
}: {
  embedded?: boolean;
  /** A still for the wall: a block cut and inked, the print half off. */
  still?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const api = useRef<{
    go: (s: Step) => void;
    tool: (t: Tool) => void;
    ink: (css: string) => void;
    again: () => void;
    fresh: () => void;
  } | null>(null);
  const [step, setStep] = useState<Step>("carve");
  const [tool, setTool] = useState<Tool>("u");
  const [ink, setInk] = useState<string>(INKS[0].css);
  const [prints, setPrints] = useState(0);
  const [gallery, setGallery] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const cv = canvasRef.current;
    if (!stage || !cv) return;
    const ctx = cv.getContext("2d")!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const block = new Block(7);

    const S = {
      step: "carve" as Step,
      tool: "u" as Tool,
      color: INKS[0].css as string,
      dirty: true,
      printDirty: true,
      /** paper coming down, 0..1 */
      drop: 1,
      /** the pulled print settling, 0..1 */
      settle: 1,
      /** the peel: which corner, where it is now, and where it is going */
      corner: null as Pt | null,
      P: null as Pt | null,
      anim: null as null | { from: Pt; to: Pt; t: number; dur: number; done: () => void },
      grab: { x: 0, y: 0 },
      hover: null as Pt | null,
      hoverMouse: false,
      active: -1,
      last: null as Pt | null,
      lastT: 0,
      strokeLen: 0,
      angle: -Math.PI / 2,
      axis: 0,
      spin: 0,
      chips: [] as Chip[],
    };

    let W = 0;
    let H = 0;
    let G = 1;
    /* the paper's box on screen, and the scale from block units */
    let k = 1;
    let px = 0;
    let py = 0;

    const layout = () => {
      const w = stage.offsetWidth;
      const h = stage.offsetHeight;
      if (!w || !h) return;
      W = w;
      H = h;
      G = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * G);
      cv.height = Math.round(H * G);
      const top = still ? 10 : 84;
      const bottom = still ? 10 : (barRef.current?.offsetHeight ?? 64) + 18;
      const side = still ? 10 : 18;
      k = Math.min((W - side * 2) / PW, (H - top - bottom) / PH);
      px = (W - PW * k) / 2;
      py = top + (H - top - bottom - PH * k) / 2;
      S.dirty = true;
    };

    /* block units <-> stage */
    const bx0 = () => px + M * k;
    const by0 = () => py + M * k;
    const toBlock = (p: Pt): Pt => ({ x: (p.x - bx0()) / k, y: (p.y - by0()) / k });
    const toStage = (x: number, y: number): Pt => ({ x: bx0() + x * k, y: by0() + y * k });

    /* --- drawing --------------------------------------------------- */

    const drawBlock = () => {
      const x = bx0();
      const y = by0();
      const w = BW * k;
      const h = BH * k;
      const T = Math.max(5, 16 * k);
      ctx.save();
      ctx.shadowColor = "rgba(50,36,20,0.35)";
      ctx.shadowBlur = 26 * k + 6;
      ctx.shadowOffsetY = 10 * k + 3;
      ctx.fillStyle = "#7d5634";
      ctx.fillRect(x, y, w, h + T);
      ctx.restore();
      /* the end grain along the near edge */
      const side = ctx.createLinearGradient(0, y + h, 0, y + h + T);
      side.addColorStop(0, "#a2764a");
      side.addColorStop(1, "#6e4a2b");
      ctx.fillStyle = side;
      ctx.fillRect(x, y + h, w, T);
      ctx.drawImage(block.out, x, y, w, h);
      ctx.strokeStyle = "rgba(255,240,210,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    };

    const paperFace = (bleed: number) => {
      ctx.drawImage(block.paper, px, py, PW * k, PH * k);
      if (bleed > 0) {
        ctx.globalAlpha = bleed;
        ctx.drawImage(block.print, bx0(), by0(), BW * k, BH * k);
        ctx.globalAlpha = 1;
      }
    };

    const drawPaperDown = () => {
      const t = S.drop;
      const e = 1 - Math.pow(1 - t, 3);
      ctx.save();
      const lift = 1 - e;
      ctx.globalAlpha = Math.min(1, t * 2.5);
      ctx.translate(W / 2, py + (PH * k) / 2 - lift * 26);
      ctx.scale(1 + lift * 0.035, 1 + lift * 0.035);
      ctx.translate(-W / 2, -(py + (PH * k) / 2));
      ctx.shadowColor = `rgba(40,30,20,${0.12 + lift * 0.2})`;
      ctx.shadowBlur = 6 + lift * 40;
      ctx.shadowOffsetY = 2 + lift * 20;
      ctx.fillStyle = "#f4efe3";
      ctx.fillRect(px + 4, py + 4, PW * k - 8, PH * k - 8);
      ctx.shadowColor = "transparent";
      /* Washi is thin: the block shows through, faintly. */
      ctx.globalAlpha *= 0.9;
      paperFace(0);
      ctx.globalAlpha = Math.min(1, t * 2.5);
      ctx.globalAlpha *= 0.5;
      ctx.drawImage(block.print, bx0(), by0(), BW * k, BH * k);
      ctx.restore();
    };

    /* the paper's corners on screen */
    const corners = (): Pt[] => [
      { x: px, y: py },
      { x: px + PW * k, y: py },
      { x: px + PW * k, y: py + PH * k },
      { x: px, y: py + PH * k },
    ];

    /** The paper's rectangle cut by the fold, on one side of it. */
    const half = (Mx: number, My: number, nx: number, ny: number, lifted: boolean) => {
      const out: Pt[] = [];
      const cs = corners();
      const side = (p: Pt) => (p.x - Mx) * nx + (p.y - My) * ny;
      for (let i = 0; i < 4; i++) {
        const a = cs[i];
        const b = cs[(i + 1) % 4];
        const sa = side(a);
        const sb = side(b);
        const ina = lifted ? sa < 0 : sa >= 0;
        const inb = lifted ? sb < 0 : sb >= 0;
        if (ina) out.push(a);
        if (ina !== inb) {
          const t = sa / (sa - sb);
          out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        }
      }
      return out;
    };

    const poly = (ps: Pt[]) => {
      ctx.beginPath();
      ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
    };

    const drawPeel = (C: Pt, P: Pt) => {
      const dx = P.x - C.x;
      const dy = P.y - C.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.5) {
        drawPaperDown();
        return;
      }
      const nx = dx / d;
      const ny = dy / d;
      const Mx = (C.x + P.x) / 2;
      const My = (C.y + P.y) / 2;
      const flat = half(Mx, My, nx, ny, false);
      const lifted = half(Mx, My, nx, ny, true);
      const refl = (p: Pt) => {
        const s = 2 * ((p.x - Mx) * nx + (p.y - My) * ny);
        return { x: p.x - s * nx, y: p.y - s * ny };
      };

      /* What is still down. */
      if (flat.length > 2) {
        ctx.save();
        poly(flat);
        ctx.clip();
        ctx.globalAlpha = 0.9;
        paperFace(0);
        ctx.globalAlpha = 0.5;
        ctx.drawImage(block.print, bx0(), by0(), BW * k, BH * k);
        ctx.globalAlpha = 1;
        /* in the lee of the lifted flap */
        const sh = ctx.createLinearGradient(Mx, My, Mx + nx * 60, My + ny * 60);
        sh.addColorStop(0, "rgba(40,28,15,0.22)");
        sh.addColorStop(1, "rgba(40,28,15,0)");
        ctx.fillStyle = sh;
        poly(flat);
        ctx.fill();
        ctx.restore();
      }
      if (lifted.length < 3) return;
      const flap = lifted.map(refl);

      /* The flap's shadow, cast down and away from the fold. */
      ctx.save();
      ctx.shadowColor = "rgba(40,28,15,0.35)";
      ctx.shadowBlur = 18 + Math.min(30, d * 0.08);
      ctx.shadowOffsetX = nx * Math.min(16, d * 0.04);
      ctx.shadowOffsetY = ny * Math.min(16, d * 0.04) + 6;
      ctx.fillStyle = "#efe9dc";
      poly(flap);
      ctx.fill();
      ctx.restore();

      /* The flap: the underside of the paper, with the print on it. */
      ctx.save();
      const a = 1 - 2 * nx * nx;
      const b = -2 * nx * ny;
      const dd = 1 - 2 * ny * ny;
      const md = Mx * nx + My * ny;
      ctx.transform(a, b, b, dd, 2 * md * nx, 2 * md * ny);
      poly(lifted);
      ctx.clip();
      paperFace(1);
      ctx.restore();

      /* the curl, light along the fold */
      ctx.save();
      poly(flap);
      ctx.clip();
      const cg = ctx.createLinearGradient(Mx, My, Mx - nx * 90, My - ny * 90);
      cg.addColorStop(0, "rgba(255,255,255,0.45)");
      cg.addColorStop(0.25, "rgba(255,255,255,0.08)");
      cg.addColorStop(1, "rgba(120,100,70,0.08)");
      ctx.fillStyle = cg;
      poly(flap);
      ctx.fill();
      ctx.restore();
    };

    const drawPulled = () => {
      const t = S.settle;
      const e = 1 - Math.pow(1 - t, 3);
      const cx = px + (PW * k) / 2;
      const cy = py + (PH * k) / 2;
      ctx.save();
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.translate(cx, cy + (1 - e) * 14);
      ctx.rotate((1 - e) * 0.03 - 0.006);
      ctx.translate(-cx, -cy);
      ctx.shadowColor = "rgba(40,30,20,0.2)";
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = "#f4efe3";
      ctx.fillRect(px + 4, py + 4, PW * k - 8, PH * k - 8);
      ctx.shadowColor = "transparent";
      /* Turned over: the block's mirror, which is the picture. */
      ctx.translate(cx, 0);
      ctx.scale(-1, 1);
      ctx.translate(-cx, 0);
      paperFace(1);
      ctx.restore();
    };

    const drawChips = (dt: number) => {
      const alive: Chip[] = [];
      for (const c of S.chips) {
        c.age += dt;
        if (c.z > 0 || c.vz > 0) {
          c.vz -= 900 * dt;
          c.z += c.vz * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.a += c.va * dt;
          if (c.z <= 0) {
            c.z = 0;
            c.vz = c.vz < -120 ? -c.vz * 0.25 : 0;
            c.vx *= 0.35;
            c.vy *= 0.35;
            c.va *= 0.3;
          }
        }
        const life = S.step === "carve" ? 7 : 0.6;
        const fade = Math.max(0, Math.min(1, (life - c.age) / 0.8));
        if (fade <= 0) continue;
        alive.push(c);
        const p = toStage(c.x, c.y - c.z * 0.4);
        const s = toStage(c.x + c.z * 0.25, c.y + c.z * 0.3);
        const r = c.r * k;
        ctx.globalAlpha = fade * 0.25;
        ctx.strokeStyle = "#3a2410";
        ctx.lineWidth = Math.max(1, 2.4 * k);
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, c.a, c.a + 4.4);
        ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = "#e9d2a8";
        ctx.lineWidth = Math.max(1.2, 3 * k);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, c.a, c.a + 4.4);
        ctx.stroke();
        ctx.strokeStyle = "rgba(150,105,60,0.7)";
        ctx.lineWidth = Math.max(0.6, 1 * k);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 1 * k, c.a + 0.3, c.a + 4);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      S.chips = alive;
    };

    /* --- the tools, drawn where the hand is ------------------------- */

    const drawGouge = (p: Pt) => {
      const u = k;
      const back = S.angle + Math.PI;
      const w = Math.max(6, GOUGE[S.tool] + 5) * u;
      ctx.save();
      /* its shadow, further off the higher the handle */
      ctx.save();
      ctx.translate(p.x + 6 * u, p.y + 10 * u);
      ctx.rotate(back);
      ctx.fillStyle = "rgba(40,26,12,0.22)";
      ctx.beginPath();
      ctx.moveTo(0, -w / 2);
      ctx.lineTo(110 * u, -w / 2);
      ctx.lineTo(250 * u, -22 * u);
      ctx.lineTo(260 * u, 22 * u);
      ctx.lineTo(110 * u, w / 2);
      ctx.lineTo(0, w / 2);
      ctx.fill();
      ctx.restore();

      ctx.translate(p.x, p.y);
      ctx.rotate(back);
      /* steel */
      const st = ctx.createLinearGradient(0, -w / 2, 0, w / 2);
      st.addColorStop(0, "#6d7378");
      st.addColorStop(0.45, "#e4e8ea");
      st.addColorStop(1, "#5b6166");
      ctx.fillStyle = st;
      ctx.beginPath();
      if (S.tool === "v") {
        ctx.moveTo(0, 0);
        ctx.lineTo(14 * u, -w / 2);
      } else if (S.tool === "u") {
        ctx.moveTo(4 * u, -w / 2);
        ctx.quadraticCurveTo(-3 * u, 0, 4 * u, w / 2);
        ctx.moveTo(4 * u, -w / 2);
      } else {
        ctx.moveTo(0, -w / 2);
      }
      ctx.lineTo(96 * u, -w / 2);
      ctx.lineTo(96 * u, w / 2);
      ctx.lineTo(S.tool === "v" ? 14 * u : S.tool === "u" ? 4 * u : 0, w / 2);
      if (S.tool === "u") ctx.quadraticCurveTo(-3 * u, 0, 4 * u, -w / 2);
      ctx.closePath();
      ctx.fill();
      /* the bevel */
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.fillRect(4 * u, -w / 2, 16 * u, w);
      /* ferrule */
      const fe = ctx.createLinearGradient(0, -14 * u, 0, 14 * u);
      fe.addColorStop(0, "#7a5a22");
      fe.addColorStop(0.5, "#e2c06a");
      fe.addColorStop(1, "#6d4f1c");
      ctx.fillStyle = fe;
      ctx.fillRect(92 * u, -13 * u, 16 * u, 26 * u);
      /* handle: a mushroom of wood */
      const hd = ctx.createLinearGradient(0, -26 * u, 0, 26 * u);
      hd.addColorStop(0, "#7c4f27");
      hd.addColorStop(0.4, "#c78f57");
      hd.addColorStop(1, "#6a421f");
      ctx.fillStyle = hd;
      ctx.beginPath();
      ctx.moveTo(108 * u, -13 * u);
      ctx.bezierCurveTo(150 * u, -15 * u, 190 * u, -22 * u, 210 * u, -28 * u);
      ctx.arc(222 * u, 0, 29 * u, -1.9, 1.9);
      ctx.bezierCurveTo(190 * u, 22 * u, 150 * u, 15 * u, 108 * u, 13 * u);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawBrayer = (p: Pt) => {
      const u = k;
      const L = ROLLER * u;
      const D = 46 * u;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(S.axis);
      /* the handle comes back towards you, whichever way it rolls */
      const flip = Math.cos(S.axis) >= 0 ? 1 : -1;
      ctx.scale(1, flip);
      /* shadow */
      ctx.fillStyle = "rgba(30,20,10,0.22)";
      ctx.fillRect(-L / 2 + 6 * u, -D / 2 + 12 * u, L, D);
      ctx.fillRect(-9 * u + 8 * u, 60 * u, 18 * u, 130 * u);
      /* frame */
      ctx.strokeStyle = "#8b9196";
      ctx.lineWidth = 5 * u;
      ctx.beginPath();
      ctx.moveTo(-L / 2 - 4 * u, 0);
      ctx.lineTo(-L / 2 - 4 * u, 18 * u);
      ctx.lineTo(0, 64 * u);
      ctx.lineTo(L / 2 + 4 * u, 18 * u);
      ctx.lineTo(L / 2 + 4 * u, 0);
      ctx.stroke();
      /* handle */
      const hd = ctx.createLinearGradient(-11 * u, 0, 11 * u, 0);
      hd.addColorStop(0, "#6a421f");
      hd.addColorStop(0.45, "#c99258");
      hd.addColorStop(1, "#6a421f");
      ctx.fillStyle = hd;
      ctx.beginPath();
      ctx.roundRect(-11 * u, 60 * u, 22 * u, 120 * u, 10 * u);
      ctx.fill();
      /* the roller: rubber, and the ink on it */
      const rg = ctx.createLinearGradient(0, -D / 2, 0, D / 2);
      rg.addColorStop(0, "#151515");
      rg.addColorStop(0.35, "#4a4a4c");
      rg.addColorStop(0.55, "#2a2a2b");
      rg.addColorStop(1, "#0d0d0d");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.roundRect(-L / 2, -D / 2, L, D, 5 * u);
      ctx.fill();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = S.color;
      ctx.beginPath();
      ctx.roundRect(-L / 2 + 3 * u, -D / 2 + 2 * u, L - 6 * u, D - 4 * u, 4 * u);
      ctx.fill();
      ctx.globalAlpha = 1;
      /* sheen, turning with it */
      const ph = (S.spin % 1) * D;
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(-L / 2 + 3 * u, -D / 2 + 6 * u, L - 6 * u, 3 * u);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(-L / 2 + 3 * u, -D / 2 + ph, L - 6 * u, 2 * u);
      ctx.restore();
    };

    const drawBaren = (p: Pt) => {
      const u = k;
      const R = BAREN * u;
      ctx.save();
      ctx.fillStyle = "rgba(30,20,10,0.22)";
      ctx.beginPath();
      ctx.arc(p.x + 8 * u, p.y + 12 * u, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.translate(p.x, p.y);
      ctx.rotate(S.spin * 0.6);
      /* the bamboo sheath, twisted up over the top */
      const g = ctx.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
      g.addColorStop(0, "#d8b985");
      g.addColorStop(0.7, "#b38c55");
      g.addColorStop(1, "#7f5d31");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(90,60,25,0.35)";
      ctx.lineWidth = Math.max(0.6, 1.2 * u);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95);
        ctx.quadraticCurveTo(Math.cos(a + 0.5) * R * 0.5, Math.sin(a + 0.5) * R * 0.5, 0, 0);
        ctx.stroke();
      }
      /* the knot you hold it by */
      const kn = ctx.createLinearGradient(0, -R * 0.14, 0, R * 0.14);
      kn.addColorStop(0, "#8a6534");
      kn.addColorStop(0.5, "#e0c48f");
      kn.addColorStop(1, "#7a5629");
      ctx.fillStyle = kn;
      ctx.beginPath();
      ctx.roundRect(-R * 0.82, -R * 0.13, R * 1.64, R * 0.26, R * 0.13);
      ctx.fill();
      ctx.strokeStyle = "rgba(90,60,25,0.45)";
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(i * R * 0.12 - R * 0.05, -R * 0.12);
        ctx.lineTo(i * R * 0.12 + R * 0.05, R * 0.12);
        ctx.stroke();
      }
      ctx.restore();
    };

    let last = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      if (!W) return;

      if (S.drop < 1) S.drop = Math.min(1, S.drop + dt / (calm ? 0.01 : 0.45));
      if (S.settle < 1) S.settle = Math.min(1, S.settle + dt / (calm ? 0.01 : 0.5));
      if (S.anim) {
        const a = S.anim;
        a.t = Math.min(1, a.t + dt / a.dur);
        const e = 1 - Math.pow(1 - a.t, 3);
        S.P = { x: a.from.x + (a.to.x - a.from.x) * e, y: a.from.y + (a.to.y - a.from.y) * e };
        if (a.t >= 1) {
          S.anim = null;
          a.done();
        }
      }

      if (S.dirty) {
        block.compose(S.color);
        S.dirty = false;
      }
      if (S.printDirty) {
        block.composePrint(S.color);
        S.printDirty = false;
      }

      ctx.setTransform(G, 0, 0, G, 0, 0);
      ctx.clearRect(0, 0, W, H);

      if (S.step !== "pulled") drawBlock();
      if (S.step === "carve" || S.step === "ink") drawChips(dt);
      if (S.step === "press") drawPaperDown();
      if (S.step === "peel") {
        const C = S.corner ?? corners()[2];
        let P = S.P;
        if (!P) {
          /* the near corner lifts a little, asking to be taken */
          const toward = { x: px + (PW * k) / 2 - C.x, y: py + (PH * k) / 2 - C.y };
          const n = Math.hypot(toward.x, toward.y) || 1;
          const lift = calm ? 22 : 18 + Math.sin(now / 380) * 6;
          P = { x: C.x + (toward.x / n) * lift, y: C.y + (toward.y / n) * lift };
        }
        drawPeel(C, P);
      }
      if (S.step === "pulled") drawPulled();

      const show = S.hover && (S.hoverMouse || S.active !== -1);
      if (show && S.hover) {
        if (S.step === "carve") drawGouge(S.hover);
        else if (S.step === "ink") drawBrayer(S.hover);
        else if (S.step === "press" && S.drop >= 1) drawBaren(S.hover);
      }
    };

    /* --- the still, for the wall ----------------------------------- */

    const paintStill = () => {
      layout();
      while (block.autoCarve(20));
      for (let i = 0; i < 4; i++) autoInk();
      ctx2dFill(block.press);
      S.dirty = true;
      S.printDirty = true;
      S.step = "peel";
      const C = corners()[2];
      S.corner = C;
      S.P = { x: C.x - PW * k * 0.62, y: C.y - PH * k * 0.5 };
      frame(performance.now());
    };

    const ctx2dFill = (c: HTMLCanvasElement) => {
      const x = c.getContext("2d")!;
      x.fillStyle = "#000";
      x.fillRect(0, 0, c.width, c.height);
    };

    /* --- what the keyboard (and the wall) does for you ------------- */

    const autoInk = () => {
      for (const cx of [BW * 0.22, BW * 0.5, BW * 0.78]) {
        block.roll(cx, -40, cx + 6, BH + 40, 0, 0.32);
      }
      for (const cy of [BH * 0.2, BH * 0.5, BH * 0.8]) {
        block.roll(-40, cy, BW + 40, cy + 4, Math.PI / 2, 0.22);
      }
    };

    const autoRub = () => {
      for (let y = 30; y < BH; y += 60) {
        for (let x = 30; x < BW; x += 30) {
          block.rub(x, y, x + 12 * Math.cos(x * 0.3), y + 12 * Math.sin(x * 0.3), 0.35);
        }
      }
    };

    /* --- moving between steps -------------------------------------- */

    const go = (s: Step) => {
      if (s === "press") {
        block.clearPress();
        S.drop = 0;
        A.sheet(false);
      }
      if (s === "peel") {
        S.corner = null;
        S.P = null;
      }
      if (s === "carve" || s === "ink") block.clearPress();
      S.step = s;
      S.printDirty = true;
      S.dirty = true;
      setStep(s);
    };

    const pull = () => {
      A.sheet(true);
      S.settle = 0;
      S.corner = null;
      S.P = null;
      block.takeInk();
      S.dirty = true;
      S.step = "pulled";
      setStep("pulled");
      setPrints((n) => n + 1);
    };

    api.current = {
      go,
      tool: (t) => {
        S.tool = t;
        setTool(t);
      },
      ink: (css) => {
        S.color = css;
        S.dirty = true;
        S.printDirty = true;
        setInk(css);
      },
      again: () => go("ink"),
      fresh: () => {
        block.reset();
        S.chips = [];
        setPrints(0);
        go("carve");
      },
    };

    /* --- hands ------------------------------------------------------ */

    const local = (e: PointerEvent): Pt => {
      const r = stage.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * W) / (r.width || 1), y: ((e.clientY - r.top) * H) / (r.height || 1) };
    };

    const finishPeel = () => {
      const C = S.corner!;
      const cs = corners();
      const O = cs[(cs.findIndex((c) => c.x === C.x && c.y === C.y) + 2) % 4];
      const from = S.P ?? C;
      const to = { x: C.x + (O.x - C.x) * 2.08, y: C.y + (O.y - C.y) * 2.08 };
      S.anim = { from, to, t: 0, dur: calm ? 0.01 : 0.5, done: pull };
    };

    const onDown = (e: PointerEvent) => {
      if (S.active !== -1) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (S.step === "pulled" || S.anim) return;
      A.wake();
      const p = local(e);
      S.hover = p;
      S.hoverMouse = e.pointerType === "mouse";
      if (S.step === "peel") {
        const inPaper = p.x > px - 30 && p.x < px + PW * k + 30 && p.y > py - 30 && p.y < py + PH * k + 30;
        if (!inPaper) return;
        const cs = corners();
        let C = cs[0];
        for (const c of cs) if (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(C.x - p.x, C.y - p.y)) C = c;
        S.corner = C;
        /* the corner as it stood when you took it, so it does not jump */
        const P0 = S.P ?? C;
        S.grab = { x: P0.x - p.x, y: P0.y - p.y };
        if (Math.hypot(P0.x - p.x, P0.y - p.y) > 120) S.grab = { x: 0, y: 0 };
        S.P = { x: p.x + S.grab.x, y: p.y + S.grab.y };
      }
      if (S.step === "press" && S.drop < 1) return;
      e.preventDefault();
      stage.setPointerCapture?.(e.pointerId);
      S.active = e.pointerId;
      S.last = toBlock(p);
      S.lastT = performance.now();
      S.strokeLen = 0;
      if (S.step === "press") block.rub(S.last.x, S.last.y, S.last.x, S.last.y, 0.08);
      S.printDirty = true;
    };

    const onMove = (e: PointerEvent) => {
      const p = local(e);
      if (e.pointerType === "mouse") {
        S.hover = p;
        S.hoverMouse = true;
      }
      if (e.pointerId !== S.active || !S.last) return;
      S.hover = p;
      if (S.step === "peel") {
        S.P = { x: p.x + S.grab.x, y: p.y + S.grab.y };
        return;
      }
      const b = toBlock(p);
      const dx = b.x - S.last.x;
      const dy = b.y - S.last.y;
      const d = Math.hypot(dx, dy);
      const minStep = S.step === "carve" ? 2 : 3;
      if (d < minStep) return;
      const now = performance.now();
      const speed = d / Math.max(8, now - S.lastT);
      S.lastT = now;
      const ang = Math.atan2(dy, dx);

      if (S.step === "carve") {
        /* the tool turns to the way it is pushed, not all at once */
        const diff = Math.atan2(Math.sin(ang - S.angle), Math.cos(ang - S.angle));
        S.angle += diff * 0.35;
        const w0 = GOUGE[S.tool];
        /* in at a shallow angle, so the first few millimetres are narrow */
        const taper = Math.min(1, 0.35 + S.strokeLen / 14);
        const across = Math.abs(Math.cos(ang));
        const w = w0 * taper * (1 + (Math.random() - 0.5) * 0.12 * across);
        block.carve(S.last.x, S.last.y, b.x, b.y, w, S.tool);
        S.strokeLen += d;
        /* chips curl off ahead of the blade */
        const want = S.tool === "flat" ? 0.7 : S.tool === "u" ? 0.45 : 0.25;
        if (Math.random() < want * Math.min(1, d / 6) && S.chips.length < 160) {
          const cos = Math.cos(ang);
          const sin = Math.sin(ang);
          const side = (Math.random() - 0.5) * 2;
          const sp = 120 + Math.random() * 260;
          S.chips.push({
            x: b.x,
            y: b.y,
            z: 2,
            vx: cos * sp - sin * side * 120,
            vy: sin * sp + cos * side * 120,
            vz: 140 + Math.random() * 220,
            a: Math.random() * Math.PI * 2,
            va: (Math.random() - 0.5) * 18,
            r: w0 * (0.3 + Math.random() * 0.25) + 1.5,
            age: 0,
          });
        }
        A.level("carve", 0.35 + speed * 1.2);
      } else if (S.step === "ink") {
        /* the roller's axis is across the way it rolls; back and forth
           is the same axis */
        const want = ang + Math.PI / 2;
        const diff = Math.atan2(Math.sin(2 * (want - S.axis)), Math.cos(2 * (want - S.axis))) / 2;
        S.axis += diff * 0.4;
        S.spin += d / 46;
        block.roll(S.last.x, S.last.y, b.x, b.y, S.axis, 0.3);
        A.level("roll", 0.3 + speed * 1.4);
      } else if (S.step === "press") {
        S.spin += d / 160;
        block.rub(S.last.x, S.last.y, b.x, b.y, 0.06);
        S.printDirty = true;
        A.level("rub", 0.3 + speed * 1.2);
      }
      S.dirty = true;
      S.last = b;
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== S.active) return;
      S.active = -1;
      S.last = null;
      A.hush();
      if (e.pointerType !== "mouse") S.hover = null;
      if (S.step === "peel" && S.corner && S.P) {
        const pulled = Math.hypot(S.P.x - S.corner.x, S.P.y - S.corner.y);
        const diag = Math.hypot(PW * k, PH * k);
        if (pulled > diag * 0.42) finishPeel();
        else S.anim = { from: S.P, to: S.corner, t: 0, dur: calm ? 0.01 : 0.35, done: () => (S.P = null) };
      }
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && S.active === -1) S.hover = null;
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target !== stage) return;
      e.preventDefault();
      if (S.step === "carve") block.autoCarve();
      else if (S.step === "ink") autoInk();
      else if (S.step === "press") autoRub();
      else if (S.step === "peel" && !S.anim) {
        S.corner = corners()[2];
        S.P = S.P ?? S.corner;
        finishPeel();
      }
      S.dirty = true;
      S.printDirty = true;
    };

    const ro = new ResizeObserver(() => {
      layout();
      if (still) frame(performance.now());
    });
    ro.observe(stage);
    let visible = true;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(stage);

    let raf = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || document.hidden) {
        last = now;
        return;
      }
      frame(now);
    };

    if (still) {
      paintStill();
    } else {
      layout();
      stage.addEventListener("pointerdown", onDown);
      stage.addEventListener("pointermove", onMove);
      stage.addEventListener("pointerup", onUp);
      stage.addEventListener("pointercancel", onUp);
      stage.addEventListener("pointerleave", onLeave);
      stage.addEventListener("keydown", onKey);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      A.hush();
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("keydown", onKey);
      api.current = null;
    };
  }, [still]);

  const steps: { id: Step; label: string }[] = [
    { id: "carve", label: "Carve" },
    { id: "ink", label: "Ink" },
    { id: "press", label: "Press" },
    { id: "peel", label: "Pull" },
  ];
  const at = step === "pulled" ? 4 : steps.findIndex((s) => s.id === step);

  return (
    <div
      className={styles.bench}
      data-embedded={embedded ? "" : undefined}
      data-still={still ? "" : undefined}
      data-step={step}
    >
      <div
        ref={stageRef}
        className={styles.stage}
        {...(still
          ? { role: "img", "aria-label": "A carved and inked woodblock, a print of a moon over hills being peeled off it" }
          : {
              role: "application",
              tabIndex: 0,
              "aria-label": `Woodcut bench, ${step === "pulled" ? "print pulled" : HINT[step].toLowerCase()}. Drag to use the tool; Enter does a stretch of it for you.`,
            })}
      >
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      </div>

      {!still && (
        <>
          {!embedded && <BackLink className={styles.back} />}
          <ol className={styles.steps} aria-label="Steps">
            {steps.map((s, i) => (
              <li key={s.id} data-on={i === at ? "" : undefined} data-done={i < at ? "" : undefined}>
                {s.label}
              </li>
            ))}
          </ol>
          {woodcuts.length > 0 && (
            <button type="button" className={styles.galleryOpen} onClick={() => setGallery(true)}>
              My woodcuts
            </button>
          )}
          <p className={`${styles.hint} bit`} aria-live="polite">
            {step === "pulled" ? `Print ${prints}${prints > 1 ? ", off a fresh inking" : ""}` : HINT[step]}
          </p>

          <div ref={barRef} className={styles.bar}>
            {step === "carve" && (
              <>
                <div className={styles.group} role="radiogroup" aria-label="Tool">
                  {TOOLS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tool === t.id}
                      className={styles.tool}
                      title={t.name}
                      onClick={() => api.current?.tool(t.id)}
                    >
                      <GougeIcon kind={t.id} />
                      <span className={styles.sr}>{t.name}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className={styles.next} onClick={() => api.current?.go("ink")}>
                  Ink it
                </button>
              </>
            )}
            {step === "ink" && (
              <>
                <div className={styles.group} role="radiogroup" aria-label="Ink">
                  {INKS.map((i) => (
                    <button
                      key={i.id}
                      type="button"
                      role="radio"
                      aria-checked={ink === i.css}
                      className={styles.tool}
                      title={i.name}
                      onClick={() => api.current?.ink(i.css)}
                    >
                      <span className={styles.swatch} style={{ background: i.css }} />
                      <span className={styles.sr}>{i.name}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className={styles.quiet} onClick={() => api.current?.go("carve")}>
                  Carve
                </button>
                <button type="button" className={styles.next} onClick={() => api.current?.go("press")}>
                  Lay paper
                </button>
              </>
            )}
            {step === "press" && (
              <button type="button" className={styles.next} onClick={() => api.current?.go("peel")}>
                Done rubbing
              </button>
            )}
            {step === "peel" && (
              <button type="button" className={styles.quiet} onClick={() => api.current?.go("press")}>
                Rub more
              </button>
            )}
            {step === "pulled" && (
              <>
                <button type="button" className={styles.quiet} onClick={() => api.current?.fresh()}>
                  New block
                </button>
                <button type="button" className={styles.quiet} onClick={() => api.current?.go("carve")}>
                  Carve more
                </button>
                <button type="button" className={styles.next} onClick={() => api.current?.again()}>
                  Print again
                </button>
              </>
            )}
          </div>

          {gallery && <Gallery onClose={() => setGallery(false)} />}
        </>
      )}
    </div>
  );
}

function GougeIcon({ kind }: { kind: Tool }) {
  /* the end of the tool, seen head on: the shape of the cut it makes */
  const d =
    kind === "v" ? "M7 8 L12 17 L17 8" : kind === "u" ? "M6 8 Q6 17 12 17 Q18 17 18 8" : "M4 13 H20";
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth={kind === "flat" ? 3 : 2.2} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Gallery({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className={styles.gallery} role="dialog" aria-modal="true" aria-label="Karima's woodcuts">
      <button type="button" className={styles.galleryClose} onClick={onClose} autoFocus>
        Close
      </button>
      <div className={styles.galleryRow}>
        {woodcuts.map((w) => (
          <figure key={w.src} className={styles.figure}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.src} width={w.w} height={w.h} alt={w.alt} loading="lazy" />
            <figcaption>
              <span>{w.title}</span>
              {w.note && <span className={styles.note}>{w.note}</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
