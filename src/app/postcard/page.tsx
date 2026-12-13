import type { Metadata } from "next";
import PostcardDesk from "@/components/postcard/PostcardDesk";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A Christmas postcard",
  "Pick a picture and press a stamp on it, then turn it over, write a message and cross-stitch a little patch. Send it, and it goes into an envelope that seals itself.",
);

export default function PostcardPage() {
  return <PostcardDesk />;
}
