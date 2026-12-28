import type { Photo } from "../photos";
import { rgb } from "../colour";
import { makeStars } from "../stars";
import { clamp, hash, MARKS, type Scene } from "../stage";

/** Less ink than this is open sky. */
const SKY = 0.08;
/** Between that and this is cloud, and the soft edge of things. */
const LAND = 0.185;
const SPECK = 1 + MARKS.indexOf("·");

/**
 * A photo set in type. It rests in black and grey, like a print, and the
 * wake is what brings the colour back: under the pointer, along the ring
 * from a tap, and in a patch of sun that crosses it by itself. On dark
 * paper it is night, and the stars are out.
 */
export function photoScene(photo: Photo): Scene {
  const inks = photo.palette.map(rgb);
  const stars = makeStars();
  const img = new Image();
  const ready = new Promise<void>((done) => {
    img.onload = img.onerror = () => done();
  });
  img.src = photo.src;
  let ink = new Float32Array(0);
  let tint = new Uint8Array(0);
  /* Each cell's own bit of chance. */
  let luck = new Float32Array(0);
  /* And where it stands in the breeze. */
  let lean = new Float32Array(0);
  /* Open sky that reaches the top, and not just a pale patch of rock. */
  let sky = new Uint8Array(0);

  return {
    palette: photo.palette,
    fine: 0.85,
    ready,
    resize(s) {
      ink = new Float32Array(s.cols * s.rows);
      tint = new Uint8Array(s.cols * s.rows);
      luck = new Float32Array(s.cols * s.rows);
      for (let i = 0; i < luck.length; i++) luck[i] = hash(i % s.cols, Math.floor(i / s.cols));
      lean = luck.map((n, i) => (i % s.cols) * 0.09 + Math.floor(i / s.cols) * 0.05 + n * 1.5);
      sky = new Uint8Array(s.cols * s.rows);
      const w = img.naturalWidth;
      const h = img.naturalHeight / 2;
      if (!w) return;
      // fill the strip, then keep the subject in it
      const k = Math.max(s.W / w, s.H / h);
      const sw = s.W / k;
      const sh = s.H / k;
      const sx = clamp(photo.focus[0] * w - sw / 2, 0, w - sw);
      const sy = photo.focus[1] * (h - sh);

      const c = document.createElement("canvas");
      c.width = s.cols;
      c.height = s.rows;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.imageSmoothingQuality = "high";
      const read = (from: number) => {
        ctx.drawImage(img, sx, from + sy, sw, sh, 0, 0, s.cols, s.rows);
        return ctx.getImageData(0, 0, s.cols, s.rows).data;
      };
      const tones = read(0);
      for (let i = 0; i < ink.length; i++) ink[i] = tones[i * 4] / 255;
      const next: number[] = [];
      const open = (k: number) => {
        if (sky[k] || ink[k] >= SKY) return;
        sky[k] = 1;
        next.push(k);
      };
      for (let c = 0; c < s.cols; c++) open(c);
      while (next.length) {
        const k = next.pop()!;
        const col = k % s.cols;
        if (col > 0) open(k - 1);
        if (col < s.cols - 1) open(k + 1);
        if (k >= s.cols) open(k - s.cols);
        if (k + s.cols < sky.length) open(k + s.cols);
      }
      const colours = read(h);
      for (let i = 0; i < tint.length; i++) {
        let best = Infinity;
        inks.forEach(([r, g, b], n) => {
          const d =
            (r - colours[i * 4]) ** 2 + (g - colours[i * 4 + 1]) ** 2 + (b - colours[i * 4 + 2]) ** 2;
          if (d < best) {
            best = d;
            tint[i] = n + 1;
          }
        });
      }
    },
    press(s, x, y) {
      const k = Math.floor(y / s.cellH) * s.cols + Math.floor(x / s.cellW);
      if (s.dark && sky[k]) stars.fall(x, y);
    },
    step(s, dt, t) {
      if (s.dark) stars.step(s, dt);
      if (!s.cfg.sun) return;
      // the sun: a wide soft patch, over and back, from about the middle
      const across = 0.5 - 0.62 * Math.cos(t * 0.2 + 0.9);
      const r = clamp(s.W * 0.17, 90, 260);
      s.warm(across * s.W, s.H * (0.62 + 0.1 * Math.sin(t * 0.33)), r, 0.62);
    },
    busy: (s) => (s.dark ? stars.busy(s) : null),
    paint(s, t, from, to) {
      const everywhere = s.cfg.colouring === "photo";
      for (let r = from; r <= to; r++) {
        for (let c = 0; c < s.cols; c++) {
          const k = r * s.cols + c;
          const heat = s.heat[k];
          const n = luck[k];
          if (ink[k] < SKY) {
            // open sky: nothing, until something passes through it
            if (heat > 0.12 + n * 0.5) {
              s.tone[k] = 0.12 + heat * 0.16;
              s.glyph[k] = SPECK;
            }
            continue;
          }
          // a breath of wind through the characters
          const cloud = ink[k] < LAND ? ((ink[k] - SKY) / (LAND - SKY)) * 0.5 : 0;
          const tone = cloud || (s.dark ? 1.2 - ink[k] : ink[k]);
          const stir = Math.sin(lean[k] - t * 0.9) * 0.045;
          s.tone[k] = clamp(tone + stir + heat * 0.26 * s.cfg.thicken, 0.06, 1);
          // the colour dissolves in and out, a character at a time
          if (everywhere || heat > 0.06 + n * 0.3) s.tint[k] = tint[k];
        }
      }
      if (s.dark) stars.paint(s, t, from, to, (k) => sky[k] === 1);
    },
  };
}
