import { links } from "@/data/shelf";
import type { Card } from "./types";

/**
 * What the map starts with: every link in the Inspiration folder of
 * the shelf (advent day 8), in the shelf's own order, each with its
 * note as the description and its folder as a tag. Echoes starts with
 * the same set (its own copy, in the echoes repo).
 */
const TAG: Record<string, string> = {
  Portfolios: "portfolios",
  Projects: "projects",
  "Studios & products": "studios",
  "Galleries & archives": "galleries",
};

/** Laid out as a grid on the canvas, eight across, top left first, far enough apart that no two start out close enough to share a thread. */
const COLS = 8;
const GAP_X = 420;
const GAP_Y = 320;
/** Day 8, when the shelf went up; newest first, so the shelf's first link leads. */
const DAY8 = Date.UTC(2026, 11, 8, 18);

const site = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

const seen = new Set<string>();
const unique = (s: string) => {
  let id = s;
  for (let n = 2; seen.has(id); n++) id = `${s}-${n}`;
  seen.add(id);
  return id;
};

export const INSPO: Card[] = links
  .filter((l) => l.folder.startsWith("Inspiration/"))
  .map((l, i) => ({
    id: `seed-inspo-${unique(slug(l.title))}`,
    kind: "link" as const,
    url: l.url,
    site: site(l.url),
    title: l.title,
    ...(l.note ? { description: l.note } : {}),
    tags: [TAG[l.folder.slice("Inspiration/".length)] ?? "inspiration"],
    x: -((COLS - 1) * GAP_X) / 2 + (i % COLS) * GAP_X - 124,
    y: -320 + Math.floor(i / COLS) * GAP_Y,
    createdAt: DAY8 - i * 1000,
  }));
