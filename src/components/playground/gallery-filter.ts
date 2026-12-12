import type { Prototype } from "@/lib/playground/prototype-types";

export type GalleryFilter = { query: string; tag: string | null; showHidden: boolean };

export function filterPrototypes(list: Prototype[], { query, tag, showHidden }: GalleryFilter): Prototype[] {
  const q = query.trim().toLowerCase();
  return list.filter((p) => {
    if (p.hidden && !showHidden) return false;
    if (tag && !p.tags.includes(tag)) return false;
    if (!q) return true;
    return [p.title, p.description, p.slug, ...p.tags].some((s) => s.toLowerCase().includes(q));
  });
}

export function allTags(list: Prototype[]): string[] {
  return [...new Set(list.flatMap((p) => p.tags))].sort();
}
