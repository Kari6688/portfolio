import type { Metadata } from "next";
import LibrarySurface from "@/components/library/LibrarySurface";
import { allBooks, publicBooks, recommendations } from "@/lib/library/store";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const metadata: Metadata = {
  title: "Library",
  description: "The books I have read, and what I thought of them.",
};

/* Who is looking decides what is sent: a visitor's page never holds the
   to-be-read list or the recommendations, hidden or otherwise. */
export const dynamic = "force-dynamic";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ book?: string | string[] }>;
}) {
  const mine = await isAdmin();
  const [{ book }, books, recs] = await Promise.all([
    searchParams,
    mine ? allBooks() : publicBooks(),
    mine ? recommendations() : [],
  ]);
  return (
    <LibrarySurface
      books={books}
      recs={recs}
      mine={mine}
      ready={storeReady() && authReady()}
      open={typeof book === "string" ? book : null}
    />
  );
}
