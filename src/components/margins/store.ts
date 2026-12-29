import type { Note, Stroke } from "./types";

/** The reader's notes, in their own browser and nowhere else. */
const key = (id: string) => `margins:${id}`;

const isStroke = (v: unknown) => {
  const s = v as Partial<Stroke> | null;
  return (
    !!s &&
    typeof s.color === "string" &&
    Number.isFinite(s.width) &&
    Array.isArray(s.pts) &&
    s.pts.length > 0 &&
    s.pts.length % 3 === 0 &&
    s.pts.every(Number.isFinite)
  );
};

export const isNote = (v: unknown): v is Note => {
  const n = v as Partial<Note> | null;
  const a = n?.anchor as Record<string, unknown> | undefined;
  return (
    !!n &&
    typeof n === "object" &&
    typeof n.id === "string" &&
    typeof n.text === "string" &&
    (n.mark === "ink"
      ? n.place
        ? Number.isFinite(n.place.x) && Number.isFinite(n.place.y)
        : Array.isArray(n.ink) && n.ink.length > 0 && n.ink.every(isStroke)
      : ["underline", "circle", "bracket"].includes(String(n.mark))) &&
    (n.moved === undefined ||
      (Number.isFinite(n.moved?.x) && Number.isFinite(n.moved?.y))) &&
    (n.size === undefined || Number.isFinite(n.size)) &&
    (n.color === undefined || typeof n.color === "string") &&
    !!a &&
    ((a.kind === "text" &&
      typeof a.quote === "string" &&
      a.quote !== "" &&
      typeof a.before === "string" &&
      typeof a.after === "string") ||
      (a.kind === "image" &&
        typeof a.src === "string" &&
        typeof a.x === "number" &&
        typeof a.y === "number")) &&
    (n.drawing === undefined ||
      (Array.isArray(n.drawing) &&
        n.drawing.every((s) => Array.isArray(s) && s.every(Number.isFinite))))
  );
};

export function load(id: string): Note[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(id)) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isNote).map((n) => ({ ...n, by: "you" })) : [];
  } catch {
    return [];
  }
}

export function save(id: string, notes: Note[]) {
  try {
    if (notes.length) localStorage.setItem(key(id), JSON.stringify(notes));
    else localStorage.removeItem(key(id));
  } catch {
    /* Private mode: the notes last as long as the page does. */
  }
}
