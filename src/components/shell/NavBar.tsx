"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCommandMenu } from "@/components/cmdk/CommandMenu";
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

/*
  The same three places the side menu lists, in the same order. The
  kitchen is off this bar as it is off that one — the page is still
  there and the command menu still goes to it, but a room with nothing
  in it yet was the one segment here that led nowhere.
*/
const ITEMS: Item[] = [
  { label: "Work", key: "product", href: "/" },
  { label: "Brand", key: "brand", href: "/brand" },
  /* The library lives on About, so it is not a stop of its own. */
  { label: "About", key: "about", href: "/about" },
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

  /*
    The panel's own height, measured, so the collapse is honest: a cap of
    26rem against 20rem of menu spent the first fifth of the close doing
    nothing at all, which read as a pause and then a drop.
  */
  const itemsRef = useRef<HTMLDivElement | null>(null);
  const [panelH, setPanelH] = useState(0);

  useEffect(() => {
    const el = itemsRef.current;
    if (!el) return;
    /* The border box, not scrollHeight: that one stops at the padding
       edge, so the cap came up two pixels short and the panel's bottom
       hairline was clipped off by the wrap. Rounded up, since a
       fractional height would shave it again. */
    const read = () => setPanelH(Math.ceil(el.getBoundingClientRect().height));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* The line takes the panel back: it gives once as the panel lands in
     it, the way a drawer does when you push it home. */
  const [landing, setLanding] = useState(false);
  const landRef = useRef(0);
  const openRef = useRef(false);

  const shut = () => {
    if (openRef.current) {
      setLanding(true);
      window.clearTimeout(landRef.current);
      landRef.current = window.setTimeout(() => setLanding(false), 460);
    }
    openRef.current = false;
    setOpen(false);
  };
  const raise = () => {
    openRef.current = true;
    setOpen(true);
  };
  /* Set by a touch so the compatibility click that may follow does not
     toggle the bar straight back. */
  const touchedRef = useRef(false);

  useEffect(() => {
    if (!pinned) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { pin(false); shut(); }
    };
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        pin(false);
        shut();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [pinned]);

  useEffect(
    () => () => {
      window.clearTimeout(shutRef.current);
      window.clearTimeout(landRef.current);
    },
    [],
  );

  const toggle = () => {
    window.clearTimeout(shutRef.current);
    const next = !pinnedRef.current;
    pin(next);
    if (next) raise();
    else shut();
  };

  /*
    On a phone the menu is not a menu you open: it is a row of pills at
    the foot of the page, always on screen. A grip that has to be found
    and tapped before the site will say where else it goes is a puzzle
    at the size where it matters most, and the row fits across 390px.
  */
  const [pills, setPills] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px)");
    const sync = () => setPills(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const hold = () => {
    window.clearTimeout(shutRef.current);
    raise();
  };
  const release = () => {
    if (pinnedRef.current) return;
    window.clearTimeout(shutRef.current);
    shutRef.current = window.setTimeout(shut, 200);
  };

  return (
    <div
      className={`${styles.dock} ${open ? styles.dockOpen : ""}`}
      /* The stacked menu's measured height. It sits on the dock rather
         than on the panel because the veil, a sibling of the bar, reads
         it too. The row ignores it. */
      style={panelH ? ({ ["--panel-h" as string]: `${panelH}px` } as object) : undefined}
    >
      {/*
        A veil under the bar on a phone, where the page scrolls behind it.
        It grows to the height of the stacked menu while that is open, so
        the page goes soft behind and around the panel rather than running
        sharp up to its edge. Decoration, and it never takes a pointer —
        see the note in the stylesheet for why it is two layers rather
        than one wash.
      */}
      <span className={styles.veil} aria-hidden="true" />

      <nav
        ref={ref}
        className={`${styles.bar} ${open ? styles.barOpen : ""} ${
          landing ? styles.barLanding : ""
        } ${pills ? styles.barPills : ""} bit bit-14`}
        aria-label="Primary"
        onPointerEnter={hold}
        onPointerLeave={release}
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
          tabIndex={open || pills ? -1 : undefined}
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
          <div className={styles.items} ref={itemsRef}>
            {ITEMS.map((item) =>
              item.soon ? (
                <span
                  key={item.key}
                  className={`${styles.seg} ${styles.segSoon}`}
                  aria-disabled="true"
                >
                  {item.label}
                  <span className={styles.soon}>Coming soon</span>
                </span>
              ) : (
                <Link
                  key={item.key}
                  href={item.href as string}
                  className={`${styles.seg} ${
                    active === item.key ? styles.segActive : ""
                  }`}
                  tabIndex={open || pills ? undefined : -1}
                >
                  {item.label}
                </Link>
              ),
            )}

            <a
              className={styles.seg}
              href="/resume.pdf"
              download
              tabIndex={open || pills ? undefined : -1}
            >
              Resume
            </a>

            <span className={styles.sep} aria-hidden="true" />

            {/*
              The same switch the side menu carries, in this bar's own
              language rather than the menu's — a row with the chip the
              bar already uses to say a thing is named but not ready yet.

              It takes the far side of the divider because it is not a
              place to go: the pages and the file are things you open,
              and this is how you would like to read them.
            */}
            <span
              className={`${styles.seg} ${styles.segSoon} ${styles.segSwitch}`}
              role="switch"
              aria-checked="false"
              aria-disabled="true"
              aria-label="Annotation, coming soon"
            >
              Annotation
              <span className={styles.segEnd}>
                <span className={styles.segTrack} aria-hidden="true">
                  <span className={styles.segKnob} />
                </span>
                <span className={styles.soon}>Coming soon</span>
              </span>
            </span>

            <button
              type="button"
              className={styles.cmd}
              onClick={menu.open}
              aria-haspopup="dialog"
              tabIndex={open || pills ? undefined : -1}
            >
              [CMD + K]
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}
