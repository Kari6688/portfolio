"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Search,
  X,
} from "lucide-react";
import BackLink from "@/components/shell/BackLink";
import { Badge } from "@/components/playground/ui/badge";
import { Button } from "@/components/playground/ui/button";
import { Input } from "@/components/playground/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/playground/ui/native-select";
import { Slider } from "@/components/playground/ui/slider";
import { categories, gifts, type Category, type Gift } from "@/data/gifts";
import "./gifts-ui.css";

type Filter = "All" | Category;
type Sort = "default" | "latest" | "low" | "high";

/* the top of the price filter; past it is "and up" */
const CAP = 300;

const price = (g: Gift) =>
  g.price === null ? "" : `$${g.price.toLocaleString("en-US")}`;
/* the price range only earns its place once something has a price */
const priced = gifts.some((g) => g.price !== null);

/**
 * Favourite things of 2026: things I appreciated this year, worth giving.
 *
 * Set the way a good curated shop is: a quiet top bar with a search, one
 * line of hero, category tabs with sort and a price range beside them,
 * and then nothing but pictures, each with a name and a price under it.
 * Open one and it comes forward with the line on why it is here. In the
 * playground's kit (shadcn/ui and Geist), scoped to this page; see
 * gifts-ui.css.
 */
export default function GiftGuide({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const [sort, setSort] = useState<Sort>("default");
  const [range, setRange] = useState<[number, number]>([0, CAP]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const [lo, hi] = range;
    const list = gifts.filter((g) => {
      if (filter !== "All" && g.category !== filter) return false;
      if (
        q &&
        !`${g.name} ${g.maker ?? ""} ${g.category} ${g.note ?? ""}`
          .toLowerCase()
          .includes(q)
      )
        return false;
      /* a place has no price and is never filtered out by one */
      if (g.price !== null && (g.price < lo || (hi < CAP && g.price > hi)))
        return false;
      return true;
    });
    if (sort === "default") return list;
    if (sort === "latest") return [...list].reverse();
    const dir = sort === "low" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (a.price === null || b.price === null)
        return (a.price === null ? 1 : 0) - (b.price === null ? 1 : 0);
      return (a.price - b.price) * dir;
    });
  }, [filter, sort, range, query]);

  const at = open ? shown.findIndex((g) => g.id === open) : -1;
  const current = at >= 0 ? shown[at] : null;

  useEffect(() => {
    if (at < 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      else if (e.key === "ArrowRight")
        setOpen(shown[(at + 1) % shown.length].id);
      else if (e.key === "ArrowLeft")
        setOpen(shown[(at - 1 + shown.length) % shown.length].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [at, shown]);

  const step = (by: number) =>
    setOpen(shown[(at + by + shown.length) % shown.length].id);
  const reset = () => {
    setFilter("All");
    setRange([0, CAP]);
    setQuery("");
  };

  const search = (cls: string) => (
    <label className={cls}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search, e.g. lamp"
        aria-label="Search"
        className="h-9 rounded-full border-transparent bg-muted pl-9 text-[13px] shadow-none"
      />
    </label>
  );

  return (
    <Shell embedded={embedded}>
      <div
        className="@container h-full overflow-y-auto overscroll-contain"
        inert={!!current || undefined}
      >
        {/* top bar */}
        <nav
          className={`relative flex items-center gap-4 py-4 pr-5 @3xl:pr-8 ${embedded ? "pl-5 @3xl:pl-8" : "pl-24 @3xl:pl-28"}`}
        >
          <span className="shrink-0 text-sm font-medium tracking-tight">
            Kari&rsquo;s Selection
          </span>
          {search(
            "absolute top-1/2 left-1/2 hidden w-[min(24rem,40%)] -translate-x-1/2 -translate-y-1/2 @2xl:block",
          )}
          <a
            href="/wishlist"
            className={`ml-auto shrink-0 text-[13px] text-muted-foreground transition-colors hover:text-foreground ${embedded ? "mr-10" : ""}`}
          >
            Wishlist 2027 →
          </a>
        </nav>

        {/* hero */}
        <header className="px-5 pt-10 pb-10 text-center @3xl:pt-16 @3xl:pb-14">
          <h1 className="text-[2rem] leading-[1.05] font-medium tracking-tight @3xl:text-5xl">
            Things I appreciated
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm text-muted-foreground">
            Favourite objects and places of 2026. The ones I&rsquo;d give, or
            give again.
          </p>
          {search("relative mx-auto mt-6 block max-w-xs @2xl:hidden")}
        </header>

        {/* filters */}
        <div className="sticky top-0 z-10 bg-background/90 backdrop-blur">
          <div className="flex flex-col gap-3 px-5 py-3 @3xl:flex-row @3xl:items-center @3xl:gap-6 @3xl:px-8">
            <div
              role="tablist"
              aria-label="Category"
              className="-mx-5 flex gap-5 overflow-x-auto px-5 [scrollbar-width:none] @3xl:mx-0 @3xl:px-0"
            >
              {(
                [
                  "All",
                  ...categories.filter((c) =>
                    gifts.some((g) => g.category === c),
                  ),
                ] as Filter[]
              ).map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={filter === c}
                  onClick={() => setFilter(c)}
                  className={`shrink-0 cursor-pointer py-1 text-sm transition-colors ${filter === c ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-4 @3xl:ml-auto">
              {priced && (
                <div className="flex min-w-0 flex-1 items-center gap-3 @3xl:w-64 @3xl:flex-none">
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    ${range[0]}
                  </span>
                  <Slider
                    value={range}
                    onValueChange={(v) => setRange([v[0], v[1]])}
                    min={0}
                    max={CAP}
                    step={10}
                    minStepsBetweenThumbs={1}
                    aria-label="Price range"
                    className="[&_[data-slot=slider-thumb]]:size-3.5"
                  />
                  <span className="w-11 shrink-0 text-xs text-muted-foreground tabular-nums">
                    ${range[1]}
                    {range[1] >= CAP ? "+" : ""}
                  </span>
                </div>
              )}
              <NativeSelect
                size="sm"
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                aria-label="Sort"
                className="cursor-pointer rounded-full border-transparent bg-muted text-[13px] shadow-none"
              >
                <NativeSelectOption value="default">Default</NativeSelectOption>
                <NativeSelectOption value="latest">
                  Latest added
                </NativeSelectOption>
                <NativeSelectOption value="low">Price ↑</NativeSelectOption>
                <NativeSelectOption value="high">Price ↓</NativeSelectOption>
              </NativeSelect>
            </div>
          </div>
        </div>

        {/* the things */}
        {shown.length ? (
          <ul
            key={`${filter}-${sort}`}
            className="grid animate-in grid-cols-2 gap-x-2 gap-y-6 px-2 pt-3 pb-16 duration-300 fade-in @2xl:grid-cols-3 @3xl:gap-x-3 @3xl:gap-y-10 @3xl:px-3 @5xl:grid-cols-4"
          >
            {shown.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  onClick={() => setOpen(g.id)}
                  className="group block w-full cursor-pointer text-left"
                >
                  <Picture
                    gift={g}
                    className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="mt-2 flex items-baseline justify-between gap-3 px-1 text-[13px]">
                    <span className="truncate">{g.name}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {price(g)}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-24 text-center text-sm text-muted-foreground">
            Nothing here with those filters.
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer rounded-full"
              onClick={reset}
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>

      {current && (
        <div
          className="@container absolute inset-0 z-20 flex animate-in items-end justify-center duration-200 fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={current.name}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close"
            className="absolute inset-0 cursor-default bg-background/70 backdrop-blur-sm"
            onClick={() => setOpen(null)}
          />
          <article
            key={current.id}
            className="relative grid max-h-[92%] w-full max-w-3xl animate-in overflow-y-auto rounded-t-2xl border bg-card shadow-xl duration-300 fade-in slide-in-from-bottom-3 @2xl:mx-6 @2xl:mt-auto @2xl:mb-auto @2xl:grid-cols-[1.1fr_1fr] @2xl:rounded-2xl"
          >
            <div className="p-3">
              <Picture gift={current} large />
            </div>
            <div className="flex flex-col gap-4 px-5 pt-1 pb-4 @2xl:py-6 @2xl:pr-6 @2xl:pl-3">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-normal">
                  {current.category}
                </Badge>
                {current.placeholder && (
                  <Badge
                    variant="outline"
                    className="font-normal text-muted-foreground"
                  >
                    Placeholder
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-2 ml-auto size-8 cursor-pointer rounded-full"
                  onClick={() => setOpen(null)}
                  aria-label="Close"
                  autoFocus
                >
                  <X />
                </Button>
              </div>
              <div>
                <h2 className="text-xl leading-snug font-medium tracking-tight">
                  {current.name}
                </h2>
                {current.maker && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {current.maker}
                  </p>
                )}
              </div>
              {current.note ? (
                <p className="text-[15px] leading-relaxed">{current.note}</p>
              ) : (
                <p className="text-[15px] leading-relaxed text-muted-foreground">
                  A line on why it made the list, to come.
                </p>
              )}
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
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 cursor-pointer rounded-full font-normal"
                  onClick={() => step(-1)}
                >
                  <ChevronLeft /> Previous
                </Button>
                <span className="tabular-nums">
                  {at + 1} / {shown.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-mr-2 cursor-pointer rounded-full font-normal"
                  onClick={() => step(1)}
                >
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

/** A photo, or until there is one, a plain placeholder. */
export function Picture({
  gift,
  large = false,
  className = "",
}: {
  gift: Gift;
  large?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-muted ${large ? "aspect-[4/3] rounded-xl @2xl:aspect-[4/5]" : "aspect-[4/5] rounded-md"}`}
    >
      <div className={`absolute inset-0 ${className}`}>
        {gift.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gift.image}
            alt={gift.name}
            draggable={false}
            loading="lazy"
            className={`size-full ${gift.fit === "cover" ? "object-cover" : "object-contain p-[16%]"}`}
          />
        ) : (
          <div
            className="grid size-full place-items-center"
            role="img"
            aria-label={`${gift.name}, photo to come`}
          >
            <ImageIcon
              className="size-6 text-foreground/15"
              strokeWidth={1.25}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function Shell({
  embedded,
  children,
}: {
  embedded: boolean;
  children: ReactNode;
}) {
  const cls = `gx ${GeistSans.variable} relative w-full overflow-hidden ${embedded ? "h-full" : "h-svh"}`;
  return embedded ? (
    <div className={cls}>{children}</div>
  ) : (
    <main className={cls}>
      <div className="absolute top-[1.15rem] left-5 z-10">
        <BackLink />
      </div>
      {children}
    </main>
  );
}
