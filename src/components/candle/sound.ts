/**
 * The candle's sound, made rather than loaded.
 *
 * A flame barely makes any: the odd tick of the wick, a breath when you
 * blow without a microphone, the soft "ffp" of it going out, the scratch
 * of a match to light it again, and a music box once it is out.
 *
 * Nothing here plays low or for long while the microphone is listening.
 * The microphone reads breath as low rumble, and a speaker a few
 * centimetres from it playing anything low would blow the candle out by
 * itself. So the crackle is filtered high, and the breath only plays when
 * the press is the breath.
 */

type Audio = {
  ctx: AudioContext;
  fx: GainNode;
  music: GainNode;
  hall: ConvolverNode;
  breath: { gain: GainNode; filter: BiquadFilterNode };
};

let audio: Audio | null = null;

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function reverb(ctx: AudioContext, seconds = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  const node = ctx.createConvolver();
  node.buffer = buf;
  return node;
}

function build(): Audio {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);

  const fx = ctx.createGain();
  fx.gain.value = 0.8;
  fx.connect(out);

  const music = ctx.createGain();
  music.gain.value = 0.6;
  music.connect(out);

  const hall = reverb(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.5;
  hall.connect(wet).connect(out);

  /* The breath: noise, always running, silent until a press opens it. */
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 2);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(fx);
  src.start();

  return { ctx, fx, music, hall, breath: { gain, filter } };
}

/** Builds the audio if it is not built. Call from inside a user gesture. */
export function wake() {
  if (typeof window === "undefined") return null;
  if (!audio) audio = build();
  if (audio.ctx.state === "suspended") void audio.ctx.resume();
  return audio.ctx;
}

export function context() {
  return audio?.ctx ?? null;
}

export function setLevels(fx: number, music: number) {
  if (!audio) return;
  audio.fx.gain.value = fx;
  audio.music.gain.value = music;
}

/** The breath of a press, 0 to 1, followed every frame. */
export function setBreath(level: number) {
  if (!audio) return;
  const { gain, filter } = audio.breath;
  const t = audio.ctx.currentTime;
  gain.gain.setTargetAtTime(level * level * 0.5, t, 0.03);
  filter.frequency.setTargetAtTime(700 + level * 900, t, 0.05);
}

/** One tick of the wick: a tiny, high, dry click. */
export function crackle(level = 1) {
  if (!audio) return;
  const { ctx, fx } = audio;
  const t = ctx.currentTime + 0.002;
  const len = Math.floor(ctx.sampleRate * 0.012);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const n = ctx.createBufferSource();
  n.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 2200 + Math.random() * 2500;
  const g = ctx.createGain();
  g.gain.value = 0.05 + Math.random() * 0.12 * level;
  n.connect(hp).connect(g).connect(fx);
  n.start(t);
}

/** Going out: a short rush of air and the soft pop of the flame leaving. */
export function puff() {
  if (!audio) return;
  const { ctx, fx } = audio;
  const t = ctx.currentTime + 0.005;
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(ctx, 0.5);
  const lp = ctx.createBiquadFilter();
  lp.type = "bandpass";
  lp.frequency.setValueAtTime(1400, t);
  lp.frequency.exponentialRampToValueAtTime(380, t + 0.35);
  lp.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  n.connect(lp).connect(g).connect(fx);
  n.start(t);
  n.stop(t + 0.5);

  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.18, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  o.connect(og).connect(fx);
  o.start(t);
  o.stop(t + 0.16);
}

/** A match: the scratch along the box, then the head catching. */
export function strike() {
  if (!audio) return;
  const { ctx, fx, hall } = audio;
  const t = ctx.currentTime + 0.005;

  const scratch = ctx.createBufferSource();
  scratch.buffer = noiseBuffer(ctx, 0.3);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(2400, t);
  bp.frequency.linearRampToValueAtTime(4200, t + 0.16);
  bp.Q.value = 1.2;
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.0001, t);
  sg.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
  /* Grain: the gain stutters, the way a head drags on sandpaper. */
  for (let i = 1; i < 9; i++) sg.gain.setValueAtTime(0.2 + Math.random() * 0.35, t + i * 0.016);
  sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  scratch.connect(bp).connect(sg).connect(fx);
  scratch.start(t);
  scratch.stop(t + 0.3);

  const flare = ctx.createBufferSource();
  flare.buffer = noiseBuffer(ctx, 0.8);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 1600;
  const fg = ctx.createGain();
  const f0 = t + 0.14;
  fg.gain.setValueAtTime(0.0001, f0);
  fg.gain.exponentialRampToValueAtTime(0.22, f0 + 0.06);
  fg.gain.exponentialRampToValueAtTime(0.0001, f0 + 0.6);
  flare.connect(lp).connect(fg);
  fg.connect(fx);
  fg.connect(hall);
  flare.start(f0);
  flare.stop(f0 + 0.8);
}

/*
 * Happy Birthday on a music box, in C, up where a comb plays it.
 * [semitones from C5, beats]. The tune is Mildred and Patty Hill's
 * "Good Morning to All", 1893, and has been free to play since 2016.
 */
const TUNE: [number, number][] = [
  [-5, 0.75], [-5, 0.25], [-3, 1], [-5, 1], [0, 1], [-1, 2],
  [-5, 0.75], [-5, 0.25], [-3, 1], [-5, 1], [2, 1], [0, 2],
  [-5, 0.75], [-5, 0.25], [7, 1], [4, 1], [0, 1], [-1, 1], [-3, 2],
  [5, 0.75], [5, 0.25], [4, 1], [0, 1], [2, 1], [0, 3],
];

let playing: { stop: () => void } | null = null;

export function stopTune() {
  playing?.stop();
  playing = null;
}

/** Plays the tune once. A music box slows as its spring runs down. */
export function tune(delay = 0.8) {
  if (!audio) return;
  stopTune();
  const { ctx, music, hall } = audio;
  const bus = ctx.createGain();
  bus.gain.value = 1;
  bus.connect(music);
  bus.connect(hall);
  let t = ctx.currentTime + delay;
  const beat = 0.4;
  TUNE.forEach(([semi, beats], i) => {
    const f = 523.25 * Math.pow(2, semi / 12);
    const slow = 1 + (i / TUNE.length) * 0.22;
    /* A tine: the note, a bright inharmonic partial that dies fast, and
       a click of the pin. */
    [
      [1, 0.32, 1.6],
      [4.2, 0.07, 0.25],
      [2, 0.05, 0.6],
    ].forEach(([mult, level, decay]) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * mult;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
    t += beats * beat * slow;
  });
  const end = t + 2;
  let done = false;
  const stop = () => {
    if (done) return;
    done = true;
    const now = ctx.currentTime;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(bus.gain.value, now);
    bus.gain.linearRampToValueAtTime(0, now + 0.25);
    setTimeout(() => bus.disconnect(), 400);
  };
  playing = { stop };
  setTimeout(() => {
    if (playing?.stop === stop) playing = null;
  }, (end - ctx.currentTime) * 1000);
}

/** For leaving the page. */
export function silence() {
  stopTune();
  setBreath(0);
}
