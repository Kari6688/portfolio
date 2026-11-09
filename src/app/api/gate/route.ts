import { NextResponse } from "next/server";
import { GATE_COOKIE, GATE_MAX_AGE, gateToken, passwordMatches } from "@/lib/gate";

/* The check has to run somewhere the password is not published, which is
   the one thing a page rendered in the browser cannot be. */
export const runtime = "nodejs";

export async function POST(request: Request) {
  let password: unknown;
  try {
    const body = await request.json();
    password = (body as { password?: unknown })?.password;
  } catch {
    password = undefined;
  }

  if (!passwordMatches(password)) {
    /* No detail: "wrong password" and "no password" are the same answer,
       because telling the two apart is only useful to someone guessing. */
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true, href: "/work/internal" });
  res.cookies.set(GATE_COOKIE, gateToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GATE_MAX_AGE,
  });
  return res;
}
