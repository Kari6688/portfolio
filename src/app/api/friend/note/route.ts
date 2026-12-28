import { NextResponse, type NextRequest } from "next/server";
import { isZone, LIMITS } from "@/components/friend/note";
import { isPaper } from "@/components/friend/papers";
import { isRoom, isSide, keepNote, otherSide, readNote } from "@/lib/friend/store";
import { storeReady } from "@/lib/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const quiet = { "cache-control": "private, no-store" };
const say = (error: string, status: number) => NextResponse.json({ error }, { status, headers: quiet });
const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** A 900px square at the quality the page saves at comes to well under this. */
const PICTURE_MOST = 400_000;

/**
 * GET ?room=&as= gives the last note for that person, or null.
 *
 * Null, and a 200, also while there is no store: the iPhone refuses a
 * widget whose address answers with an error when it is first placed.
 */
export async function GET(req: NextRequest) {
  const room = req.nextUrl.searchParams.get("room");
  const as = req.nextUrl.searchParams.get("as");
  if (!isRoom(room) || !isSide(as)) return say("No such place.", 404);
  if (!storeReady()) return NextResponse.json({ ready: false, note: null, sent: null }, { headers: quiet });
  try {
    const [note, sent] = await Promise.all([readNote(room, as), readNote(room, otherSide(as))]);
    return NextResponse.json({ ready: true, note, sent }, { headers: quiet });
  } catch {
    return say("Couldn’t reach the notes.", 502);
  }
}

/** POST { room, as, words, name, zone, paper, picture } leaves a note for the other one. */
export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isRoom(b.room) || !isSide(b.as)) return say("No such place.", 404);
  if (!storeReady()) return say("There’s nowhere to keep notes yet.", 503);
  const words = line(b.words, LIMITS.words);
  let picture: string | null = null;
  if (typeof b.picture === "string" && b.picture) {
    if (b.picture.length > PICTURE_MOST) return say("That picture is too big.", 413);
    const bytes = Buffer.from(b.picture, "base64");
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return say("That isn’t a JPG.", 400);
    picture = bytes.toString("base64");
  }
  if (!words && !picture) return say("The note is empty.", 400);
  try {
    const sent = await keepNote(
      b.room,
      otherSide(b.as),
      {
        words,
        name: line(b.name, LIMITS.name),
        zone: isZone(b.zone) ? b.zone : "UTC",
        paper: isPaper(b.paper) ? b.paper : "white",
      },
      picture,
    );
    return NextResponse.json({ sent }, { headers: quiet });
  } catch {
    return say("Couldn’t save the note. Try again.", 502);
  }
}
