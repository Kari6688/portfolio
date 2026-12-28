"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GeistSans } from "geist/font/sans";
import BackLink from "@/components/shell/BackLink";
import { SectionTabs } from "@/components/reading/SectionHead";
import { entries, longDate } from "@/content";
import { takeaways } from "@/data/learnings";
import "@/components/knowledge/library/library-ui.css";
import Log from "./Log";
import Saved from "./Saved";

type View = "log" | "takeaways" | "saved" | "notes";

const VIEWS: { id: View; label: string }[] = [
  { id: "log", label: "Log" },
  ...(takeaways.length ? [{ id: "takeaways" as const, label: "Takeaways" }] : []),
  { id: "saved", label: "Saved" },
  { id: "notes", label: "Notes" },
];

/**
 * Learnings: what changed, what stuck, and what is worth going back to.
 *
 * In the same kit and the same two columns as Notes and Writing. On the
 * wall (`embedded`) it scrolls inside the panel, and it is laid out
 * against its own width rather than the window's, so it folds there too.
 */
export default function Learnings({ embedded = false }: { embedded?: boolean }) {
  const [view, setView] = useState<View>("log");
  const [now, setNow] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    setNow(Date.now());
    if (embedded) return;
    const read = () => {
      const id = window.location.hash.slice(1);
      setView(VIEWS.find((v) => v.id === id)?.id ?? "log");
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [embedded]);

  const go = (next: View) => {
    setView(next);
    if (!embedded) window.history.replaceState(null, "", next === "log" ? window.location.pathname : `#${next}`);
    /* A new view starts at its own top, if the last one was scrolled past it. */
    const scroller = embedded ? root.current : document.scrollingElement;
    const top = main.current ? main.current.offsetTop : 0;
    if (scroller && scroller.scrollTop > top) scroller.scrollTop = top;
  };

  return (
    <div
      ref={root}
      className={`kx ${embedded ? "kx-light relative isolate h-full overflow-y-auto overscroll-contain" : "min-h-svh"} ${GeistSans.variable} @container`}
    >
      <div className="@3xl:grid @3xl:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
        <header className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] @3xl:sticky @3xl:top-0 @3xl:self-start @3xl:px-8">
          {embedded ? null : (
            <>
              <BackLink className="leading-none text-foreground!" />
              <SectionTabs current="learnings" className="mt-8 w-full" />
            </>
          )}
          <h1 className="mt-8 text-2xl leading-tight font-medium tracking-tight">learnings</h1>
          <nav aria-label="Learnings" className="-ml-1 mt-3 flex gap-1 @3xl:mt-5 @3xl:-ml-3 @3xl:flex-col">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                onClick={() => go(v.id)}
                className={`h-11 cursor-pointer rounded-lg px-3 text-left text-[15px] transition-colors @3xl:h-10 ${view === v.id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {v.label}
              </button>
            ))}
          </nav>
        </header>

        <main ref={main} className="min-w-0 px-5 @3xl:px-8">
          <div className="mx-auto max-w-3xl">
            {view === "log" ? <Log now={now} embedded={embedded} /> : null}
            {view === "saved" ? <Saved embedded={embedded} /> : null}
            {view === "takeaways" ? (
              <ul className="flex flex-col gap-10 pt-8 pb-24 @3xl:pt-14">
                {takeaways.map((t) => (
                  <li key={t.text}>
                    <p className="quote-face max-w-[30ch] text-3xl leading-[1.15] text-pretty">{t.text}</p>
                    {t.day ? (
                      <Link href={`/31/${t.day}`} className="mt-2 inline-block text-[13px] text-muted-foreground hover:text-foreground">
                        Day {t.day}
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {view === "notes" ? (
              <ul className="pt-5 pb-24 @3xl:pt-14">
                {[...entries("notes"), ...entries("writing")].map((e) => (
                  <li key={e.slug} className="border-t border-border first:border-t-0">
                    <Link href={`/${e.section}/${e.slug}`} className="group block py-4">
                      <span className="block text-lg leading-snug font-medium tracking-tight underline-offset-4 group-hover:underline">{e.title}</span>
                      {e.dek ? <span className="mt-1 block text-[15px] leading-snug text-pretty text-muted-foreground">{e.dek}</span> : null}
                      <span className="mt-2 block text-[13px] text-muted-foreground">{longDate(e.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
