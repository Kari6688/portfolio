import type { NextRequest } from "next/server";
import { isRoom, isSide, readPicture } from "@/lib/friend/store";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET ?room=&to=&id= is the picture on that note, as a JPEG. */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const [room, to, id] = [q.get("room"), q.get("to"), q.get("id")];
  const none = () => new Response(null, { status: 404, headers: { "cache-control": "no-store" } });
  if (!isRoom(room) || !isSide(to) || !id || !storeReady()) return none();
  try {
    const picture = await readPicture(room, to, id);
    if (!picture) return none();
    return new Response(new Uint8Array(Buffer.from(picture, "base64")), {
      headers: {
        "content-type": "image/jpeg",
        "x-content-type-options": "nosniff",
        /* An id is only ever one picture. */
        "cache-control": "private, max-age=604800, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
