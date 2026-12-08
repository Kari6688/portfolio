import type { Metadata } from "next";
import PostageStage from "@/components/postage/PostageStage";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "Stamp maker",
  "Pick a border, a picture and an ink, and pull a print. Grainy, a little off square, and never the same twice.",
);

export default function PostagePage() {
  return <PostageStage />;
}
