import type { Metadata } from "next";
import LetterDesk from "@/components/letter/LetterDesk";
import { share } from "@/lib/meta";

const TITLE = "A letter for you";

/* The link carries the letter after its `#`, which never reaches the
   server. What does is `s` (the stamp, three digits) and `o` (the day it
   opens), only so the preview can show the sealed envelope with its own
   stamp on it. */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const q = await searchParams;
  const s = typeof q.s === "string" && /^\d{3}$/.test(q.s) ? q.s : "";
  const o = typeof q.o === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q.o) ? q.o : "";
  const opens = o
    ? new Date(`${o}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })
    : "";
  const description = s
    ? `Someone sealed a letter for you${opens ? `. It opens on ${opens}` : ""}. Break the seal to read it.`
    : "Write a letter, stamp it, stitch it, seal it with wax and send it as a link.";
  const base = share(s ? TITLE : "Send a letter", description);
  const image = { url: `/letter/og?s=${s || "010"}${o ? `&o=${o}` : ""}`, width: 1200, height: 630, alt: "A sealed envelope with a stamp" };
  return {
    ...base,
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, card: "summary_large_image", images: [image.url] },
  };
}

export default function LetterPage() {
  return <LetterDesk />;
}
