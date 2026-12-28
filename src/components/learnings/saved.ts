import { links, type ShelfLink } from "@/data/shelf";

export type Group = { id: string; label: string; links: ShelfLink[] };

/**
 * The shelf (day 8), sorted by what a link is for rather than where it
 * is filed. Add a link to src/data/shelf.ts and it turns up here too.
 */
const GROUPS: { id: string; label: string; folders: string[] }[] = [
  {
    id: "docs",
    label: "Docs",
    folders: ["Learnings/Guides & reading", "Learnings/Courses & tutorials", "Engineering", "Design courses", "Design resources/Reading", "Design resources/Books"],
  },
  { id: "skills", label: "Skills", folders: ["Skills"] },
  { id: "interactions", label: "UI interactions", folders: ["Learnings/Components & kits", "Learnings/Tools"] },
  {
    id: "web",
    label: "Web inspo",
    folders: ["Inspiration/Projects", "Inspiration/Galleries & archives", "Inspiration/Studios & products", "Design resources/Galleries", "Design resources/Type"],
  },
  { id: "people", label: "People", folders: ["Design resources/People", "Inspiration/Portfolios"] },
];

export const groups: Group[] = GROUPS.map((g) => ({
  id: g.id,
  label: g.label,
  links: g.folders.flatMap((f) => links.filter((l) => l.folder === f)),
}));

export const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
