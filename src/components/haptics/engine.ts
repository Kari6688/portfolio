import { starts, type Pulse } from "./patterns";

/**
 * Plays a run of pulses through whatever this device can feel with,
 * and always through what it can see and hear.
 *
 * - `buzz`: the Vibration API. Android Chrome (and Samsung Internet,
 *   Opera, Edge on Android). One strength, so a soft pulse becomes a
 *   fast on-off flutter, which a finger reads as weaker.
 * - `tick`: iPhone. Safari has no Vibration API, but since iOS 18 a
 *   switch input (`<input type="checkbox" switch>`) gives a Taptic
 *   tick when it flips. Flipping a hidden one from a tap borrows that
 *   tick. It is one fixed click, so a long pulse is a run of them.
 * - `none`: desktop, iPad, Firefox. Nothing to feel; the pad shakes and
 *   a low tone plays each pulse instead.
 */
export type Feel = "buzz" | "tick" | "none";

export function detect(): Feel {
  if (typeof window === "undefined") return "none";
  const ua = navigator.userAgent;
  const iPhone = /iPhone/.test(ua);
  if (iPhone && "switch" in HTMLInputElement.prototype) return "tick";
  if (!iPhone && typeof navigator.vibrate === "function" && navigator.maxTouchPoints > 0) return "buzz";
  return "none";
}

/* Android: soft pulses as a flutter of this period. */
const FLUTTER = 20;
/* iPhone: a long pulse ticks this often. */
const TICK_EVERY = 55;

function vibrationPattern(pulses: Pulse[]) {
  const out: number[] = [];
  const push = (on: number, off: number) => out.push(on, off);
  for (const q of pulses) {
    if (q.amp >= 0.8 || q.on < FLUTTER * 2) {
      push(q.on, q.off);
      continue;
    }
    const on = Math.max(5, Math.round(FLUTTER * q.amp));
    const n = Math.max(1, Math.round(q.on / FLUTTER));
    for (let i = 0; i < n; i++) push(on, i === n - 1 ? FLUTTER - on + q.off : FLUTTER - on);
  }
  out.pop(); // the rest after the last pulse means nothing to the motor
  return out;
}

export class Player {
  feel: Feel;
  sound = false;
  private ctx: AudioContext | null = null;
  private timers: number[] = [];
  private nodes: OscillatorNode[] = [];
  private label: HTMLLabelElement | null = null;

  constructor() {
    this.feel = detect();
  }

  private switchLabel() {
    if (this.label) return this.label;
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    label.setAttribute("aria-hidden", "true");
    label.style.cssText =
      "position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    label.appendChild(input);
    document.body.appendChild(label);
    this.label = label;
    return label;
  }

  private tick() {
    this.switchLabel().click();
  }

  private audio() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  /** Call from inside a tap: Android and iPhone only let a page buzz
      in answer to one. */
  play(pulses: Pulse[]) {
    this.stop();
    const at = starts(pulses);

    if (this.feel === "buzz") {
      navigator.vibrate(vibrationPattern(pulses));
    } else if (this.feel === "tick") {
      pulses.forEach((q, i) => {
        const n = Math.max(1, Math.round(q.on / TICK_EVERY));
        for (let k = 0; k < n; k++) {
          const t = at[i] + k * TICK_EVERY;
          if (t === 0) this.tick();
          else this.timers.push(window.setTimeout(() => this.tick(), t));
        }
      });
    }

    if (this.sound) {
      const ctx = this.audio();
      if (ctx) {
        const t0 = ctx.currentTime + 0.01;
        const out = ctx.createGain();
        out.gain.value = 0.32;
        out.connect(ctx.destination);
        pulses.forEach((q, i) => {
          const s = t0 + at[i] / 1000;
          const d = Math.max(0.03, q.on / 1000);
          // A low hum with a little grit on top, so laptop speakers,
          // which drop everything under 200 Hz, still carry it.
          for (const [f, g] of [
            [150, 1],
            [300, 0.35],
            [450, 0.12],
          ] as const) {
            const o = ctx.createOscillator();
            const e = ctx.createGain();
            o.frequency.value = f;
            e.gain.setValueAtTime(0, s);
            e.gain.linearRampToValueAtTime(q.amp * g, s + 0.005);
            e.gain.setValueAtTime(q.amp * g, s + d - 0.012);
            e.gain.linearRampToValueAtTime(0, s + d + 0.02);
            o.connect(e).connect(out);
            o.start(s);
            o.stop(s + d + 0.03);
            this.nodes.push(o);
          }
        });
      }
    }
  }

  stop() {
    this.timers.forEach((t) => clearTimeout(t));
    this.timers = [];
    if (this.feel === "buzz") navigator.vibrate(0);
    this.nodes.forEach((o) => {
      try {
        o.stop();
      } catch {
        /* already stopped */
      }
    });
    this.nodes = [];
  }

  dispose() {
    this.stop();
    this.label?.remove();
    this.label = null;
    void this.ctx?.close();
    this.ctx = null;
  }
}
