import type { Metadata } from "next";
import LibrarySurface from "@/components/library/LibrarySurface";

export const metadata: Metadata = {
  title: "Library",
  description: "An ongoing shelf of the books the work is argued out of.",
};

export default function LibraryPage() {
  return <LibrarySurface />;
}
