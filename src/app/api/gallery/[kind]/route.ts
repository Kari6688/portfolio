import { NextResponse } from "next/server";
import { askMuseum, ROOMS, type Kind } from "@/components/artwalk/museum";

export const runtime = "nodejs";

const KINDS: Record<string, Kind> = {
  painting: "Painting",
  sculpture: "Sculpture",
};

/**
 * The rooms, already hung. The collection does not change by the minute,
 * so the museum is asked about once a day and everyone shares the answer.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string }> },
) {
  const kind = KINDS[(await params).kind];
  if (!kind)
    return NextResponse.json({ error: "No such gallery." }, { status: 404 });
  try {
    const rooms = await askMuseum(kind, AbortSignal.timeout(9000));
    return NextResponse.json(rooms, {
      headers: {
        /* A wall with a room missing is worth showing, not keeping. */
        "Cache-Control":
          rooms.length === ROOMS.length
            ? "public, s-maxage=86400, stale-while-revalidate=604800"
            : "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "The museum isn’t answering." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
