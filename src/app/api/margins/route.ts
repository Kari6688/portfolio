import { NextResponse, type NextRequest } from "next/server";
import { getCaseStudy } from "@/data/case-studies";
import { clean, isId, keep, list, read, remove, tooMany } from "@/lib/margins/inbox";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const quiet = { "cache-control": "private, no-store" };
const give = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: quiet });
const say = (error: string, status: number) => give({ error }, status);

/** Sixty notes with a good deal of drawing in them. */
const MOST = 400_000;

/** Without somewhere to keep them and a way for her to read them, there is
    no use in taking any. */
const ready = () => storeReady() && authReady();

/**
 * GET ?ready says whether notes can be sent, to anyone. Signed in, GET is
 * the list of what has come in, and ?id= one of them in full.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  if (q.has("ready")) return give({ ready: ready() });
  if (!ready()) return say("The inbox isn’t set up yet.", 503);
  if (!(await isAdmin())) return say("Sign in first.", 401);
  const id = q.get("id");
  try {
    if (id === null) return give({ sent: await list() });
    const one = isId(id) ? await read(id) : null;
    return one ? give(one) : say("That isn’t here any more.", 404);
  } catch {
    return say("Couldn’t reach the inbox.", 502);
  }
}

/** POST { study, from, phone, notes } sends a set of notes to her. */
export async function POST(req: NextRequest) {
  if (!ready()) return say("Notes can’t be sent from here yet.", 503);
  const raw = await req.text();
  if (raw.length > MOST) return say("That’s more than can be sent at once.", 413);
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return say("Those notes can’t be read.", 400);
  }
  const notes = clean(b?.notes);
  const study = typeof b?.study === "string" ? getCaseStudy(b.study)?.slug : undefined;
  if (!notes || !study) return say("Those notes can’t be read.", 400);
  const from = typeof b.from === "string" ? b.from.replace(/\s+/g, " ").trim().slice(0, 120) : "";
  try {
    if (await tooMany(req.headers.get("x-real-ip") ?? "unknown"))
      return say("That’s a lot of notes. Try again in an hour.", 429);
    await keep({ study, from, phone: b.phone === true, notes });
    return give({ ok: true });
  } catch {
    return say("Couldn’t send them. Try again.", 502);
  }
}

/** DELETE ?id= throws one away. Signed in only. */
export async function DELETE(req: NextRequest) {
  if (!storeReady() || !(await isAdmin())) return say("Sign in first.", 401);
  const id = req.nextUrl.searchParams.get("id");
  if (!isId(id)) return say("That isn’t here any more.", 404);
  try {
    await remove(id);
    return give({ ok: true });
  } catch {
    return say("Couldn’t delete it. Try again.", 502);
  }
}
