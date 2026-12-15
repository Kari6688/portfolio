"use client";

import { useEffect, useRef } from "react";
import styles from "./postcard.module.css";

/**
 * A picture as a field of dots, the way an old dot-matrix screen would
 * show it: white dots on black, one to a cell where the picture is light
 * enough, by error diffusion, so the greys become patterns rather than
 * flat fills. Where the picture has colour the dot keeps a little of it.
 *
 * The dots are loose. They fall into place when the picture appears,
 * move out of the way of a finger or the pointer, and settle back on
 * springs when it leaves. A tap sends a ring out through them.
 *
 * With no photo it draws a Christmas tree of its own.
 */

type Props = {
  /** A photo to dither; without one, the tree. */
  src?: string;
  /** Where the photo is cut, as object-position, "x% y%". */
  at?: string;
  /** Cells across the card. */
  cols?: number;
  /** Whether the dots answer the pointer, and fall into place. */
  live?: boolean;
};

const reduced = () =>
  typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* The tree, drawn in a box of w × h: three tiers, a trunk, a star and
   some baubles, on black. */
function drawTree(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  const cx = w / 2;
  const top = h * 0.16;
  const base = h * 0.8;
  const tiers = [
    [top, h * 0.4, w * 0.2],
    [h * 0.3, h * 0.6, w * 0.3],
    [h * 0.46, base, w * 0.4],
  ];
  /* a gradient down each tier, so the dither shades it */
  tiers.forEach(([y0, y1, half]) => {
    const grad = g.createLinearGradient(cx - half, y0, cx + half, y1);
    grad.addColorStop(0, "#f2f2f2");
    grad.addColorStop(0.55, "#9a9a9a");
    grad.addColorStop(1, "#3c3c3c");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(cx, y0);
    g.lineTo(cx + half, y1);
    g.lineTo(cx - half, y1);
    g.closePath();
    g.fill();
  });
  g.fillStyle = "#6a6a6a";
  g.fillRect(cx - w * 0.05, base, w * 0.1, h * 0.07);
  /* the snow it stands on */
  const snow = g.createLinearGradient(0, h * 0.86, 0, h);
  snow.addColorStop(0, "#5a5a5a");
  snow.addColorStop(1, "#262626");
  g.fillStyle = snow;
  g.fillRect(0, h * 0.87, w, h * 0.13);
  /* a star, gold */
  g.fillStyle = "#ffd25a";
  g.beginPath();
  const sr = w * 0.07;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? sr * 0.45 : sr;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    g.lineTo(cx + Math.cos(a) * r, top - sr * 0.15 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  /* baubles, red and gold */
  const baubles: [number, number, string][] = [
    [-0.08, 0.33, "#ff4a4a"],
    [0.1, 0.38, "#ffd25a"],
    [-0.15, 0.52, "#ffd25a"],
    [0.05, 0.5, "#ff4a4a"],
    [0.2, 0.57, "#ff4a4a"],
    [-0.25, 0.73, "#ff4a4a"],
    [-0.05, 0.68, "#ffd25a"],
    [0.14, 0.74, "#ffd25a"],
    [0.3, 0.77, "#ff4a4a"],
  ];
  baubles.forEach(([x, y, c]) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(cx + x * w, y * h, w * 0.035, 0, Math.PI * 2);
    g.fill();
  });
  /* a little falling snow */
  g.fillStyle = "#bdbdbd";
  for (let i = 0; i < 26; i++) {
    const x = ((i * 0.6180339) % 1) * w;
    const y = ((i * 0.3819661 + 0.07) % 0.8) * h;
    g.beginPath();
    g.arc(x, y, w * 0.012, 0, Math.PI * 2);
    g.fill();
  }
}

export default function Dither({ src, at = "50% 50%", cols = 56, live = true }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = !live || reduced();

    let W = 0;
    let H = 0;
    let pitch = 0;
    let n = 0;
    /* each dot: home, offset, velocity, size, colour */
    let hx = new Float32Array(0);
    let hy = new Float32Array(0);
    let ox = new Float32Array(0);
    let oy = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let rad = new Float32Array(0);
    let col: string[] = [];
    let img: HTMLImageElement | null = null;
    let raf = 0;
    let dead = false;
    const pointer = { x: 0, y: 0, on: false };

    /* the source, read into a grid of cells, dithered to dots */
    const build = () => {
      const rows = Math.round((cols * H) / W);
      pitch = W / cols;
      const off = document.createElement("canvas");
      const ss = 4;
      off.width = cols * ss;
      off.height = rows * ss;
      const g = off.getContext("2d", { willReadFrequently: true });
      if (!g) return;
      if (src) {
        if (!img || !img.complete || !img.naturalWidth) return;
        /* object-fit: cover, cut at `at` */
        const [px, py] = at.split(" ").map((v) => parseFloat(v) / 100);
        const s = Math.max(off.width / img.naturalWidth, off.height / img.naturalHeight);
        const dw = img.naturalWidth * s;
        const dh = img.naturalHeight * s;
        g.drawImage(img, (off.width - dw) * (Number.isFinite(px) ? px : 0.5), (off.height - dh) * (Number.isFinite(py) ? py : 0.5), dw, dh);
      } else {
        drawTree(g, off.width, off.height);
      }
      /* average each cell */
      const data = g.getImageData(0, 0, off.width, off.height).data;
      const lum = new Float32Array(cols * rows);
      const rgb = new Float32Array(cols * rows * 3);
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          let R = 0;
          let G = 0;
          let B = 0;
          for (let y = 0; y < ss; y++)
            for (let x = 0; x < ss; x++) {
              const i = ((r * ss + y) * off.width + c * ss + x) * 4;
              R += data[i];
              G += data[i + 1];
              B += data[i + 2];
            }
          const k = r * cols + c;
          R /= ss * ss * 255;
          G /= ss * ss * 255;
          B /= ss * ss * 255;
          rgb[k * 3] = R;
          rgb[k * 3 + 1] = G;
          rgb[k * 3 + 2] = B;
          lum[k] = 0.2126 * R + 0.7152 * G + 0.0722 * B;
        }
      /* A photo is stretched to use the whole range, darkest to
         lightest, so a night scene still has a picture in it. */
      if (src) {
        const sorted = Float32Array.from(lum).sort();
        const lo = sorted[Math.floor(sorted.length * 0.03)];
        const hi = sorted[Math.floor(sorted.length * 0.985)];
        const span = Math.max(0.05, hi - lo);
        for (let k = 0; k < lum.length; k++) lum[k] = Math.min(1, Math.max(0, (lum[k] - lo) / span)) ** 0.85;
      }
      /* Floyd–Steinberg */
      const err = Float32Array.from(lum);
      const on: number[] = [];
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const k = r * cols + c;
          const v = err[k];
          const q = v > 0.5 ? 1 : 0;
          if (q) on.push(k);
          const e = v - q;
          if (c + 1 < cols) err[k + 1] += (e * 7) / 16;
          if (r + 1 < rows) {
            if (c > 0) err[k + cols - 1] += (e * 3) / 16;
            err[k + cols] += (e * 5) / 16;
            if (c + 1 < cols) err[k + cols + 1] += e / 16;
          }
        }
      n = on.length;
      hx = new Float32Array(n);
      hy = new Float32Array(n);
      ox = new Float32Array(n);
      oy = new Float32Array(n);
      vx = new Float32Array(n);
      vy = new Float32Array(n);
      rad = new Float32Array(n);
      col = new Array(n);
      on.forEach((k, i) => {
        const c = k % cols;
        const r = (k - c) / cols;
        hx[i] = (c + 0.5) * pitch;
        hy[i] = (r + 0.5) * pitch;
        /* brighter cells, slightly bigger dots */
        rad[i] = pitch * (0.27 + 0.13 * lum[k]);
        /* white, with as much of the picture's colour as it has */
        const R = rgb[k * 3];
        const G = rgb[k * 3 + 1];
        const B = rgb[k * 3 + 2];
        const mx = Math.max(R, G, B);
        const sat = mx ? (mx - Math.min(R, G, B)) / mx : 0;
        const t = Math.min(1, sat * (src ? 0.75 : 1.1));
        const mix = (v: number) => Math.round(255 * (1 - t) * 0.96 + (255 * t * v) / Math.max(0.001, mx));
        col[i] = `rgb(${mix(R)},${mix(G)},${mix(B)})`;
        if (!still) {
          /* falling into place: from a little scattered, a little late */
          const a = Math.random() * Math.PI * 2;
          const d = pitch * (4 + Math.random() * 10);
          ox[i] = Math.cos(a) * d;
          oy[i] = Math.sin(a) * d - pitch * 6;
        }
      });
      draw();
      if (!still) kick();
    };

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = "#0b0b0c";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const dpr = canvas.width / Math.max(1, W);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let last = "";
      for (let i = 0; i < n; i++) {
        if (col[i] !== last) {
          if (last) ctx.fill();
          ctx.fillStyle = last = col[i];
          ctx.beginPath();
        }
        const x = hx[i] + ox[i];
        const y = hy[i] + oy[i];
        ctx.moveTo(x + rad[i], y);
        ctx.arc(x, y, rad[i], 0, Math.PI * 2);
      }
      if (last) ctx.fill();
    };

    /* springs home, pushed off by the pointer */
    const step = () => {
      raf = 0;
      if (dead) return;
      const R = W * 0.17;
      const R2 = R * R;
      let moving = false;
      for (let i = 0; i < n; i++) {
        let ax = -ox[i] * 0.06;
        let ay = -oy[i] * 0.06;
        if (pointer.on) {
          const dx = hx[i] + ox[i] - pointer.x;
          const dy = hy[i] + oy[i] - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / R) ** 2 * pitch * 0.9;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
        }
        vx[i] = (vx[i] + ax) * 0.8;
        vy[i] = (vy[i] + ay) * 0.8;
        ox[i] += vx[i];
        oy[i] += vy[i];
        if (Math.abs(ox[i]) + Math.abs(oy[i]) > 0.05 || Math.abs(vx[i]) + Math.abs(vy[i]) > 0.02) moving = true;
        else {
          ox[i] = oy[i] = vx[i] = vy[i] = 0;
        }
      }
      draw();
      if (moving || pointer.on) raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!raf && !dead) raf = requestAnimationFrame(step);
    };

    /* a ring out from a tap */
    const ring = (x: number, y: number) => {
      for (let i = 0; i < n; i++) {
        const dx = hx[i] - x;
        const dy = hy[i] - y;
        const d = Math.hypot(dx, dy) || 1;
        const f = Math.max(0, 1 - d / (W * 0.6)) * pitch * 1.6;
        vx[i] += (dx / d) * f;
        vy[i] += (dy / d) * f;
      }
      kick();
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      /* the card's 3D flip scales the box; read the layout size */
      W = canvas.offsetWidth || r.width;
      H = canvas.offsetHeight || r.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      build();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (src) {
      img = new Image();
      img.decoding = "async";
      img.onload = () => !dead && resize();
      img.src = src;
    }

    /* pointer, in the canvas's own pixels, even while the card is
       scaled or turned */
    let down: { x: number; y: number } | null = null;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const move = (e: PointerEvent) => {
      const p = local(e);
      pointer.x = p.x;
      pointer.y = p.y;
      if (e.pointerType === "mouse" || down) pointer.on = true;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) dragged.current = true;
      kick();
    };
    const press = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
      dragged.current = false;
      move(e);
    };
    const lift = (e: PointerEvent) => {
      if (down && !dragged.current) {
        const p = local(e);
        ring(p.x, p.y);
      }
      down = null;
      if (e.pointerType !== "mouse") pointer.on = false;
      kick();
    };
    const leave = () => {
      pointer.on = false;
      down = null;
      kick();
    };
    if (!still) {
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerdown", press);
      canvas.addEventListener("pointerup", lift);
      canvas.addEventListener("pointercancel", leave);
      canvas.addEventListener("pointerleave", leave);
    }

    return () => {
      dead = true;
      ro.disconnect();
      cancelAnimationFrame(raf);
      if (img) img.onload = null;
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", lift);
      canvas.removeEventListener("pointercancel", leave);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, [src, at, cols, live]);

  return (
    <canvas
      ref={ref}
      className={`${styles.dither} ${live ? styles.ditherLive : ""}`}
      aria-hidden="true"
      /* a drag through the dots is not a tap on the card */
      onClickCapture={(e) => {
        if (dragged.current) {
          e.stopPropagation();
          dragged.current = false;
        }
      }}
    />
  );
}
