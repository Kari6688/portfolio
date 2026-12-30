import { NextResponse, type NextRequest } from "next/server";
import { site } from "@/data/site";
import { APP_HEADER, APP_PATHS, OBJECTS_APP_HOST } from "@/lib/objects/app";

/* My objects and the Wishlist on their own address: its home is the
   objects list, and paths that aren't part of the app go to the main site. */
export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0];
  const headers = new Headers(req.headers);
  if (host !== OBJECTS_APP_HOST) {
    /* only this middleware says a request is on the app's address */
    if (!headers.has(APP_HEADER)) return NextResponse.next();
    headers.delete(APP_HEADER);
    return NextResponse.next({ request: { headers } });
  }

  const { pathname, search } = req.nextUrl;
  headers.set(APP_HEADER, "1");

  if (pathname === "/") {
    const url = req.nextUrl.clone();
    url.pathname = "/objects";
    return NextResponse.rewrite(url, { request: { headers } });
  }
  if (APP_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next({ request: { headers } });
  }
  return NextResponse.redirect(new URL(pathname + search, site.url));
}

export const config = {
  /* pages only: framework files and anything with an extension pass by */
  matcher: ["/((?!_next/|_vercel/|.*\\.[a-z0-9]+$).*)"],
};
