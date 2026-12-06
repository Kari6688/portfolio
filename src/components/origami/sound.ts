/**
 * Paper, made rather than recorded.
 *
 * Three sounds: the crinkle of paper moving under a finger, which comes
 * in grains as fast as the fold is going; the snap of a crease being
 * pressed flat with a nail; and a rustle for the wrap round the bouquet.
 * All of it is filtered noise, so nothing loads and nothing loops.
 */

type Audio = { ctx: AudioContext; out: GainNode; noise: AudioBuffer };

let audio: Audio | null = null;

function build(): Audio {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const comp = ctx.createDynamicsCompressor();
  comp.connect(ctx.destination);
  const out = ctx.createGain();
  out.gain.value = 0.8;
  out.connect(comp);
  const len = ctx.sampleRate;
  const noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return { ctx, out, noise };
}

/** Builds the audio if it is not built. Call from inside a user gesture. */
export function wake() {
  if (typeof window === "undefined") return;
  if (!audio) audio = build();
  if (audio.ctx.state === "suspended") void audio.ctx.resume();
}

export function setLevel(level: number) {
  if (audio) audio.out.gain.value = level;
}

/* One grain of noise through a bandpass, with a fast attack and a decay. */
function grain(at: number, freq: number, q: number, level: number, decay: number) {
  if (!audio) return;
  const { ctx, out, noise } = audio;
  const n = ctx.createBufferSource();
  n.buffer = noise;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = freq;
  bp.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  n.connect(bp).connect(g).connect(out);
  n.start(at, Math.random() * 0.8);
  n.stop(at + decay + 0.02);
}

/** Paper moving: a short cluster of dry ticks, louder the faster it goes. */
export function crinkle(speed = 0.5) {
  if (!audio) return;
  const t = audio.ctx.currentTime + 0.002;
  const count = 2 + Math.floor(Math.random() * 3 + speed * 3);
  for (let i = 0; i < count; i++) {
    grain(
      t + Math.random() * 0.05,
      1800 + Math.random() * 4200,
      2 + Math.random() * 3,
      0.04 + 0.12 * Math.min(1, speed) * Math.random(),
      0.015 + Math.random() * 0.03,
    );
  }
}

/** A crease pressed flat: a crisp snap and the paper settling after it. */
export function crease() {
  if (!audio) return;
  const t = audio.ctx.currentTime + 0.004;
  grain(t, 2600, 1.2, 0.5, 0.05);
  grain(t + 0.004, 900, 0.8, 0.25, 0.08);
  for (let i = 0; i < 5; i++) {
    grain(t + 0.03 + Math.random() * 0.12, 2500 + Math.random() * 3500, 3, 0.05 + Math.random() * 0.05, 0.02);
  }
}

/** The wrap round the stems: a longer, softer rustle. */
export function rustle() {
  if (!audio) return;
  const t = audio.ctx.currentTime + 0.004;
  for (let i = 0; i < 26; i++) {
    const at = t + Math.pow(Math.random(), 0.8) * 0.55;
    grain(at, 900 + Math.random() * 3000, 1.5, 0.05 + Math.random() * 0.1, 0.03 + Math.random() * 0.05);
  }
}
