import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DaySurface from "@/components/advent/DaySurface";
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

export default async function AdventDayPage({ params }: Props) {
  const { day } = await params;
  const n = Number(day);
  if (!Number.isInteger(n) || !doorFor(n)) notFound();
  return <DaySurface day={n} />;
}
