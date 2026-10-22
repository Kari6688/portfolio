import type { Metadata } from "next";
import SimplePage from "@/components/shell/SimplePage";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <SimplePage
      active="about"
      title="About."
      contact
      body="A longer note on how I work — craft, judgment, and designing for the business — is being written. In the meantime the case studies carry most of it."
    />
  );
}
