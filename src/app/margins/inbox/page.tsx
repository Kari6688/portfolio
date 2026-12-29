import type { Metadata } from "next";
import Inbox from "@/components/margins/Inbox";
import { caseStudies } from "@/data/case-studies";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

/* Whether it is set up is asked each time, not once when the site is built. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notes in your margins",
  robots: { index: false, follow: false },
};

export default async function Page() {
  return (
    <Inbox
      ready={storeReady() && authReady()}
      signedIn={await isAdmin()}
      studies={Object.fromEntries(caseStudies.map((c) => [c.slug, c.title]))}
    />
  );
}
