import type { Metadata } from "next";
import CoverLetter from "@/components/hello/CoverLetter";
import { cleanName, isHolder, isWay, tintOf } from "@/components/hello/facts";
import { share } from "@/lib/meta";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const read = async (searchParams: Props["searchParams"]) => {
  const q = await searchParams;
  return {
    to: cleanName(q.to).trim(),
    tint: tintOf(q.c),
    sent: isWay(q.as) ? q.as : undefined,
    holder: isHolder(q.in) ? q.in : undefined,
  };
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { to, tint, sent, holder } = await read(searchParams);
  const base = share(
    to ? `Hello ${to}` : "A cover letter you can play with",
    "A cover letter from Karima Afghoul, product and interaction designer. It takes a minute, and you can touch it.",
  );
  const image = {
    url: `/hello/og?${new URLSearchParams({ ...(to ? { to } : {}), c: String(tint), ...(holder ? { in: holder } : {}) })}`,
    width: 1200,
    height: 630,
    alt: to ? `Karima’s staff badge, made out for ${to}` : "Karima’s staff badge",
  };
  return {
    ...base,
    /* A letter to one company is for that company, not for search. */
    ...(sent || to ? { robots: { index: false } } : {}),
    openGraph: { ...base.openGraph, images: [image] },
    twitter: { ...base.twitter, card: "summary_large_image", images: [image.url] },
  };
}

export default async function HelloPage({ searchParams }: Props) {
  return <CoverLetter {...await read(searchParams)} />;
}
