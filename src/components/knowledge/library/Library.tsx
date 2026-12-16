"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { ArrowUpRight, Map as MapIcon, Plus, Search, Share, Trash2, X } from "lucide-react";
import { Switch } from "@/components/playground/ui/switch";
import SectionHead from "@/components/reading/SectionHead";
import { Sheet } from "@/components/gifts/GiftGuide";
import { Badge } from "@/components/playground/ui/badge";
import { Button } from "@/components/playground/ui/button";
import { Input } from "@/components/playground/ui/input";
import { Textarea } from "@/components/playground/ui/textarea";
import VoiceMap from "../voice/VoiceMap";
import { SectionTabs } from "@/components/reading/SectionHead";
import { kindOf, linkTitle } from "../kinds";
import { usePhotoUrl } from "../photo/usePhotoUrl";
import ClipPlayer from "../voice/ClipPlayer";
import { asUrl, cardFromText, freeSpot, readLink, siteOf, useMapStore } from "../store";
import { allTags, cleanTag, isMine, ownTags, readTags, tagsOf } from "../tags";
import MindMap from "./MindMap";
import type { Card, CardKind, LinkCard, PhotoCard } from "../types";
import "./library-ui.css";

/**
 * Day 20, grown into an app: everything saved to the knowledge map, as
 * a library you can search, with the map one tap away.
 *
 * Set in the wishlist's kit (days 14 and 15): a quiet top bar, one line
 * of hero, tabs for what kind of thing, and then nothing but the things.
 * Open one and it comes forward in a sheet. The library and the map
 * read and write the same board (see ../store.ts), so a quote saved
 * here is a card on the map, and a card moved there is still here.
 *
 * A link to `/knowledge?text=…` opens the composer already filled in,
 * which is how the iPhone share sheet gets a quote in: a Shortcut takes
 * whatever was shared and opens that link (see `SaveFromPhone`). `url`,
 * `title` and `source` can ride along.
 */

type View = "library" | "map" | "mind";
type Whose = "all" | "mine" | "others";
type Filter = "All" | CardKind;

const TABS: { id: Filter; label: string }[] = [
  { id: "All", label: "All" },
  { id: "quote", label: "Quotes" },
  { id: "link", label: "Links" },
  { id: "photo", label: "Photos" },
  { id: "voice", label: "Voice" },
];

type Draft = { text: string; source: string; title: string; url: string; tags?: string; /** Shared on its own: save it straight away. */ auto?: boolean };
const EMPTY: Draft = { text: "", source: "", title: "", url: "" };

const day = (t: number) =>
  new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const seconds = (s: number) => {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.round(s % 60)).padStart(2, "0")}`;
};

/** Everything a search should find in a card. */
const words = (c: Card) =>
  `${kindOf(c).text(c)} ${"source" in c ? (c.source ?? "") : ""} ${"site" in c ? c.site : ""} ${tagsOf(c).join(" ")}`.toLowerCase();

export default function Library() {
  const [view, setView] = useState<View>("library");

  /* The view is in the address, so the back button and a reload keep it. */
  useEffect(() => {
    const read = () => {
      const v = new URLSearchParams(location.search).get("view");
      setView(v === "map" || v === "mind" ? v : "library");
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const go = useCallback((v: View) => {
    const u = new URL(location.href);
    if (v === "library") u.searchParams.delete("view");
    else u.searchParams.set("view", v);
    history.pushState(null, "", u);
    setView(v);
  }, []);

  if (view === "map")
    return (
      <div className="kx kx-light relative h-svh w-full overflow-hidden">
        <VoiceMap connect noBack />
        <div
          className={`absolute top-[max(env(safe-area-inset-top),0.75rem)] left-3 z-30 flex items-center gap-2 lg:top-5 lg:left-5 ${GeistSans.variable}`}
        >
          <SectionTabs current="kept" className="hidden shadow-sm sm:flex" />
          <ViewSwitch view="map" go={go} className="shadow-sm" />
        </div>
      </div>
    );
  return <Shelf go={go} mind={view === "mind"} />;
}

function ViewSwitch({ view, go, className = "" }: { view: View; go: (v: View) => void; className?: string }) {
  const base = "flex-1 cursor-pointer rounded-full px-3.5 py-1.5 leading-none transition-colors";
  return (
    <nav aria-label="View" className={`inline-flex shrink-0 items-center rounded-full bg-muted p-0.5 text-[13px] ${GeistSans.variable} ${className}`}>
      {(["library", "mind", "map"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-current={view === v ? "page" : undefined}
          onClick={() => view !== v && go(v)}
          className={`${base} ${view === v ? "bg-background text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"}`}
        >
          {v === "library" ? "Library" : v === "mind" ? "Mind map" : "Canvas"}
        </button>
      ))}
    </nav>
  );
}

function Shelf({ go, mind }: { go: (v: View) => void; mind: boolean }) {
  const { state, ready, addCard, patchCard, removeCard } = useMapStore();
  const [filter, setFilter] = useState<Filter>("All");
  const [tag, setTag] = useState<string | null>(null);
  const [whose, setWhose] = useState<Whose>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [help, setHelp] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  /* Something shared to the app: open the composer with it, once. */
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const text = p.get("text") ?? "";
    const url = p.get("url") ?? "";
    if (!text.trim() && !url.trim()) return;
    // A shared page often arrives as its address alone, or as words with the address on the end.
    const tail = text.match(/\s(https?:\/\/\S+)\s*$/);
    let words = tail ? text.slice(0, tail.index).trim() : text.trim() || url.trim();
    let source = p.get("source") ?? "";
    // "Words. — Someone": who said it goes in its own field, where it can be fixed.
    const by = !source && words.match(/^([\s\S]+?)\s+[—–-]{1,2}\s*([^—–\n]{2,80})$/);
    if (by) [words, source] = [by[1].trim(), by[2].trim()];
    // A link shared on its own (an X post, an article) has nothing to fix
    // first, so it is saved straight away; words open in the composer.
    const auto = !!asUrl(words) && !source;
    setDraft({ text: words, url: url.trim() || (tail ? tail[1] : ""), title: p.get("title") ?? "", source, auto });
    ["text", "url", "title", "source"].forEach((k) => p.delete(k));
    const rest = p.toString();
    history.replaceState(null, "", `${location.pathname}${rest ? `?${rest}` : ""}`);
  }, []);

  /* newest first, which is the order a library is read in; the cards
     the map starts with are dated to their own advent days, so they go
     after anything you saved yourself */
  const cards = useMemo(
    () =>
      [...state.cards].sort(
        (a, b) => Number(a.id.startsWith("seed-")) - Number(b.id.startsWith("seed-")) || b.createdAt - a.createdAt,
      ),
    [state.cards],
  );
  const present = useMemo(() => new Set(cards.map((c) => c.kind)), [cards]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter(
      (c) =>
        (filter === "All" || c.kind === filter) &&
        (!tag || tagsOf(c).includes(tag)) &&
        (whose === "all" || isMine(c) === (whose === "mine")) &&
        (!q || words(c).includes(q)),
    );
  }, [cards, filter, query, tag, whose]);
  const tags = useMemo(() => allTags(cards), [cards]);
  const mineCount = useMemo(() => cards.filter(isMine).length, [cards]);

  const current = open ? (cards.find((c) => c.id === open) ?? null) : null;

  useEffect(() => {
    if (!current && !draft && !help) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(null);
      setDraft(null);
      setHelp(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, draft, help]);

  const save = (d: Draft) => {
    const made0 = cardFromText(d.text, { title: d.title, source: d.source, url: d.url });
    if (!made0) return;
    const typed = (d.tags ?? "").split(",").map(cleanTag).filter(Boolean);
    const card = typed.length ? { ...made0, tags: [...new Set(typed)] } : made0;
    const made = addCard(card, freeSpot(state.cards, new Map(), { x: 0, y: 0 }, card.kind === "link" ? 120 : 160));
    if (made.kind === "link") void readLink(made.url).then((meta) => patchCard(made.id, meta));
    setDraft(null);
    setFilter("All");
    setTag(null);
    setWhose("all");
    setQuery("");
    setSaved(made.id);
  };

  /* a shared link, saved as soon as the board is loaded */
  useEffect(() => {
    if (ready && draft?.auto) save({ ...draft, auto: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, draft]);

  useEffect(() => {
    if (!saved) return;
    const t = window.setTimeout(() => setSaved(null), 2400);
    return () => window.clearTimeout(t);
  }, [saved]);

  const remove = (c: Card) => {
    kindOf(c).onRemove?.(c);
    removeCard(c.id);
    setOpen(null);
  };

  const search = (cls: string) => (
    <label className={cls}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search what you saved"
        aria-label="Search"
        type="search"
        className="h-9 rounded-full border-transparent bg-muted pl-9 text-base shadow-none focus-visible:border-transparent focus-visible:ring-0 lg:text-[13px]"
      />
    </label>
  );

  const layer = !!current || !!draft || help;

  const count = (k: Filter) => (k === "All" ? cards.length : cards.filter((c) => c.kind === k).length);

  return (
    <main className={`kx ${GeistSans.variable} relative h-svh w-full overflow-hidden`}>
      <div
        className="h-full overflow-y-auto overscroll-contain lg:grid lg:grid-cols-[minmax(300px,380px)_1fr] lg:overflow-hidden"
        inert={layer || undefined}
      >
        {/* the sidebar, the same as on Notes and Writing */}
        <aside className="px-5 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-4 lg:h-svh lg:overflow-y-auto lg:border-r lg:border-border lg:px-8 lg:pb-12">
          <SectionHead current="kept" title="kept" blurb="quotes, links, photos and thoughts, in one place" />
          {search("relative mt-6 block")}
          <ViewSwitch view={mind ? "mind" : "library"} go={go} className="mt-3 w-full [&>button]:text-center" />

          <div
            role="tablist"
            aria-label="Kind"
            className="-mx-5 mt-4 flex gap-5 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:mt-6 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0"
          >
            {TABS.filter((t) => t.id === "All" || present.has(t.id as CardKind)).map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter === t.id}
                onClick={() => setFilter(t.id)}
                className={`shrink-0 cursor-pointer py-1 text-sm transition-colors lg:-mx-3 lg:flex lg:items-baseline lg:justify-between lg:rounded-lg lg:px-3 lg:py-2.5 lg:text-[15px] lg:hover:bg-muted ${filter === t.id ? "text-foreground lg:bg-muted" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
                <span className="hidden text-[13px] text-muted-foreground tabular-nums lg:inline">{count(t.id)}</span>
              </button>
            ))}
          </div>

          {/* whose idea, then what it is about */}
          <div
            aria-label="Tags"
            className="-mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:mt-6 lg:flex-wrap lg:overflow-visible lg:px-0"
          >
            {(
              [
                ["mine", "Mine", mineCount],
                ["others", "Others’", cards.length - mineCount],
              ] as const
            ).map(([id, label, n]) => (
              <Chip key={id} on={whose === id} onClick={() => setWhose(whose === id ? "all" : id)} n={n}>
                {label}
              </Chip>
            ))}
            <span aria-hidden="true" className="mx-1 w-px shrink-0 self-stretch bg-border" />
            {tags.map((t) => (
              <Chip key={t.tag} on={tag === t.tag} onClick={() => setTag(tag === t.tag ? null : t.tag)} n={t.count}>
                #{t.tag}
              </Chip>
            ))}
          </div>

          <div className="mt-6 hidden flex-col gap-2 lg:flex">
            <Button className="cursor-pointer rounded-full" onClick={() => setDraft(EMPTY)}>
              <Plus /> Save
            </Button>
            <Button variant="ghost" className="cursor-pointer rounded-full text-muted-foreground" onClick={() => setHelp(true)}>
              <Share /> Save from your iPhone
            </Button>
          </div>
        </aside>

        <section className={`@container ${mind ? "relative h-[78svh] border-t border-border lg:h-svh lg:border-t-0" : "lg:h-svh lg:overflow-y-auto lg:overscroll-contain"}`}>
        {/* the things */}
        {!ready ? null : mind ? (
          <MindMap cards={shown} connections={state.connections} focus={tag} open={(id) => setOpen(id)} pickTag={(t) => setTag(tag === t ? null : t)} />
        ) : shown.length ? (
          <ul
            key={filter}
            className="animate-in columns-1 gap-3 px-5 pt-3 pb-32 duration-300 fade-in @md:columns-2 lg:px-8 lg:pt-8 lg:pb-16 @3xl:columns-3 @3xl:gap-4 @6xl:columns-4"
          >
            {shown.map((c) => (
              <li key={c.id} className="mb-3 break-inside-avoid @3xl:mb-4">
                <button
                  type="button"
                  onClick={() => setOpen(c.id)}
                  className={`group block w-full cursor-pointer overflow-hidden rounded-xl border border-border bg-card text-left transition-[box-shadow,transform] duration-300 ease-out hover:shadow-md active:scale-[0.99] ${saved === c.id ? "animate-in ring-2 ring-ring/40 duration-500 zoom-in-95 fade-in" : ""}`}
                >
                  <Tile card={c} />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-4 pb-3 text-[12px] text-muted-foreground">
                    {tagsOf(c).map((t) => (
                      <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-foreground/70">
                        {t}
                      </span>
                    ))}
                    <span className="ml-auto flex items-center gap-1.5">
                      {isMine(c) && <span className="size-1.5 rounded-full bg-foreground" title="Mine" aria-label="Mine" />}
                      {kindOf(c).label} · {day(c.createdAt)}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-3 px-5 py-20 text-center text-sm text-muted-foreground">
            {cards.length ? "Nothing here with that search or tag." : "Nothing saved yet."}
            {cards.length ? (
              <Button
                variant="outline"
                size="sm"
                className="cursor-pointer rounded-full"
                onClick={() => (setFilter("All"), setQuery(""), setTag(null), setWhose("all"))}
              >
                Clear search
              </Button>
            ) : (
              <Button variant="outline" size="sm" className="cursor-pointer rounded-full" onClick={() => setHelp(true)}>
                <Share /> Save from your iPhone
              </Button>
            )}
          </div>
        )}
        </section>
      </div>

      {/* on a phone the save button stays under the thumb */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-10 justify-center gap-2 pb-[max(env(safe-area-inset-bottom),1.25rem)] lg:hidden ${mind ? "hidden" : "flex"}`}
        inert={layer || undefined}
      >
        <Button
          variant="secondary"
          className="pointer-events-auto size-11 cursor-pointer rounded-full border border-border shadow-lg"
          onClick={() => setHelp(true)}
          aria-label="Save from your iPhone"
        >
          <Share />
        </Button>
        <Button className="pointer-events-auto h-11 cursor-pointer rounded-full px-6 text-[15px] shadow-lg" onClick={() => setDraft(EMPTY)}>
          <Plus /> Save
        </Button>
      </div>

      {saved && (
        <div role="status" className="pointer-events-none absolute inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),1.25rem)+4rem)] z-40 flex animate-in justify-center duration-300 fade-in slide-in-from-bottom-2 lg:bottom-8">
          <span className="rounded-full bg-foreground px-4 py-2 text-[13px] text-background shadow-lg">Saved to your library and the map</span>
        </div>
      )}

      {current && (
        <Layer label={kindOf(current).label} close={() => setOpen(null)}>
          <Opened
            card={current}
            close={() => setOpen(null)}
            remove={() => remove(current)}
            onMap={() => go("map")}
            patch={(p) => patchCard(current.id, p)}
          />
        </Layer>
      )}
      {draft && !draft.auto && (
        <Layer label="Save something" close={() => setDraft(null)}>
          <Composer draft={draft} close={() => setDraft(null)} save={save} />
        </Layer>
      )}
      {help && (
        <Layer label="Save from your iPhone" close={() => setHelp(false)}>
          <SaveFromPhone close={() => setHelp(false)} />
        </Layer>
      )}
    </main>
  );
}

/** A filter you can turn on and off: whose it is, or a tag. */
function Chip({ on, onClick, n, children }: { on: boolean; onClick: () => void; n: number; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex shrink-0 cursor-pointer items-baseline gap-1.5 rounded-full border px-3 py-1 text-[13px] transition-colors ${on ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground"}`}
    >
      {children}
      <span className={`text-[11px] tabular-nums ${on ? "text-background/70" : "text-muted-foreground/70"}`}>{n}</span>
    </button>
  );
}

/** A dimmed backdrop and a sheet: from the bottom on a phone, a card in the middle wider. */
function Layer({ label, close, children }: { label: string; close: () => void; children: ReactNode }) {
  return (
    <div className="@container absolute inset-0 z-20 flex animate-in items-end justify-center duration-200 fade-in" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" tabIndex={-1} aria-label="Close" className="absolute inset-0 cursor-default bg-background/70 backdrop-blur-sm" onClick={close} />
      <Sheet
        onClose={close}
        className="relative flex max-h-[92%] w-full max-w-xl animate-in flex-col overflow-y-auto rounded-t-2xl border border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-xl duration-500 ease-out fade-in slide-in-from-bottom-6 @2xl:mx-6 @2xl:my-auto @2xl:rounded-2xl @2xl:pb-0 @2xl:zoom-in-95"
      >
        <div data-grip className="flex touch-none justify-center pt-2.5 pb-1 @2xl:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-foreground/15" />
        </div>
        {children}
      </Sheet>
    </div>
  );
}

function Head({ title, close, badge }: { title: string; close: () => void; badge?: ReactNode }) {
  return (
    <div data-grip className="flex items-center gap-2 px-5 pt-2 @2xl:pt-5">
      {badge ?? <h2 className="text-base font-medium">{title}</h2>}
      <Button variant="ghost" size="icon" className="-mr-2 ml-auto size-8 cursor-pointer rounded-full" onClick={close} aria-label="Close">
        <X />
      </Button>
    </div>
  );
}

/* ---------- the cards ---------- */

function Tile({ card }: { card: Card }) {
  switch (card.kind) {
    case "quote":
      return (
        <div className="px-4 pt-4 pb-3">
          {card.title && <p className="mb-2 text-[13px] font-medium">{card.title}</p>}
          <blockquote className="quote-face line-clamp-[10] text-[21px] leading-[1.22]">{card.text}</blockquote>
          {card.source && <p className="mt-3 text-[13px] text-muted-foreground">— {card.source}</p>}
        </div>
      );
    case "link":
      return (
        <div className={card.image ? "pb-3" : "pt-1 pb-3"}>
          <Thumb card={card} />
          <div className="px-4 pt-3">
          <p className="text-[12px] text-muted-foreground">{card.site}</p>
          <p className="mt-1 text-[15px] leading-snug font-medium">{linkTitle(card)}</p>
          {card.description && <p className="mt-1.5 line-clamp-3 text-[13px] text-muted-foreground">{card.description}</p>}
          </div>
        </div>
      );
    case "photo":
      return (
        <div className="pb-3">
          <Photo card={card} />
          {(card.title || card.caption) && (
            <div className="px-4 pt-3">
              {card.title && <p className="text-[13px] font-medium">{card.title}</p>}
              {card.caption && <p className="line-clamp-3 text-[13px] text-muted-foreground">{card.caption}</p>}
            </div>
          )}
        </div>
      );
    case "voice":
      return (
        <div className="px-4 pt-4 pb-3">
          {card.title && <p className="mb-1 text-[13px] font-medium">{card.title}</p>}
          <p className="quote-face line-clamp-4 text-[19px] leading-[1.25]">{card.transcript.trim() || "A thought, with no words written yet"}</p>
          <div className="mt-3 flex items-center gap-2 text-muted-foreground" aria-hidden="true">
            <span className="flex h-5 flex-1 items-center gap-[2px]">
              {card.levels.slice(0, 40).map((l, i) => (
                <span key={i} className="w-[2px] rounded-full bg-current opacity-50" style={{ height: `${Math.max(12, l * 100)}%` }} />
              ))}
            </span>
            <span className="text-[12px] tabular-nums">{seconds(card.duration)}</span>
          </div>
        </div>
      );
  }
}

/**
 * A link's thumbnail: the page's own preview picture (an X post's photo,
 * an article's image) when it has one, and nothing when it hasn't.
 */
function Thumb({ card }: { card: LinkCard }) {
  const [broken, setBroken] = useState(false);
  if (card.image && !broken)
    return (
      <div className="aspect-[1.91/1] w-full overflow-hidden border-b border-border bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.image}
          alt=""
          loading="lazy"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="size-full object-cover"
        />
      </div>
    );
  return null;
}

function Photo({ card, large = false }: { card: PhotoCard; large?: boolean }) {
  const stored = usePhotoUrl(card.photoId);
  const src = card.src ?? stored;
  return (
    <div className={`w-full overflow-hidden bg-muted ${large ? "max-h-[60svh] rounded-xl" : "max-h-72"}`} style={{ aspectRatio: `${card.w} / ${card.h}` }}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={card.caption ?? card.title ?? "A saved photo"} loading="lazy" draggable={false} className="size-full object-cover" />
      )}
    </div>
  );
}

function Opened({
  card,
  close,
  remove,
  onMap,
  patch,
}: {
  card: Card;
  close: () => void;
  remove: () => void;
  onMap: () => void;
  patch: (p: Partial<Card>) => void;
}) {
  const from = card.kind === "quote" ? card.url : card.kind === "link" ? card.url : undefined;
  return (
    <>
      <Head
        title={kindOf(card).label}
        close={close}
        badge={
          <Badge variant="secondary" className="font-normal">
            {kindOf(card).label} · {day(card.createdAt)}
          </Badge>
        }
      />
      <div className="flex animate-in flex-col gap-4 px-5 pt-4 pb-5 fill-mode-both delay-100 duration-500 ease-out fade-in slide-in-from-bottom-2 @2xl:px-6 @2xl:pb-6">
        {card.title && <h2 className="text-lg leading-snug font-medium tracking-tight">{card.title}</h2>}
        {card.kind === "quote" && (
          <>
            <blockquote className="quote-face text-[26px] leading-[1.2] @2xl:text-[30px]">{card.text}</blockquote>
            {card.source && <p className="text-sm text-muted-foreground">— {card.source}</p>}
          </>
        )}
        {card.kind === "link" && (
          <>
            <p className="text-sm text-muted-foreground">{card.site}</p>
            <h2 className="-mt-3 text-xl leading-snug font-medium tracking-tight">{linkTitle(card)}</h2>
            {card.description && <p className="text-[15px] text-muted-foreground">{card.description}</p>}
          </>
        )}
        {card.kind === "photo" && (
          <>
            <Photo card={card} large />
            {card.caption && <p className="text-[15px]">{card.caption}</p>}
          </>
        )}
        {card.kind === "voice" && (
          <>
            <p className="quote-face text-[22px] leading-[1.3] whitespace-pre-wrap">{card.transcript.trim() || "A thought, with no words written yet"}</p>
            <ClipPlayer id={card.id} levels={card.levels} duration={card.duration} audio={card.audio} />
          </>
        )}

        <TagEditor card={card} patch={patch} />

        <div className="mt-2 flex flex-wrap items-center gap-2">
          {from && (
            <Button asChild size="sm" className="rounded-full">
              <a href={from} target="_blank" rel="noreferrer">
                {card.kind === "link" ? "Open link" : `From ${siteOf(from)}`} <ArrowUpRight />
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" className="cursor-pointer rounded-full" onClick={onMap}>
            <MapIcon /> See it on the canvas
          </Button>
          <Button variant="ghost" size="sm" className="ml-auto cursor-pointer rounded-full text-muted-foreground hover:text-destructive" onClick={remove}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>
    </>
  );
}

/** The card's tags, to take off or add to, and whether it is your own. */
function TagEditor({ card, patch }: { card: Card; patch: (p: Partial<Card>) => void }) {
  const [typed, setTyped] = useState("");
  const tags = tagsOf(card);
  const set = (next: string[]) => patch({ tags: [...new Set(next)] });
  const add = () => {
    const t = typed.split(",").map(cleanTag).filter(Boolean);
    if (t.length) set([...tags, ...t]);
    setTyped("");
  };
  const suggested = ownTags(card) ? readTags(card, 3).filter((t) => !tags.includes(t)) : [];
  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((t) => (
          <span key={t} className="flex items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-[13px]">
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              onClick={() => set(tags.filter((x) => x !== t))}
              className="flex size-5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
        {suggested.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => set([...tags, t])}
            className="cursor-pointer rounded-full border border-dashed border-border px-2.5 py-0.5 text-[13px] text-muted-foreground hover:text-foreground"
          >
            + {t}
          </button>
        ))}
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          placeholder={tags.length ? "Add a tag" : "Add tags"}
          aria-label="Add a tag"
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-base outline-none placeholder:text-muted-foreground md:text-[13px]"
        />
      </div>
      {!ownTags(card) && tags.length > 0 && (
        <p className="-mt-1 text-[12px] text-muted-foreground">Tagged from its words. Change them and they’re yours.</p>
      )}
      <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px]">
        <span>
          My own thought
          <span className="block text-[12px] text-muted-foreground">Off for someone else’s idea</span>
        </span>
        <Switch checked={isMine(card)} onCheckedChange={(on) => patch({ mine: on })} />
      </label>
    </div>
  );
}

/* ---------- saving ---------- */

function Composer({ draft, close, save }: { draft: Draft; close: () => void; save: (d: Draft) => void }) {
  const [d, setD] = useState(draft);
  const box = useRef<HTMLTextAreaElement>(null);
  const isLink = !!asUrl(d.text);
  const ok = d.text.trim().length > 0;

  useEffect(() => {
    const t = box.current;
    if (!t) return;
    t.focus({ preventScroll: true });
    t.setSelectionRange(t.value.length, t.value.length);
  }, []);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) save(d);
      }}
    >
      <Head title={draft.text ? "Save this" : "Save something"} close={close} />
      <div className="flex flex-col gap-3 px-5 pt-3 pb-5 @2xl:px-6 @2xl:pb-6">
        <Textarea
          ref={box}
          value={d.text}
          onChange={(e) => setD({ ...d, text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && ok) save(d);
          }}
          placeholder="Paste a quote or a link"
          aria-label="Quote or link"
          rows={4}
          className={`max-h-[40svh] min-h-28 resize-none rounded-xl border-transparent bg-muted/60 px-4 py-3 text-base shadow-none focus-visible:border-border focus-visible:ring-0 ${isLink ? "" : "quote-face text-[20px] leading-[1.25] md:text-[20px]"}`}
        />
        {!isLink && (
          <Input
            value={d.source}
            onChange={(e) => setD({ ...d, source: e.target.value })}
            placeholder="Who said it, or where it’s from"
            aria-label="Source"
            className="h-10 rounded-xl text-base shadow-none md:text-sm"
          />
        )}
        <Input
          value={d.title}
          onChange={(e) => setD({ ...d, title: e.target.value })}
          placeholder="Title, if you like"
          aria-label="Title"
          className="h-10 rounded-xl text-base shadow-none md:text-sm"
        />
        <Input
          value={d.tags ?? ""}
          onChange={(e) => setD({ ...d, tags: e.target.value })}
          placeholder="Tags, with commas (or leave it and they’re picked for you)"
          aria-label="Tags"
          className="h-10 rounded-xl text-base shadow-none md:text-sm"
        />
        <div className="mt-1 flex items-center gap-3">
          <span className="truncate text-[13px] text-muted-foreground">
            {isLink ? "Saves as a link" : d.url ? `Quote from ${siteOf(d.url)}` : d.text ? "Saves as a quote" : ""}
          </span>
          <Button type="submit" disabled={!ok} className="ml-auto h-10 cursor-pointer rounded-full px-6">
            Save
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * The iPhone way in. Safari does not let a web page join the share
 * sheet, but a Shortcut can: it takes what was shared and opens the
 * library with it, ready to save.
 */
function SaveFromPhone({ close }: { close: () => void }) {
  const [origin, setOrigin] = useState("https://karidesign.studio");
  useEffect(() => setOrigin(location.origin), []);
  const link = `${origin}/knowledge?text=`;
  const [copied, setCopied] = useState(false);

  const steps: ReactNode[] = [
    <>Open the <b className="font-medium">Shortcuts</b> app and make a new shortcut. Call it <b className="font-medium">Save to Kept</b>.</>,
    <>Tap the <b className="font-medium">ⓘ</b> and turn on <b className="font-medium">Show in Share Sheet</b>. Let it receive Text and URLs.</>,
    <>Add <b className="font-medium">URL Encode</b>, and set it to encode the Shortcut Input.</>,
    <>
      Add <b className="font-medium">Open URLs</b> with this link, then the URL Encoded Text on the end:
      <span className="mt-2 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1.5 font-mono text-[12px]">{link}</code>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="cursor-pointer rounded-full"
          onClick={() => {
            void navigator.clipboard?.writeText(link).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy"}
        </Button>
      </span>
    </>,
    <>
      Now tap <b className="font-medium">Share</b> on anything, then <b className="font-medium">Save to Kept</b>. A post in the X app, a page in Safari or a link is saved
      straight away, with its picture. Selected words (in Safari, Books, Kindle or Notes) open here first, so you can add who said them.
    </>,
  ];

  return (
    <>
      <Head title="Save from your iPhone" close={close} />
      <div className="px-5 pt-2 pb-6 @2xl:px-6">
        <p className="text-sm text-muted-foreground">Set up once, about a minute. After that, anything you can share becomes a card here.</p>
        <ol className="mt-5 flex flex-col gap-4">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-[15px] leading-snug">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-[12px] tabular-nums">{i + 1}</span>
              <div className="min-w-0 flex-1 pt-0.5">{s}</div>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-[13px] text-muted-foreground">
          For now, what you save stays in the browser it was saved in. Syncing between your phone and laptop is coming next.
        </p>
      </div>
    </>
  );
}
