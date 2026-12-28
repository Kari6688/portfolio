import Link from "next/link";
import BackLink from "@/components/shell/BackLink";
import { ECHOES_URL } from "@/lib/echoes";

export type SectionId = "learnings" | "notes" | "writing" | "echoes";

const TABS: { id: SectionId; label: string; href: string }[] = [
  { id: "learnings", label: "Learnings", href: "/learnings" },
  { id: "notes", label: "Notes", href: "/notes" },
  { id: "writing", label: "Writing", href: "/writing" },
  { id: "echoes", label: "Echoes", href: ECHOES_URL },
];

/**
 * The top of the sidebar on Notes and Writing: the way back, the switch
 * between the four sections, and the section's own title. Renders inside
 * a `.kx` wrapper.
 */
export default function SectionHead({
  current,
  title,
  blurb,
  heading: H = "h1",
}: {
  current: SectionId;
  title: string;
  blurb: string;
  /** h2 where the page's own h1 is the piece being read. */
  heading?: "h1" | "h2";
}) {
  return (
    <>
      <BackLink className="leading-none text-foreground!" />
      <SectionTabs current={current} className="mt-8 w-full" />
      <H className="mt-8 text-2xl leading-tight font-medium tracking-tight">{title}</H>
      <p className="mt-1.5 text-sm text-muted-foreground">{blurb}</p>
    </>
  );
}

/**
 * Learnings | Notes | Writing | Echoes, as one pill switch, on all four.
 * Echoes is another app, so it has its own copy of this
 * (src/components/sections/SectionTabs.tsx in the echoes repo): change
 * the two together.
 */
export function SectionTabs({ current, className = "" }: { current: SectionId; className?: string }) {
  return (
    <nav aria-label="Sections" className={`flex items-center rounded-full bg-muted p-0.5 text-[13px] ${className}`}>
      {TABS.map((t) => (
        <Link
          key={t.id}
          href={t.href}
          aria-current={t.id === current ? "page" : undefined}
          className={`flex-1 rounded-full px-2 py-1.5 text-center leading-none transition-colors ${t.id === current ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
