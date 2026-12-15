import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Article from "@/components/reading/Article";
import { entries, find } from "@/content";
import { share } from "@/lib/meta";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return entries("writing").map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find("writing", (await params).slug);
  return found ? share(found.entry.title, found.entry.dek ?? found.entry.title) : {};
}

export default async function Page({ params }: Props) {
  const found = find("writing", (await params).slug);
  if (!found) notFound();
  return <Article entry={found.entry} Body={found.Body} />;
}
