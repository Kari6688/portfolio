import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdventSurface from "@/components/advent/AdventSurface";
import { dayCount, doors, doorFor, opensAt } from "@/data/advent";
import { share } from "@/lib/meta";
import { isReleased } from "@/components/advent/demos";

/* Built again every hour, so a day's link card names it once its date
   has come (by the server's clock) without waiting for a deploy. */
export const revalidate = 3600;

type Props = { params: Promise<{ day: string }> };

export function generateStaticParams() {
  return doors.map((d) => ({ day: String(d.day) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { day } = await params;
  const door = doorFor(Number(day));
  if (!door) return {};
  const place = door.bonus ? "Bonus" : `${door.day}/${dayCount}`;
  /* The card for a day is the day: the number names which one it is and
     the premise is the line worth reading before the thing itself.

     In search with the wall it belongs to — see the note there. */
  /* A day that is not out yet does not say what is behind it, in a
     link card any more than on the wall. */
  if (!isReleased(door.day) || Date.now() < opensAt(door.day)) {
    return share(
      `${place} — Coming soon`,
      "Thirty-one interactions, one a day through December.",
    );
  }
  return share(`${place} — ${door.title}`, door.premise);
}

/**
 * One day, which is the wall with that one thing up on it.
 *
 * Not a page of its own. A day is a tile picked off the wall, and a
 * link to it should land somewhere that says so — the wall behind the
 * panel, soft, with thirty other days on it. It is a real route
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
