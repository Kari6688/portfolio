import type { Note } from "./types";

/** The reader's notes, in their own browser and nowhere else. */
const key = (id: string) => `margins:${id}`;

const isNote = (v: unknown): v is Note => {
  const n = v as Partial<Note> | null;
  const a = n?.anchor as Record<string, unknown> | undefined;
  return (
    !!n &&
    typeof n === "object" &&
    typeof n.id === "string" &&
    typeof n.text === "string" &&
    ["underline", "circle", "bracket"].includes(String(n.mark)) &&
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
