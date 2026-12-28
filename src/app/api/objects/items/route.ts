import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { categories, type Category } from "@/data/gifts";
import { isAdmin } from "@/lib/objects/auth";
import { isImagePath } from "@/lib/objects/cutout";
import { remove, save, storeReady, type Added } from "@/lib/objects/store";

export const runtime = "nodejs";

const text = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined;
const link = (v: unknown) => {
  const s = text(v, 1000);
  if (!s) return undefined;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:"
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
};

/** POST adds a thing; DELETE ?id= takes one away. Signed-in only. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!storeReady())
    return NextResponse.json(
      { error: "There's nowhere to save yet." },
      { status: 503 },
    );
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = text(b.name, 120);
  if (!name)
    return NextResponse.json({ error: "It needs a name." }, { status: 400 });
  const category = categories.includes(b.category as Category)
    ? (b.category as Category)
    : "Everyday";
  const price =
    typeof b.price === "number" && Number.isFinite(b.price) && b.price > 0
      ? Math.round(b.price * 100) / 100
      : null;
  const item: Added = {
    id: `a-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name,
    maker: text(b.maker, 60),
    category,
    price,
    href: link(b.href),
    /* a cut-out made by /api/objects/cutout, or a shop's photo */
    ...(typeof b.image === "string" && isImagePath(b.image)
      ? { image: b.image, fit: "contain" as const }
      : { image: link(b.image), fit: "photo" as const }),
    list: b.list === "wishlist" ? "wishlist" : "objects",
    added: new Date().toISOString(),
  };
  await save(item);
  revalidatePath("/objects");
  revalidatePath("/wishlist");
  return NextResponse.json(item);
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin()))
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const ok = storeReady() && (await remove(id));
  revalidatePath("/objects");
  revalidatePath("/wishlist");
  return NextResponse.json({ ok }, { status: ok ? 200 : 404 });
}
