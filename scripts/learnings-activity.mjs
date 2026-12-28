/**
 * How many changes were shipped each day, for the strip on /learnings.
 *
 *   node scripts/learnings-activity.mjs
 *
 * Counts merged pull requests in the portfolio and Echoes, by the day
 * they were merged in Montreal and Toronto, and writes
 * src/data/activity.json. Run by hand (it needs the `gh` CLI, signed
 * in), because the deploy only has a shallow copy of the history.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const REPOS = ["Kari6688/portfolio", "Kari6688/echoes"];
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" });

const counts = {};
for (const repo of REPOS) {
  for (let page = 1; ; page++) {
    const out = execFileSync("gh", ["api", `repos/${repo}/pulls?state=closed&per_page=100&page=${page}`], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    const pulls = JSON.parse(out);
    for (const p of pulls) {
      if (!p.merged_at) continue;
      const d = day.format(new Date(p.merged_at));
      counts[d] = (counts[d] ?? 0) + 1;
    }
    if (pulls.length < 100) break;
  }
}

const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(new URL("../src/data/activity.json", import.meta.url), `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.values(sorted).reduce((a, b) => a + b, 0)} changes over ${Object.keys(sorted).length} days`);
