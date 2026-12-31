import activity from "@/data/activity.json";
import { ADVENT_MONTH, ADVENT_YEAR, dayCount, doors, opensAt } from "@/data/advent";
import { released } from "@/data/released";
import { takeaways, updates, type Update } from "@/data/learnings";

export type LogItem = Update & { day?: number };
export type LogDay = { date: string; items: LogItem[] };
export type Bar = { date: string; count: number };

const pad = (n: number) => String(n).padStart(2, "0");
const counts = activity as Record<string, number>;

/** Noon UTC, so a date never slips a day whichever zone it is read in. */
const at = (date: string) => new Date(`${date}T12:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Every day from the first change to the last, the quiet ones too. */
export const bars: Bar[] = (() => {
  const days = Object.keys(counts).sort();
  const end = days[days.length - 1];
  const out: Bar[] = [];
  for (const d = at(days[0]); iso(d) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push({ date: iso(d), count: counts[iso(d)] ?? 0 });
  }
  return out;
})();

export const total = bars.reduce((n, b) => n + b.count, 0);
export const busiest = Math.max(...bars.map((b) => b.count));

/**
 * The log, newest day first. A challenge day is in it once it is
 * released and its date has come, the same rule the wall keeps. `now`
 * is null before the page is in a browser, and then no challenge day
 * dated after the last bar is shown.
 */
export function logDays(now: number | null): LogDay[] {
  const last = bars[bars.length - 1].date;
  const challenge: LogItem[] = doors
    .filter((d) => released.has(d.day))
    .map((d) => ({
      date: `${ADVENT_YEAR}-${pad(ADVENT_MONTH)}-${pad(Math.min(d.day, dayCount))}`,
      title: d.title,
      kind: "Challenge" as const,
      href: `/31/${d.day}`,
      /* a bonus is part of the challenge, but not one of its days */
      day: d.bonus ? undefined : d.day,
      opens: opensAt(d.day),
    }))
    .filter((d) => (now === null ? d.date <= last : d.opens <= now));

  const byDate = new Map<string, LogItem[]>();
  for (const item of [...challenge, ...updates]) {
    byDate.set(item.date, [...(byDate.get(item.date) ?? []), item]);
  }
  return [...byDate].map(([date, items]) => ({ date, items })).sort((a, b) => b.date.localeCompare(a.date));
}

export const takeawayFor = (day?: number) => (day ? takeaways.filter((t) => t.day === day) : []);

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o });
  return (date: string) => f.format(at(date));
};
export const shortDay = fmt({ month: "short", day: "numeric" });
export const longDay = fmt({ weekday: "short", month: "short", day: "numeric" });
export const monthOf = fmt({ month: "long" });
