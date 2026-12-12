import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrototypeHeader } from "@/components/playground/prototype-header";
import { getPublicPrototype, getPublicSlugs, loadPrototype } from "@/lib/prototypes";

// Only prototypes with "public": true are built here. Every other slug,
// private or unknown, is a plain 404, so private names never leak.
export const dynamicParams = false;

export function generateStaticParams() {
  return getPublicSlugs().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getPublicPrototype((await params).slug);
  if (!p) return {};
  const base = process.env.NEXT_PUBLIC_SITE_URL
    ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return {
    metadataBase: new URL(base),
    title: p.title,
    description: p.description,
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: p.title,
      description: p.description,
      url: `/p/${p.slug}`,
      images: p.og.image ? [{ url: p.og.image, width: 1200, height: 630, alt: p.title }] : undefined,
      videos: p.og.video ? [{ url: new URL(p.og.video, base).toString(), width: 1200, height: 630, type: "video/mp4" }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: p.title,
      description: p.description,
      images: p.og.image ? [p.og.image] : undefined,
    },
  };
}

export default async function PublicPrototype({ params }: Props) {
  const { slug } = await params;
  const Component = getPublicPrototype(slug) ? await loadPrototype(slug) : undefined;
  if (!Component) notFound();
  return (
    <div className="flex min-h-dvh flex-col">
      <PrototypeHeader back={false} />
      <div className="flex flex-1 flex-col">
        <Component />
      </div>
    </div>
  );
}
