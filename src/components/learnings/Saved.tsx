"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/playground/ui/input";
import type { ShelfLink } from "@/data/shelf";
import { groups, host } from "./saved";

/** How many of a group show before it is asked for whole. */
const FEW = 8;

/** The links worth going back to, by what they are for. */
export default function Saved({ embedded }: { embedded: boolean }) {
  const [only, setOnly] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const hit = (l: ShelfLink) => !q || `${l.title} ${l.note ?? ""} ${host(l.url)}`.toLowerCase().includes(q);
  const shown = groups
    .filter((g) => !only || g.id === only)
    .map((g) => ({ ...g, links: g.links.filter(hit) }))
    .filter((g) => g.links.length);

  return (
    <>
      <div className={`sticky top-0 z-10 -mx-5 bg-background px-5 pb-3 @3xl:pt-14 ${embedded ? "pt-13" : "pt-5"}`}>
        <label className="relative block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search, e.g. motion"
            aria-label="Search saved links"
            className="h-11 rounded-full border-transparent bg-muted pl-9 shadow-none focus-visible:border-transparent"
          />
        </label>
        <div className="-mx-5 mt-2 flex gap-5 overflow-x-auto px-5 [scrollbar-width:none]" role="group" aria-label="Kind">
          {[{ id: null, label: "All" }, ...groups].map((g) => (
            <button
              key={g.label}
              type="button"
              aria-pressed={only === g.id}
              onClick={() => setOnly(g.id)}
              className={`shrink-0 cursor-pointer py-2 text-sm transition-colors ${only === g.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="pb-24">
        {shown.map((g) => {
          const all = !!q || only === g.id;
          return (
            <section key={g.id} aria-label={g.label} className="pt-6">
              <h2 className="flex items-baseline justify-between text-xl font-medium tracking-tight">
                {g.label}
                <span className="text-[13px] font-normal tracking-normal text-muted-foreground tabular-nums">{g.links.length}</span>
              </h2>
              <ul className="mt-2 grid gap-x-8 @4xl:grid-cols-2">
                {(all ? g.links : g.links.slice(0, FEW)).map((l) => (
                  <li key={l.url} className="border-t border-border">
                    <a href={l.url} target="_blank" rel="noreferrer" className="group flex items-start gap-3 py-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host(l.url))}&sz=64`}
                        alt=""
                        width={16}
                        height={16}
                        loading="lazy"
                        className="mt-[3px] size-4 shrink-0 rounded-[3px]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] leading-snug underline-offset-4 group-hover:underline">{l.title}</span>
                        <span className="block text-[13px] leading-snug text-muted-foreground">{l.note ?? host(l.url)}</span>
                      </span>
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
              {!all && g.links.length > FEW ? (
                <button
                  type="button"
                  onClick={() => setOnly(g.id)}
                  className="mt-1 h-11 cursor-pointer text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  Show all {g.links.length}
                </button>
              ) : null}
            </section>
          );
        })}
        {shown.length ? null : <p className="pt-10 text-sm text-muted-foreground">Nothing saved matches “{query.trim()}”.</p>}
      </div>
    </>
  );
}
