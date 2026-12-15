"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import BackLink from "@/components/shell/BackLink";
import { longDate, SECTION_LABEL, type Entry, type Section } from "@/content";
import "@/components/knowledge/library/library-ui.css";

/**
 * Notes and writing: a list that opens into a reader.
 *
 * Set in the favourite-objects kit (Geist, the neutral tokens, the
 * pill switch), like Kept. Wide, the list stays on the left and the
 * piece reads beside it; on a phone the list is the page, and a piece
 * opens over it with a way back.
 */
export default function ReadingShell({
  section,
  list,
  children,
}: {
  section: Section;
  list: Entry[];
  children: ReactNode;
}) {
  const path = usePathname();
  const open = path.split("/")[2] ?? null;

  const tabs = [
    { id: "notes", label: SECTION_LABEL.notes, href: "/notes" },
    { id: "writing", label: SECTION_LABEL.writing, href: "/writing" },
    { id: "kept", label: "Kept", href: "/knowledge" },
  ];

  return (
    <div className={`kx ${GeistSans.variable} min-h-svh lg:grid lg:grid-cols-[minmax(300px,380px)_1fr]`}>
      <aside
        className={`px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-12 lg:sticky lg:top-0 lg:block lg:h-svh lg:overflow-y-auto lg:border-r lg:border-border lg:px-8 ${open ? "hidden" : ""}`}
      >
        <BackLink className="leading-none text-foreground!" />

        <nav aria-label="Sections" className="mt-8 flex w-full items-center rounded-full bg-muted p-0.5 text-[13px]">
          {tabs.map((t) => (
            <Link
              key={t.id}
              href={t.href}
              aria-current={t.id === section ? "page" : undefined}
              className={`flex-1 rounded-full px-3.5 py-1.5 text-center leading-none transition-colors ${t.id === section ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <h2 className="mt-8 text-2xl leading-tight font-medium tracking-tight">{SECTION_LABEL[section].toLowerCase()}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {section === "notes" ? "things I'm learning, kept as I go" : "longer pieces, finished"}
        </p>

        {list.length ? (
          <ol className="mt-6 flex flex-col gap-1">
            {list.map((e) => {
              const here = e.slug === open || (!open && e === list[0]);
              return (
                <li key={e.slug}>
                  <Link
                    href={`/${section}/${e.slug}`}
                    aria-current={e.slug === open ? "page" : undefined}
                    className={`-mx-3 flex flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted ${here ? "lg:bg-muted" : ""}`}
                  >
                    <span className="text-[15px] leading-snug">{e.title}</span>
                    <span className="text-[13px] text-muted-foreground">{longDate(e.date)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-8 text-sm text-muted-foreground">Nothing here yet. The first piece is being written.</p>
        )}
      </aside>

      <main className={open ? "block" : "hidden lg:block"}>{children}</main>
    </div>
  );
}
