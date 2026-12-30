import type { Metadata } from "next";
import SignIn from "@/components/library/wall/SignIn";
import { authReady, isAdmin } from "@/lib/objects/auth";
import { storeReady } from "@/lib/redis";

export const metadata: Metadata = {
  title: "My library",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function Page() {
  return <SignIn signedIn={await isAdmin()} ready={storeReady() && authReady()} />;
}
