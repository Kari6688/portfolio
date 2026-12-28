"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { longDate, type Entry, type Section } from "@/content";
import "@/components/knowledge/library/library-ui.css";
import { VIEWS, viewHref } from "@/components/learnings/views";
import SectionHead from "./SectionHead";

/**
 * Notes and writing: a list that opens into a reader.
 *
 * Set in the favourite-objects kit (Geist, the neutral tokens, the
 * pill switch), like Echoes. Wide, the list stays on the left and the
 * piece reads beside it; on a phone the list is the page, and a piece
 * opens over it with a way back.
 *
 * Notes are part of Learnings: beside one, the sidebar is that page's,
 * with the notes listed under Notes. Their index is /learnings#notes.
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

  const items = (
    <ol className="flex flex-col gap-1">
      {list.map((e) => {
        const here = e.slug === open || (!open && e === list[0]);
        return (
          <li key={e.slug}>
            <Link
              href={`/${section}/${e.slug}`}
              aria-current={e.slug === open ? "page" : undefined}
              className={`flex flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted ${here ? "lg:bg-muted" : ""}`}
            >
              <span className="text-[15px] leading-snug">{e.title}</span>
              <span className="text-[13px] text-muted-foreground">{longDate(e.date)}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className={`kx ${GeistSans.variable} min-h-svh lg:grid lg:grid-cols-[minmax(300px,380px)_1fr]`}>
      <aside
        className={`px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-12 lg:sticky lg:top-0 lg:block lg:h-svh lg:overflow-y-auto lg:border-r lg:border-border lg:px-8 ${open ? "hidden" : ""}`}
      >
        {section === "notes" ? (
          <>
            <SectionHead current="learnings" heading="h2" title="learnings" />
            <nav aria-label="Learnings" className="mt-5 -ml-3 flex flex-col gap-1">
              {VIEWS.map((v) => (
                <Fragment key={v.id}>
                  <Link
                    href={viewHref(v.id)}
                    className={`flex h-10 items-center rounded-lg px-3 text-[15px] transition-colors hover:text-foreground ${v.id === "notes" ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    {v.label}
                  </Link>
                  {v.id === "notes" ? <div className="mb-2 pl-3">{items}</div> : null}
                </Fragment>
              ))}
            </nav>
          </>
        ) : (
          <>
            <SectionHead
              current="writing"
              heading="h2"
              title="writing"
              blurb={list.length ? "longer pieces, finished" : "thoughts coming soon :)"}
            />
            {list.length ? <div className="mt-6 -mx-3">{items}</div> : null}
          </>
        )}
      </aside>

      <main className={open ? "block" : "hidden lg:block"}>{children}</main>
    </div>
  );
}
