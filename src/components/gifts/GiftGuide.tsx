"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { GeistSans } from "geist/font/sans";
import {
  ArrowUpRight,
  ImageIcon,
  LayoutGrid,
  List,
  Plus,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import BackLink from "@/components/shell/BackLink";
import { Badge } from "@/components/playground/ui/badge";
import { Button } from "@/components/playground/ui/button";
import { Input } from "@/components/playground/ui/input";
import { Slider } from "@/components/playground/ui/slider";
import ListSwitch from "./ListSwitch";
import { categories, gifts, type Category, type Gift } from "@/data/gifts";
import "./gifts-ui.css";

type Filter = "All" | Category;

/* the top of the price filter; past it is "and up" */
const CAP = 300;

const money = (n: number) =>
  `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const price = (g: Gift) => (g.price === null ? "" : money(g.price));

/*
 * What the wishlist's total could be instead, in Canadian dollars like
 * its prices. Rough on purpose: a book at about $25, an online design
 * course at about $250, and the money left in an index fund for ten
 * years at about 7% a year.
 */
const CURRENCY = "CAD";
const BOOK = 25;
const COURSE = 250;
const RATE = 0.07;
const YEARS = 10;

/**
 * Favourite things of 2026: things I appreciated this year, worth giving.
 *
 * Set the way a good curated shop is: a quiet top bar with a search, one
 * line of hero, category tabs with a price range beside them,
 * and then nothing but pictures, each with a name and a price under it.
 * Open one and it comes forward with the line on why it is here. In the
 * playground's kit (shadcn/ui and Geist), scoped to this page; see
 * gifts-ui.css.
 */
/**
 * The same page holds more than one list: day 14's favourite things
 * from 2026 (the default) and day 15's wishlist for 2027, each linking
 * to the other from the top bar.
 */
export type Collection = {
  /** which list this is, for the objects / wishlist switch */
  id: "objects" | "wishlist";
  items: Gift[];
  title: string;
  subtitle: string;
  /** e.g. "lamp", for the search box */
  example: string;
  link: { href: string; label: string };
  /**
   * Set to open as a list (small photo, name, price) with a running
   * total and what that money could be instead, with a switch back to
   * the grid. Left out, the page is the grid alone.
   */
  view?: "list" | "grid";
};

export const favourites: Collection = {
  id: "objects",
  items: gifts,
  title: "the small things",
  subtitle: "favorite objects from 2026",
  example: "lamp",
  link: { href: "/wishlist", label: "Wishlist 2027 →" },
};

export default function GiftGuide({
  embedded = false,
  collection = favourites,
  added = [],
  canAdd = false,
  standalone = false,
}: {
  embedded?: boolean;
  collection?: Collection;
  /** things added from the app (src/lib/objects/store.ts), newest first */
  added?: Gift[];
  /** signed in on this device: show Add, and Remove on added things */
  canAdd?: boolean;
  /** on the app's own address (src/lib/objects/app.ts): no Back link */
  standalone?: boolean;
}) {
  const router = useRouter();
  const items = useMemo(
    () => [...added, ...collection.items],
    [added, collection.items],
  );
  /* the price range only earns its place once something has a price */
  const priced = items.some((g) => g.price !== null);
  const [filter, setFilter] = useState<Filter>("All");
  const [range, setRange] = useState<[number, number]>([0, CAP]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [view, setView] = useState(collection.view ?? "grid");
  const tally = collection.view !== undefined;
  const list = view === "list";

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const [lo, hi] = range;
    const list = items.filter((g) => {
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
    return list;
  }, [items, filter, range, query]);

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
        placeholder={`Search, e.g. ${collection.example}`}
        aria-label="Search"
        className="h-9 rounded-full border-transparent bg-muted pl-9 text-[13px] shadow-none focus-visible:border-transparent focus-visible:ring-0"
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
          className={`relative h-16 items-center gap-6 px-5 @3xl:px-8 ${embedded || (standalone && !canAdd) ? "hidden @2xl:flex" : "flex"}`}
        >
          {!embedded && !standalone && (
            <BackLink className="shrink-0 leading-none [@media(display-mode:standalone)]:hidden" />
          )}
          {search(
            "absolute top-1/2 left-1/2 hidden w-[min(24rem,40%)] -translate-x-1/2 -translate-y-1/2 @2xl:block",
          )}
          {canAdd && !embedded && (
            <Link
              href={`/objects/add?list=${collection.id}`}
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[13px] leading-none text-background transition-opacity hover:opacity-85"
            >
              <Plus className="size-3.5" /> Add
            </Link>
          )}
        </nav>

        {/* hero */}
        <header className="px-5 pt-10 pb-10 text-center @3xl:pt-16 @3xl:pb-14">
          <h1 className="text-2xl leading-tight font-medium tracking-tight @3xl:text-3xl">
            {collection.title}
          </h1>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {collection.subtitle}
          </p>
          {search("relative mx-auto mt-6 block max-w-xs @2xl:hidden")}
        </header>

        {/* filters */}
        <div className="sticky top-0 z-10 bg-background/90 backdrop-blur">
          <div className="flex flex-col gap-3 px-5 py-3 @3xl:flex-row @3xl:items-center @3xl:gap-6 @3xl:px-8">
            {/* which list first, on a phone a full-width pill over the
                tabs; from @3xl it moves to the right end of the row */}
            <ListSwitch
              current={collection.id}
              className="w-full [&>*]:flex-1 [&>*]:text-center @3xl:order-last @3xl:ml-auto @3xl:w-auto @3xl:[&>*]:flex-none"
            />
            <div
              role="tablist"
              aria-label="Category"
              className="-mx-5 flex gap-5 overflow-x-auto px-5 [scrollbar-width:none] @3xl:mx-0 @3xl:px-0"
            >
              {(
                [
                  "All",
                  ...categories.filter((c) =>
                    items.some((g) => g.category === c),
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
              {tally && (
                <ViewSwitch
                  view={view}
                  onChange={setView}
                  className="ml-auto @3xl:ml-4"
                />
              )}
            </div>
            {priced && !list && (
              <div className="flex items-center gap-4 @3xl:ml-auto">
                {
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
                }
              </div>
            )}
          </div>
        </div>

        {/* the things */}
        {shown.length && list ? (
          <div
            key={filter}
            className={`animate-in px-5 pt-1 duration-300 fade-in @3xl:px-8 ${embedded ? "pb-24" : "pb-16"}`}
          >
            <Total items={shown} />
            <ul className="border-t">
              {shown.map((g) => (
                <li key={g.id} className="border-b">
                  <button
                    type="button"
                    onClick={() => setOpen(g.id)}
                    className="group flex w-full cursor-pointer items-center gap-4 py-3 text-left"
                  >
                    <Picture
                      gift={g}
                      thumb
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                    />
                    <span className="min-w-0 flex-1">
                      {g.maker && (
                        <span className="block truncate text-xs text-muted-foreground">
                          {g.maker}
                        </span>
                      )}
                      <span className="block truncate text-sm">{g.name}</span>
                    </span>
                    <span
                      className={`shrink-0 text-sm tabular-nums ${g.price === null ? "text-muted-foreground" : ""}`}
                    >
                      {g.price === null ? "Price to come" : price(g)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : shown.length ? (
          <ul
            key={filter}
            className={`grid animate-in grid-cols-2 gap-x-3 gap-y-6 px-5 pt-3 ${embedded ? "pb-24" : "pb-16"} duration-300 fade-in @2xl:grid-cols-3 @3xl:gap-x-4 @3xl:gap-y-10 @3xl:px-8 @5xl:grid-cols-4`}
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
                  <div className="mt-2 flex items-baseline justify-between gap-3 text-[13px]">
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
          <Sheet
            key={current.id}
            onClose={() => setOpen(null)}
            className="relative grid max-h-[92%] w-full max-w-3xl animate-in overflow-y-auto rounded-t-2xl border bg-card shadow-xl duration-500 ease-out fade-in zoom-in-95 slide-in-from-bottom-6 @2xl:mx-6 @2xl:mt-auto @2xl:mb-auto @2xl:grid-cols-[1.1fr_1fr] @2xl:rounded-2xl"
          >
            {/* the grip and the photo are what a thumb pulls down on a
                phone; the text below them still scrolls */}
            <div data-grip className="touch-none @2xl:touch-auto">
              <div
                className="flex justify-center pt-2.5 @2xl:hidden"
                aria-hidden="true"
              >
                <span className="h-1 w-10 rounded-full bg-foreground/15" />
              </div>
              <div className="p-3 pt-2 @2xl:pt-3">
                <Picture
                  gift={current}
                  large
                  className="animate-in duration-700 ease-out fade-in zoom-in-90"
                />
              </div>
            </div>
            {/* on the advent wall the before/after pill sits over the bottom
                of the window, so the sheet leaves it room on a phone */}
            <div
              className={`flex flex-col gap-4 px-5 pt-1 @2xl:py-6 @2xl:pr-6 @2xl:pl-3 ${embedded ? "pb-20" : "pb-4"}`}
            >
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="font-normal">
                  {current.category}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-2 ml-auto hidden size-8 cursor-pointer rounded-full @2xl:inline-flex"
                  onClick={() => setOpen(null)}
                  aria-label="Close"
                  autoFocus
                >
                  <X />
                </Button>
              </div>
              <div className="animate-in fill-mode-both delay-150 duration-500 ease-out fade-in slide-in-from-bottom-2">
                {current.maker && (
                  <p className="text-sm text-muted-foreground">
                    {current.maker}
                  </p>
                )}
                <h2 className="mt-0.5 text-xl leading-snug font-medium tracking-tight">
                  {current.name}
                </h2>
              </div>
              {current.href && (
                <div className="flex animate-in items-center gap-3 fill-mode-both delay-300 duration-500 ease-out fade-in slide-in-from-bottom-2">
                  <a
                    href={current.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
                  >
                    View <ArrowUpRight className="size-4" />
                  </a>
                  {current.price !== null && (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {price(current)}
                    </span>
                  )}
                  {canAdd && current.id.startsWith("a-") && (
                    <button
                      type="button"
                      className="-mt-1 cursor-pointer self-start text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      onClick={async () => {
                        if (
                          !window.confirm(`Take ${current.name} off the list?`)
                        )
                          return;
                        await fetch(
                          `/api/objects/items?id=${encodeURIComponent(current.id)}`,
                          { method: "DELETE" },
                        );
                        setOpen(null);
                        router.refresh();
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
            </div>
          </Sheet>
        </div>
      )}
    </Shell>
  );
}

/**
 * The opened thing. On a phone it is a sheet from the bottom with a grip
 * at the top: pull it down from the grip or the photo and it follows the
 * finger; let go past a third of its height, or with a flick, and it
 * slides away and closes; short of that it settles back. Wider, it is a
 * centred card and does not drag.
 */
export function Sheet({
  onClose,
  className,
  children,
}: {
  onClose: () => void;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const drag = useRef<{
    id: number;
    y: number;
    t: number;
    dy: number;
    v: number;
  } | null>(null);

  const set = (dy: number, ease: string | null) => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = ease ? `transform ${ease}` : "none";
    el.style.transform = dy ? `translateY(${dy}px)` : "";
  };

  const down = (e: ReactPointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el || el.clientWidth >= 672) return; /* @2xl: a card, not a sheet */
    if (!(e.target as HTMLElement).closest("[data-grip]")) return;
    drag.current = {
      id: e.pointerId,
      y: e.clientY,
      t: e.timeStamp,
      dy: 0,
      v: 0,
    };
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const raw = e.clientY - d.y;
    /* down follows the finger; up gives a little and stops */
    const dy = raw > 0 ? raw : raw / 6;
    const dt = Math.max(1, e.timeStamp - d.t);
    d.v = (dy - d.dy) / dt;
    d.dy = dy;
    d.t = e.timeStamp;
    set(dy, null);
  };
  const up = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || d.id !== e.pointerId || !el) return;
    drag.current = null;
    if (d.dy > el.offsetHeight / 3 || (d.dy > 24 && d.v > 0.5)) {
      set(el.offsetHeight + 24, "220ms cubic-bezier(0.32, 0.72, 0, 1)");
      window.setTimeout(onClose, 200);
    } else {
      set(0, "320ms cubic-bezier(0.32, 0.72, 0, 1)");
    }
  };

  return (
    <article
      ref={ref}
      className={className}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {children}
    </article>
  );
}

/** A photo, or until there is one, a plain placeholder. */
export function Picture({
  gift,
  large = false,
  thumb = false,
  className = "",
}: {
  gift: Gift;
  large?: boolean;
  /** the small square at the front of a list row */
  thumb?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-muted ${large ? "aspect-[4/3] rounded-xl @2xl:aspect-[4/5]" : thumb ? "size-16 rounded-md @3xl:size-[72px]" : "aspect-[4/5] rounded-md"}`}
    >
      <div className={`absolute inset-0 ${className}`}>
        {gift.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gift.image}
            alt={gift.name}
            draggable={false}
            loading="lazy"
            className={`size-full ${gift.fit === "cover" ? "object-cover" : gift.fit === "photo" ? `object-contain mix-blend-multiply ${thumb ? "p-[4%]" : "p-[8%]"}` : thumb ? "object-contain p-[10%]" : "object-contain p-[16%]"}`}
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

/** Grid or list, two small icon buttons at the end of the tabs. */
function ViewSwitch({
  view,
  onChange,
  className = "",
}: {
  view: "list" | "grid";
  onChange: (v: "list" | "grid") => void;
  className?: string;
}) {
  const opts = [
    { id: "list", label: "List", Icon: List },
    { id: "grid", label: "Grid", Icon: LayoutGrid },
  ] as const;
  return (
    <div
      role="group"
      aria-label="View"
      className={`flex shrink-0 items-center gap-0.5 ${className}`}
    >
      {opts.map(({ id, label, Icon }) => (
        <button
          key={id}
          type="button"
          aria-label={label}
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className={`grid size-7 cursor-pointer place-items-center rounded-full transition-colors ${view === id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <Icon className="size-4" strokeWidth={1.75} />
        </button>
      ))}
    </div>
  );
}

/**
 * The sum of what is showing, and what that money could be instead:
 * books, design courses, or what it grows to left invested.
 */
function Total({ items }: { items: Gift[] }) {
  const total = items.reduce((n, g) => n + (g.price ?? 0), 0);
  const missing = items.filter((g) => g.price === null).length;
  const grown = total * (1 + RATE) ** YEARS;
  const instead = [
    {
      n: Math.floor(total / BOOK).toLocaleString("en-US"),
      what: "books",
      at: `at ~$${BOOK} each`,
    },
    {
      n: Math.floor(total / COURSE).toLocaleString("en-US"),
      what: "design courses",
      at: `at ~$${COURSE} each`,
    },
    {
      n: money(Math.round(grown)),
      what: `in ${YEARS} years`,
      at: `invested at ~${Math.round(RATE * 100)}%`,
    },
  ];
  return (
    <section aria-label="Total" className="pt-2 pb-6">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <p className="text-sm">Total</p>
          {missing > 0 && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              +{missing} price to come
            </p>
          )}
        </div>
        <p className="text-2xl font-medium tracking-tight tabular-nums">
          {money(total)}
          <span className="ml-1.5 text-xs font-normal tracking-normal text-muted-foreground">
            {CURRENCY}
          </span>
        </p>
      </div>
      {total > 0 && (
        <div className="mt-4 rounded-xl bg-muted/60 p-4 @3xl:p-5">
          <p className="text-xs text-muted-foreground">Or the same money as</p>
          <ul className="mt-3 grid grid-cols-3 gap-3 @xl:gap-4">
            {instead.map((x) => (
              <li key={x.what} className="flex flex-col gap-0.5">
                <span className="text-lg font-medium tracking-tight tabular-nums">
                  {x.n}
                </span>
                <span className="text-sm">{x.what}</span>
                <span className="text-xs text-muted-foreground">{x.at}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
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
    <main className={cls}>{children}</main>
  );
}
