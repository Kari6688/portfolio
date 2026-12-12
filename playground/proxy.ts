import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, gateEnabled, isValidToken } from "@/lib/auth";

// Paths anyone can open. /p/<slug> serves only prototypes flagged public and
// 404s everything else, so it needs no gate. /og holds share images for
// public prototypes only.
const OPEN = [/^\/login$/, /^\/api\/auth$/, /^\/p\//, /^\/og\//];

export async function proxy(request: NextRequest) {
  if (!gateEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (OPEN.some((re) => re.test(pathname))) return NextResponse.next();
  if (await isValidToken(request.cookies.get(AUTH_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
