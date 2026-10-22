"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCommandMenu } from "@/components/cmdk/CommandMenu";
import { site } from "@/data/site";
import ContactLink from "./ContactLink";
import {
  IconAbout,
  IconBrand,
  IconExpand,
  IconLibrary,
  IconPlayground,
  IconWork,
} from "./NavIcons";
import styles from "./navbar.module.css";

export type NavKey = "product" | "brand" | "about" | "kitchen" | "library";

type Item = {
  label: string;
  href: string;
  key: NavKey;
  Icon: (p: { className?: string }) => React.JSX.Element;
  /** In the resting row, not only in the open panel. */
  quick?: boolean;
};

const ITEMS: Item[] = [
  { label: "Work", href: "/", key: "product", Icon: IconWork, quick: true },
  { label: "Brand", href: "/brand", key: "brand", Icon: IconBrand },
  { label: "Playground", href: "/kitchen", key: "kitchen", Icon: IconPlayground, quick: true },
  { label: "Library", href: "/library", key: "library", Icon: IconLibrary },
  { label: "About", href: "/about", key: "about", Icon: IconAbout, quick: true },
];

const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

/**
 * The site's nav, docked at the bottom centre.
 *
 * At rest it is a short row of icons — the three places worth one tap —
 * and an expander. Open, a panel rises above it with every destination
 * named, the contact links and the command menu. The whole thing keeps
 * the chip's ground, border and corner, because it is the same object the
 * [CMD + K] chip used to be.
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
    re-rendered. On a touch screen the click and the pointerleave arrive
    in the same task, and the leave handler was shutting the panel a
    moment after the tap had opened it.
  */
  const pinnedRef = useRef(false);
  const pin = (next: boolean) => {
    pinnedRef.current = next;
    setPinned(next);
  };
  /* Set by a touch so the compatibility click that may follow does not
     toggle the panel straight back. */
  const touchedRef = useRef(false);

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
  /* A short grace on the way out: crossing the gap between the panel and
     the row should not slam it shut behind you. */
  const release = () => {
    if (pinnedRef.current) return;
    window.clearTimeout(shutRef.current);
    shutRef.current = window.setTimeout(() => setOpen(false), 200);
  };

  const quick = ITEMS.filter((item) => item.quick);

  return (
    <div
      className={`${styles.dock} ${open ? styles.dockOpen : ""}`}
      ref={ref}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) release();
      }}
    >
      {/* The panel. Above the row, so the row never moves. */}
      <div className={styles.panel} id="site-nav-panel" aria-hidden={!open}>
        <nav className={`${styles.panelNav} bit bit-14`} aria-label="Primary">
          {ITEMS.map((item, i) => (
            <Link
              key={item.key}
              href={item.href}
              className={`${styles.row} ${active === item.key ? styles.rowActive : ""}`}
              style={{ ["--i" as string]: String(i) }}
              tabIndex={open ? undefined : -1}
            >
              <item.Icon className={styles.rowIcon} />
              <span>{item.label}</span>
            </Link>
          ))}

          <span className={styles.panelRule} aria-hidden="true" />

          <div className={styles.contact}>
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
                  className={styles.contactItem}
                  target={link.href.startsWith("http") ? "_blank" : undefined}
                  rel={link.href.startsWith("http") ? "noreferrer" : undefined}
                  tabIndex={open ? undefined : -1}
                >
                  {link.label}
                </a>
              );
            })}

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
        </nav>
      </div>

      {/* The resting row. */}
      <div className={styles.bar}>
        {quick.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`${styles.icon} ${active === item.key ? styles.iconActive : ""}`}
            aria-label={item.label}
            title={item.label}
          >
            <item.Icon />
          </Link>
        ))}

        <span className={styles.sep} aria-hidden="true" />

        <button
          type="button"
          className={`${styles.icon} ${styles.expander}`}
          aria-expanded={open}
          aria-controls="site-nav-panel"
          aria-label="Menu"
          /* The panel opens from the expander, not from anywhere on the
             row: passing over Work on the way to Playground should not
             throw a menu up over the page. */
          onPointerEnter={hold}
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
          <IconExpand />
        </button>
      </div>
    </div>
  );
}
