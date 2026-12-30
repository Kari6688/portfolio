import type { NextRequest } from "next/server";
import { give, say } from "@/lib/library/reply";
import { keepCover } from "@/lib/library/store";
import { isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";

/** POST a picture, or { url } of one, to keep it as a cover. Karima only. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return say("Sign in first.", 401);
  if (!storeReady()) return say("There’s nowhere to save yet.", 503);
  try {
    let from: string | Buffer;
    if (req.headers.get("content-type")?.startsWith("image/")) {
      from = Buffer.from(await req.arrayBuffer());
    } else {
      const { url } = (await req.json()) as { url?: unknown };
      if (typeof url !== "string") return say("Which picture?", 400);
      from = url;
    }
    const cover = await keepCover(from);
    return cover ? give(cover) : say("Couldn’t load that cover.", 422);
  } catch {
    return say("Couldn’t use that picture.", 422);
  }
}
