import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse, type NextRequest } from "next/server";

/**
 * The knowledge map's link reader: given a public web page, its title
 * and description, so a pasted link becomes a card that says what it is
 * (and gives the concept reveal some words to read).
 *
 * Only public http(s) pages: anything that resolves to a private,
 * loopback or link-local address is refused, on every redirect hop.
 * Reads at most 512 KB, gives up after 5 seconds, keeps nothing.
 */

export const runtime = "nodejs";

const MAX_BYTES = 512 * 1024;
const TIMEOUT = 5000;
const MAX_HOPS = 3;

function privateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const mapped = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return mapped ? privateAddress(mapped[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

async function safe(url: URL): Promise<boolean> {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") && !isIP(host)) return false;
  try {
    const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !privateAddress(a.address));
  } catch {
    return false;
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();

function meta(html: string, names: string[]): string | undefined {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (!key || !names.includes(key)) continue;
    const content = tag.match(/\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i);
    const v = content?.[1] ?? content?.[2];
    if (v && v.trim()) return decode(v);
  }
  return undefined;
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.length;
  }
  void reader.cancel().catch(() => {});
  const buf = new Uint8Array(Math.min(total, MAX_BYTES));
  let at = 0;
  for (const c of chunks) {
    const take = Math.min(c.length, buf.length - at);
    buf.set(c.subarray(0, take), at);
    at += take;
    if (at >= buf.length) break;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(buf);
}

/**
 * An X (Twitter) post. x.com builds its pages in the browser, so the page
 * itself has nothing to read; the post comes from FxEmbed's public API
 * (text, author, first photo or video still), and from X's own oEmbed
 * for the words if that is down. Both are fixed public hosts.
 */
const X_HOSTS = new Set(["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com", "mobile.x.com"]);

type Unfurled = { title?: string; description?: string; image?: string };

async function readPost(url: URL, signal: AbortSignal): Promise<Unfurled | null> {
  if (!X_HOSTS.has(url.hostname.toLowerCase())) return null;
  const id = url.pathname.match(/\/status(?:es)?\/(\d{5,25})/)?.[1];
  if (!id) return null;
  try {
    const res = await fetch(`https://api.fxtwitter.com/status/${id}`, { signal, headers: { accept: "application/json" } });
    if (res.ok) {
      const data = (await res.json()) as {
        tweet?: {
          text?: string;
          author?: { name?: string; screen_name?: string };
          media?: { photos?: { url?: string }[]; videos?: { thumbnail_url?: string }[] };
        };
      };
      const t = data.tweet;
      if (t) {
        const image = t.media?.photos?.[0]?.url ?? t.media?.videos?.[0]?.thumbnail_url;
        return {
          title: t.author?.name ? `${t.author.name}${t.author.screen_name ? ` (@${t.author.screen_name})` : ""}` : undefined,
          description: t.text?.replace(/\s*https:\/\/t\.co\/\S+/g, "").trim() || undefined,
          image: image && /^https:\/\//.test(image) ? image : undefined,
        };
      }
    }
  } catch {
    /* fall through to oEmbed */
  }
  try {
    const res = await fetch(`https://publish.twitter.com/oembed?omit_script=1&url=${encodeURIComponent(url.href)}`, { signal });
    if (!res.ok) return {};
    const data = (await res.json()) as { author_name?: string; author_url?: string; html?: string };
    const words = data.html?.match(/<p[^>]*>([\s\S]*?)<\/p>/i)?.[1];
    const handle = data.author_url?.match(/\/([^/]+)\/?$/)?.[1];
    return {
      title: data.author_name ? `${data.author_name}${handle ? ` (@${handle})` : ""}` : undefined,
      description: words ? decode(words.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")).replace(/\s*(?:pic\.twitter\.com|https:\/\/t\.co)\/\S+/g, "").trim() || undefined : undefined,
    };
  } catch {
    return {};
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  let url: URL;
  try {
    url = new URL(raw ?? "");
  } catch {
    return NextResponse.json({ error: "bad url" }, { status: 400 });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const post = await readPost(url, ctrl.signal);
    if (post)
      return NextResponse.json(
        { title: post.title?.slice(0, 200), description: post.description?.slice(0, 600), image: post.image?.slice(0, 1000) },
        { headers: { "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
      );
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!(await safe(url))) return NextResponse.json({ error: "refused" }, { status: 400 });
      res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; KnowledgeMapUnfurl/1.0)",
          accept: "text/html,application/xhtml+xml",
        },
      });
      const next = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!next) break;
      url = new URL(next, url);
      res = null;
    }
    if (!res || !res.ok) return NextResponse.json({}, { status: 200 });
    if (!(res.headers.get("content-type") ?? "").includes("html")) return NextResponse.json({});

    const html = await readCapped(res);
    const title =
      meta(html, ["og:title", "twitter:title"]) ??
      (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ? decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)![1]) : undefined);
    const description = meta(html, ["og:description", "description", "twitter:description"]);
    // The page's preview picture, made absolute; only http(s), so a
    // card never points at a data: or javascript: address.
    let image: string | undefined;
    const rawImage = meta(html, ["og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src"]);
    if (rawImage) {
      try {
        const abs = new URL(rawImage, url);
        if (abs.protocol === "https:" || abs.protocol === "http:") image = abs.href.slice(0, 1000);
      } catch {
        /* not an address */
      }
    }
    return NextResponse.json(
      {
        title: title?.slice(0, 200),
        description: description?.slice(0, 400),
        image,
      },
      { headers: { "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
    );
  } catch {
    return NextResponse.json({});
  } finally {
    clearTimeout(timer);
  }
}
