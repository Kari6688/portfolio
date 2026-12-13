"use client";

import { audio } from "@/components/voice/audio";

/**
 * The sound behind each voice card, kept in this browser.
 *
 * The board lives in localStorage, which holds a few megabytes of text
 * at most; a minute of voice is more than that on its own. So the
 * sound goes to IndexedDB under the card's id, as 16 kHz 16-bit
 * samples (plenty for a voice, a sixth of what the microphone gives),
 * and the card only says that it has some.
 *
 * And one player for all of them, so starting one note stops another.
 */

const DB = "knowledge-map";
const STORE = "voice";
const RATE = 16000;

type Stored = { rate: number; pcm: ArrayBuffer };

let dbp: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    if (typeof indexedDB === "undefined") return rej(new Error("no indexedDB"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  dbp.catch(() => (dbp = null));
  return dbp;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((res, rej) => {
        const r = fn(d.transaction(STORE, mode).objectStore(STORE));
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      }),
  );
}

/** Down to RATE by averaging, which is also the low-pass it needs. */
function shrink(x: Float32Array, rate: number): Int16Array {
  const k = rate / RATE;
  const n = Math.floor(x.length / k);
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.floor(i * k);
    const b = Math.max(a + 1, Math.floor((i + 1) * k));
    let s = 0;
    for (let j = a; j < b; j++) s += x[j];
    const v = s / (b - a);
    out[i] = Math.max(-32768, Math.min(32767, Math.round(v * 32767)));
  }
  return out;
}

export async function keepClip(id: string, samples: Float32Array, rate: number): Promise<boolean> {
  try {
    const pcm = rate > RATE ? shrink(samples, rate) : Int16Array.from(samples, (v) => Math.round(v * 32767));
    const value: Stored = { rate: rate > RATE ? RATE : rate, pcm: pcm.buffer as ArrayBuffer };
    await tx("readwrite", (s) => s.put(value, id));
    return true;
  } catch {
    return false;
  }
}

export async function dropClip(id: string) {
  try {
    await tx("readwrite", (s) => s.delete(id));
  } catch {
    /* nothing kept, nothing to drop */
  }
}

/** Sound kept for cards that are no longer on the board. */
export async function dropClipsExcept(ids: Set<string>) {
  try {
    const keys = (await tx("readonly", (s) => s.getAllKeys())) as string[];
    await Promise.all(keys.filter((k) => !ids.has(k)).map(dropClip));
  } catch {
    /* fine */
  }
}

const buffers = new Map<string, AudioBuffer>();

async function bufferFor(id: string): Promise<AudioBuffer | null> {
  const had = buffers.get(id);
  if (had) return had;
  try {
    const v = (await tx("readonly", (s) => s.get(id))) as Stored | undefined;
    if (!v) return null;
    const pcm = new Int16Array(v.pcm);
    const ac = audio();
    const b = ac.createBuffer(1, Math.max(1, pcm.length), v.rate);
    const ch = b.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    buffers.set(id, b);
    return b;
  } catch {
    return null;
  }
}

/* ---- one player ------------------------------------------------------ */

type Now = { id: string; node: AudioBufferSourceNode; from: number; duration: number };
let now: Now | null = null;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());

export function onPlayer(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Which clip is playing and how far in it is, 0–1. */
export function playerState(): { id: string | null; at: number } {
  if (!now) return { id: null, at: 0 };
  const t = audio().currentTime - now.from;
  return { id: now.id, at: Math.max(0, Math.min(1, t / now.duration)) };
}

export function stopClip() {
  if (!now) return;
  const n = now;
  now = null;
  n.node.onended = null;
  try {
    n.node.stop();
  } catch {
    /* already */
  }
  n.node.disconnect();
  tell();
}

/** Play a card's sound from `at` (0–1). False if there is none here. */
export async function playClip(id: string, at = 0): Promise<boolean> {
  stopClip();
  const b = await bufferFor(id);
  if (!b) return false;
  const ac = audio();
  const node = ac.createBufferSource();
  node.buffer = b;
  node.connect(ac.destination);
  const off = Math.max(0, Math.min(b.duration - 0.02, at * b.duration));
  node.start(0, off);
  const mine: Now = { id, node, from: ac.currentTime - off, duration: b.duration };
  node.onended = () => {
    if (now === mine) {
      now = null;
      tell();
    }
  };
  now = mine;
  tell();
  return true;
}

export const hasClip = async (id: string) => !!(await bufferFor(id));
