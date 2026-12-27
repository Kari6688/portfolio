/* The reader's two notes and the pack's tear. Made rather than recorded:
   a beep is a beep, and torn foil is noise with the bottom taken out. */
let ctx: AudioContext | null = null;

function on() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function beep() {
  const ac = on();
  if (!ac) return;
  [880, 1320].forEach((f, i) => {
    const t = ac.currentTime + i * 0.11;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + 0.15);
  });
}

export function tear() {
  const ac = on();
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * 0.28);
  const buf = ac.createBuffer(1, n, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const grain = Math.random() < 0.35 ? 1 : 0.25;
    d[i] = (Math.random() * 2 - 1) * grain * (1 - i / n);
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2400;
  const g = ac.createGain();
  g.gain.value = 0.12;
  src.connect(hp).connect(g).connect(ac.destination);
  src.start();
}

export const calm = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
