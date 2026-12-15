import type { ReactNode } from "react";
import ReadingShell from "@/components/reading/ReadingShell";
import { entries } from "@/content";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ReadingShell section="writing" list={entries("writing")}>
      {children}
    </ReadingShell>
  );
}
