import type { NextRequest } from "next/server";
import { give, line, say } from "@/lib/library/reply";
import type { Found } from "@/lib/library/types";
import { isAdmin } from "@/lib/objects/auth";

export const runtime = "nodejs";

type Edition = { title?: string; cover_i?: number };
type Doc = Edition & {
  key: string;
  author_name?: string[];
  first_publish_year?: number;
  editions?: { docs?: Edition[] };
};

/**
 * GET ?q= finds a book by title or author, on Open Library, so adding one
 * is a tap and not typing. Karima only, so the site is not a search engine
 * for anyone.
 *
 * A work is listed under its first title, which for a translation is not
 * the one on the cover; the edition that matched the words comes first.
 */
export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return say("Sign in first.", 401);
  const q = line(req.nextUrl.searchParams.get("q"), 200);
  if (q.length < 2) return give({ books: [] });
  const url = new URL("https://openlibrary.org/search.json");
  url.searchParams.set("q", q);
  url.searchParams.set("lang", "en");
  url.searchParams.set("limit", "6");
  url.searchParams.set(
    "fields",
    "key,title,author_name,first_publish_year,cover_i,editions,editions.title,editions.cover_i",
  );
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(9000),
      headers: { accept: "application/json" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) throw new Error(String(res.status));
    const { docs = [] } = (await res.json()) as { docs?: Doc[] };
    const books: Found[] = docs.map((d) => {
      const e = d.editions?.docs?.[0];
      const id = [e?.cover_i, d.cover_i].find((n) => typeof n === "number" && n > 0);
      const at = `https://covers.openlibrary.org/b/id/${id}`;
      return {
        key: d.key,
        title: e?.title ?? d.title ?? "",
        author: d.author_name?.slice(0, 3).join(", ") ?? "",
        year: d.first_publish_year,
        cover: id ? { thumb: `${at}-M.jpg`, full: `${at}-L.jpg` } : undefined,
      };
    });
    return give({ books });
  } catch {
    return say("Couldn’t search just now. You can fill it in by hand.", 502);
  }
}
