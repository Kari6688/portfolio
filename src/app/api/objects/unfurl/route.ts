import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/objects/auth";
import { readProduct } from "@/lib/objects/readProduct";

export const runtime = "nodejs";

/**
 * GET /api/objects/unfurl?url=… → name, brand, image, price of a product
 * page. Signed-in only, so the site is not a page fetcher for anyone.
 */
export async function GET(req: NextRequest) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const out = await readProduct(req.nextUrl.searchParams.get("url") ?? "");
  return NextResponse.json(out, { status: "error" in out ? 422 : 200 });
}
