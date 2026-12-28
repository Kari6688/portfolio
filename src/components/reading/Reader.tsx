"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BookmarkPlus, Check, Copy, Link as LinkIcon } from "lucide-react";
import { readBoard } from "@/components/knowledge/store";
import { echoesSaveLink } from "@/lib/echoes";
import { Button } from "@/components/playground/ui/button";
import { SECTION_LABEL, type Section } from "@/content";
import { viewHref } from "@/components/learnings/views";
import styles from "./reading.module.css";
import Ticks from "./Ticks";

type Bar = { x: number; y: number; below: boolean; text: string };

/** Every visible character of the article, with where it came from, whitespace left out. */
function chars(root: HTMLElement) {
  const out: { node: Text; i: number }[] = [];
  let flat = "";
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    const t = n.data;
    for (let i = 0; i < t.length; i++) {
      if (/\s/.test(t[i])) continue;
      flat += t[i];
      out.push({ node: n, i });
    }
  }
  return { flat, out };
}

const squash = (s: string) => s.replace(/\s+/g, "");

/** A link to this page that scrolls to, and marks, the passage. */
function linkTo(text: string) {
  const words = text.trim().split(/\s+/);
  const enc = (w: string[]) => encodeURIComponent(w.join(" ")).replace(/-/g, "%2D");
  const frag = words.length <= 10 ? enc(words) : `${enc(words.slice(0, 4))},${enc(words.slice(-4))}`;
  return `${location.origin}${location.pathname}#:~:text=${frag}`;
}

/**
 * The reading pane around a note: the way back, a copy-link button, and
 * select-to-keep. Select a passage and a small bar offers Copy or Keep;
 * Keep opens Echoes (its own app now) with the passage filled in, as a
 * quote that links back to this exact line. Lines kept here before the
 * move, in this browser, stay marked.
 */
export default function Reader({ title, section, children }: { title: string; section: Section; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<Bar | null>(null);
  const [said, setSaid] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);

  /* Marks what has already been kept from this page. */
  const mark = useCallback(() => {
    const root = body.current;
    if (!root || typeof CSS === "undefined" || !("highlights" in CSS)) return;
    const here = location.pathname;
    const kept = readBoard().cards.filter((c) => {
      if (c.kind !== "quote" || !c.url) return false;
      try {
        return new URL(c.url).pathname === here;
      } catch {
        return false;
      }
    });
    const { flat, out } = chars(root);
    const ranges: Range[] = [];
    for (const c of kept) {
      if (c.kind !== "quote") continue;
      const needle = squash(c.text);
      const at = needle ? flat.indexOf(needle) : -1;
      if (at < 0) continue;
      const a = out[at];
      const b = out[at + needle.length - 1];
      const r = document.createRange();
      r.setStart(a.node, a.i);
      r.setEnd(b.node, b.i + 1);
      ranges.push(r);
    }
    CSS.highlights.set("kept", new Highlight(...ranges));
  }, []);

  useEffect(() => {
    mark();
    const onStore = () => mark();
    window.addEventListener("storage", onStore);
    return () => {
      window.removeEventListener("storage", onStore);
      if (typeof CSS !== "undefined" && "highlights" in CSS) CSS.highlights.delete("kept");
    };
  }, [mark]);

  /* Follows the selection, and puts the bar over it (under it on a phone, where the system's own menu sits above). */
  useEffect(() => {
    let raf = 0;
    const place = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const sel = window.getSelection();
        const root = body.current;
        if (!sel || sel.isCollapsed || !sel.rangeCount || !root) return setBar(null);
        const range = sel.getRangeAt(0);
        if (!root.contains(range.commonAncestorContainer)) return setBar(null);
        const text = sel.toString().trim();
        if (text.length < 2) return setBar(null);
        const r = range.getBoundingClientRect();
        const below = window.matchMedia("(pointer: coarse)").matches || r.top < 72;
        setBar({ x: r.left + r.width / 2, y: below ? r.bottom + 10 : r.top - 10, below, text });
      });
    };
    document.addEventListener("selectionchange", place);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("selectionchange", place);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, []);

  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => {
      setSaid(null);
      setBar(null);
      window.getSelection()?.removeAllRanges();
    }, 1100);
    return () => window.clearTimeout(t);
  }, [said]);

  useEffect(() => {
    if (!linked) return;
    const t = window.setTimeout(() => setLinked(false), 1600);
    return () => window.clearTimeout(t);
  }, [linked]);

  const copy = () => {
    if (!bar) return;
    void navigator.clipboard?.writeText(bar.text).then(() => setSaid("Copied"));
  };
  const keep = () => {
    if (!bar) return;
    window.open(echoesSaveLink({ text: bar.text, source: title, url: linkTo(bar.text) }), "_blank", "noopener");
    setSaid("Saved to Echoes");
  };

  return (
    <article className="mx-auto max-w-2xl px-5 pt-[env(safe-area-inset-top)] pb-32 lg:mx-0 lg:ml-[clamp(2rem,6vw,6rem)] lg:pt-6">
      {/* a phone keeps where it is in view: the section, then the piece */}
      <div className="sticky top-0 z-20 -mx-5 flex items-center gap-3 bg-background/85 px-5 py-2 backdrop-blur lg:static lg:mx-0 lg:justify-end lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
        <nav aria-label="Breadcrumb" className="min-w-0 flex-1 lg:hidden">
          <ol className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <li className="shrink-0">
              <Link href={section === "notes" ? viewHref("notes") : `/${section}`} className="text-muted-foreground transition-colors hover:text-foreground">
                {SECTION_LABEL[section]}
              </Link>
            </li>
            <li aria-hidden="true" className="shrink-0 text-muted-foreground/50">
              /
            </li>
            <li aria-current="page" className="truncate">
              {title}
            </li>
          </ol>
        </nav>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-mr-3 shrink-0 cursor-pointer rounded-full text-muted-foreground"
          onClick={() => void navigator.clipboard?.writeText(location.href.split("#")[0]).then(() => setLinked(true))}
          aria-label="Copy link"
        >
          {linked ? <Check /> : <LinkIcon />} <span className="hidden sm:inline">{linked ? "Link copied" : "Copy link"}</span>
        </Button>
      </div>

      <div ref={body} className={`${styles.body} pr-5 lg:pr-0`}>
        {children}
      </div>

      <Ticks root={body} />

      {bar && (
        <div
          className={`fixed z-50 flex animate-in items-center rounded-full bg-foreground p-0.5 text-[13px] text-background shadow-lg duration-150 fade-in zoom-in-95 ${bar.below ? "-translate-x-1/2" : "-translate-x-1/2 -translate-y-full"}`}
          style={{ left: bar.x, top: bar.y }}
          // Keeps the selection: a press here would otherwise clear it.
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          role="toolbar"
          aria-label="Selection"
        >
          {said ? (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5">
              <Check className="size-3.5" /> {said}
            </span>
          ) : (
            <>
              <button type="button" className={btn} onClick={copy}>
                <Copy className="size-3.5" /> Copy
              </button>
              <span className="h-3.5 w-px bg-background/20" aria-hidden="true" />
              <button type="button" className={btn} onClick={keep}>
                <BookmarkPlus className="size-3.5" /> Keep
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

const btn =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 leading-none transition-colors hover:bg-background/15";
