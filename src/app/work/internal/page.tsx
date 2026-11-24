import type { Metadata } from "next";
import InternalSurface from "@/components/internal/InternalSurface";
import { share } from "@/lib/meta";

/*
  The password is gone.

  It was there because the work is a client's and the write-up names
  things that had not shipped. It is a portfolio page now like the other
  three: a link rather than a prompt, in a search result rather than
  hidden from one, and no cookie to hold.
*/
export const metadata: Metadata = share(
  "Building internal tools with AI",
  "Tools built for the Super.com design team with Claude and Claude Code: a searchable library of every Rebates experiment, and a shared prototype playground.",
);

export default function InternalToolsPage() {
  return <InternalSurface />;
}
