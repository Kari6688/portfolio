import type { Metadata } from "next";
import AboutSurface from "@/components/about/AboutSurface";
import { shelfSlugs } from "@/lib/library/store";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "About",
  "Karima Afghoul — product and interaction designer, in her own words.",
);

export default async function AboutPage() {
  return <AboutSurface books={await shelfSlugs()} />;
}
