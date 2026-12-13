/* Small helpers for voice cards: the line a card leads with, its bars and its time. */

/** The words a card leads with: the first sentence, or the start of one long one. */
export function firstLine(t: string, max = 90): string {
  const s = t.trim();
  if (!s) return "";
  const m = s.match(/^.+?[.!?…](?=\s|$)/);
  const one = m ? m[0] : s;
  if (one.length <= max) return one;
  const cut = one.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).replace(/[,;:\s]+$/, "")}…`;
}

/** A take's loudness, one per 50ms, as `n` bars: the loudest moment in each. */
export function bars(levels: number[], n = 44): number[] {
  if (!levels.length) return Array(n).fill(0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.floor((i * levels.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * levels.length) / n));
    let m = 0;
    for (let j = a; j < b && j < levels.length; j++) m = Math.max(m, levels[j]);
    out.push(Math.round(m * 100) / 100);
  }
  return out;
}

export const clock = (s: number) => {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s - m * 60)).padStart(2, "0")}`;
};
