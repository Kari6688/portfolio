"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { ArrowUpRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import BackLink from "@/components/shell/BackLink";
import { Badge } from "@/components/playground/ui/badge";
import { Button } from "@/components/playground/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/playground/ui/native-select";
import { ToggleGroup, ToggleGroupItem } from "@/components/playground/ui/toggle-group";
import { categories, gifts, type Category, type Gift } from "@/data/gifts";
import GiftArt from "./GiftArt";
import "./gifts-ui.css";

type Filter = "All" | Category;
type Sort = "default" | "low" | "high";

const price = (g: Gift) => (g.price === null ? "—" : `$${g.price.toLocaleString("en-US")}`);

/**
 * Favourite things of 2026, worth giving.
 *
 * A gathering of objects and places, set plainly: a picture each on a
 * soft ground, the name and the price under it, and a row of filters
 * that is the only furniture. Open one and it comes forward with the
 * line on why it is here. Set in the playground's kit (shadcn/ui and
 * Geist), scoped to this page; see gifts-ui.css.
 */
export default function GiftGuide({ embedded = false }: { embedded?: boolean }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<Sort>("default");
  const [open, setOpen] = useState<string | null>(null);

  const shown = useMemo(() => {
    const list = gifts.filter((g) => filter === "All" || g.category === filter);
    if (sort === "default") return list;
    const dir = sort === "low" ? 1 : -1;
    /* anything without a price goes to the end, whichever way */
    return [...list].sort((a, b) => {
      if (a.price === null || b.price === null) return (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0);
      return (a.price - b.price) * dir;
    });
  }, [filter, sort]);

  const count = (c: Filter) => (c === "All" ? gifts.length : gifts.filter((g) => g.category === c).length);
  const at = open ? shown.findIndex((g) => g.id === open) : -1;
  const current = at >= 0 ? shown[at] : null;

  useEffect(() => {
    if (at < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight") setOpen(shown[(at + 1) % shown.length].id);
      else if (e.key === "ArrowLeft") setOpen(shown[(at - 1 + shown.length) % shown.length].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, shown]);

  const step = (by: number) => setOpen(shown[(at + by + shown.length) % shown.length].id);

  return (
    <Shell embedded={embedded}>
      <div className="@container h-full overflow-y-auto overscroll-contain" inert={!!current || undefined}>
        <header className="mx-auto max-w-6xl px-5 pt-16 pb-8 @3xl:px-10 @3xl:pt-20 @3xl:pb-10">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Day 14 · Gift guide</p>
          <h1 className="mt-3 text-[1.75rem] leading-tight font-medium tracking-tight @3xl:text-4xl">Favourite things of 2026</h1>
          <p className="mt-3 max-w-md text-sm text-muted-foreground @3xl:text-base">
            Objects, a few places, and things to wear and read. The ones I&rsquo;d give, or give again.
          </p>
        </header>

        <div className="sticky top-0 z-10 border-y bg-background/85 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2.5 @3xl:px-10">
            <div className="-ml-5 min-w-0 flex-1 overflow-x-auto pl-5 [scrollbar-width:none] @3xl:ml-0 @3xl:pl-0">
              <ToggleGroup type="single" value={filter} onValueChange={(v) => v && setFilter(v as Filter)} spacing={1} aria-label="Filter by kind">
                {(["All", ...categories] as Filter[]).map((c) => (
                  <ToggleGroupItem
                    key={c}
                    value={c}
                    size="sm"
                    className="cursor-pointer rounded-full px-3 text-[13px] font-normal text-muted-foreground hover:bg-muted hover:text-foreground data-[state=on]:bg-foreground data-[state=on]:text-background"
                  >
                    {c}
                    <span className="text-[11px] tabular-nums opacity-60">{count(c)}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <NativeSelect size="sm" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="cursor-pointer rounded-full text-[13px] shadow-none">
              <NativeSelectOption value="default">Default</NativeSelectOption>
              <NativeSelectOption value="low">Price ↑</NativeSelectOption>
              <NativeSelectOption value="high">Price ↓</NativeSelectOption>
            </NativeSelect>
          </div>
        </div>

        <ul
          key={`${filter}-${sort}`}
          className="mx-auto grid max-w-6xl animate-in grid-cols-2 gap-x-3 gap-y-7 px-5 pt-6 pb-16 duration-300 fade-in @2xl:grid-cols-3 @3xl:gap-x-5 @3xl:gap-y-10 @3xl:px-10 @5xl:grid-cols-4"
        >
          {shown.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => setOpen(g.id)} className="group block w-full cursor-pointer text-left">
                <Picture gift={g} className="transition-transform duration-500 ease-out group-hover:scale-[1.04]" />
                <div className="mt-2.5 flex items-baseline justify-between gap-3 text-[13px] @3xl:text-sm">
                  <span className="truncate font-medium">{g.name}</span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{price(g)}</span>
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{g.maker}</p>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && (
        <div className="@container absolute inset-0 z-20 flex animate-in items-end justify-center duration-200 fade-in" role="dialog" aria-modal="true" aria-label={current.name}>
          <button type="button" tabIndex={-1} aria-label="Close" className="absolute inset-0 cursor-default bg-background/70 backdrop-blur-sm" onClick={() => setOpen(null)} />
          <article
            key={current.id}
            className="relative grid max-h-[92%] w-full max-w-3xl animate-in overflow-y-auto rounded-t-2xl border bg-card shadow-xl duration-300 fade-in slide-in-from-bottom-3 @2xl:mx-6 @2xl:mb-auto @2xl:mt-auto @2xl:grid-cols-[1.1fr_1fr] @2xl:rounded-2xl"
          >
            <div className="p-3 @2xl:p-4">
              <Picture gift={current} large />
            </div>
            <div className="flex flex-col gap-4 px-5 pt-1 pb-4 @2xl:py-6 @2xl:pr-6 @2xl:pl-3">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-normal">
                  {current.category}
                </Badge>
                {current.placeholder && (
                  <Badge variant="outline" className="font-normal text-muted-foreground">
                    Placeholder
                  </Badge>
                )}
                <Button variant="ghost" size="icon" className="-mr-2 ml-auto size-8 cursor-pointer rounded-full" onClick={() => setOpen(null)} aria-label="Close" autoFocus>
                  <X />
                </Button>
              </div>
              <div>
                <h2 className="text-xl leading-snug font-medium tracking-tight">{current.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{current.maker}</p>
              </div>
              <p className="text-[15px] leading-relaxed">{current.note}</p>
              <div className="mt-auto flex min-h-9 items-center justify-between gap-3 border-t pt-4">
                <span className="text-sm tabular-nums">{price(current)}</span>
                {current.href && (
                  <Button asChild size="sm" className="rounded-full">
                    <a href={current.href} target="_blank" rel="noreferrer">
                      Where to find it <ArrowUpRight />
                    </a>
                  </Button>
                )}
              </div>
              <div className="-mt-1 flex items-center justify-between text-xs text-muted-foreground">
                <Button variant="ghost" size="sm" className="-ml-2 cursor-pointer rounded-full font-normal" onClick={() => step(-1)}>
                  <ChevronLeft /> Previous
                </Button>
                <span className="tabular-nums">
                  {at + 1} / {shown.length}
                </span>
                <Button variant="ghost" size="sm" className="-mr-2 cursor-pointer rounded-full font-normal" onClick={() => step(1)}>
                  Next <ChevronRight />
                </Button>
              </div>
            </div>
          </article>
        </div>
      )}
    </Shell>
  );
}

/** The picture: a photo, a stand-in drawing, or for a place with neither, its tone. */
export function Picture({ gift, large = false, className = "" }: { gift: Gift; large?: boolean; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-muted ${large ? "aspect-[4/3] rounded-xl @2xl:aspect-square" : "aspect-square rounded-lg"}`}>
      <div className={`absolute inset-0 ${className}`} style={gift.tone && !gift.image ? { background: gift.tone } : undefined}>
        {gift.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gift.image}
            alt={gift.name}
            draggable={false}
            loading="lazy"
            className={`size-full ${gift.fit === "cover" ? "object-cover" : "object-contain p-[12%]"}`}
          />
        ) : gift.art ? (
          <div className="size-full p-[16%]">
            <GiftArt art={gift.art} alt={gift.name} />
          </div>
        ) : (
          <div className="flex size-full items-end p-3">
            <span className={`text-foreground/45 ${large ? "text-sm" : "text-[11px]"}`}>Photo to come</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Shell({ embedded, children }: { embedded: boolean; children: ReactNode }) {
  const cls = `gx ${GeistSans.variable} relative w-full overflow-hidden ${embedded ? "h-full" : "h-svh"}`;
  return embedded ? (
    <div className={cls}>{children}</div>
  ) : (
    <main className={cls}>
      <div className="absolute top-5 left-5 z-10">
        <BackLink />
      </div>
      {children}
    </main>
  );
}
