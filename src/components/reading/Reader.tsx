"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { appendToBoard, readBoard } from "@/components/knowledge/store";
import { SECTION_LABEL, type Section } from "@/content";
import styles from "./reading.module.css";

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
 * Keep saves it to Kept as a quote that links back to this exact line,
 * and every line kept from this page stays marked on it.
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
    appendToBoard({ kind: "quote", text: bar.text, source: title, url: linkTo(bar.text) });
    mark();
    setSaid("Kept");
  };

  return (
    <article className={styles.reader}>
      <div className={styles.tools}>
        <Link href={`/${section}`} className={`${styles.tool} ${styles.toList} bit`}>
          ← {SECTION_LABEL[section]}
        </Link>
        <button
          type="button"
          className={`${styles.tool} bit`}
          onClick={() => void navigator.clipboard?.writeText(location.href.split("#")[0]).then(() => setLinked(true))}
        >
          {linked ? "Link copied" : "Copy link"}
        </button>
      </div>

      <div ref={body} className={styles.body}>
        {children}
      </div>

      {bar && (
        <div
          className={styles.bar}
          data-below={bar.below ? "" : undefined}
          style={{ left: bar.x, top: bar.y }}
          // Keeps the selection: a press here would otherwise clear it.
          onPointerDown={(e) => e.preventDefault()}
          onMouseDown={(e) => e.preventDefault()}
          role="toolbar"
          aria-label="Selection"
        >
          {said ? (
            <span className={`${styles.barSaid} bit`}>{said}</span>
          ) : (
            <>
              <button type="button" className={`${styles.barBtn} bit`} onClick={copy}>
                Copy
              </button>
              <span className={styles.barRule} aria-hidden="true" />
              <button type="button" className={`${styles.barBtn} bit`} onClick={keep}>
                <span className={styles.dot} aria-hidden="true" /> Keep
              </button>
            </>
          )}
        </div>
      )}
    </article>
  );
}
