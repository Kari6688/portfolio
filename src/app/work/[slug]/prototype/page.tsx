import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RebatesPrototype from "@/components/prototype/RebatesPrototype";

type Params = { params: Promise<{ slug: string }> };

/* Only Rebates has a prototype so far; every other slug 404s here. */
const prototypes: Record<string, () => React.ReactNode> = {
  rebates: () => <RebatesPrototype />,
};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(prototypes).map((slug) => ({ slug }));
}

export const metadata: Metadata = {
  title: "Rebates prototype",
  description: "An interactive prototype of the Rebates 2.0 post-onboarding flow.",
};

export default async function PrototypePage({ params }: Params) {
  const { slug } = await params;
  const render = prototypes[slug];
  if (!render) notFound();
  return (
    <>
      {/* The flow is set in Super.com's product face, not the portfolio's. */}
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap"
      />
      {render()}
    </>
  );
}
