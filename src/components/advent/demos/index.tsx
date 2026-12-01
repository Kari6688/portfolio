import type { ReactNode } from "react";
import CoffeeMap from "./CoffeeMap";
import BookPile from "./BookPile";
import SaidSwitch from "./SaidSwitch";
import ArrivingNumber from "./ArrivingNumber";
import CopyInPlace from "./CopyInPlace";

/**
 * What is behind each door, by day.
 *
 * A day with no entry here is a day that is dated but not built, and the
 * wall reads this rather than a flag on the data — so "it exists" is
 * decided in one place and cannot disagree with itself.
 */
/* Partial, because most days do not have one yet — and an index into a
   plain Record is typed as always present, which would make every
   `demoFor(day) ? …` read to the compiler as a condition that cannot
   fail. */
export const demos: Partial<Record<number, () => ReactNode>> = {
  1: CoffeeMap,
  2: BookPile,
  3: ArrivingNumber,
  4: CopyInPlace,
  9: SaidSwitch,
};

export const demoFor = (day: number) => demos[day] ?? null;

/** How many are actually built, which the wall is honest about. */
export const builtCount = Object.keys(demos).length;
