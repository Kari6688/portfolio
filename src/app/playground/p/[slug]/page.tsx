import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/data/site";
import { PrototypeHeader } from "@/components/playground/prototype-header";
import { getPublicPrototype, getPublicSlugs, loadPrototype } from "@/lib/playground/prototypes";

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
  // The root layout's metadataBase (site.url) makes the image absolute; the
  // video URL Next leaves as written, so it is made absolute here.
  const base = site.url;
  return {
    title: p.title,
    description: p.description,
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: p.title,
      description: p.description,
      url: `/playground/p/${p.slug}`,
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
