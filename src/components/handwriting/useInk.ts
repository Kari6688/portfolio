"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import json from "./hand.json";

export type Glyph = {
  /** How far the pen moves on, in thousandths of the size. */
  w: number;
  /** The width of the pencil. */
  pen: number;
  /** The path it took, from the baseline, y down: a line for each stroke. */
  lines: number[][][];
};

export const hand = json.glyphs as Record<string, Glyph>;

/** Small letters have four shapes, and build.mjs gives the other three a
    character each from here: a second a, an a to end on, and one of each. */
const FORMS = 0xe000;
const place = new Map([...json.letters].map((ch, i) => [ch, i]));

/**
 * The shape each character takes among the others. The font does this by
 * itself (calt), and does it in the text field; the ink is drawn letter by
 * letter, so it has to be told. Every second small letter of a word has the
 * second shape, and the last has a tail.
 */
export function shapes(text: string[]) {
  let at = -1;
  return text.map((ch, i) => {
    const n = place.get(ch);
    at = n === undefined ? -1 : at + 1;
    if (n === undefined) return ch;
    const second = at % 2;
    const last = !place.has(text[i + 1]);
    if (!second && !last) return ch;
    return String.fromCharCode(FORMS + n * 3 + (last ? 1 + second : 0));
  });
}

const reach = (line: number[][]) =>
  line.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);

/** Each stroke's turn, in ms from when the letter is begun, `lift` apart. */
export const strokesOf = (ch: string, lift: number) => {
  let at = 0;
  return hand[ch].lines.map((l) => {
    /* One speed all along, so a word is a single line and not a row of jerks. */
    const time = Math.max(50, reach(l) * 0.2);
    const s = { at, for: time };
    at += time + lift;
    return s;
  });
};
const timeOf = (ch: string, lift: number) => {
  const last = hand[ch] ? strokesOf(ch, lift).at(-1) : undefined;
  return last ? last.at + last.for : 40;
};
/** When the next letter can begin: a dot goes on while the word goes on. */
const nextOf = (ch: string, lift: number) => {
  const lines = hand[ch]?.lines ?? [];
  const dot = lines.length > 1 && reach(lines[lines.length - 1]) < 120;
  const body = dot ? strokesOf(ch, lift).at(-2) : undefined;
  return body ? body.at + body.for : timeOf(ch, lift);
};

/** One typed character. `wait` is set while it is still being written. */
export type Mark = { id: number; ch: string; wait?: number; pace: number; lift: number };

/** How fast the pencil goes, and how long it is off the paper, in ms. */
export type Pace = { speed: number; lift: number };

/** However much arrives at once, it is written in about this long. */
const LONGEST = 3200;

/**
 * Text that knows which of its characters are new. Only those are
 * written; the rest stay as they are, wherever in the line you type.
 */
export function useInk(first: string, { speed, lift }: Pace) {
  const [marks, setMarks] = useState<Mark[]>(() => [...first].map((ch, id) => ({ id, ch, pace: 1, lift })));
  const now = useRef(marks);
  const ids = useRef(marks.length);
  /** When the pen is next free. */
  const free = useRef(0);
  const timers = useRef(new Set<number>());

  const put = useCallback((next: Mark[]) => {
    now.current = next;
    setMarks(next);
  }, []);

  /** `forms` are the shapes the new letters take, which is what is drawn. */
  const queue = useCallback((fresh: Mark[], forms: string[]) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return fresh;
    const total = forms.reduce((s, ch) => s + nextOf(ch, lift), 0);
    const t0 = performance.now();
    const behind = Math.max(0, free.current - t0);
    /* A fast typist is kept up with rather than queued behind. */
    const pace = speed * Math.max(1, total / LONGEST, 1 + behind / 250);
    let wait = Math.min(behind, 400);
    let end = wait;
    const out = fresh.map((m, i) => {
      const it = { ...m, wait, pace, lift };
      end = Math.max(end, wait + timeOf(forms[i], lift) / pace);
      wait += nextOf(forms[i], lift) / pace;
      return it;
    });
    free.current = t0 + wait;
    const done = new Set(out.map((m) => m.id));
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      put(now.current.map((m) => (done.has(m.id) ? { ...m, wait: undefined } : m)));
    }, end + 60);
    timers.current.add(timer);
    return out;
  }, [put, speed, lift]);

  const write = useCallback((text: string) => {
    const old = now.current;
    const next = [...text];
    let a = 0;
    while (a < old.length && a < next.length && old[a].ch === next[a]) a++;
    let b = 0;
    while (b < old.length - a && b < next.length - a && old[old.length - 1 - b].ch === next[next.length - 1 - b]) b++;
    const fresh = next.slice(a, next.length - b).map((ch) => ({ id: ids.current++, ch, pace: 1, lift }));
    put([...old.slice(0, a), ...queue(fresh, shapes(next).slice(a, next.length - b)), ...old.slice(old.length - b)]);
  }, [put, queue, lift]);

  const again = useCallback(() => {
    free.current = 0;
    const all = now.current;
    put(queue(all.map((m) => ({ id: ids.current++, ch: m.ch, pace: 1, lift })), shapes(all.map((m) => m.ch))));
  }, [put, queue, lift]);

  useEffect(() => {
    const all = timers.current;
    return () => {
      all.forEach((t) => window.clearTimeout(t));
      all.clear();
    };
  }, []);

  return { marks, write, again };
}
