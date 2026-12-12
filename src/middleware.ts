import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, gateEnabled, isValidToken } from "@/lib/playground/auth";

/*
  The password gate for the prototype playground, and nothing else: the
  matcher below keeps every other page of the site out of it.

  Open without a password: the login page and its API, /playground/p/<slug>
  (which serves only prototypes flagged public and 404s everything else),
  and /playground/og (share images for public prototypes only).
*/
const OPEN = [
  /^\/playground\/login$/,
  /^\/api\/playground\/auth$/,
  /^\/playground\/p\//,
  /^\/playground\/og\//,
];

export async function middleware(request: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (OPEN.some((re) => re.test(pathname))) return NextResponse.next();
  if (await isValidToken(request.cookies.get(AUTH_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const login = new URL("/playground/login", request.url);
  if (pathname !== "/playground") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/playground", "/playground/:path*", "/api/playground/:path*"],
};
