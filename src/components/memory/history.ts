/**
 * What the card remembers: every time it was held, in order.
 *
 * The card itself is never stored. It is this list, played back onto a
 * clean sheet, so any moment in its life can be drawn again by playing
 * fewer of them — which is all the timeline is.
 *
 * Positions are fractions of the card (0–1 across, 0–1 down), so the
 * same history draws the same card at any size.
 */

/** A visit: the first event after half an hour away. Gets a date stamp. */
export type Visit = { k: "v"; t: number };
/** A press: a fingerprint, where it was. `a` turns the print. */
export type Press = { k: "p"; t: number; x: number; y: number; a: number };
/** A rub: a finger dragged across. `s` is how fast, 0–1; fast scuffs. */
export type Rub = { k: "r"; t: number; pts: number[]; s: number };
/** A fold let go: the crease it left, end to end, and how hard, 0–1. */
export type Fold = {
  k: "f";
  t: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  d: number;
  /** Which side of a→b was folded over (+1 or −1): the shadow side. */
  sd: number;
};

export type Ev = Visit | Press | Rub | Fold;

const KEY = "kari-memory-card-v1";
/** Gone this long and coming back is a new visit, with its own stamp. */
export const VISIT_GAP = 30 * 60 * 1000;
/** Enough for years of ordinary use, small enough for localStorage. */
const MAX_EVENTS = 2400;

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export function load(): Ev[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data?.events) ? (data.events as Ev[]) : [];
  } catch {
    return [];
  }
}

export function save(events: Ev[]) {
  try {
    /* Past the cap the oldest touches go, but never a visit: the stamps
       are the card's dates, and losing one would rewrite its past. */
    let list = events;
    if (list.length > MAX_EVENTS) {
      const over = list.length - MAX_EVENTS;
      let dropped = 0;
      list = list.filter((e) => {
        if (dropped < over && e.k !== "v") {
          dropped++;
          return false;
        }
        return true;
      });
    }
    localStorage.setItem(KEY, JSON.stringify({ v: 1, events: list }));
  } catch {
    /* Private mode or full: the card still works, it just forgets. */
  }
}

export function forget() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to do */
  }
}

/** Rounds a rub's points so a long life still fits in storage. */
export const packPts = (pts: number[]) => pts.map(r3);
export { r3 };

/* ---------------------------------------------------------------- */

/** A small seeded random, so a seed always draws the same marks. */
export function rng(seed: number) {
  let s = (Math.floor(seed) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Somebody else's card, held for three years: the one the wall's tile
 * shows, and the one you can borrow to see where yours is going.
 *
 * Written as a life rather than as noise. It was pressed mostly where a
 * right thumb holds a card, rubbed along that edge, folded in half once
 * to go in a pocket, and its corners turned down to mark it.
 */
export function oldCard(): Ev[] {
  const R = rng(1917);
  const DAY = 86400000;
  const end = Date.now() - 6 * DAY;
  const start = end - 3 * 365 * DAY;
  const visits = 13;
  const ev: Ev[] = [];
  /* Visits bunch up early and thin out, the way a thing is used. */
  const times: number[] = [];
  for (let i = 0; i < visits; i++) {
    const f = Math.pow(i / (visits - 1), 1.7);
    times.push(start + f * (end - start) + (R() - 0.5) * 5 * DAY * (i > 0 && i < visits - 1 ? 1 : 0));
  }
  times.sort((a, b) => a - b);
  times.forEach((t0, vi) => {
    let t = t0 + R() * 4 * 3600000;
    ev.push({ k: "v", t });
    const n = 8 + Math.floor(R() * 26);
    for (let j = 0; j < n; j++) {
      t += 4000 + R() * 40000;
      const roll = R();
      if (roll < 0.55) {
        /* The thumb's spot, low on the right, and stray presses. */
        const held = R() < 0.5;
        const x = held ? 0.8 + (R() - 0.5) * 0.16 : 0.15 + R() * 0.7;
        const y = held ? 0.78 + (R() - 0.5) * 0.18 : 0.12 + R() * 0.76;
        ev.push({ k: "p", t, x: r3(x), y: r3(y), a: r3(R() * Math.PI) });
      } else if (roll < 0.92) {
        const pts: number[] = [];
        const edge = R() < 0.5;
        let x = edge ? 0.86 + R() * 0.1 : 0.2 + R() * 0.6;
        let y = edge ? 0.3 + R() * 0.5 : 0.2 + R() * 0.6;
        const ang = edge ? Math.PI / 2 + (R() - 0.5) * 0.6 : R() * Math.PI * 2;
        const len = 0.08 + R() * 0.3;
        const steps = 10;
        for (let s = 0; s <= steps; s++) {
          pts.push(r3(x), r3(y));
          x += (Math.cos(ang) * len) / steps + (R() - 0.5) * 0.01;
          y += (Math.sin(ang) * len * 0.62) / steps + (R() - 0.5) * 0.01;
        }
        ev.push({ k: "r", t, pts, s: r3(R() < 0.1 ? 0.6 + R() * 0.4 : R() * 0.4) });
      } else {
        /* Corners turned down, the same two more than once. */
        const c = R() < 0.6 ? 1 : R() < 0.5 ? 0 : 3;
        const s = 0.1 + R() * 0.1;
        const corners = [
          [0, 0, 1, 1],
          [1, 0, -1, 1],
          [0, 1, 1, -1],
          [1, 1, -1, -1],
        ][c];
        const ax = corners[0] + corners[2] * s * (0.9 + R() * 0.3);
        const ay = corners[1];
        const bx = corners[0];
        const by = corners[1] + corners[3] * s * 0.62 * (0.9 + R() * 0.3);
        ev.push({ k: "f", t, ax: r3(ax), ay: r3(ay), bx: r3(bx), by: r3(by), d: r3(0.4 + R() * 0.5), sd: 1 });
      }
    }
    /* Folded in half to go in a pocket, on the fourth visit, and
       folded the same way again now and then after that. */
    if (vi === 3 || (vi > 3 && R() < 0.25)) {
      t += 9000;
      ev.push({ k: "f", t, ax: 0, ay: r3(0.5 + (R() - 0.5) * 0.01), bx: 1, by: r3(0.5 + (R() - 0.5) * 0.01), d: 1, sd: 1 });
    }
  });
  return ev;
}

/* ---------------------------------------------------------------- */

export type Memory = { i: number; text: string };

const dayGap = (a: number, b: number) => Math.round((b - a) / 86400000);

/**
 * The moments worth a name: firsts, round numbers and returns.
 *
 * Each is pinned to the event that made it, so the timeline can mark it
 * and say it when the scrubber passes.
 */
export function memories(events: Ev[]): Memory[] {
  const out: Memory[] = [];
  let touches = 0;
  let creases = 0;
  let presses = 0;
  let visits = 0;
  let rubbed = 0;
  let wornThrough = false;
  let lastT = 0;
  events.forEach((e, i) => {
    if (e.k === "v") {
      visits++;
      if (visits === 1) out.push({ i, text: "First held" });
      else {
        const gap = dayGap(lastT, e.t);
        out.push({
          i,
          text:
            gap >= 365
              ? `Found again after ${Math.round(gap / 365)} year${gap >= 730 ? "s" : ""}`
              : gap >= 30
                ? `Back after ${Math.round(gap / 30)} month${gap >= 60 ? "s" : ""}`
                : gap >= 2
                  ? `Back after ${gap} days`
                  : gap === 1
                    ? "Back the next day"
                    : "Back later the same day",
        });
      }
    } else {
      touches++;
      if (e.k === "p") {
        presses++;
        if (presses === 1) out.push({ i, text: "First fingerprint" });
      }
      if (e.k === "f") {
        creases++;
        if (creases === 1) out.push({ i, text: "First crease" });
        else if (creases === 10) out.push({ i, text: "Tenth crease" });
      }
      if (e.k === "r") {
        for (let j = 2; j < e.pts.length; j += 2)
          rubbed += Math.hypot(e.pts[j] - e.pts[j - 2], e.pts[j + 1] - e.pts[j - 1]);
        if (!wornThrough && rubbed > 6) {
          wornThrough = true;
          out.push({ i, text: "The print starts to wear" });
        }
      }
      if (touches === 100) out.push({ i, text: "A hundredth touch" });
      if (touches === 500) out.push({ i, text: "Five hundred touches" });
    }
    lastT = e.t;
  });
  return out;
}

/** What the card has been through up to `n` events, for the caption. */
export function tally(events: Ev[], n = events.length) {
  let visits = 0;
  let touches = 0;
  let creases = 0;
  for (let i = 0; i < n; i++) {
    const k = events[i].k;
    if (k === "v") visits++;
    else touches++;
    if (k === "f") creases++;
  }
  return { visits, touches, creases };
}

/**
 * How old the card looks at event `n`, 0–1.
 *
 * Paper yellows with handling and with time, and slows on both: the
 * first year shows, the tenth barely adds. So it is logs, not lines.
 */
export function ageAt(events: Ev[], n: number, now: number) {
  if (!events.length || n <= 0) return 0;
  const first = events[0].t;
  const at = n >= events.length ? now : events[n - 1].t;
  const days = Math.max(0, (at - first) / 86400000);
  let touches = 0;
  for (let i = 0; i < n; i++) if (events[i].k !== "v") touches++;
  const byUse = Math.log10(1 + touches / 15) * 0.32;
  const byTime = Math.log10(1 + days / 20) * 0.3;
  return Math.min(1, byUse + byTime);
}
