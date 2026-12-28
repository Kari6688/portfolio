import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Reads a shop's product page into what the objects page needs: name,
 * brand, photo and price. Shops describe products for search engines
 * (schema.org Product in JSON-LD) and for link previews (Open Graph), so
 * those are read first and the page title is the fallback.
 *
 * Only public http(s) pages: anything resolving to a private, loopback
 * or link-local address is refused on every redirect hop. Reads at most
 * 2 MB, gives up after 8 seconds, keeps nothing.
 */

export type Product = {
  name?: string;
  brand?: string;
  image?: string;
  price?: number;
  currency?: string;
  url: string;
};

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT = 8000;
const MAX_HOPS = 4;

function privateAddress(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80"))
      return true;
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

export async function safe(url: URL): Promise<boolean> {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host.includes(".") && !isIP(host)) return false;
  try {
    const addrs = isIP(host)
      ? [{ address: host }]
      : await lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !privateAddress(a.address));
  } catch {
    return false;
  }
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  mdash: "—",
  ndash: "–",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  eacute: "é",
};

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();

function meta(html: string, names: string[]): string | undefined {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = tag
      .match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]
      ?.toLowerCase();
    if (!key || !names.includes(key)) continue;
    const content = tag.match(
      /\bcontent\s*=\s*"([^"]*)"|\bcontent\s*=\s*'([^']*)'/i,
    );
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

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const first = <T>(v: T | T[] | undefined): T | undefined =>
  Array.isArray(v) ? v[0] : v;
const str = (v: unknown): string | undefined => {
  if (typeof v === "string") return v.trim() || undefined;
  if (isObj(v)) return str(v.name) ?? str(v.url) ?? str(v["@id"]);
  if (Array.isArray(v)) return str(v[0]);
  return undefined;
};
const num = (v: unknown): number | undefined => {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string"
        ? Number(v.replace(/[^0-9.]/g, ""))
        : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Every schema.org Product on the page, wherever the JSON-LD nests it. */
function products(html: string): Json[] {
  const out: Json[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (!isObj(v)) return;
    const t = v["@type"];
    const types = (Array.isArray(t) ? t : [t]).map(String);
    if (types.some((x) => x === "Product" || x === "ProductGroup")) out.push(v);
    if (v["@graph"]) walk(v["@graph"]);
    if (types.includes("ProductGroup") && v.hasVariant) walk(v.hasVariant);
  };
  for (const m of html.matchAll(
    /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      walk(JSON.parse(m[1].trim()));
    } catch {
      /* a broken block is skipped */
    }
  }
  return out;
}

function offer(p: Json): { price?: number; currency?: string } {
  const o = first(p.offers as unknown) as unknown;
  if (!isObj(o)) return {};
  const price =
    num(o.price) ??
    num(o.lowPrice) ??
    num(isObj(o.priceSpecification) ? o.priceSpecification.price : undefined);
  return { price, currency: str(o.priceCurrency) };
}

function absolute(src: string | undefined, base: URL): string | undefined {
  if (!src) return undefined;
  try {
    const u = new URL(src.startsWith("//") ? `https:${src}` : src, base);
    return u.protocol === "https:" || u.protocol === "http:"
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
}

/** "Wally Ankle Boot | Black | STAUD" → "Wally Ankle Boot" */
function tidyName(name: string, brand?: string): string {
  let n = name.split(/\s+[|–—]\s+/)[0].trim();
  if (brand) {
    const b = brand.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    n = n
      .replace(new RegExp(`^${b}\\s*[-–—:]?\\s*`, "i"), "")
      .replace(new RegExp(`\\s*[-–—:]\\s*${b}$`, "i"), "");
  }
  return n.trim() || name;
}

/** The product described in a page's HTML; `url` makes relative paths absolute. */
export function parseProduct(html: string, url: URL): Product {
  const p = products(html)[0];
  const brandRaw = p ? (str(p.brand) ?? str(p.manufacturer)) : undefined;
  const site = meta(html, ["og:site_name", "application-name"]);
  const brand = brandRaw ?? meta(html, ["product:brand", "og:brand"]) ?? site;
  const nameRaw =
    (p && str(p.name)) ??
    meta(html, ["og:title", "twitter:title"]) ??
    (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
      ? decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)![1])
      : undefined);
  const o = p ? offer(p) : {};
  const price =
    o.price ??
    num(meta(html, ["product:price:amount", "og:price:amount", "price"]));
  const currency =
    o.currency ??
    meta(html, [
      "product:price:currency",
      "og:price:currency",
      "pricecurrency",
    ]);
  const image = absolute(
    (p && str(first(p.image as unknown))) ??
      meta(html, [
        "og:image",
        "og:image:secure_url",
        "og:image:url",
        "twitter:image",
        "twitter:image:src",
      ]),
    url,
  );
  return {
    url: url.href,
    name: nameRaw ? tidyName(nameRaw, brand).slice(0, 120) : undefined,
    brand: brand?.slice(0, 60),
    image: image?.slice(0, 1000),
    price,
    currency: currency?.toUpperCase().slice(0, 3),
  };
}

export async function readProduct(
  raw: string,
): Promise<Product | { error: string }> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { error: "That doesn't look like a link." };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    let res: Response | null = null;
    for (let hop = 0; hop <= MAX_HOPS; hop++) {
      if (!(await safe(url))) return { error: "That link can't be read." };
      res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en-US,en;q=0.9",
        },
      });
      const next =
        res.status >= 300 && res.status < 400
          ? res.headers.get("location")
          : null;
      if (!next) break;
      url = new URL(next, url);
      res = null;
    }
    if (
      !res ||
      !res.ok ||
      !(res.headers.get("content-type") ?? "").includes("html")
    )
      return {
        error: "The shop didn't let the page be read. Fill it in by hand.",
      };

    return parseProduct(await readCapped(res), url);
  } catch {
    return { error: "The page took too long to answer. Fill it in by hand." };
  } finally {
    clearTimeout(timer);
  }
}
