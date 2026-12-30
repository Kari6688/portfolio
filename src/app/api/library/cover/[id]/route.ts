import { readCover } from "@/lib/library/store";

export const runtime = "nodejs";

/** A kept cover. Its id is a hash of the picture, so it never changes. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const img = await readCover((await params).id).catch(() => null);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
