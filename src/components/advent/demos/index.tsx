import type { ReactNode } from "react";
import SaidSwitch from "./SaidSwitch";
import ArrivingNumber from "./ArrivingNumber";
import CopyInPlace from "./CopyInPlace";

/**
 * What is behind each door, by day.
 *
 * A day with no entry here is a door that is dated but not built — the
 * board and the day page both read this rather than a flag, so there is
 * one place where "it exists" is decided and it cannot disagree with
 * itself.
 */
/* Partial, because most days do not have one yet — and an index into a
   plain Record is typed as always present, which would make every
   `demoFor(day) ? …` read to the compiler as a condition that cannot
   fail. */
export const demos: Partial<Record<number, () => ReactNode>> = {
  1: SaidSwitch,
  2: ArrivingNumber,
  3: CopyInPlace,
};

export const demoFor = (day: number) => demos[day] ?? null;
