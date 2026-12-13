import type { Pulse } from "@/components/haptics/patterns";

/**
 * What connecting feels like: six words, one for each thing a hand
 * does to the map.
 *
 * They borrow the haptic pad's grammar (day 11): a pulse is how long
 * the motor is on, how long it rests after, and how hard. They are
 * kept short, because they play under a finger that is still moving,
 * and they are told apart by count and weight rather than length:
 *
 * - Grab: the lightest knock. You have hold of a thread.
 * - Find: a flick as the thread snaps onto a card it could join.
 * - Connect: soft as you let go, firm as the pulse lands. Sent, then
 *   received, and the gap between the two is the time the pulse
 *   takes to cross the line, so the second knock is felt when it is
 *   seen.
 * - Fire: a tap on a card sends a pulse down every line it has, and
 *   on to their lines. One knock for the card, then one for each ring
 *   of cards it reaches, each a little weaker, like a ripple that
 *   runs out.
 * - Cut: a hard snap and its echo. A line has gone.
 * - Let go: two faint knocks, falling. Nothing caught.
 */

/** How long a pulse takes to cross one line, in ms. */
export const TRAVEL = 460;

const p = (on: number, off = 0, amp = 1): Pulse => ({ on, off, amp });

export type WordId = "grab" | "find" | "connect" | "fire" | "cut" | "letgo";

export type ConnectWord = { id: WordId; name: string; says: string; pulses: Pulse[] };

export const words: ConnectWord[] = [
  { id: "grab", name: "Grab", says: "Light knock. You have the thread.", pulses: [p(10, 0, 0.55)] },
  { id: "find", name: "Find", says: "A flick as it catches a card.", pulses: [p(7, 0, 0.45)] },
  {
    id: "connect",
    name: "Connect",
    says: "Soft as you let go, firm as it lands.",
    pulses: [p(12, TRAVEL - 12, 0.5), p(24, 0, 1)],
  },
  { id: "fire", name: "Fire", says: "A knock for each ring it reaches.", pulses: fire([1, 1, 1]) },
  { id: "cut", name: "Cut", says: "A hard snap and its echo.", pulses: [p(32, 45, 1), p(12, 0, 0.4)] },
  { id: "letgo", name: "Let go", says: "Two faint knocks, falling.", pulses: [p(12, 60, 0.4), p(8, 0, 0.25)] },
];

export const wordFor = (id: WordId) => words.find((w) => w.id === id)!;

/**
 * Firing a card: one firm knock for the card itself, then one at each
 * depth the pulse reaches, as it lands, getting weaker. `rings[d]` is
 * how many cards are reached at depth d + 1; a ring with no cards
 * leaves a rest, and the run stops after the last one that has any.
 */
export function fire(rings: number[]): Pulse[] {
  const last = rings.reduce((at, n, i) => (n > 0 ? i : at), -1);
  const out: Pulse[] = [];
  let pending = 0;
  out.push(p(18, TRAVEL - 18, 1));
  for (let d = 0; d <= last; d++) {
    const on = 14;
    if (rings[d] > 0) {
      if (pending) out[out.length - 1].off += pending;
      pending = 0;
      out.push(p(on, d === last ? 0 : TRAVEL - on, Math.max(0.3, 0.85 * 0.78 ** d)));
    } else {
      pending += TRAVEL;
    }
  }
  if (last < 0) out[0].off = 0;
  return out;
}
