"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCommandMenu } from "@/components/cmdk/CommandMenu";
import { site } from "@/data/site";
import ContactLink from "./ContactLink";
import Star from "./Star";
import styles from "./navbar.module.css";

export type NavKey = "product" | "brand" | "about" | "kitchen" | "library";

const PAGES: { label: string; href: string; key: NavKey }[] = [
  { label: "Product", href: "/", key: "product" },
  { label: "Brand", href: "/brand", key: "brand" },
  { label: "About", href: "/about", key: "about" },
  { label: "Kitchen", href: "/kitchen", key: "kitchen" },
  { label: "Library", href: "/library", key: "library" },
];

/*
  Contact links whose label names a thing rather than an action; the badge
  supplies the verb. Carried over from the rail this bar replaces.
*/
const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

/**
 * The site's nav, docked at the bottom centre.
 *
 * It used to be a column in the left margin. At anything under about a
 * laptop that column folded into a row across the top, and the right end
 * of it ran under the peel corner — the nav was literally beneath the page
 * being turned. Down here it is clear of the corner at every width, and it
 * is the same object in the same place on every page.
 *
 * Collapsed it is a mark and a word. It opens sideways: the item row sits
 * in a grid column eased from 0fr to 1fr, which is the one way to animate
 * a width from nothing without measuring it first. Hover opens it, a click
 * pins it open, Escape and a click outside put it away.
 */
export default function NavBar({ active }: { active?: NavKey }) {
  const menu = useCommandMenu();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const shutRef = useRef(0);
  /*
    Pinned, readable from an event handler that may run before React has
    re-rendered. On a touch screen the click and the pointerleave arrive
    in the same task: the leave handler was still reading the pre-click
    `pinned` from its closure and shutting the bar a moment after the tap
    had opened it.
  */
  const pinnedRef = useRef(false);
  const pin = (next: boolean) => {
    pinnedRef.current = next;
    setPinned(next);
  };
  /* Set by a touch so the compatibility click that may follow it does not
     toggle the bar straight back. */
  const touchedRef = useRef(false);

  /* A pinned bar closes on Escape or on a click that lands elsewhere. */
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

  /* A short grace on the way out: crossing the gap between two items with
     the pointer should not slam the bar shut behind you. */
  const hold = () => {
    window.clearTimeout(shutRef.current);
    setOpen(true);
  };
  const toggle = () => {
    window.clearTimeout(shutRef.current);
    const next = !pinnedRef.current;
    pin(next);
    setOpen(next);
  };

  const release = () => {
    if (pinnedRef.current) return;
    window.clearTimeout(shutRef.current);
    shutRef.current = window.setTimeout(() => setOpen(false), 180);
  };

  return (
    <div className={styles.dock}>
      <nav
        ref={ref}
        className={`${styles.bar} ${open ? styles.barOpen : ""} bit bit-14`}
        aria-label="Primary"
        onPointerEnter={hold}
        onPointerLeave={release}
        onFocus={hold}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) release();
        }}
      >
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="site-nav-items"
          /*
            Touch is handled on pointerup rather than waiting for a click:
            a tap's compatibility click is not guaranteed, and the
            pointerleave that precedes it has already scheduled the bar
            shut — which is why a tap used to open it for a fifth of a
            second and then put it away again.
          */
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
          <span className={styles.toggleStar} aria-hidden="true">
            <Star />
          </span>
          <span className={styles.toggleLabel}>Menu</span>
        </button>

        <div className={styles.wrap} id="site-nav-items">
          <div className={styles.items}>
            {PAGES.map((page) => (
              <Link
                key={page.key}
                href={page.href}
                className={`${styles.item} ${
                  active === page.key ? styles.itemActive : ""
                }`}
                tabIndex={open ? undefined : -1}
              >
                {page.label}
              </Link>
            ))}

            <span className={styles.sep} aria-hidden="true" />

            <div className={styles.contact}>
              <span className={styles.item}>Contact</span>
              <div className={styles.contactList}>
                {site.links.map((link) => {
                  const cta = CONTACT_CTA[link.label];
                  return cta ? (
                    <ContactLink
                      key={link.label}
                      label={link.label}
                      href={link.href}
                      cta={cta.cta}
                      download={cta.download}
                      copy={cta.copy ? site.email : undefined}
                    />
                  ) : (
                    <a
                      key={link.label}
                      href={link.href}
                      className={styles.item}
                      target={link.href.startsWith("http") ? "_blank" : undefined}
                      rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                      tabIndex={open ? undefined : -1}
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className={styles.cmd}
              onClick={menu.open}
              aria-haspopup="dialog"
              tabIndex={open ? undefined : -1}
            >
              [CMD + K]
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}
