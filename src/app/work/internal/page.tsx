import type { Metadata } from "next";
import { cookies } from "next/headers";
import InternalSurface from "@/components/internal/InternalSurface";
import InternalGate from "@/components/internal/InternalGate";
import { GATE_COOKIE, tokenValid } from "@/lib/gate";

export const metadata: Metadata = {
  title: "Building internal tools with AI",
  description: "Password-protected.",
  /* Gated work has no business in a search result. */
  robots: { index: false, follow: false },
};

/* The cookie is read per request, so this page can never be prerendered
   as the unlocked version and served to someone who has not answered. */
export const dynamic = "force-dynamic";

export default async function InternalToolsPage() {
  const jar = await cookies();
  const open = tokenValid(jar.get(GATE_COOKIE)?.value);
  return open ? <InternalSurface /> : <InternalGate />;
}
