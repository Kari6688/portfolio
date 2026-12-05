/**
 * The room's sound, made rather than loaded.
 *
 * Two things: a slow pad under the whole page, and the click of a
 * switch. Both are synthesised, so there is no file to fetch, nothing to
 * license and nothing that loops audibly — the pad is a chord whose
 * voices breathe at different rates, with the odd note let fall over it,
 * so it never comes round to the same place twice.
 *
 * A browser will not play sound before the visitor has touched the page.
 * So the room is built on the first touch, and if sound is on it fades
 * in from there: the first press of anything, the lamp included.
 */

type Room = {
  ctx: AudioContext;
  music: GainNode;
  clicks: GainNode;
  stop: () => void;
};

let room: Room | null = null;

/* An impulse response for a small, soft room: noise, decaying. */
function reverb(ctx: AudioContext, seconds = 3.2) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
  }
  const node = ctx.createConvolver();
  node.buffer = buf;
  return node;
}

/* D major nine, spread out: D2, A2, F#3, C#4, E4. */
const CHORD = [73.42, 110, 185, 277.18, 329.63];
/* What falls over it now and then: D major pentatonic, up high. */
const BELLS = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];

function build(): Room {
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);

  const music = ctx.createGain();
  music.gain.value = 0;
  music.connect(out);

  const clicks = ctx.createGain();
  clicks.gain.value = 0.7;
  clicks.connect(out);

  const hall = reverb(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  hall.connect(wet).connect(music);

  /* The pad, under a lowpass that drifts so it opens and closes. */
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 700;
  tone.Q.value = 0.4;
  tone.connect(music);
  tone.connect(hall);
  const drift = ctx.createOscillator();
  const driftDepth = ctx.createGain();
  drift.frequency.value = 0.031;
  driftDepth.gain.value = 260;
  drift.connect(driftDepth).connect(tone.frequency);
  drift.start();

  const nodes: AudioScheduledSourceNode[] = [drift];
  CHORD.forEach((f, i) => {
    const voice = ctx.createGain();
    voice.gain.value = 0.05 / (1 + i * 0.25);
    voice.connect(tone);
    /* Each voice swells on its own clock, so the chord keeps changing
       colour without ever changing notes. */
    const breath = ctx.createOscillator();
    const breathDepth = ctx.createGain();
    breath.frequency.value = 0.045 + i * 0.017;
    breathDepth.gain.value = voice.gain.value * 0.8;
    breath.connect(breathDepth).connect(voice.gain);
    breath.start();
    nodes.push(breath);
    for (const [type, cents] of [
      ["sine", -5],
      ["triangle", 6],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = cents;
      o.connect(voice);
      o.start();
      nodes.push(o);
    }
  });

  /* Air: brown noise, very low, so the silence has a room in it. */
  const airLen = ctx.sampleRate * 4;
  const airBuf = ctx.createBuffer(1, airLen, ctx.sampleRate);
  const a = airBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < airLen; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    a[i] = last * 3.5;
  }
  const air = ctx.createBufferSource();
  air.buffer = airBuf;
  air.loop = true;
  const airTone = ctx.createBiquadFilter();
  airTone.type = "lowpass";
  airTone.frequency.value = 420;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.05;
  air.connect(airTone).connect(airGain).connect(music);
  air.start();
  nodes.push(air);

  /* A note let fall every few seconds, mostly into the reverb. */
  let timer = 0;
  const bell = () => {
    const t = ctx.currentTime + 0.05;
    const f = BELLS[Math.floor(Math.random() * BELLS.length)];
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.022, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4);
    o.connect(g);
    g.connect(hall);
    g.connect(music);
    o.start(t);
    o.stop(t + 4.1);
    timer = window.setTimeout(bell, 3500 + Math.random() * 6000);
  };
  timer = window.setTimeout(bell, 2500);

  return {
    ctx,
    music,
    clicks,
    stop: () => {
      window.clearTimeout(timer);
      nodes.forEach((n) => {
        try {
          n.stop();
        } catch {}
      });
      void ctx.close();
    },
  };
}

/** Builds the room if it is not built. Call from inside a user gesture. */
export function wake() {
  if (typeof window === "undefined") return null;
  if (!room) room = build();
  if (room.ctx.state === "suspended") void room.ctx.resume();
  return room;
}

/** Fades the pad to a level, 0 to 1. Does nothing until the room exists. */
export function setMusic(level: number, seconds = 2.5) {
  if (!room) return;
  const g = room.music.gain;
  const t = room.ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  g.linearRampToValueAtTime(level * 0.9, t + seconds);
}

export function setClicks(level: number) {
  if (room) room.clicks.gain.value = level;
}

/**
 * The switch: a real one, not a chime. A lamp's push switch makes two
 * sounds a few hundredths of a second apart, the catch as it gives and
 * the snap as it seats, each a tick of bright noise over a short knock
 * from the plastic body. On is the crisper of the two; off is lower and
 * duller, the way a switch sounds pushed back.
 */
export function click(on: boolean) {
  if (!room) return;
  const { ctx, clicks } = room;
  const t = ctx.currentTime + 0.005;

  const tick = (at: number, freq: number, level: number, body: number) => {
    /* The tick: a few milliseconds of noise through a narrow band. */
    const len = Math.floor(ctx.sampleRate * 0.025);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 8);
    const n = ctx.createBufferSource();
    n.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.value = level;
    n.connect(bp).connect(ng).connect(clicks);
    n.start(at);

    /* The knock: the housing ringing for a moment, low and quick. */
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(body, at);
    o.frequency.exponentialRampToValueAtTime(body * 0.6, at + 0.04);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level * 0.5, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
    o.connect(g).connect(clicks);
    o.start(at);
    o.stop(at + 0.06);
  };

  if (on) {
    tick(t, 2600, 0.35, 210);
    tick(t + 0.032, 3400, 0.5, 240);
  } else {
    tick(t, 1900, 0.3, 170);
    tick(t + 0.045, 2300, 0.42, 150);
  }
}
