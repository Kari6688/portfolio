"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { bars, logDays, monthOf, shortDay, takeawayFor } from "./log";
import Strip from "./Strip";

/**
 * Everything that changed, newest first, under a strip of the days it
 * changed on. The two move together: drag the strip and the log goes to
 * that day, scroll the log and the strip keeps up.
 */
export default function Log({ now, embedded }: { now: number | null; embedded: boolean }) {
  const days = useMemo(() => logDays(now), [now]);
  const [date, setDate] = useState(bars[bars.length - 1].date);
  const head = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  /* A day picked on the strip stays picked until the reader scrolls: the
     scroll it causes must not move it, least of all at the end of the
     list, where the day cannot reach the top. */
  const held = useRef(false);

  /* The newest entry on or before a day; most quiet days have none. */
  const entryAt = (day: string) => days.find((d) => d.date <= day) ?? days[days.length - 1];

  const pick = (next: string) => {
    held.current = true;
    setDate(next);
    const el = list.current?.querySelector<HTMLElement>(`[data-date="${entryAt(next).date}"]`);
    if (!el || !head.current) return;
    el.style.scrollMarginTop = `${head.current.offsetHeight}px`;
    el.scrollIntoView({ block: "start" });
  };

  useEffect(() => {
    let raf = 0;
    const letGo = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) held.current = false;
    };
    const follow = () => {
      if (held.current) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (held.current || !head.current || !list.current) return;
        const line = head.current.getBoundingClientRect().bottom + 24;
        const rows = [...list.current.querySelectorAll<HTMLElement>("[data-date]")];
        const at = rows.findLast((r) => r.getBoundingClientRect().top <= line);
        /* Before the first entry has gone under, it is still today. */
        setDate(at?.dataset.date ?? bars[bars.length - 1].date);
      });
    };
    /* Captured, because on the wall it is the panel that scrolls. */
    const o = { capture: true, passive: true };
    document.addEventListener("scroll", follow, o);
    for (const t of ["wheel", "touchmove", "pointerdown", "keydown"]) document.addEventListener(t, letGo, o);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("scroll", follow, o);
      for (const t of ["wheel", "touchmove", "pointerdown", "keydown"]) document.removeEventListener(t, letGo, o);
    };
  }, []);

  return (
    <>
      <div
        ref={head}
        /* On the wall it stops short of the panel's own close button. */
        className={`sticky top-0 z-10 -mx-5 bg-background px-5 pb-3 @3xl:pt-14 ${embedded ? "pt-13" : "pt-5"}`}
      >
        <Strip date={date} onPick={pick} />
      </div>
      <ol ref={list} className="pb-24">
        {days.map((d, i) => {
          const month = monthOf(d.date);
          return (
            <li key={d.date} data-date={d.date}>
              {i === 0 || monthOf(days[i - 1].date) !== month ? (
                <h2 className="pt-8 pb-2 text-xl font-medium tracking-tight">{month}</h2>
              ) : null}
              <div className="flex gap-4 border-t border-border py-3">
                <p className={`w-14 shrink-0 text-[13px] leading-6 tabular-nums ${d === entryAt(date) ? "text-foreground" : "text-muted-foreground"}`}>
                  {shortDay(d.date)}
                </p>
                <ul className="flex min-w-0 flex-1 flex-col gap-2">
                  {d.items.map((item) => (
                    <li key={item.title}>
                      <div className="flex items-baseline justify-between gap-4 text-[15px] leading-6">
                        {item.href ? (
                          <Link href={item.href} className="min-w-0 underline-offset-4 hover:underline">
                            {item.title}
                          </Link>
                        ) : (
                          <span className="min-w-0">{item.title}</span>
                        )}
                        <span className="shrink-0 text-[13px] text-muted-foreground">{item.day ? `Day ${item.day}` : item.kind}</span>
                      </div>
                      {takeawayFor(item.day).map((t) => (
                        <p key={t.text} className="quote-face mt-1.5 max-w-[34ch] text-xl leading-snug text-pretty">
                          {t.text}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
