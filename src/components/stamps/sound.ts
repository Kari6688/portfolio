/**
 * The desk's two sounds: the rubber going into the pad, and the rubber
 * coming down on the page. Karima's own recordings, in /public/stamps.
 *
 * Web Audio rather than <audio>, because a press is a fraction of a
 * second and an element would start late and could not overlap itself
 * when two presses come close together. The context is made on the first
 * press (browsers only allow sound after a gesture) and the two clips are
 * decoded once.
 */

export type Sound = "ink" | "stamp" | "slide";

const FILES: Record<Sound, string> = {
  ink: "/stamps/sounds/ink.mp3",
  stamp: "/stamps/sounds/stamp.mp3",
  /* Paper over paper, for things arriving on the table. */
  slide: "/stamps/sounds/slide.mp3",
};

let ctx: AudioContext | null = null;
const buffers: Partial<Record<Sound, AudioBuffer>> = {};
let loading: Promise<void> | null = null;

/** Make the context and fetch the clips. Call from a pointer or key event. */
export function wake() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  loading ??= Promise.all(
    (Object.keys(FILES) as Sound[]).map(async (k) => {
      try {
        const res = await fetch(FILES[k]);
        const data = await res.arrayBuffer();
        buffers[k] = await ctx!.decodeAudioData(data);
      } catch {
        /* No sound is better than a broken desk. */
      }
    }),
  ).then(() => undefined);
}

/**
 * Play one clip. `vary` nudges the pitch by up to that share either way,
 * so ten presses in a row do not sound like one press ten times.
 */
export function play(k: Sound, volume = 1, vary = 0) {
  if (!ctx || volume <= 0) return;
  const buf = buffers[k];
  if (!buf) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = 1 + (Math.random() * 2 - 1) * vary;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  src.connect(gain).connect(ctx.destination);
  src.start();
}

/**
 * Play a clip as soon as it is loaded, if the browser lets the page make
 * sound without a press yet. It does after a click that brought you here
 * within the site (the advent door, say); on a cold load it usually does
 * not, and then this stays quiet rather than playing late.
 */
export async function playIfAllowed(k: Sound, volume = 1, within = 900) {
  const t0 = performance.now();
  wake();
  if (!ctx || !loading) return;
  await loading;
  if (ctx.state !== "running" || performance.now() - t0 > within) return;
  play(k, volume);
}
