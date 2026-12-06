import type { Metadata } from "next";
import TypePlayground from "@/components/type/TypePlayground";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Type",
  "Start typing. Then let the letters heat up, melt or stand up in 3D, and record what they do.",
);

export default function TypePage() {
  return <TypePlayground />;
}
