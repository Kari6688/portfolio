/**
 * Three sounds, made rather than recorded: the gouge in the wood, the
 * brayer on the block, the baren on the back of the paper. Each is the
 * same loop of noise through its own filter, turned up while the tool
 * moves and down when it stops, so the sound is the speed of the hand.
 * Plus one short one for the paper coming down and coming off.
 *
 * Made on the first touch, since browsers only allow sound after one.
 */

export type Voice = "carve" | "roll" | "rub";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
const voices: Partial<Record<Voice, GainNode>> = {};

const SHAPE: Record<Voice, { type: BiquadFilterType; f: number; q: number; max: number }> = {
  carve: { type: "bandpass", f: 3400, q: 1.4, max: 0.22 },
  roll: { type: "bandpass", f: 1500, q: 2.4, max: 0.16 },
  rub: { type: "bandpass", f: 700, q: 0.8, max: 0.2 },
};

export function wake() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    /* Not quite white: a crackle in it, for the grain and the tack. */
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.04 ? 2.2 : 0.7);
    for (const k of Object.keys(SHAPE) as Voice[]) {
      const s = SHAPE[k];
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = s.type;
      f.frequency.value = s.f;
      f.Q.value = s.q;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(f).connect(g).connect(ctx.destination);
      src.start();
      voices[k] = g;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
}

/** How loud a voice is, 0..1, eased so it does not click. */
export function level(k: Voice, v: number) {
  const g = voices[k];
  if (!ctx || !g) return;
  g.gain.setTargetAtTime(Math.max(0, Math.min(1, v)) * SHAPE[k].max, ctx.currentTime, 0.04);
}

export function hush() {
  for (const k of Object.keys(voices) as Voice[]) level(k, 0);
}

/** A sheet of paper: laid down (short, soft) or pulled off (longer). */
export function sheet(long: boolean) {
  if (!ctx || !noise) return;
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = long ? 2200 : 900;
  f.Q.value = 0.7;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  const dur = long ? 0.55 : 0.22;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(long ? 0.12 : 0.18, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}
