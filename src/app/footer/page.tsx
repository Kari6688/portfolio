import type { Metadata } from "next";
import FooterDials from "@/components/footer/FooterDials";
import FooterStudy from "@/components/footer/FooterStudy";

export const metadata: Metadata = {
  title: "ASCII footer",
  /* A study to choose from, not a page of its own. */
  robots: { index: false },
};

export default function FooterPage() {
  return (
    <main>
      <FooterStudy dials={<FooterDials />} />
    </main>
  );
}
