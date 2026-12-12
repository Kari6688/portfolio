import { NextResponse } from "next/server";
import { AUTH_COOKIE, AUTH_MAX_AGE, tokenFor } from "@/lib/playground/auth";

export async function POST(request: Request) {
  try {
    const password = process.env.PLAYGROUND_PASSWORD;
    if (!password) {
      return NextResponse.json({ error: "PLAYGROUND_PASSWORD is not set on this deployment." }, { status: 500 });
    }
    const body = (await request.json().catch(() => ({}))) as { password?: unknown };
    if (typeof body.password !== "string" || body.password !== password) {
      return NextResponse.json({ error: "Wrong password" }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    res.cookies.set(AUTH_COOKIE, await tokenFor(password), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: AUTH_MAX_AGE,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(AUTH_COOKIE);
  return res;
}
