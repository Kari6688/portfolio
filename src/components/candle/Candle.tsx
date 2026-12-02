"use client";

import { useDialKit } from "dialkit";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import BackLink from "@/components/shell/BackLink";
import { listen, type Ear } from "./breath";
import {
  context,
  crackle,
  puff,
  setBreath,
  setLevels,
  silence,
  stopTune,
  strike,
  tune,
  wake,
} from "./sound";
import styles from "./candle.module.css";

type Mic = "off" | "asking" | "on" | "blocked" | "none";

const SOUND_KEY = "candle:sound";

/* Smooth 1D noise, -1 to 1. Enough for a flame. */
const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const noise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
};

type Wisp = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  r0: number;
  r1: number;
  ph: number;
};

/**
 * Day 5 — a candle you blow out.
 *
 * One candle in a dark room. Blow at the microphone and the flame leans
 * away, shrinks, gutters and goes out, and a thread of smoke comes off
 * the wick. Without a microphone, pressing and holding is the breath.
 * Once it is out a music box plays, because the only time anyone blows
 * a candle out on purpose is a birthday. Tap to light it again.
 */
export default function Candle() {
  const d = useDialKit("Candle", {
    flame: {
      /* Scale on the flame's height. */
      size: [1, 0.5, 1.6, 0.01],
      /* How much it moves on its own, in still air. */
      flicker: [1, 0, 2.5, 0.01],
      /* How far a breath pushes it over. */
      lean: [0.9, 0, 2, 0.01],
      /* The light it throws on the room. */
      glow: [1, 0, 2, 0.01],
      /* How much of the room is left with the candle out. */
      ambient: [0.07, 0, 0.3, 0.005],
    },
    blow: {
      /* ms of a full breath to put it out. */
      needed: [900, 150, 3000, 10],
      /* How quickly a flame recovers between breaths, per second. */
      recover: [0.7, 0, 3, 0.01],
      /* How hard a press blows, with no microphone. */
      press: [0.85, 0.3, 1, 0.01],
    },
    mic: {
      /* dB in the low band before anything counts as breath. */
      threshold: [-52, -90, -10, 1],
      /* dB above that to a full breath. */
      range: [18, 4, 40, 1],
      /* Hz: the top of the band that is read. Wind is low; voices are not. */
      cutoff: [260, 60, 1200, 10],
    },
    smoke: {
      amount: [1, 0, 2.5, 0.01],
      rise: [1, 0.3, 2, 0.01],
      curl: [1, 0, 3, 0.01],
    },
    sound: {
      effects: [0.8, 0, 1, 0.01],
      music: [0.55, 0, 1, 0.01],
    },
  });

  const [lit, setLit] = useState(true);
  const [mic, setMic] = useState<Mic>("off");
  const [sound, setSound] = useState(true);
  const reduce = useReducedMotion();

  const page = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const meter = useRef<HTMLSpanElement>(null);

  /* Everything the frame loop reads, in one place it can see. */
  const live = useRef({
    d,
    lit: true,
    sound: true,
    reduce: false,
    holding: false,
    ear: null as Ear | null,
    /* Breath, smoothed, 0 to 1. */
    b: 0,
    /* How close it is to going out, 0 to 1. */
    e: 0,
    /* How much flame there is, 0 to 1. */
    life: 1,
    /* When it was lit, in seconds, for the catch. */
    litAt: -10,
    ember: 0,
    smokeT: 99,
    lean: 0,
    wisps: [] as Wisp[],
    out: () => {},
  });
  live.current.d = d;
  live.current.lit = lit;
  live.current.sound = sound;
  live.current.reduce = !!reduce;

  useEffect(() => {
    try {
      if (localStorage.getItem(SOUND_KEY) === "off") setSound(false);
    } catch {}
  }, []);

  useEffect(() => {
    setLevels(sound ? d.sound.effects : 0, sound ? d.sound.music : 0);
  }, [sound, d.sound.effects, d.sound.music]);

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    if (next) wake();
    else stopTune();
    try {
      localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {}
  };

  const extinguish = useCallback(() => {
    const L = live.current;
    L.lit = false;
    L.ember = 1;
    L.smokeT = 0;
    L.holding = false;
    setLit(false);
    if (L.sound) {
      puff();
      tune();
    }
  }, []);
  live.current.out = extinguish;

  const light = useCallback(() => {
    const L = live.current;
    L.lit = true;
    L.e = 0;
    L.b = 0;
    L.litAt = performance.now() / 1000;
    setLit(true);
    stopTune();
    if (L.sound) {
      wake();
      strike();
    }
  }, []);

  const startMic = async () => {
    if (mic === "on") {
      live.current.ear?.close();
      live.current.ear = null;
      setMic("off");
      return;
    }
    const ctx = wake();
    if (!ctx || !navigator.mediaDevices?.getUserMedia) {
      setMic("none");
      return;
    }
    setMic("asking");
    try {
      live.current.ear = await listen(ctx);
      setMic("on");
    } catch (err) {
      const name = (err as { name?: string })?.name;
      setMic(name === "NotAllowedError" || name === "SecurityError" ? "blocked" : "none");
    }
  };

  useEffect(
    () => () => {
      live.current.ear?.close();
      live.current.ear = null;
      silence();
    },
    [],
  );

  /* A press is a breath while the candle is lit, and a match once it is
     out. A new press is needed for the match, so the one that blew it
     out does not light it straight back. */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if (live.current.sound) wake();
    if (live.current.lit) {
      live.current.holding = true;
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    } else {
      light();
    }
  };
  const release = () => {
    live.current.holding = false;
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    if (live.current.sound) wake();
    if (live.current.lit) live.current.holding = true;
    else light();
  };

  /* -------------------------------------------------------------- frame */

  useEffect(() => {
    const cv = canvas.current;
    const st = stage.current;
    if (!cv || !st) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    const size = () => {
      const r = st.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(st);

    /* One soft dot, drawn once, stamped for every wisp of smoke. */
    const puffImg = document.createElement("canvas");
    puffImg.width = puffImg.height = 64;
    {
      const p = puffImg.getContext("2d")!;
      const g = p.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, "rgba(206,200,192,1)");
      g.addColorStop(0.45, "rgba(206,200,192,0.45)");
      g.addColorStop(1, "rgba(206,200,192,0)");
      p.fillStyle = g;
      p.fillRect(0, 0, 64, 64);
    }

    let raf = 0;
    let prev = performance.now() / 1000;
    let nextTick = prev + 0.6;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, now - prev);
      prev = now;
      const L = live.current;
      const { flame, blow, mic: m, smoke } = L.d;
      const calm = L.reduce ? 0.35 : 1;

      /* ---- breath in */
      let raw = L.holding && L.lit ? blow.press : 0;
      if (L.ear) {
        const heard = L.ear.read(m, dt);
        raw = Math.max(raw, heard);
        if (meter.current) meter.current.style.transform = `scaleX(${heard.toFixed(3)})`;
      }
      const k1 = raw > L.b ? 1 - Math.exp(-dt * 16) : 1 - Math.exp(-dt * 5);
      L.b += (raw - L.b) * k1;
      if (L.sound) setBreath(L.holding && L.lit ? L.b : 0);

      if (L.lit) {
        if (L.b > 0.1) L.e += (L.b * dt) / (blow.needed / 1000);
        else L.e = Math.max(0, L.e - dt * blow.recover);
        if (L.e >= 1) L.out();
      }

      /* ---- the flame's life: it catches with a flare, and goes at once */
      if (L.lit) {
        const a = Math.min(1, (now - L.litAt) / 0.75);
        const c1 = 2.2;
        L.life = 1 + (c1 + 1) * Math.pow(a - 1, 3) + c1 * Math.pow(a - 1, 2);
      } else {
        L.life = Math.max(0, L.life - dt / 0.11);
      }
      L.ember = Math.max(0, L.ember - dt / 2.8);

      const t = now;
      const fl = flame.flicker * calm;
      const gust = L.b * flame.lean * (0.55 + 0.45 * noise(t * 7.3));
      const idle = noise(t * 0.8) * 0.05 * fl + noise(t * 3.1) * 0.02 * fl;
      const target = gust + idle;
      L.lean += (target - L.lean) * (1 - Math.exp(-dt * 14));

      const flick =
        1 +
        fl * (0.05 * noise(t * 2.3 + 5) + 0.035 * noise(t * 9.7 + 11)) +
        L.b * 0.25 * noise(t * 23) * calm;
      const scale = Math.max(0, L.life) * Math.max(0.18, 1 - 0.5 * L.b - 0.3 * L.e) * flick;
      const shine = Math.max(0, Math.min(1.2, L.life)) * (0.88 + 0.12 * flick - 0.25 * L.b);
      const I = Math.max(0, shine * flame.glow) + L.ember * 0.05;

      page.current?.style.setProperty("--l", Math.min(1, I).toFixed(3));

      /* A tick of the wick, now and then. */
      if (L.lit && now > nextTick) {
        if (L.sound && L.life > 0.9) crackle(0.6 + L.b);
        nextTick = now + 0.25 + Math.random() * (L.b > 0.2 ? 0.4 : 2.2);
      }

      /* ---- geometry */
      const k = Math.max(0.75, Math.min(H / 600, W / 170, 2.2));
      const cx = W / 2;
      const base = H * 0.54 + 150 * k;
      const cw = 30 * k;
      const ch = 210 * k;
      const top = base - ch;
      const rim = cw * 0.24;
      const wx = cx;
      const wy = top - 13 * k;

      /* ---- smoke */
      if (L.smokeT < 4.5) {
        const rate = 75 * smoke.amount * Math.exp(-L.smokeT * 0.75) * (L.reduce ? 0.5 : 1);
        let n = rate * dt + Math.random();
        while (n-- >= 1) {
          L.wisps.push({
            x: wx + (Math.random() - 0.5) * 1.5 * k,
            y: wy,
            vx: (Math.random() - 0.5) * 5 * k,
            vy: -(34 + Math.random() * 16) * k * smoke.rise,
            age: 0,
            life: 2.6 + Math.random() * 1.8,
            r0: 1.6 * k,
            r1: (14 + Math.random() * 14) * k,
            ph: L.smokeT * 2.1,
          });
        }
        L.smokeT += dt;
      }
      for (const p of L.wisps) {
        p.age += dt;
        p.vx = p.vx * Math.pow(0.4, dt) + L.b * 60 * k * dt;
        p.vy *= Math.pow(0.82, dt);
        const sway = Math.sin(p.age * 1.9 + p.ph) * smoke.curl * 16 * k * p.age;
        p.x += (p.vx + sway * 0.9) * dt;
        p.y += p.vy * dt;
      }
      L.wisps = L.wisps.filter((p) => p.age < p.life);

      /* ---- paint */
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#060505";
      ctx.fillRect(0, 0, W, H);

      const fh = 58 * k * flame.size * scale;
      const fw = 11.5 * k * Math.min(1.25, 0.55 + 0.45 * scale + 0.2 * L.b);
      const lean = L.lean;
      const tipY = wy - fh;
      const glowX = wx + lean * fh * 0.35;
      const glowY = wy - fh * 0.4;

      ctx.globalCompositeOperation = "lighter";
      if (I > 0.001) {
        /* The room, warmed. */
        const R = Math.max(W, H) * 0.75;
        const g = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, R);
        g.addColorStop(0, `rgba(255,150,70,${0.16 * I})`);
        g.addColorStop(0.25, `rgba(200,100,40,${0.07 * I})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);

        /* A pool of light on the table. */
        ctx.save();
        ctx.translate(cx, base);
        ctx.scale(1, 0.16);
        const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 260 * k);
        pool.addColorStop(0, `rgba(255,170,90,${0.22 * I})`);
        pool.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = pool;
        ctx.beginPath();
        ctx.arc(0, 0, 260 * k, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalCompositeOperation = "source-over";

      const lightAt = (yy: number) => {
        /* How lit a point on the candle is: the top most, falling away. */
        const dist = Math.max(0, yy - wy) / (ch + 20 * k);
        return Math.min(1, flame.ambient + I * (0.95 - 0.5 * dist));
      };

      /* The dish, and its shadow. */
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.beginPath();
      ctx.ellipse(cx, base + 4 * k, 52 * k, 9 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      const lb = lightAt(base);
      const dish = ctx.createLinearGradient(cx - 46 * k, 0, cx + 46 * k, 0);
      dish.addColorStop(0, shade([92, 70, 44], lb * 0.7));
      dish.addColorStop(0.45, shade([176, 140, 92], lb));
      dish.addColorStop(1, shade([70, 52, 34], lb * 0.6));
      ctx.fillStyle = dish;
      ctx.beginPath();
      ctx.ellipse(cx, base, 46 * k, 8.5 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = shade([230, 196, 140], lb * 0.9);
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1 * k;
      ctx.beginPath();
      ctx.ellipse(cx, base - 1 * k, 44 * k, 7.5 * k, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.globalAlpha = 1;

      /* The candle: rounded by a gradient across, lit by one down. */
      const left = cx - cw / 2;
      const right = cx + cw / 2;
      /* `grow` lets the shading overlap the edge by a hair, so the wax
         does not leave a bright outline in the dark. */
      const bodyPath = (grow = 0) => {
        ctx.beginPath();
        ctx.moveTo(left - grow, top);
        ctx.lineTo(left - grow, base - 3 * k);
        ctx.ellipse(cx, base - 3 * k, cw / 2 + grow, rim + grow, 0, Math.PI, 0, true);
        ctx.lineTo(right + grow, top);
        ctx.ellipse(cx, top, cw / 2 + grow, rim, 0, 0, Math.PI, false);
        ctx.closePath();
      };
      const lt = lightAt(top);
      const across = ctx.createLinearGradient(left, 0, right, 0);
      across.addColorStop(0, "rgb(196,184,166)");
      across.addColorStop(0.3, "rgb(246,239,226)");
      across.addColorStop(0.62, "rgb(232,222,204)");
      across.addColorStop(1, "rgb(170,156,136)");
      bodyPath();
      ctx.fillStyle = across;
      ctx.fill();
      const down = ctx.createLinearGradient(0, top, 0, base);
      down.addColorStop(0, `rgba(6,5,5,${1 - lt})`);
      down.addColorStop(1, `rgba(6,5,5,${1 - lb * 0.85})`);
      ctx.fillStyle = down;
      bodyPath(0.75);
      ctx.fill();

      /* A drip down the front. */
      const drip = (x0: number, len: number, wdt: number) => {
        ctx.beginPath();
        ctx.moveTo(x0 - wdt, top + rim * 0.6);
        ctx.lineTo(x0 - wdt * 0.8, top + len);
        ctx.arc(x0, top + len, wdt * 0.85, Math.PI, 0, true);
        ctx.lineTo(x0 + wdt, top + rim * 0.6);
        ctx.closePath();
      };
      ctx.fillStyle = shade([250, 244, 232], lightAt(top + 20 * k));
      drip(cx - cw * 0.18, 34 * k, 2.6 * k);
      ctx.fill();
      ctx.fillStyle = shade([250, 244, 232], lightAt(top + 10 * k) * 0.92);
      drip(cx + cw * 0.27, 16 * k, 2 * k);
      ctx.fill();

      /* The top, with its pool of melted wax. */
      ctx.fillStyle = shade([226, 214, 194], lt * 0.9);
      ctx.beginPath();
      ctx.ellipse(cx, top, cw / 2, rim, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade([244, 224, 186], lt);
      ctx.beginPath();
      ctx.ellipse(cx, top + 0.6 * k, cw * 0.36, rim * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Light inside the wax near the flame. */
      if (I > 0.001) {
        ctx.globalCompositeOperation = "lighter";
        const sub = ctx.createRadialGradient(cx, top + 6 * k, 0, cx, top + 6 * k, 46 * k);
        sub.addColorStop(0, `rgba(255,150,60,${0.42 * I})`);
        sub.addColorStop(1, "rgba(255,120,40,0)");
        ctx.fillStyle = sub;
        bodyPath();
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }

      /* The wick, curled at the end, with its ember. */
      ctx.strokeStyle = "#140e0b";
      ctx.lineWidth = 1.8 * k;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx, top + 1 * k);
      ctx.quadraticCurveTo(cx + 0.5 * k, wy + 6 * k, wx + 1.5 * k, wy);
      ctx.stroke();
      if (L.ember > 0 || L.life > 0) {
        const em = Math.max(L.ember * (0.7 + 0.3 * noise(t * 6)), L.life * 0.9);
        ctx.globalCompositeOperation = "lighter";
        const eg = ctx.createRadialGradient(wx + 1.5 * k, wy, 0, wx + 1.5 * k, wy, 5 * k);
        eg.addColorStop(0, `rgba(255,150,60,${em})`);
        eg.addColorStop(0.4, `rgba(220,70,20,${em * 0.6})`);
        eg.addColorStop(1, "rgba(120,20,0,0)");
        ctx.fillStyle = eg;
        ctx.fillRect(wx - 6 * k, wy - 6 * k, 15 * k, 12 * k);
        ctx.globalCompositeOperation = "source-over";
      }

      /* Smoke, over the candle and under nothing. */
      for (const p of L.wisps) {
        const a = p.age / p.life;
        const r = p.r0 + (p.r1 - p.r0) * Math.pow(a, 0.8);
        ctx.globalAlpha = 0.16 * Math.pow(1 - a, 1.6) * Math.min(1, p.age * 10);
        ctx.drawImage(puffImg, p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      /* ---- the flame */
      if (fh > 0.5) {
        ctx.globalCompositeOperation = "lighter";
        const halo = ctx.createRadialGradient(glowX, glowY, 0, glowX, glowY, fh * 2.4);
        halo.addColorStop(0, `rgba(255,190,110,${0.35 * shine})`);
        halo.addColorStop(0.35, `rgba(255,130,50,${0.1 * shine})`);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.fillRect(glowX - fh * 2.4, glowY - fh * 2.4, fh * 4.8, fh * 4.8);

        const tear = (h: number, w: number, dy: number) => {
          const bx = wx;
          const by = wy + dy;
          const tx = bx + lean * h;
          const ty = by - h;
          const mx = bx + lean * h * 0.42;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.bezierCurveTo(mx + w * 0.35, by - h * 0.62, bx + w, by - h * 0.3, bx + w, by - h * 0.1);
          ctx.bezierCurveTo(bx + w, by + w * 0.45, bx + w * 0.45, by + w * 0.7, bx, by + w * 0.7);
          ctx.bezierCurveTo(bx - w * 0.45, by + w * 0.7, bx - w, by + w * 0.45, bx - w, by - h * 0.1);
          ctx.bezierCurveTo(bx - w, by - h * 0.3, mx - w * 0.35, by - h * 0.62, tx, ty);
          ctx.closePath();
        };

        /* Outer flame: orange, gone to nothing at the tip. */
        const og = ctx.createLinearGradient(0, tipY, 0, wy + fw);
        og.addColorStop(0, "rgba(255,80,20,0)");
        og.addColorStop(0.22, "rgba(255,120,40,0.55)");
        og.addColorStop(0.6, "rgba(255,170,80,0.9)");
        og.addColorStop(1, "rgba(255,150,70,0.5)");
        ctx.shadowColor = `rgba(255,120,40,${0.9 * shine})`;
        ctx.shadowBlur = 18 * k;
        ctx.fillStyle = og;
        tear(fh, fw, 0);
        ctx.fill();
        ctx.shadowBlur = 0;

        /* The bright core, lower and narrower. */
        const ig = ctx.createLinearGradient(0, wy - fh * 0.75, 0, wy + fw * 0.4);
        ig.addColorStop(0, "rgba(255,240,200,0)");
        ig.addColorStop(0.35, "rgba(255,244,214,0.85)");
        ig.addColorStop(1, "rgba(255,250,236,0.95)");
        ctx.fillStyle = ig;
        tear(fh * 0.72, fw * 0.58, -fw * 0.1);
        ctx.fill();

        /* Blue at the root, which shows most when the flame is weak. */
        const blue = 0.25 + 0.5 * Math.min(1, L.b + L.e * 0.6);
        const bg = ctx.createRadialGradient(wx, wy + fw * 0.15, 0, wx, wy + fw * 0.15, fw * 0.95);
        bg.addColorStop(0, `rgba(60,90,255,${0.0})`);
        bg.addColorStop(0.55, `rgba(70,110,255,${0.32 * blue})`);
        bg.addColorStop(1, "rgba(40,60,200,0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.ellipse(wx, wy + fw * 0.15, fw * 0.95, fw * 0.75, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  /* Keep the sound in step with a context that may already exist. */
  useEffect(() => {
    if (!sound && context()) setBreath(0);
  }, [sound]);

  const hint = !lit
    ? "Tap to light it again"
    : mic === "on"
      ? "Blow at your screen"
      : "Press and hold to blow";

  return (
    <div className={styles.page} ref={page}>
      <div
        ref={stage}
        className={styles.stage}
        role="button"
        tabIndex={0}
        aria-label={lit ? "A lit candle. Press and hold to blow it out." : "The candle is out. Press to light it."}
        onPointerDown={onPointerDown}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onKeyDown={onKeyDown}
        onKeyUp={release}
        onBlur={release}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      </div>

      <header className={styles.head}>
        <BackLink href="/31/5" />
      </header>

      <button
        type="button"
        className={`${styles.sound} bit`}
        aria-pressed={sound}
        onClick={toggleSound}
      >
        <svg viewBox="0 0 20 16" aria-hidden="true">
          <path d="M2 5.5h3.2L9.5 2v12L5.2 10.5H2z" fill="currentColor" />
          {sound ? (
            <>
              <path d="M12.5 5.2a4 4 0 0 1 0 5.6" />
              <path d="M15 3a7 7 0 0 1 0 10" />
            </>
          ) : (
            <path d="M12.5 5.5l5 5m0-5l-5 5" />
          )}
        </svg>
        <span>{sound ? "Sound on" : "Sound off"}</span>
      </button>

      <p className={styles.caption} aria-live="polite">
        <span data-on={lit ? "" : undefined}>Make a wish</span>
        <span data-on={!lit ? "" : undefined}>Happy birthday</span>
      </p>

      <div className={styles.foot}>
        <p className={`${styles.hint} bit`} data-calm={!lit || mic === "on" ? "" : undefined}>
          {hint}
        </p>
        {mic === "blocked" || mic === "none" ? (
          <p className={`${styles.note} bit`}>
            {mic === "blocked" ? "Microphone not allowed" : "No microphone here"}
          </p>
        ) : (
          <button
            type="button"
            className={`${styles.mic} bit`}
            aria-pressed={mic === "on"}
            disabled={mic === "asking"}
            onClick={startMic}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" />
              <path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2.5" />
            </svg>
            <span>
              {mic === "on" ? "Listening" : mic === "asking" ? "Allow the microphone" : "Use your microphone"}
            </span>
            {mic === "on" && (
              <span className={styles.meter} aria-hidden="true">
                <span ref={meter} />
              </span>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

/** A colour, in the light that is on it: 0 is the dark room, 1 full. */
function shade([r, g, b]: number[], l: number) {
  const bg = [6, 5, 5];
  const m = Math.max(0, Math.min(1, l));
  /* Warm the light a touch as it gets brighter, the way a flame does. */
  const warm = [1, 0.93, 0.8];
  return `rgb(${[r, g, b]
    .map((c, i) => Math.round(bg[i] + (c * (1 - (1 - warm[i]) * m) - bg[i]) * m))
    .join(",")})`;
}
