import type { Metadata } from "next";
import ArtWalk from "@/components/artwalk/ArtWalk";
import { share } from "@/lib/meta";

export const metadata: Metadata = share(
  "A gallery at real size",
  "Seven hundred years of art from the Art Institute of Chicago, every work hung at its true size, with someone to walk past them.",
);

export default function GalleryPage() {
  return (
    <main>
      <ArtWalk />
    </main>
  );
}
