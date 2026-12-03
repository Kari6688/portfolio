/**
 * Thirty-one interactions, one a day through December.
 *
 * An advent calendar of small things: a toggle, a stepper, an undo — the
 * parts of an interface everyone has used a hundred times and nobody has
 * had to think about, built once each, properly, with the thinking shown.
 *
 * Each entry is a tile on the wall. `title` is what it is and `premise`
 * is the problem it is about, which is the part worth reading before the
 * thing itself. Whether one exists yet is not written here: it is
 * whether a demo is registered for that day, which is one fact in one
 * place rather than two that can disagree.
 *
 * The dates are a gate again. A day is shut until midnight on it, and a
 * shut tile says when it opens rather than pretending to be nothing —
 * past a day away as a date, inside a day as a clock running down. That
 * is the whole of what an advent calendar is, and the page is still one
 * link: everything is on it, and what is shut is shut in public.
 */
export type Kind = "Controls" | "Feedback" | "Gesture" | "Layout";

export const kinds: Kind[] = ["Controls", "Feedback", "Gesture", "Layout"];

export type Door = {
  day: number;
  title: string;
  premise: string;
  /**
   * What kind of problem it is, which is what the wall filters on.
   *
   * Four, because four is the most a row of chips can hold before it
   * stops being a glance — and because every one of the thirty-one
   * falls into one of them without being pushed.
   */
  kind: Kind;
};

/** December 2026: the month they are dated to. */
export const ADVENT_YEAR = 2026;
export const ADVENT_MONTH = 12;

export const doors: Door[] = [
  {
    day: 1,
    kind: "Layout",
    title: "A map that stays a map",
    premise:
      "Pointing at a pin names it where it is; opening one puts the photo and the line about it beside the map rather than over it, so nothing you were reading the map for is ever covered by what you asked it. A shop past the edge is not dropped either — it sits on the nearest border with an arrow pointing the way, the way a paper map says the good place is further up the road.",
  },
  {
    day: 2,
    kind: "Gesture",
    title: "A shelf that becomes a stack",
    premise:
      "On a wide screen the books stand on a shelf, spines out, and one opens to its cover and a line about it. Nine spines will not fit across a phone, so there they come off the shelf and lie in a stack on the table, and every one of them is a body with weight and grip. Drag one and it comes with your finger; tap one and it is pulled out sideways, and if it was near the bottom, whatever was lying on it loses its footing and comes down. Tidy up puts them back.",
  },
  {
    day: 3,
    kind: "Gesture",
    title: "A stamp that runs out of ink",
    premise:
      "Four station stamps, a pad and a book. Ink loads on the pad and leaves on the page, about two thirds of what is left each press, so the first print is solid, the second broken and the third a ghost — paler as holes in the ink, not as a lower opacity, because that is what a dry stamp does.",
  },
  {
    day: 4,
    kind: "Feedback",
    title: "A lamp that shows you the room",
    premise:
      "Light is feedback before it is decoration: switch a lamp on and the room answers. So the page is dark and the lamp is the only control on it, and what it says back is not a state change but everything that was there all along — a note on the wall, a shelf of books, the corner of a room.",
  },
  {
    day: 5,
    kind: "Gesture",
    title: "A candle you blow out",
    premise:
      "Breath is the oldest way there is to put out a light, and every phone has something that can hear it. Blow at the screen and the flame leans away, gutters and goes out, and the smoke comes off the wick. No microphone, and pressing and holding is the breath — the same candle, the same wish.",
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
    kind: "Controls",
    title: "A switch that says what it did",
    premise:
      "A toggle flips and something, somewhere, is now different. Most of them leave you to guess what. This one answers in the same breath, in the place you are already looking.",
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
    title: "A letter sealed with wax",
    premise:
      "Write a short letter, fold it into the envelope and press and hold on the flap: wax pours for as long as you hold, and letting go brings the stamp down on whatever is there. Send it as a link, and whoever opens it has to hold the seal until it gives. Nothing is stored — the letter, and the exact seal it was closed with, travel in the link itself.",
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
      "Christmas, and the one door on the wall that is not about a problem. Everything around it is a part of an interface; this is a small well-made moment for its own sake, which is the whole argument.",
  },
  {
    day: 26,
    kind: "Layout",
    title: "A table that keeps its bearings",
    premise:
      "Scroll a wide table and the first thing you lose is which column you are in, then which row. The header and the first column stay where they are, and the cell under the pointer says both out loud — so a number in the middle of a big grid is never a number without a name.",
  },
  {
    day: 27,
    kind: "Gesture",
    title: "Swipe to delete, with a way back",
    premise:
      "A row that vanishes under the thumb is a mistake waiting to happen on a bus. The swipe uncovers the action rather than performing it, the second press is the one that counts, and what goes stays recoverable for as long as the row is still warm.",
  },
  {
    day: 28,
    kind: "Controls",
    title: "A filter that shows its work",
    premise:
      "Four dropdowns and a search box can hold a state nobody can read back. What is applied comes out as chips you can take off one at a time, and the line beside them says how much of the list you are actually looking at.",
  },
  {
    day: 29,
    kind: "Feedback",
    title: "A save that already happened",
    premise:
      "Waiting on a round trip to colour a star is making someone watch your network. The change lands at once and reconciles quietly; if the server disagrees it comes back, says so, and leaves the retry where the click was.",
  },
  {
    day: 30,
    kind: "Layout",
    title: "A way back that lands where you left",
    premise:
      "Returning to a long list and arriving at the top loses your place twice: once for the scroll and once for the thing you had just read. The position is kept, the row you came from is marked for a moment, and neither is announced.",
  },
  {
    day: 31,
    kind: "Feedback",
    title: "Thirty-one, played back",
    premise:
      "The last door, on the last day. The wall folds in on itself and runs the whole month at once, small and in order. The argument all December was that none of these is worth a paragraph on its own and that all of them together are; this is that sentence said in one go.",
  },
];

export const doorFor = (day: number) => doors.find((d) => d.day === day);

/**
 * How many doors there are, and the number of the last one.
 *
 * Read off the list rather than written down beside it. The wall counts
 * what is left to come with one and steps to the end with the other,
 * and a month that grew from twenty-five days to thirty-one should not
 * need either of them found and changed by hand.
 */
export const dayCount = doors.length;
export const lastDay = doors[doors.length - 1].day;

/**
 * Midnight on the day it opens, in whoever is reading's own time.
 *
 * Local and not UTC, deliberately: an advent calendar opens when it is
 * that day where you are, and a reader in Auckland being shown a shut
 * door on the morning of the second would be right to think it broken.
 */
export const opensAt = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).getTime();

/** The date on a shut tile, for anything more than a day out. */
export const openDate = (day: number) =>
  new Date(ADVENT_YEAR, ADVENT_MONTH - 1, day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
  });
