import { createHash, randomUUID } from "node:crypto";
import { command } from "@/lib/redis";
import type { PaperId } from "@/components/friend/papers";

/**
 * Notes between two people whose widgets share a room.
 *
 * The room is a long random id in the two people's links, and knowing it
 * is the key. Rooms are listed here, by hash, because the page is public
 * and its storage is not: a visitor's own notes travel in a link and
 * never come near this.
 *
 * Only the last note each way is kept, for ninety days.
 */
const ROOMS: ReadonlySet<string> = new Set([
  "c8bf2b639e5a287a2ed7b2d55ccd9cfa23fac19592587ca81b94ff282fd87032",
]);

const KEEP = String(90 * 24 * 60 * 60);

/** Two people in a room; a note is kept under whoever it is for. */
export type Side = "a" | "b";
export const otherSide = (s: Side): Side => (s === "a" ? "b" : "a");
export const isSide = (s: unknown): s is Side => s === "a" || s === "b";

export type Kept = {
  id: string;
  words: string;
  name: string;
  zone: string;
  paper: PaperId;
  picture: boolean;
  /** When it was sent, ISO. */
  at: string;
};

const hash = (room: string) => createHash("sha256").update(room).digest("hex");
export const isRoom = (room: unknown): room is string => typeof room === "string" && ROOMS.has(hash(room));

const key = (room: string, to: Side) => `friend:${hash(room).slice(0, 32)}:${to}`;

export async function readNote(room: string, to: Side): Promise<Kept | null> {
  const raw = await command(["GET", key(room, to)]);
  return typeof raw === "string" ? (JSON.parse(raw) as Kept) : null;
}

/** The picture as base64, if it is still the one that note came with. */
export async function readPicture(room: string, to: Side, id: string): Promise<string | null> {
  const raw = await command(["GET", `${key(room, to)}:picture`]);
  return typeof raw === "string" && raw.startsWith(`${id}:`) ? raw.slice(id.length + 1) : null;
}

export async function keepNote(room: string, to: Side, note: Omit<Kept, "id" | "at" | "picture">, picture: string | null) {
  const kept: Kept = { ...note, id: randomUUID().slice(0, 8), picture: picture !== null, at: new Date().toISOString() };
  /* The picture first, so a note never points at one that is not there. */
  if (picture) await command(["SET", `${key(room, to)}:picture`, `${kept.id}:${picture}`, "EX", KEEP]);
  await command(["SET", key(room, to), JSON.stringify(kept), "EX", KEEP]);
  return kept;
}
