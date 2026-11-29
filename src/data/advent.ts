/**
 * Twenty-five interactions, one a day through December.
 *
 * An advent calendar of small things: a toggle, a stepper, an undo — the
 * parts of an interface everyone has used a hundred times and nobody has
 * had to think about, built once each, properly, with the thinking shown.
 *
 * Each entry is a door on the board. `title` is what is behind it and
 * `premise` is the problem it is about, which is the part worth reading
 * before the thing itself. `built` says whether there is anything to open
 * yet; a door whose day has come but whose interaction has not says so
 * rather than opening onto nothing.
 *
 * `w` and `h` are the door's share of the board — most are one square,
 * and a handful are wider or taller so the grid reads as a calendar
 * rather than as a spreadsheet of twenty-five identical boxes.
 */
export type Kind = "Controls" | "Feedback" | "Gesture" | "Layout";

export const kinds: Kind[] = ["Controls", "Feedback", "Gesture", "Layout"];

export type Door = {
  day: number;
  title: string;
  premise: string;
  /** Whether the interaction behind the door exists yet. */
  built?: boolean;
  /**
   * What kind of problem it is, which is what the wall filters on.
   *
   * Four, because four is the most a row of chips can hold before it
   * stops being a glance — and because every one of the twenty-five
   * falls into one of them without being pushed.
   */
  kind: Kind;
  w?: 1 | 2;
  h?: 1 | 2;
};

/** December 2026: the month the doors are dated to. */
export const ADVENT_YEAR = 2026;
export const ADVENT_MONTH = 12;

export const doors: Door[] = [
  {
    day: 1,
    kind: "Controls",
    title: "A switch that says what it did",
    premise:
      "A toggle flips and something, somewhere, is now different. Most of them leave you to guess what. This one answers in the same breath, in the place you are already looking.",
    built: true,
    w: 2,
    h: 2,
  },
  {
    day: 2,
    kind: "Feedback",
    title: "A number that arrives",
    premise:
      "A figure worth reading is worth a moment of attention. Counting up to it buys that moment — but only once, only on screen, and never for someone who has asked for less motion.",
    built: true,
  },
  {
    day: 3,
    kind: "Feedback",
    title: "Copy, confirmed in place",
    premise:
      "The clipboard is silent. A button that copies has to say so itself, and it should say it where the click landed rather than in a toast in the corner of the screen.",
    built: true,
  },
  {
    day: 4,
    kind: "Controls",
    title: "A stepper that resists",
    premise:
      "At the end of its range a stepper usually just stops, and a dead button reads as a broken one. Resistance says the same thing with the control still alive under your finger.",
  },
  {
    day: 5,
    kind: "Feedback",
    title: "Undo, with the clock showing",
    premise:
      "Every undo toast is a deadline nobody can see. Drawing the time left turns a guess into a decision.",
  },
  {
    day: 6,
    kind: "Controls",
    title: "A segmented control with one moving part",
    premise:
      "Three tabs lighting up in turn is three things changing. One marker sliding between them is one choice being made.",
  },
  {
    day: 7,
    kind: "Feedback",
    title: "Password strength that teaches",
    premise:
      "A bar that goes from red to green grades you. The useful version says which rule is still unmet, and stops saying it the moment it is.",
    w: 2,
  },
  {
    day: 8,
    kind: "Gesture",
    title: "Drag to reorder, without the jump",
    premise:
      "The row you are holding should stay under your finger and the others should make room around it. Most implementations do the opposite.",
  },
  {
    day: 9,
    kind: "Gesture",
    title: "Swipe, with a point of no return",
    premise:
      "A destructive swipe needs a moment where you can still change your mind, and a moment where it is clear you no longer can.",
  },
  {
    day: 10,
    kind: "Layout",
    title: "A tooltip that knows the edge",
    premise:
      "Near the right-hand side of the window a tooltip either flips or gets clipped. Flipping is not hard; knowing when to is the interaction.",
  },
  {
    day: 11,
    kind: "Layout",
    title: "An accordion that keeps its place",
    premise:
      "Closing a section above the one you are reading pulls the page out from under you. The scroll position has to be held while the height changes.",
  },
  {
    day: 12,
    kind: "Layout",
    title: "A date picker that reads as a sentence",
    premise:
      "Nobody thinks in a grid of numbered squares. They think \"Friday next week\" — so the field says that back, and the grid is there for when it is wrong.",
    h: 2,
  },
  {
    day: 13,
    kind: "Layout",
    title: "Search results that settle",
    premise:
      "Results that reflow on every keystroke are unreadable. Holding the list still until the typing stops is most of the work.",
  },
  {
    day: 14,
    kind: "Controls",
    title: "A slider with detents",
    premise:
      "A continuous slider is hard to land on a round number. A little pull towards the ones that matter makes it easy without taking the range away.",
  },
  {
    day: 15,
    kind: "Layout",
    title: "An empty state that fills itself",
    premise:
      "The first thing a new user sees is nothing. The screen can show what it will look like once there is something, and let them start from that.",
  },
  {
    day: 16,
    kind: "Controls",
    title: "Multi-select that counts",
    premise:
      "Ticking boxes is a running total nobody prints. The action at the bottom should say how many it is about to act on.",
  },
  {
    day: 17,
    kind: "Gesture",
    title: "A file drop that catches",
    premise:
      "The target has to be bigger than it looks, say yes before the file lands, and say no to the ones it cannot take — before the upload, not after.",
  },
  {
    day: 18,
    kind: "Feedback",
    title: "Progress that admits it is stuck",
    premise:
      "A bar that creeps to 90% and sits there is lying. A bar that says what it is waiting for is doing its job.",
    w: 2,
  },
  {
    day: 19,
    kind: "Gesture",
    title: "A carousel you can throw",
    premise:
      "Momentum, a snap, and a stop that respects where you let go — the difference between a carousel and a row of arrows.",
  },
  {
    day: 20,
    kind: "Controls",
    title: "A checkbox that signs its name",
    premise:
      "The tick is drawn in one stroke, the way a hand would. Thirty frames of work for something nobody will mention, which is the point.",
  },
  {
    day: 21,
    kind: "Feedback",
    title: "A field that waits to judge",
    premise:
      "Validating as you type calls you wrong before you have finished being right. Validating on blur, and forgiving on return, is the humane order.",
  },
  {
    day: 22,
    kind: "Layout",
    title: "A modal that remembers where it came from",
    premise:
      "It opens from the thing you clicked and goes back into it, and focus lands where it would have been if the dialog had never been there.",
  },
  {
    day: 23,
    kind: "Gesture",
    title: "A scrubber with a preview",
    premise:
      "Dragging a playhead blind is a lottery. A frame under the finger turns scrubbing into reading.",
  },
  {
    day: 24,
    kind: "Feedback",
    title: "A notification you can live with",
    premise:
      "It has to arrive without taking the page, stay long enough to be read, and leave without being dismissed. All three, or it is an interruption.",
  },
  {
    day: 25,
    kind: "Feedback",
    title: "A thank-you that takes a bow",
    premise:
      "The last door. Everything above it was a part of an interface; this one is just a small well-made moment, which is the whole argument.",
    w: 2,
    h: 2,
  },
];

/**
 * How many doors are open.
 *
 * In December it is the date. Before it, every door is open — the board
 * is the pitch until it is the calendar, and a page of twenty-five shut
 * boxes says nothing to anyone arriving early. After it, all of them.
 */
export function openCount(now: Date = new Date()): number {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  if (y > ADVENT_YEAR || (y === ADVENT_YEAR && m > ADVENT_MONTH)) return 25;
  if (y === ADVENT_YEAR && m === ADVENT_MONTH) return Math.min(25, now.getDate());
  return 25;
}

/** Whether the calendar has started, which is what the board says above itself. */
export function hasStarted(now: Date = new Date()): boolean {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  return y > ADVENT_YEAR || (y === ADVENT_YEAR && m >= ADVENT_MONTH);
}

export const doorFor = (day: number) => doors.find((d) => d.day === day);

/** How many are actually built, which the board is honest about. */
export const builtCount = doors.filter((d) => d.built).length;
