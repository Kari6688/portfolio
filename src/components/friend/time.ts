/** Two clocks, and what the hour means on each of them. */

export type Tone = "day" | "evening" | "night";

export const cities: { name: string; zone: string }[] = [
  { name: "Vancouver", zone: "America/Vancouver" },
  { name: "Mexico City", zone: "America/Mexico_City" },
  { name: "New York", zone: "America/New_York" },
  { name: "Toronto", zone: "America/Toronto" },
  { name: "São Paulo", zone: "America/Sao_Paulo" },
  { name: "London", zone: "Europe/London" },
  { name: "Paris", zone: "Europe/Paris" },
  { name: "Algiers", zone: "Africa/Algiers" },
  { name: "Lagos", zone: "Africa/Lagos" },
  { name: "Cairo", zone: "Africa/Cairo" },
  { name: "Dubai", zone: "Asia/Dubai" },
  { name: "Mumbai", zone: "Asia/Kolkata" },
  { name: "Singapore", zone: "Asia/Singapore" },
  { name: "Tokyo", zone: "Asia/Tokyo" },
  { name: "Sydney", zone: "Australia/Sydney" },
];

/** "America/Argentina/Buenos_Aires" to "Buenos Aires". */
export const cityOf = (zone: string) =>
  cities.find((c) => c.zone === zone)?.name ?? (zone.split("/").pop() ?? zone).replace(/_/g, " ");

/* Making a formatter is slow and the ruler asks for ninety-six readings
   a drag, so each zone's is made once. */
const formats = new Map<string, Intl.DateTimeFormat>();
function reader(zone: string) {
  let f = formats.get(zone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    });
    formats.set(zone, f);
  }
  return f;
}

/** The minute of the day in a zone, and a number that goes up by one a day. */
export function clock(at: number, zone: string) {
  const p: Record<string, number> = {};
  for (const { type, value } of reader(zone).formatToParts(at)) p[type] = Number(value);
  return { minute: p.hour * 60 + p.minute, day: Date.UTC(p.year, p.month - 1, p.day) / 86_400_000 };
}

export function say(minute: number) {
  const h = Math.floor(minute / 60);
  return `${h % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export const WAKE = 8 * 60;
export const DUSK = 18 * 60;
export const SLEEP = 22 * 60;

export const toneOf = (minute: number): Tone =>
  minute < WAKE || minute >= SLEEP ? "night" : minute >= DUSK ? "evening" : "day";
export const awake = (minute: number) => toneOf(minute) !== "night";

/** The next time it is `minute` o'clock here: today, or tomorrow if that has gone. */
export function nextAt(minute: number, now: number) {
  const d = new Date(now);
  const at = (add: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, Math.floor(minute / 60), minute % 60).getTime();
  return at(0) >= now - 60_000 ? at(0) : at(1);
}

/** Half an hour in a calendar file, in UTC, so both calendars agree on when. */
export function callFile(at: number, name: string, line: string) {
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, "");
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, " ");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//karidesign.studio//friend//EN",
    "BEGIN:VEVENT",
    `UID:${at}-${Math.random().toString(36).slice(2)}@karidesign.studio`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(at)}`,
    `DTEND:${stamp(at + 30 * 60_000)}`,
    `SUMMARY:${text(`Call ${name}`)}`,
    `DESCRIPTION:${text(line)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
