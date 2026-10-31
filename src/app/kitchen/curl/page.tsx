import type { Metadata } from "next";
import CurlLab from "@/components/peel/CurlLab";

export const metadata: Metadata = {
  title: "Curl",
  robots: { index: false, follow: false },
};

/**
 * The two folds, side by side.
 *
 * Nothing links here. It exists so the supplied PageCurl can be felt
 * against the fold the site already uses, on the same two real pages,
 * before either of them wins.
 */
export default function CurlLabPage() {
  return <CurlLab />;
}
