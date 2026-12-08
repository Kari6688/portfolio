import type { ShelfLink } from "@/data/shelf";

export type Folder = {
  name: string;
  path: string;
  depth: number;
  folders: Folder[];
  links: ShelfLink[];
  locked: boolean;
  /** Every link at or below this folder. */
  count: number;
};

const blank = (name: string, path: string, depth: number, locked = false): Folder => ({
  name,
  path,
  depth,
  folders: [],
  links: [],
  locked,
  count: 0,
});

const split = (path: string) =>
  path
    .split("/")
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * The flat list in the data file, as folders inside folders.
 *
 * A folder exists because something names it, so the order folders
 * appear in is the order they are first mentioned.
 */
export function buildTree(links: ShelfLink[], locked: string[]): Folder {
  const root = blank("Shelf", "", -1);
  const at = (path: string, makeLocked = false) => {
    let here = root;
    let sofar = "";
    for (const part of split(path)) {
      sofar = sofar ? `${sofar}/${part}` : part;
      let next = here.folders.find((f) => f.name === part);
      if (!next) {
        next = blank(part, sofar, here.depth + 1);
        here.folders.push(next);
      }
      here = next;
    }
    if (makeLocked) here.locked = true;
    return here;
  };
  for (const l of links) at(l.folder).links.push(l);
  for (const p of locked) at(p, true);
  const count = (f: Folder): number =>
    (f.count = f.links.length + f.folders.reduce((n, c) => n + count(c), 0));
  count(root);
  /* Locked folders at the end of each level, where a closed door
     belongs: the open ones are what the shelf is for. */
  const order = (f: Folder) => {
    f.folders.sort((a, b) => Number(a.locked) - Number(b.locked));
    f.folders.forEach(order);
  };
  order(root);
  return root;
}

const matches = (l: ShelfLink, q: string) =>
  `${l.title} ${l.note ?? ""} ${l.url} ${l.folder}`.toLowerCase().includes(q);

/** The same tree with only what a search finds, and the folders it is in. */
export function filterTree(f: Folder, query: string): Folder | null {
  const q = query.trim().toLowerCase();
  if (!q) return f;
  const nameHit = f.name.toLowerCase().includes(q) && f.depth >= 0;
  if (nameHit && !f.locked) return f;
  const folders = f.folders.map((c) => filterTree(c, q)).filter((c): c is Folder => !!c);
  const links = f.links.filter((l) => matches(l, q));
  if (!folders.length && !links.length && !(nameHit && f.locked)) return f.depth < 0 ? { ...f, folders: [], links: [], count: 0 } : null;
  return {
    ...f,
    folders,
    links,
    count: links.length + folders.reduce((n, c) => n + c.count, 0),
  };
}

export const allFolders = (f: Folder): Folder[] => [f, ...f.folders.flatMap(allFolders)];

export const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
