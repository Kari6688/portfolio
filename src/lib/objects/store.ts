import type { Gift } from "@/data/gifts";

/**
 * Things added from the app, kept in a small Redis on Upstash (added to
 * the Vercel project from its Marketplace, which sets the KV_REST_API_*
 * variables). One key holds the whole list as JSON: it is a few dozen
 * things, written by one person.
 *
 * Without the variables there is nowhere to keep anything: `list` gives
 * nothing back, so the pages show the built-in things alone, and `save`
 * says why it can't.
 */

export type Added = Gift & {
  /** which page it goes on */
  list: "objects" | "wishlist";
  /** when it was added, ISO */
  added: string;
};

const KEY = "objects:added:v1";

function endpoint() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

export const storeReady = () => endpoint() !== null;

async function command(args: string[]): Promise<unknown> {
  const e = endpoint();
  if (!e) throw new Error("no store");
  const res = await fetch(e.url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${e.token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`store ${res.status}`);
  return ((await res.json()) as { result?: unknown }).result;
}

async function readAll(): Promise<Added[]> {
  const raw = await command(["GET", KEY]);
  if (typeof raw !== "string") return [];
  try {
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? (v as Added[]) : [];
  } catch {
    return [];
  }
}

/** Newest first. Never throws: a page still renders if the store is down. */
export async function list(which?: Added["list"]): Promise<Added[]> {
  if (!storeReady()) return [];
  try {
    const all = await readAll();
    return all
      .filter((g) => !which || g.list === which)
      .sort((a, b) => b.added.localeCompare(a.added));
  } catch {
    return [];
  }
}

export async function save(item: Added): Promise<void> {
  const all = await readAll();
  await command([
    "SET",
    KEY,
    JSON.stringify([...all.filter((g) => g.id !== item.id), item]),
  ]);
}

export async function remove(id: string): Promise<boolean> {
  const all = await readAll();
  const next = all.filter((g) => g.id !== id);
  if (next.length === all.length) return false;
  await command(["SET", KEY, JSON.stringify(next)]);
  return true;
}
