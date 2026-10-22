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
};

const ITEMS: Item[] = [
  { label: "Work", href: "/", key: "product", Icon: IconWork },
  { label: "Brand", href: "/brand", key: "brand", Icon: IconBrand },
  { label: "Playground", href: "/kitchen", key: "kitchen", Icon: IconPlayground },
  { label: "Library", href: "/library", key: "library", Icon: IconLibrary },
  { label: "About", href: "/about", key: "about", Icon: IconAbout },
];

const CONTACT_CTA: Record<string, { cta: string; download?: boolean; copy?: boolean }> = {
  Resume: { cta: "Download", download: true },
  Email: { cta: "Copy email", copy: true },
};

/**
 * The site's nav, docked at the bottom centre.
 *
 * At rest it is five icons and an arrow — every destination is already
 * there, so nothing is hidden behind the expander. Opening it does not
 * reveal more places, it names the ones you can see: each label eases out
 * to the right of its icon on a 0fr→1fr track and the bar grows sideways
 * from its centre. The contact links and the command menu follow at the
 * end of the row.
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
    if (pinnedRef.current) return;
    window.clearTimeout(shutRef.current);
    shutRef.current = window.setTimeout(() => setOpen(false), 200);
  };

  return (
    <div className={styles.dock}>
      <nav
        ref={ref}
        className={`${styles.bar} ${open ? styles.barOpen : ""} bit bit-14`}
        aria-label="Primary"
        onPointerLeave={release}
        onFocus={hold}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) release();
        }}
      >
        {ITEMS.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className={`${styles.item} ${active === item.key ? styles.itemActive : ""}`}
            aria-label={item.label}
            title={open ? undefined : item.label}
          >
            <item.Icon className={styles.itemIcon} />
            {/* Eased from nothing to its own width; aria-hidden because the
                link is already labelled and would otherwise say it twice. */}
            <span className={styles.label} aria-hidden="true">
              <span className={styles.labelInner}>{item.label}</span>
            </span>
          </Link>
        ))}

        {/* The tail: contact and the command menu, only once the bar is open. */}
        <span className={styles.tail}>
          <span className={styles.tailInner}>
            <span className={styles.sep} aria-hidden="true" />

            <span className={styles.contact}>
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
            </span>

            <button
              type="button"
              className={styles.cmd}
              onClick={menu.open}
              aria-haspopup="dialog"
              tabIndex={open ? undefined : -1}
            >
              [CMD + K]
            </button>
          </span>
        </span>

        <span className={styles.sep} aria-hidden="true" />

        <button
          type="button"
          className={`${styles.item} ${styles.expander}`}
          aria-expanded={open}
          aria-label={open ? "Collapse menu" : "Expand menu"}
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
          <IconExpand className={styles.itemIcon} />
        </button>
      </nav>
    </div>
  );
}
