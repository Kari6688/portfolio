import { createHash, randomUUID } from "node:crypto";
import { isNote } from "@/components/margins/store";
import type { Note, Sent, SentLine } from "@/components/margins/types";
import { command } from "@/lib/redis";

/**
 * What visitors send from the margins, for Karima to read.
 *
 * One hash lists what has come in, and each set of notes is under a key of
 * its own, so opening the list does not fetch every drawing in it. Sending
 * is open to anyone; reading and deleting are behind her passcode.
 */
const LIST = "margins:inbox";
const key = (id: string) => `margins:sent:${id}`;

const MOST_KEPT = 1000;
const MOST_NOTES = 60;
const AN_HOUR = 12;

export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{12}$/.test(v);

const cut = (v: string, max: number) => v.slice(0, max);
const hex = (v: string | undefined) => (v && /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined);
const near = (v: number) => Math.max(-20000, Math.min(20000, Math.round(v * 10) / 10));
const point = (p: { x: number; y: number } | undefined) => p && { x: near(p.x), y: near(p.y) };

/** Only what a note is made of, at sizes a note can be. */
export function clean(sent: unknown): Note[] | null {
  if (!Array.isArray(sent) || !sent.length || sent.length > MOST_NOTES || !sent.every(isNote)) return null;
  return sent.map((n, i) => ({
    id: `s-${i}`,
    by: "them",
    mark: n.mark,
    anchor:
      n.anchor.kind === "text"
        ? {
            kind: "text",
            quote: cut(n.anchor.quote, 400),
            before: cut(n.anchor.before, 24),
            after: cut(n.anchor.after, 24),
          }
        : { kind: "image", src: cut(n.anchor.src, 300), x: n.anchor.x, y: n.anchor.y },
    text: cut(n.text, 1000),
    drawing: n.drawing?.map((s) => s.map(near)),
    ink: n.ink?.map((s) => ({
      color: hex(s.color) ?? "#3d3a3a",
      width: Math.max(0.5, Math.min(80, s.width)),
      pts: s.pts.map(near),
    })),
    place: point(n.place),
    moved: point(n.moved),
    color: hex(n.color),
    size: n.size && Math.max(0.3, Math.min(8, n.size)),
  }));
}

/** A person can send again; a script cannot fill the place up. */
export async function tooMany(ip: string) {
  const who = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  const rate = `margins:rate:${who}`;
  const count = Number(await command(["INCR", rate]));
  if (count === 1) await command(["EXPIRE", rate, "3600"]);
  return count > AN_HOUR || Number(await command(["HLEN", LIST])) >= MOST_KEPT;
}

export async function keep(sent: Omit<Sent, "id" | "at" | "count">) {
  const id = randomUUID().replace(/-/g, "").slice(0, 12);
  const line: SentLine = {
    id,
    at: new Date().toISOString(),
    study: sent.study,
    from: sent.from,
    phone: sent.phone,
    count: sent.notes.length,
  };
  /* The notes first, so the list never points at some that are not there. */
  await command(["SET", key(id), JSON.stringify(sent.notes)]);
  await command(["HSET", LIST, id, JSON.stringify(line)]);
}

export async function list(): Promise<SentLine[]> {
  const raw = await command(["HVALS", LIST]);
  return (Array.isArray(raw) ? raw : [])
    .map((v) => JSON.parse(String(v)) as SentLine)
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function read(id: string): Promise<Sent | null> {
  const [line, notes] = await Promise.all([command(["HGET", LIST, id]), command(["GET", key(id)])]);
  return typeof line === "string" && typeof notes === "string"
    ? { ...(JSON.parse(line) as SentLine), notes: JSON.parse(notes) as Note[] }
    : null;
}

export async function remove(id: string) {
  await command(["HDEL", LIST, id]);
  await command(["DEL", key(id)]);
}
