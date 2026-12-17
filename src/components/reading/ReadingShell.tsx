"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { longDate, SECTION_LABEL, type Entry, type Section } from "@/content";
import "@/components/knowledge/library/library-ui.css";
import SectionHead from "./SectionHead";

/**
 * Notes and writing: a list that opens into a reader.
 *
 * Set in the favourite-objects kit (Geist, the neutral tokens, the
 * pill switch), like Echoes. Wide, the list stays on the left and the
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

  return (
    <div className={`kx ${GeistSans.variable} min-h-svh lg:grid lg:grid-cols-[minmax(300px,380px)_1fr]`}>
      <aside
        className={`px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-12 lg:sticky lg:top-0 lg:block lg:h-svh lg:overflow-y-auto lg:border-r lg:border-border lg:px-8 ${open ? "hidden" : ""}`}
      >
        <SectionHead
          current={section}
          heading="h2"
          title={SECTION_LABEL[section].toLowerCase()}
          blurb={section === "notes" ? "things I'm learning, kept as I go" : "longer pieces, finished"}
        />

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
