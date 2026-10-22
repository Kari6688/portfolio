import type { Metadata } from "next";
import AboutSurface from "@/components/about/AboutSurface";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return <AboutSurface />;
}
