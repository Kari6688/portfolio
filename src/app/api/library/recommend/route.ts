import type { NextRequest } from "next/server";
import { give, line, say } from "@/lib/library/reply";
import {
  isRecId,
  keepRecommendation,
  removeRecommendation,
  tooMany,
} from "@/lib/library/store";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";

/** POST { title, from } sends Karima a book. Open to anyone. */
export async function POST(req: NextRequest) {
  if (!storeReady() || !authReady())
    return say("Books can’t be sent from here yet.", 503);
  const raw = await req.text();
  if (raw.length > 4000) return say("That’s too long.", 413);
  let b: Record<string, unknown> | null = null;
  try {
    b = JSON.parse(raw) as Record<string, unknown> | null;
  } catch {}
  const title = line(b?.title, 200);
  if (!title) return say("Which book?", 400);
  try {
    if (await tooMany(req.headers.get("x-real-ip") ?? "unknown"))
      return say("That’s a lot of books. Try again in an hour.", 429);
    await keepRecommendation(title, line(b?.from, 80));
    return give({ ok: true });
  } catch {
    return say("Couldn’t send it. Try again.", 502);
  }
}

/** DELETE ?id= throws one away. Karima only. */
export async function DELETE(req: NextRequest) {
  if (!storeReady() || !(await isAdmin())) return say("Sign in first.", 401);
  const id = req.nextUrl.searchParams.get("id");
  if (!isRecId(id)) return say("That isn’t here any more.", 404);
  try {
    await removeRecommendation(id);
    return give({ ok: true });
  } catch {
    return say("Couldn’t delete it. Try again.", 502);
  }
}
