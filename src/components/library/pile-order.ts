import type { Book } from "@/data/library";

/**
 * How the books lie when they are in a pile rather than on a shelf.
 *
 * The one being read is on top — it is the one that is actually off the
 * shelf — and the rest keep the order they were read in underneath it.
 * The array is front-to-back: position 0 is the cover you can see whole,
 * and everything after it shows only the strip the book in front leaves.
 */
export function pileOrder(library: Book[]): number[] {
  const all = library.map((_, i) => i);
  const reading = library.findIndex((b) => b.status === "reading");
  if (reading === -1) return all;
  return [reading, ...all.filter((i) => i !== reading)];
}

/** Picked up: it comes out of the pile and goes on top. */
export function toFront(order: number[], index: number): number[] {
  return [index, ...order.filter((i) => i !== index)];
}

/** Dealt away: the top book goes under the rest and the next one is up. */
export function toBack(order: number[], index: number): number[] {
  return [...order.filter((i) => i !== index), index];
}
