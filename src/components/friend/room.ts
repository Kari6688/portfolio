import { flatten, type Note } from "./note";
import type { PaperId } from "./papers";

/** A place two people share: the long id in both their links, and which of the two this is. */
export type Room = { id: string; as: "a" | "b" };

type Kept = { id: string; words: string; name: string; zone: string; paper: PaperId; picture: boolean };
export type Heard = { ready: boolean; note: Kept | null; sent: Kept | null };

export function roomFrom(params: URLSearchParams): Room | null {
  const [id, as] = [params.get("room"), params.get("as")];
  return id && (as === "a" || as === "b") ? { id, as } : null;
}

export const otherOf = (r: Room): Room => ({ id: r.id, as: r.as === "a" ? "b" : "a" });
export const linkOf = (r: Room) => `${window.location.origin}/friend#room=${r.id}&as=${r.as}`;

export async function listen(r: Room): Promise<Heard> {
  const res = await fetch(`/api/friend/note?${new URLSearchParams({ room: r.id, as: r.as })}`, { cache: "no-store" });
  if (!res.ok) throw new Error(res.status === 404 ? "This link isn’t right. Ask for it again." : "Couldn’t reach the notes. Try again.");
  return (await res.json()) as Heard;
}

/** A kept note as one to show. `to` is whoever it was for. */
export const shown = (r: Room, k: Kept, to: Room["as"]): Note => ({
  paper: k.paper,
  strokes: [],
  words: k.words,
  picture: k.picture ? { src: `/api/friend/picture?${new URLSearchParams({ room: r.id, to, id: k.id })}` } : null,
});

export async function leave(r: Room, note: Note, name: string, zone: string): Promise<void> {
  const res = await fetch("/api/friend/note", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ room: r.id, as: r.as, words: note.words, paper: note.paper, picture: await flatten(note), name, zone }),
  });
  if (res.ok) return;
  const said = (await res.json().catch(() => ({}))) as { error?: string };
  throw new Error(said.error ?? "Couldn’t send it. Try again.");
}
