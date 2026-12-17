import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE,
  authReady,
  checkPasscode,
  cookieOptions,
} from "@/lib/objects/auth";

export const runtime = "nodejs";

/** POST { passcode } signs this browser in; DELETE signs it out. */
export async function POST(req: NextRequest) {
  if (!authReady())
    return NextResponse.json(
      { error: "Adding isn't set up yet." },
      { status: 503 },
    );
  const body = (await req.json().catch(() => ({}))) as { passcode?: unknown };
  const key =
    typeof body.passcode === "string" ? checkPasscode(body.passcode) : null;
  if (!key) {
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "That's not it." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, key, cookieOptions);
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return res;
}
