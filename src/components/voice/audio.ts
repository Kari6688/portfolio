import { FRAME, SR, clipId, type Clip } from "./synth";

/**
 * Sound in and out: playback, the grains you hear when scrubbing, the
 * microphone, the browser's own speech recogniser, and lining the words
 * it heard up with the sound they came from.
 */

let ac: AudioContext | null = null;

export function audio() {
  if (!ac) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new A();
  }
  if (ac.state === "suspended") void ac.resume();
  return ac;
}

/* ---- out ----------------------------------------------------------- */

let playing: AudioBufferSourceNode | null = null;

export function stopPlaying() {
  if (!playing) return;
  playing.onended = null;
  try {
    playing.stop();
  } catch {
    /* already stopped */
  }
  playing = null;
}

/**
 * Play samples [from, to) and say when it ends. Returns the context time
 * that sample 0 would have played at, which is what a playhead needs.
 */
export function play(data: Float32Array, from: number, to: number | null, onEnd?: () => void) {
  stopPlaying();
  const a = audio();
  const n = Math.max(1, data.length);
  const b = a.createBuffer(1, n, SR);
  b.getChannelData(0).set(data.length ? data : new Float32Array(1));
  const s = a.createBufferSource();
  s.buffer = b;
  s.connect(a.destination);
  const off = from / SR;
  if (to == null) s.start(0, off);
  else s.start(0, off, Math.max(0.01, (to - from) / SR));
  s.onended = () => {
    if (playing === s) {
      playing = null;
      onEnd?.();
    }
  };
  playing = s;
  return a.currentTime - off;
}

/** A short windowed slice from `at` seconds: what a scrub sounds like. */
export function grain(data: Float32Array, at: number, len = 0.07) {
  const a = audio();
  const n = Math.floor(len * SR);
  const st = Math.max(0, Math.min(data.length - n, Math.floor(at * SR)));
  if (n <= 0 || data.length < n) return;
  const b = a.createBuffer(1, n, SR);
  const ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = data[st + i] * Math.sin((Math.PI * i) / n);
  const s = a.createBufferSource();
  s.buffer = b;
  s.connect(a.destination);
  s.start();
}

/* ---- in ------------------------------------------------------------ */

export const canRecord = () => typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;

/** Rough pitch of a chunk, by autocorrelation; 0 where it is not voiced. */
export function pitchOf(x: Float32Array, rate: number) {
  const lo = Math.floor(rate / 400);
  const hi = Math.floor(rate / 80);
  let best = 0;
  let lag = 0;
  const n = Math.min(x.length - hi, 1024);
  if (n <= 0) return 0;
  let e = 0;
  for (let i = 0; i < n; i++) e += x[i] * x[i];
  if (e < 1e-4) return 0;
  for (let l = lo; l <= hi; l += 2) {
    let c = 0;
    for (let i = 0; i < n; i++) c += x[i] * x[i + l];
    if (c > best) {
      best = c;
      lag = l;
    }
  }
  return best / e > 0.45 && lag ? rate / lag : 0;
}

export type Mic = {
  /** Start keeping what it hears; `onFrame` gets each 10ms of loudness and pitch. */
  start(onFrame: (rms: number, f0: number) => void): void;
  /** Stop, and hand back what was heard at SR. */
  stop(): Float32Array;
  close(): void;
};

/**
 * Ask for the microphone. ScriptProcessor rather than a worklet: it is
 * deprecated but it is everywhere, needs no extra file, and a voice note
 * is not a job a worklet would do better.
 */
export async function openMic(): Promise<Mic> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const a = audio();
  const src = a.createMediaStreamSource(stream);
  const proc = a.createScriptProcessor(2048, 1, 1);
  const mute = a.createGain();
  mute.gain.value = 0;
  src.connect(proc);
  proc.connect(mute);
  mute.connect(a.destination);
  const rate = a.sampleRate;
  const per = Math.round(rate / 100);
  let chunks: Float32Array[] = [];
  let on = false;
  let cb: (rms: number, f0: number) => void = () => {};
  proc.onaudioprocess = (e) => {
    if (!on) return;
    const x = new Float32Array(e.inputBuffer.getChannelData(0));
    chunks.push(x);
    const f0 = pitchOf(x, rate);
    for (let k = 0; k + per <= x.length; k += per) {
      let s = 0;
      for (let i = k; i < k + per; i++) s += x[i] * x[i];
      cb(Math.sqrt(s / per), f0);
    }
  };
  return {
    start(onFrame) {
      chunks = [];
      cb = onFrame;
      on = true;
    },
    stop() {
      on = false;
      const n = chunks.reduce((a, c) => a + c.length, 0);
      const all = new Float32Array(n);
      let o = 0;
      for (const c of chunks) {
        all.set(c, o);
        o += c.length;
      }
      chunks = [];
      /* To SR, linearly: a voice note does not need better. */
      const m = Math.floor((n * SR) / rate);
      const out = new Float32Array(m);
      const r = rate / SR;
      for (let i = 0; i < m; i++) {
        const p = i * r;
        const j = Math.floor(p);
        const f = p - j;
        out[i] = (all[j] ?? 0) * (1 - f) + (all[j + 1] ?? 0) * f;
      }
      let pk = 0;
      for (const v of out) pk = Math.max(pk, Math.abs(v));
      if (pk > 0.02) for (let i = 0; i < m; i++) out[i] *= Math.min(6, 0.85 / pk);
      return out;
    },
    close() {
      on = false;
      proc.disconnect();
      src.disconnect();
      mute.disconnect();
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}

/* ---- what was said ------------------------------------------------- */

type Rec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

export const canTranscribe = () =>
  typeof window !== "undefined" &&
  !!((window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition ??
    (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition);

export type Heard = { text: string; final: boolean };

/**
 * The browser's recogniser, giving words as they firm up. Null where
 * there is none (Firefox): the note is then cut into words by its
 * pauses, without their names.
 */
export function listen(onWords: (w: Heard[]) => void) {
  if (!canTranscribe()) return null;
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const R = (W.SpeechRecognition ?? W.webkitSpeechRecognition)!;
  const r = new R();
  r.continuous = true;
  r.interimResults = true;
  r.lang = navigator.language || "en-US";
  let last: Heard[] = [];
  r.onresult = (e) => {
    const out: Heard[] = [];
    for (let i = 0; i < e.results.length; i++) {
      const res = e.results[i];
      for (const t of res[0].transcript.trim().split(/\s+/)) if (t) out.push({ text: t, final: res.isFinal });
    }
    last = out;
    onWords(out);
  };
  r.onerror = () => {};
  let stopped = false;
  let done: () => void = () => {};
  r.onend = () => {
    stopped = true;
    done();
  };
  try {
    r.start();
  } catch {
    return null;
  }
  return {
    /** Stop, and wait a moment for the last words to firm up. */
    finish(): Promise<string[]> {
      return new Promise((res) => {
        const give = () => res(last.map((w) => w.text));
        if (stopped) return give();
        const t = setTimeout(give, 1200);
        done = () => {
          clearTimeout(t);
          give();
        };
        try {
          r.stop();
        } catch {
          give();
        }
      });
    },
    abort() {
      try {
        r.abort();
      } catch {
        /* gone */
      }
    },
  };
}

/* ---- lining them up ------------------------------------------------ */

/** Where there is voice, frame by frame. */
function voiced(rms: Float32Array) {
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const top = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const th = floor + (top - floor) * 0.12;
  const v = Array.from(rms, (x) => x > th);
  /* Close gaps shorter than 60ms: the stops inside a word. */
  for (let k = 0; k < v.length; k++) {
    if (v[k]) continue;
    let e = k;
    while (e < v.length && !v[e]) e++;
    if (k > 0 && e < v.length && e - k < 6) for (let j = k; j < e; j++) v[j] = true;
    k = e;
  }
  return v;
}

/** Runs of voice, in frames, as [start, end). */
function runs(v: boolean[]) {
  const out: [number, number][] = [];
  for (let k = 0; k < v.length; k++) {
    if (!v[k]) continue;
    let e = k;
    while (e < v.length && v[e]) e++;
    out.push([k, e]);
    k = e;
  }
  return out;
}

/**
 * Cut a recording into one clip per word.
 *
 * The recogniser says what was said but not when. So the voiced time is
 * shared out between the words by their length, the way a reader's eye
 * would guess, and each cut is moved to the quietest frame near it,
 * which is usually the gap between two words. With no words, the cuts
 * are the pauses.
 */
export function align(data: Float32Array, rms: Float32Array, words: string[]): Clip[] {
  const v = voiced(rms);
  const rs = runs(v).filter(([a, b]) => b - a >= 4);
  if (!rs.length) return [];
  const first = Math.max(0, rs[0][0] - 4);
  const last = Math.min(rms.length, rs[rs.length - 1][1] + 12);

  let cuts: number[];
  if (!words.length) {
    cuts = [first, ...rs.slice(1).map(([a], i) => Math.round((rs[i][1] + a) / 2)), last];
    words = rs.map(() => "");
  } else {
    const total = rs.reduce((s, [a, b]) => s + b - a, 0);
    const weight = words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, "").length + 1.5);
    const W = weight.reduce((a, b) => a + b, 0);
    const at = (share: number) => {
      let left = share * total;
      for (const [a, b] of rs) {
        if (left <= b - a) return a + left;
        left -= b - a;
      }
      return last;
    };
    cuts = [first];
    let acc = 0;
    for (let i = 0; i < words.length - 1; i++) {
      acc += weight[i];
      const guess = Math.round(at(acc / W));
      let best = guess;
      for (let k = Math.max(cuts[cuts.length - 1] + 3, guess - 12); k <= Math.min(last - 3, guess + 12); k++) {
        if (rms[k] < rms[best]) best = k;
      }
      cuts.push(Math.max(cuts[cuts.length - 1] + 3, best));
    }
    cuts.push(last);
  }
  return words.map((text, i) => ({
    id: clipId(),
    text,
    s: data.slice(cuts[i] * FRAME, Math.min(data.length, cuts[i + 1] * FRAME)),
    gap: 0,
  }));
}

/** A take with the silence trimmed off both ends, for re-saying a word. */
export function trim(data: Float32Array, rms: Float32Array) {
  const v = voiced(rms);
  const a = v.indexOf(true);
  const b = v.lastIndexOf(true);
  if (a < 0) return null;
  return data.slice(Math.max(0, a - 3) * FRAME, Math.min(data.length, (b + 6) * FRAME));
}
