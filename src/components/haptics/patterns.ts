/**
 * A small vocabulary of buzzes.
 *
 * Each word is a run of pulses: how long the motor is on, how long it
 * rests after, and how hard (0–1). Android's motor has one strength, so
 * a softer pulse is played there as a quick on-off flutter; an iPhone
 * can only tick, so a long pulse there is a run of ticks. The strength
 * is always honest in what you see and hear.
 *
 * The words are built to be told apart with your eyes shut, so they
 * differ in the things a fingertip actually reads: how many, how long,
 * whether they speed up or slow down, and whether the rhythm is even.
 */

export type Pulse = { on: number; off: number; amp: number };

export type Word = {
  id: string;
  name: string;
  /** What it says, in a line. */
  says: string;
  pulses: Pulse[];
};

export type Group = { id: string; name: string; words: Word[] };

const p = (on: number, off = 0, amp = 1): Pulse => ({ on, off, amp });
const times = (n: number, pulse: Pulse, last?: Pulse) =>
  Array.from({ length: n }, (_, i) => (i === n - 1 && last ? last : pulse));

export const groups: Group[] = [
  {
    id: "actions",
    name: "Actions",
    words: [
      {
        id: "tap",
        name: "Tap",
        says: "One short knock. Your press landed.",
        pulses: [p(16, 0, 0.75)],
      },
      {
        id: "confirm",
        name: "Confirm",
        says: "Light, then firm. It went through.",
        pulses: [p(24, 80, 0.55), p(55, 0, 1)],
      },
      {
        id: "delete",
        name: "Delete",
        says: "One long, heavy thud. Something is gone.",
        pulses: [p(260, 0, 1)],
      },
      {
        id: "refuse",
        name: "Refuse",
        says: "Three hard and quick. No, that didn’t work.",
        pulses: times(3, p(45, 55, 1), p(45, 0, 1)),
      },
    ],
  },
  {
    id: "states",
    name: "States",
    words: [
      {
        id: "waiting",
        name: "Waiting",
        says: "A slow, even tick. Still working on it.",
        pulses: times(4, p(18, 380, 0.5), p(18, 0, 0.5)),
      },
      {
        id: "ready",
        name: "Ready",
        says: "Climbing to a long one. It’s done.",
        pulses: [p(20, 70, 0.45), p(30, 70, 0.7), p(120, 0, 1)],
      },
      {
        id: "message",
        name: "Message",
        says: "Two soft knocks. Someone wrote.",
        pulses: [p(35, 120, 0.8), p(35, 0, 0.8)],
      },
      {
        id: "low",
        name: "Running low",
        says: "Two long ones, the second weaker. Charge me.",
        pulses: [p(380, 220, 0.95), p(380, 0, 0.45)],
      },
    ],
  },
  {
    id: "feelings",
    name: "Feelings",
    words: [
      {
        id: "calm",
        name: "Calm",
        says: "Long, soft and slow, like breathing.",
        pulses: [p(520, 480, 0.35), p(520, 0, 0.35)],
      },
      {
        id: "excited",
        name: "Excited",
        says: "A flurry that can’t sit still.",
        pulses: [...times(9, p(18, 32, 0.9)), p(70, 0, 1)],
      },
      {
        id: "nervous",
        name: "Nervous",
        says: "Uneven. It doesn’t know when to stop.",
        pulses: [
          p(12, 90, 0.6),
          p(24, 40, 0.85),
          p(10, 170, 0.5),
          p(32, 50, 0.9),
          p(12, 130, 0.6),
          p(20, 260, 0.75),
          p(14, 0, 0.6),
        ],
      },
      {
        id: "fond",
        name: "Fond",
        says: "A heartbeat. Lub-dub, lub-dub.",
        pulses: [p(50, 110, 1), p(70, 520, 0.65), p(50, 110, 1), p(70, 0, 0.65)],
      },
    ],
  },
];

export const allWords = groups.flatMap((g) => g.words);
export const wordById = (id: string) => allWords.find((w) => w.id === id)!;

export const length = (pulses: Pulse[]) =>
  pulses.reduce((t, q) => t + q.on + q.off, 0);

/** The longest word sets the scale every waveform is drawn at, so a tap
    looks as short beside a breath as it feels. */
export const SCALE = Math.max(...allWords.map((w) => length(w.pulses)));

/** Strength at t ms into a run, and the pulses' start times. */
export function starts(pulses: Pulse[]) {
  let t = 0;
  return pulses.map((q) => {
    const at = t;
    t += q.on + q.off;
    return at;
  });
}
