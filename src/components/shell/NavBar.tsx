"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCommandMenu } from "@/components/cmdk/CommandMenu";
import { IconCommand } from "./NavIcons";
import styles from "./navbar.module.css";

export type NavKey = "product" | "brand" | "about" | "kitchen" | "library";

type Item = {
  label: string;
  key: NavKey;
  href?: string;
  /** Named on the bar before it exists, so the shape of the site reads
   *  whole — but not a link to a room with nothing in it yet. */
  soon?: boolean;
  /** Fetches the file rather than routing. */
  download?: boolean;
};

const ITEMS: Item[] = [
  { label: "Work", key: "product", href: "/" },
  { label: "Brand", key: "brand", href: "/brand" },
  { label: "Playground", key: "kitchen", soon: true },
  /* The library lives on About, so it is not a stop of its own. */
  { label: "About", key: "about", href: "/about" },
];

/*
  The row, in order. The resume is a segment like the rest — it just
  fetches a file instead of routing.
*/
type Seg = {
  key: string;
  label: string;
  href?: string;
  soon?: boolean;
  download?: boolean;
};

const SEGS: Seg[] = [
  ...ITEMS.map((item) => ({
    key: item.key as string,
    label: item.label,
    href: item.href,
    soon: item.soon,
  })),
  { key: "resume", label: "Resume", href: "/resume.pdf", download: true },
];

/**
 * The site's nav, docked at the bottom centre.
 *
 * At rest it is a grip — a single capsule, the width of a thumb. It opens
 * sideways into a run of segments, the current page filled in ink, with
 * the resume and the command menu after a divider. The grip stays at the
 * left end as the way back, which a touch screen needs: there is no
 * pointer to leave with.
 *
 * It replaces a rail that lived in the left margin, which folded into a
 * row across the top on a narrow window and ran under the peel corner.
 */
export default function NavBar({ active }: { active?: NavKey }) {
  const menu = useCommandMenu();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const shutRef = useRef(0);
  /*
    Pinned, readable from a handler that may run before React has
    re-rendered: on a touch screen the click and the pointerleave arrive
    in the same task, and the leave handler was closing the bar a moment
    after the tap had opened it.
  */
  const pinnedRef = useRef(false);
  const pin = (next: boolean) => {
    pinnedRef.current = next;
    setPinned(next);
  };
  /* Set by a touch so the compatibility click that may follow does not
     toggle the bar straight back. */
  const touchedRef = useRef(false);
  /* The pointer is on the bar. Focus moving — a click on a link, say —
     fires blur, and the bar was closing underneath a pointer that had
     never left it. */
  const hoverRef = useRef(false);

  /*
    The filled pill is one box that slides between segments rather than a
    background that blinks from one to the next. It sits on the current
    page, and moves the moment a link is pressed — the new page renders
    with it already arrived, so the journey is the only part you see.
  */
  const segRefs = useRef<(HTMLElement | null)[]>([]);
  const rowRef = useRef<HTMLDivElement | null>(null);
  const activeIndex = SEGS.findIndex((seg) => seg.key === active);
  const [lit, setLit] = useState(activeIndex);
  const [puck, setPuck] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  useEffect(() => setLit(activeIndex), [activeIndex]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const measure = () => {
      const el = segRefs.current[lit];
      if (!el || !open) return;
      const a = el.getBoundingClientRect();
      const b = row.getBoundingClientRect();
      /* Mid-open the row has barely any size and every segment measures
         as a sliver at the top of it. Taking that reading and keeping it
         is what left the pill as a bar across the first row. */
      if (a.width < 2 || a.height < 2) return;
      setPuck({ x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height });
    };

    const frame = requestAnimationFrame(measure);
    /*
      The row changes size for the whole length of the opening — sideways
      on a wide window, downwards on a phone, where the segments are a
      column and none of them are where they will end up until it has
      finished. Watching the row means the pill follows it in rather than
      being placed once from a half-open reading.
    */
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [lit, open]);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { pin(false); setOpen(false); }
    };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        pin(false);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [pinned]);

  useEffect(() => () => window.clearTimeout(shutRef.current), []);

  const toggle = () => {
    window.clearTimeout(shutRef.current);
    const next = !pinnedRef.current;
    pin(next);
    setOpen(next);
  };

  const hold = () => {
    window.clearTimeout(shutRef.current);
    setOpen(true);
  };
  const release = () => {
    if (pinnedRef.current || hoverRef.current) return;
    window.clearTimeout(shutRef.current);
    shutRef.current = window.setTimeout(() => setOpen(false), 200);
  };

  return (
    <div className={styles.dock}>
      {/*
        A veil under the bar on a phone, where the page scrolls behind it.
        Decoration, and it never takes a pointer — see the note in the
        stylesheet for why it is two layers rather than one wash.
      */}
      <span className={styles.veil} aria-hidden="true" />

      <nav
        ref={ref}
        className={`${styles.bar} ${open ? styles.barOpen : ""} bit bit-14`}
        aria-label="Primary"
        onPointerEnter={() => {
          hoverRef.current = true;
          hold();
        }}
        onPointerLeave={() => {
          hoverRef.current = false;
          release();
        }}
        onFocus={hold}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) release();
        }}
      >
        {/* The line. It collapses as the bar opens — it is the handle for
            a closed menu, not a fixture on an open one. */}
        <button
          type="button"
          className={styles.grip}
          aria-expanded={open}
          aria-controls="site-nav-items"
          aria-label={open ? "Close menu" : "Open menu"}
          tabIndex={open ? -1 : undefined}
          onPointerUp={(e) => {
            if (e.pointerType === "mouse") return;
            touchedRef.current = true;
            window.setTimeout(() => { touchedRef.current = false; }, 700);
            toggle();
          }}
          onClick={() => {
            if (touchedRef.current) return;
            toggle();
          }}
        >
          <span className={styles.gripBar} />
        </button>

        <div className={styles.wrap} id="site-nav-items">
          <div className={styles.items} ref={rowRef}>
            <span
              className={styles.puck}
              aria-hidden="true"
              style={
                puck
                  ? {
                      transform: `translate(${puck.x}px, ${puck.y}px)`,
                      width: `${puck.w}px`,
                      height: `${puck.h}px`,
                      /* Shut, the last reading is stale: wait to be
                         measured again rather than showing it. */
                      opacity: open ? 1 : 0,
                    }
                  : undefined
              }
            />

            {SEGS.map((seg, i) =>
              seg.soon ? (
                <span
                  key={seg.key}
                  ref={(el) => { segRefs.current[i] = el; }}
                  className={`${styles.seg} ${styles.segSoon}`}
                  aria-disabled="true"
                >
                  {seg.label}
                  <span className={styles.soon}>Soon</span>
                </span>
              ) : seg.download ? (
                <a
                  key={seg.key}
                  ref={(el) => { segRefs.current[i] = el; }}
                  className={`${styles.seg} ${i === lit ? styles.segLit : ""}`}
                  href={seg.href as string}
                  download
                  tabIndex={open ? undefined : -1}
                >
                  {seg.label}
                </a>
              ) : (
                <Link
                  key={seg.key}
                  ref={(el) => { segRefs.current[i] = el; }}
                  href={seg.href as string}
                  className={`${styles.seg} ${i === lit ? styles.segLit : ""}`}
                  aria-current={active === seg.key ? "page" : undefined}
                  tabIndex={open ? undefined : -1}
                  onClick={() => setLit(i)}
                >
                  {seg.label}
                </Link>
              ),
            )}

            <span className={styles.sep} aria-hidden="true" />

            <button
              type="button"
              className={styles.cmd}
              onClick={menu.open}
              aria-haspopup="dialog"
              aria-label="Command menu"
              tabIndex={open ? undefined : -1}
            >
              <IconCommand />
              {/* The stacked menu names it; the row has no room to. */}
              <span className={styles.cmdLabel}>Commands</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}
