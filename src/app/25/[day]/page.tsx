import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdventSurface from "@/components/advent/AdventSurface";
import { doors, doorFor } from "@/data/advent";
import { share } from "@/lib/meta";

type Props = { params: Promise<{ day: string }> };

export function generateStaticParams() {
  return doors.map((d) => ({ day: String(d.day) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { day } = await params;
  const door = doorFor(Number(day));
  if (!door) return {};
  /* The card for a day is the day: the number names which one it is and
     the premise is the line worth reading before the thing itself.

     Out of search with the wall it belongs to — see the note there. */
  return {
    ...share(`${door.day}/25 — ${door.title}`, door.premise),
    robots: { index: false, follow: false },
  };
}

/**
 * One day, which is the wall with that one thing up on it.
 *
 * Not a page of its own. A day is a tile picked off the wall, and a
 * link to it should land somewhere that says so — the wall behind the
 * panel, soft, with twenty-four other days on it. It is a real route
 * rather than a query string so the link carries its own card when it
 * is pasted, and once the wall is loaded, opening and closing a day is
 * a pushState rather than a page.
 */
export default async function AdventDayPage({ params }: Props) {
  const { day } = await params;
  const n = Number(day);
  if (!Number.isInteger(n) || !doorFor(n)) notFound();
  return <AdventSurface open={n} />;
}
