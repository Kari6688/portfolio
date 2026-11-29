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
export const demos: Record<number, () => ReactNode> = {
  1: SaidSwitch,
  2: ArrivingNumber,
  3: CopyInPlace,
};

export const demoFor = (day: number) => demos[day] ?? null;
