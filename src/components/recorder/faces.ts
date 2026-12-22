import type { Live } from "./useRecorder";

/**
 * Four faces for the same recorder.
 *
 * Each one answers the same three questions differently: is it hearing
 * me, is it keeping what it hears, and how much has it got. The rule all
 * four share is that silence is drawn as silence — a flat line, a still
 * dot — so voice is never confused with the room, and that a frame which
 * was voiced is drawn in the recording colour while one that was only
 * room is drawn grey. Paused is grey all over and still. Review is blue.
 *
 *   tape  the familiar one: loudness as bars, the newest at a fixed "now"
 *   line  the actual wave, as an oscilloscope would draw it
 *   ring  the spectrum around a button, for where the button is the thing
 *   dot   one dot that breathes, for a corner of a toolbar
 */

export type Face = "tape" | "line" | "ring" | "dot";

export const faces: { id: Face; name: string; note: string }[] = [
  { id: "tape", name: "Tape", note: "Loudness as it passes, newest at the line." },
  { id: "line", name: "Line", note: "The wave itself. Flat means nothing is coming in." },
  { id: "ring", name: "Ring", note: "Pitch round the button, for when the button is the screen." },
  { id: "dot", name: "Dot", note: "One dot, for a corner of a toolbar." },
];

export const INK = "#111111";
export const RED = "#f0381f";
export const BLUE = "#2600ff";
export const GREY = "rgba(17, 17, 17, 0.18)";
export const FAINT = "rgba(17, 17, 17, 0.09)";

export type Frame = Live & { now: number; calm: boolean };

type Draw = (c: CanvasRenderingContext2D, w: number, h: number, f: Frame, d: number) => void;

const pill = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  const r = Math.min(w, h) / 2;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

/** The take squeezed into n values, each the loudest it covers. */
function squeeze(levels: number[], n: number) {
  const out = new Array<number>(n).fill(0);
  if (!levels.length) return out;
  for (let k = 0; k < n; k++) {
    const a = Math.floor((k * levels.length) / n);
    const b = Math.max(a + 1, Math.floor(((k + 1) * levels.length) / n));
    let m = 0;
    for (let i = a; i < b && i < levels.length; i++) m = Math.max(m, levels[i]);
    out[k] = m;
  }
  return out;
}

const dashed = (c: CanvasRenderingContext2D, x0: number, x1: number, y: number, d: number, color = GREY) => {
  c.strokeStyle = color;
  c.lineWidth = 1.5 * d;
  c.setLineDash([2 * d, 5 * d]);
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x0, y);
  c.lineTo(x1, y);
  c.stroke();
  c.setLineDash([]);
};

/* ---- tape ---------------------------------------------------------- */

const tape: Draw = (c, w, h, f, d) => {
  const mid = h / 2;
  const bw = (w / d > 300 ? 3 : 2) * d;
  const gap = bw * 0.9;
  const pitch = bw + gap;
  const tall = h * 0.78;

  if (f.phase === "review") {
    const n = Math.floor((w - gap) / pitch);
    const v = squeeze(f.history, n);
    const at = f.duration ? f.playhead / f.duration : 0;
    for (let k = 0; k < n; k++) {
      const bh = Math.max(bw, v[k] * tall);
      c.fillStyle = k / n < at ? BLUE : GREY;
      pill(c, gap + k * pitch, mid - bh / 2, bw, bh);
    }
    const x = gap + at * n * pitch;
    c.fillStyle = BLUE;
    c.fillRect(x - d, mid - tall / 2 - 6 * d, 2 * d, tall + 12 * d);
    return;
  }

  /* Now is two thirds of the way across, so there is room after it for
     the line to say "this is where the next sound lands". */
  const now = Math.round(w * 0.68);
  const paused = f.phase === "paused";
  dashed(c, now + pitch, w - 8 * d, mid, d);
  const n = Math.floor(now / pitch);
  const H = f.history;
  for (let k = 0; k < n; k++) {
    const i = H.length - 1 - k;
    if (i < 0) break;
    const bh = Math.max(bw, H[i] * tall);
    c.fillStyle = paused || !f.voicedHistory[i] ? GREY : RED;
    pill(c, now - (k + 1) * pitch, mid - bh / 2, bw, bh);
  }
  if (H.length < n) dashed(c, 8 * d, now - (H.length + 1) * pitch, mid, d);
  /* The bar being made now, at the line, live. */
  if (f.phase === "recording") {
    const bh = Math.max(bw, f.level * tall);
    c.fillStyle = f.voiced ? RED : INK;
    pill(c, now, mid - bh / 2, bw, bh);
  }
  c.fillStyle = paused ? GREY : f.phase === "recording" ? RED : FAINT;
  c.fillRect(now + bw / 2 - d / 2, mid - tall / 2 - 8 * d, d, tall + 16 * d);
};

/* ---- line ---------------------------------------------------------- */

const ghosts: Float32Array[] = [];

const line: Draw = (c, w, h, f, d) => {
  const mid = h / 2;
  const pad = 10 * d;
  c.lineCap = "round";
  c.lineJoin = "round";

  if (f.phase === "review") {
    const n = Math.max(8, Math.floor((w - 2 * pad) / (3 * d)));
    const v = squeeze(f.history, n);
    const at = f.duration ? f.playhead / f.duration : 0;
    const amp = h * 0.38;
    const path = (sign: number) => {
      c.beginPath();
      for (let k = 0; k < n; k++) {
        const x = pad + (k / (n - 1)) * (w - 2 * pad);
        const y = mid - sign * Math.max(0.5 * d, v[k] * amp);
        if (k) c.lineTo(x, y);
        else c.moveTo(x, y);
      }
    };
    const split = pad + at * (w - 2 * pad);
    for (const [color, x0, x1] of [
      [GREY, split, w],
      [BLUE, 0, split],
    ] as const) {
      c.save();
      c.beginPath();
      c.rect(x0, 0, x1 - x0, h);
      c.clip();
      c.fillStyle = color === BLUE ? "rgba(38, 0, 255, 0.12)" : FAINT;
      path(1);
      for (let k = n - 1; k >= 0; k--) {
        const x = pad + (k / (n - 1)) * (w - 2 * pad);
        c.lineTo(x, mid + Math.max(0.5 * d, v[k] * amp));
      }
      c.closePath();
      c.fill();
      c.strokeStyle = color;
      c.lineWidth = 1.5 * d;
      path(1);
      c.stroke();
      path(-1);
      c.stroke();
      c.restore();
    }
    c.fillStyle = BLUE;
    c.fillRect(split - d, mid - h * 0.42, 2 * d, h * 0.84);
    return;
  }

  /* The wave as it is, eased through tanh so ordinary speech fills about
     half the height, a shout reaches the edge without being cut off, and
     a room is a pixel. Nothing is normalised: if it is flat, it is
     because nothing came in. */
  const live = f.phase === "recording";
  const src = f.wave;
  const n = 160;
  const step = src.length / n;
  const pts = new Float32Array(n);
  for (let k = 0; k < n; k++) pts[k] = live ? src[Math.floor(k * step)] : 0;
  if (live && !f.calm) {
    ghosts.unshift(pts);
    if (ghosts.length > 4) ghosts.length = 4;
  } else ghosts.length = 0;
  const trace = (p: Float32Array) => {
    c.beginPath();
    for (let k = 0; k < n; k++) {
      /* Taper the ends, so the line is pinned at both sides like a string. */
      const t = k / (n - 1);
      const taper = Math.sin(Math.PI * t) ** 0.6;
      const y = mid - h * 0.42 * Math.tanh(p[k] * 8) * taper;
      const x = pad + t * (w - 2 * pad);
      if (k) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.stroke();
  };
  const color = f.phase === "paused" ? GREY : f.voiced ? RED : f.phase === "recording" ? INK : GREY;
  for (let i = ghosts.length - 1; i >= 1; i--) {
    c.globalAlpha = 0.14 * (1 - i / ghosts.length);
    c.strokeStyle = color;
    c.lineWidth = 1.5 * d;
    trace(ghosts[i]);
  }
  c.globalAlpha = 1;
  c.strokeStyle = color;
  c.lineWidth = (f.phase === "recording" ? 2 : 1.5) * d;
  if (f.phase === "paused") c.setLineDash([2 * d, 5 * d]);
  trace(pts);
  c.setLineDash([]);
};

/* ---- ring ---------------------------------------------------------- */

const ring: Draw = (c, w, h, f, d) => {
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.24;
  const reach = Math.min(w, h) * 0.22;
  const n = 72;
  c.lineCap = "round";

  if (f.phase === "review") {
    const v = squeeze(f.history, n);
    const at = f.duration ? f.playhead / f.duration : 0;
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (k / n) * Math.PI * 2;
      const len = Math.max(1.5 * d, v[k] * reach);
      c.strokeStyle = k / n < at ? BLUE : GREY;
      c.lineWidth = 2 * d;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * (R + 4 * d), cy + Math.sin(a) * (R + 4 * d));
      c.lineTo(cx + Math.cos(a) * (R + 4 * d + len), cy + Math.sin(a) * (R + 4 * d + len));
      c.stroke();
    }
    c.strokeStyle = BLUE;
    c.lineWidth = 2 * d;
    c.beginPath();
    c.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + at * Math.PI * 2);
    c.stroke();
    c.strokeStyle = FAINT;
    c.beginPath();
    c.arc(cx, cy, R, -Math.PI / 2 + at * Math.PI * 2, Math.PI * 1.5);
    c.stroke();
    return;
  }

  /* The spectrum from about 90 Hz to 4 kHz, spaced the way the ear
     spaces it, mirrored left and right so the ring is symmetric and low
     voices rise at the top. */
  const rec = f.phase === "recording";
  const bins = f.bins;
  const half = n / 2;
  const hz = 24000 / bins.length;
  for (let k = 0; k < n; k++) {
    const j = k < half ? k : n - 1 - k;
    const fr = 90 * Math.pow(4000 / 90, j / (half - 1));
    const b = Math.min(bins.length - 1, Math.round(fr / hz));
    const v = rec ? Math.max(0, (bins[b] - 60) / 170) : 0;
    const len = Math.max(1.5 * d, v * reach);
    const a = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI * 2;
    c.strokeStyle = rec && f.voiced ? RED : GREY;
    c.lineWidth = 2 * d;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (R + 4 * d), cy + Math.sin(a) * (R + 4 * d));
    c.lineTo(cx + Math.cos(a) * (R + 4 * d + len), cy + Math.sin(a) * (R + 4 * d + len));
    c.stroke();
  }
  /* The disc swells with loudness, a little: enough to see, not so much
     that the button seems to move under a finger. */
  const s = 1 + (rec ? f.level * 0.12 : 0);
  c.fillStyle = rec ? RED : f.phase === "paused" ? GREY : INK;
  c.beginPath();
  c.arc(cx, cy, R * 0.72 * s, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fff";
  /* What a press does next: pause while recording, carry on while paused. */
  if (rec) {
    const q = R * 0.2;
    c.fillRect(cx - q, cy - q, q * 0.7, q * 2);
    c.fillRect(cx + q * 0.3, cy - q, q * 0.7, q * 2);
  } else {
    c.beginPath();
    c.arc(cx, cy, R * 0.18, 0, Math.PI * 2);
    c.fill();
  }
};

/* ---- dot ----------------------------------------------------------- */

const dot: Draw = (c, w, h, f, d) => {
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.max(5 * d, Math.min(w, h) * 0.07);
  const rec = f.phase === "recording";
  const color = f.phase === "review" ? BLUE : rec ? RED : f.phase === "paused" ? GREY : INK;
  const lvl = rec || f.playing ? f.level : 0;

  /* Ripples while it hears a voice: one every 700ms, out and gone. It is
     what makes it readable from across a room. */
  if ((rec || f.playing) && !f.calm) {
    const since = f.now - f.lastVoice;
    if (since < 900) {
      for (let i = 0; i < 3; i++) {
        const t = ((f.now / 700 + i / 3) % 1 + 1) % 1;
        c.strokeStyle = color;
        c.globalAlpha = (1 - t) * 0.35 * (1 - since / 900);
        c.lineWidth = 1.5 * d;
        c.beginPath();
        c.arc(cx, cy, r * (1.4 + t * 3), 0, Math.PI * 2);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  c.fillStyle = color;
  c.globalAlpha = 0.16;
  c.beginPath();
  c.arc(cx, cy, r * (1 + lvl * 1.8), 0, Math.PI * 2);
  c.fill();
  c.globalAlpha = 1;
  if (f.phase === "paused") {
    c.strokeStyle = INK;
    c.globalAlpha = 0.35;
    c.lineWidth = 2 * d;
    c.beginPath();
    c.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = 1;
  } else {
    c.beginPath();
    c.arc(cx, cy, r * (0.8 + lvl * 0.25), 0, Math.PI * 2);
    c.fill();
  }
  if (f.phase === "review" && f.duration) {
    c.strokeStyle = BLUE;
    c.lineWidth = 2 * d;
    c.beginPath();
    c.arc(cx, cy, r * 2.2, -Math.PI / 2, -Math.PI / 2 + (f.playhead / f.duration) * Math.PI * 2);
    c.stroke();
  }
};

export const draw: Record<Face, Draw> = { tape, line, ring, dot };

/** A take that never happened, for the still on the wall and the thumbnails before anything is recorded. */
export function stillFrame(phase: Live["phase"] = "recording"): Frame {
  const history: number[] = [];
  const voicedHistory: boolean[] = [];
  for (let i = 0; i < 140; i++) {
    const word = Math.sin(i * 0.31) * 0.5 + 0.5;
    const syl = Math.abs(Math.sin(i * 1.7 + Math.sin(i * 0.43) * 2));
    const pause = i % 37 > 30 || i < 6;
    const v = pause ? 0.08 + 0.05 * Math.abs(Math.sin(i * 3.1)) : 0.25 + 0.55 * word * (0.5 + 0.5 * syl);
    history.push(v);
    voicedHistory.push(!pause && v > 0.3);
  }
  const wave = new Float32Array(1024);
  for (let i = 0; i < wave.length; i++)
    wave[i] = 0.12 * Math.sin(i * 0.05) * Math.sin(i * 0.0061) + 0.05 * Math.sin(i * 0.17 + 1) + 0.02 * Math.sin(i * 0.41);
  const bins = new Uint8Array(1024);
  for (let i = 0; i < bins.length; i++) bins[i] = Math.max(0, Math.min(255, 235 - i * 1.3 + 25 * Math.sin(i * 0.7)));
  return {
    phase,
    level: 0.62,
    voiced: true,
    lastVoice: 0,
    startedAt: 0,
    history,
    voicedHistory,
    wave,
    bins,
    elapsed: 7.4,
    voiceFrom: 0.3,
    voiceTo: 7.3,
    playhead: 4.1,
    playing: false,
    duration: 7,
    source: "sample",
    now: 300,
    calm: true,
  };
}
