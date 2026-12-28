/**
 * The small Redis on Upstash, added to the Vercel project from its
 * Marketplace, which sets the KV_REST_API_* variables. Without them
 * there is nowhere to keep anything, and `storeReady` says so.
 */
function endpoint() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

export const storeReady = () => endpoint() !== null;

export async function command(args: string[]): Promise<unknown> {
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
