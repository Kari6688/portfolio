import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/objects/auth";
import { makeCutout } from "@/lib/objects/cutout";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * POST { url } → { image } a cut-out of that photo, or { error }.
 * Signed-in only, like the unfurl, so the site fetches for no one else.
 */
export async function POST(req: NextRequest) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { url?: unknown };
  if (typeof b.url !== "string" || !b.url.trim())
    return NextResponse.json({ error: "No photo." }, { status: 400 });
  const out = await makeCutout(b.url.trim());
  return NextResponse.json(out, { status: "error" in out ? 422 : 200 });
}
