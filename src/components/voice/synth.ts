/**
 * A small voice, made from spelling.
 *
 * Where there is no microphone (or it is refused) the note is spoken by
 * this instead: each syllable is a pulse train through three formants,
 * picked from the vowel the word is spelled with, with a hiss or a click
 * in front of it for the consonant. It is not trying to be understood. It
 * is a voice-shaped sound whose words start and stop exactly where the
 * transcript says, so swapping one re-speaks just that word, in the same
 * pitch it was said at.
 */

export const SR = 24000;

/** One word of a note: what was said, the sound of it, and the pause after. */
export type Clip = {
  id: number;
  /** Empty where no transcript was available and the word was found by its pauses. */
  text: string;
  s: Float32Array;
  /** Silence after it, in samples. */
  gap: number;
};

let nextId = 1;
export const clipId = () => nextId++;

const VOW: Record<string, [number, number, number]> = {
  a: [730, 1090, 2440],
  e: [530, 1840, 2480],
  i: [300, 2200, 2900],
  o: [570, 840, 2410],
  u: [320, 900, 2300],
  y: [300, 2200, 2900],
  é: [450, 1900, 2500],
};
const NAS: [number, number, number] = [250, 1200, 2500];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909);
    return ((s ^= s >>> 16) >>> 0) / 4294967296;
  };
}

function syllables(word: string) {
  const w = word.toLowerCase().replace(/[^a-zé']/g, "");
  const parts = w.match(/[^aeiouyé]*[aeiouyé]+/g) ?? [w + "a"];
  const n = Math.max(1, Math.min(parts.length, Math.round(w.length / 3.2) || 1));
  return Array.from({ length: n }, (_, k) => {
    const p = parts[Math.min(k, parts.length - 1)];
    const on = p.replace(/[aeiouyé]+$/, "");
    return { on: on.slice(-1), v: p.slice(on.length)[0] };
  });
}

/** One word, gliding from pitch f0a to f0b (Hz). */
function speak(word: string, f0a: number, f0b: number, seed: number) {
  const r = rng(hash(word) + seed);
  const plan = syllables(word).map((s, k) => {
    const stress = k === 0 ? 1 : 0.4;
    const kind = !s.on
      ? "none"
      : "sfhzcx".includes(s.on)
        ? "fric"
        : "tkpbdgq".includes(s.on)
          ? "plos"
          : "mnlrwvj".includes(s.on)
            ? "nas"
            : "none";
    const onLen = kind === "fric" ? 0.075 : kind === "plos" ? 0.045 : kind === "nas" ? 0.055 : 0;
    const vLen = 0.1 + 0.07 * stress + r() * 0.04;
    return { kind, onN: Math.round(onLen * SR), n: Math.round((onLen + vLen) * SR), stress, F: VOW[s.v] ?? VOW.a };
  });
  const total = plan.reduce((a, p) => a + p.n, 0);
  const out = new Float32Array(total);
  let ph = 0;
  let i = 0;
  for (const p of plan) {
    for (let j = 0; j < p.n; j++, i++) {
      const t = i / SR;
      let f0 = f0a + (f0b - f0a) * (i / total) + 18 * p.stress * Math.sin(Math.PI * (j / p.n));
      f0 *= 1 + 0.012 * Math.sin(2 * Math.PI * 5.2 * t);
      let s = 0;
      if (j < p.onN && p.kind === "fric") {
        s = (r() * 2 - 1) * 0.16 * Math.sin((Math.PI * j) / p.onN);
      } else if (j < p.onN && p.kind === "plos") {
        s = j > p.onN * 0.65 ? (r() * 2 - 1) * 0.35 * (1 - (j - p.onN * 0.65) / (p.onN * 0.35)) : 0;
      } else {
        const nasal = j < p.onN && p.kind === "nas";
        const F = nasal ? NAS : p.F;
        const off = p.kind === "nas" ? 0 : p.onN;
        const vj = j - off;
        const vn = p.n - off;
        ph += f0 / SR;
        const K = Math.min(28, Math.floor(3800 / f0));
        for (let h = 1; h <= K; h++) {
          const f = h * f0;
          const a =
            Math.exp(-(((f - F[0]) / 160) ** 2)) +
            0.55 * Math.exp(-(((f - F[1]) / 200) ** 2)) +
            0.22 * Math.exp(-(((f - F[2]) / 260) ** 2)) +
            0.04 / h;
          s += a * Math.sin(2 * Math.PI * h * ph);
        }
        const env = Math.min(1, vj / (0.018 * SR)) * Math.min(1, (vn - vj) / (0.04 * SR));
        s *= 0.22 * env * (0.6 + 0.4 * p.stress) * (nasal ? 0.45 : 1);
      }
      out[i] = s;
    }
  }
  return out;
}

/** What the sample voice says. */
export const PHRASE = "Hey, it's me. I'm running about ten minutes late, so let's meet at the corner café on Tuesday instead.".split(" ");

/** Words the sample voice will offer in place of others, both ways round. */
const PAIRS: Record<string, string[]> = {
  ten: ["five", "twenty"],
  corner: ["little", "river"],
  café: ["bakery", "station"],
  Tuesday: ["Thursday", "Friday"],
  "late,": ["early,"],
  meet: ["eat", "talk"],
  minutes: ["hours"],
  running: ["walking"],
};

export function alternatives(word: string): string[] {
  if (PAIRS[word]) return PAIRS[word];
  const back = Object.entries(PAIRS).find(([, v]) => v.includes(word));
  return back ? [back[0], ...back[1].filter((w) => w !== word)] : [];
}

/** The sample voice's pitch falls through a sentence; at word i of n. */
const pitch = (i: number, n: number): [number, number] => [205 - 40 * (i / n), 200 - 40 * ((i + 1) / n)];

/** A word in the sample voice, at the pitch the i-th of n words is said at. */
export function sayWord(text: string, i: number, n = PHRASE.length, seed = 0): Clip {
  const [a, b] = pitch(i, n);
  const s = speak(text, a, b, seed);
  /* The level the whole phrase is normalised to, so a swapped word
     lands at the loudness of the words round it. */
  for (let k = 0; k < s.length; k++) s[k] *= 1.5;
  return { id: clipId(), text, s, gap: Math.round((/[.,]$/.test(text) ? 0.26 : 0.055) * SR) };
}

export const samplePhrase = () => PHRASE.map((t, i) => sayWord(t, i));

/** A note as one run of samples, and where each word starts in it. */
export function join(words: Clip[]) {
  let n = 0;
  for (const w of words) n += w.s.length + w.gap;
  const data = new Float32Array(n);
  const st: number[] = [];
  let o = 0;
  for (const w of words) {
    st.push(o);
    data.set(w.s, o);
    o += w.s.length + w.gap;
  }
  return { data, st };
}

/** Loudness in 10ms frames, which is what the ribbon and the aligner read. */
export const FRAME = SR / 100;
export function frames(data: Float32Array) {
  const n = Math.ceil(data.length / FRAME);
  const rms = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0;
    const a = k * FRAME;
    const b = Math.min(data.length, a + FRAME);
    for (let i = a; i < b; i++) s += data[i] * data[i];
    rms[k] = Math.sqrt(s / FRAME);
  }
  return rms;
}

/** Peak heights for a waveform drawn in `n` bars. */
export function peaks(s: Float32Array, n: number) {
  const out = new Float32Array(n);
  const per = s.length / n;
  for (let k = 0; k < n; k++) {
    let m = 0;
    const a = Math.floor(k * per);
    const b = Math.floor((k + 1) * per);
    for (let i = a; i < b; i += 2) m = Math.max(m, Math.abs(s[i]));
    out[k] = m;
  }
  return out;
}
