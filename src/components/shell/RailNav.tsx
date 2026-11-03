"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/data/site";
import styles from "./shell.module.css";

const PAGES = [
  { label: "Work", href: "/" },
  { label: "About", href: "/about" },
  { label: "Kitchen", href: "/kitchen" },
];

/* In the order the design sets them, which is the order they are written
   in the site's own data — so this is the list itself, not a copy of it. */
const CONTACT = ["Linkedin", "X", "Resume", "Email"];

/**
 * The menu, standing open in the left margin.
 *
 * Two groups: where you can go, and how to reach her. Set from the design
 * at 587:13341 — the pages, then CONTACT as a section label over its own
 * list, with nothing else in between.
 *
 * It sits under the identity because that is the one place every layout
 * already keeps for itself on the left — a rail on the homepage and the
 * simple pages, the left half of a header on brand, the library and
 * About. Reserving a column of its own would have cost all five of them
 * width they are already using.
 *
 * It knows where it is from the route rather than from a prop, so a page
 * only has to render the identity to get its menu marked correctly.
 *
 * Below the desktop breakpoint this is not drawn at all: there the bar at
 * the foot of the window is the nav, and it is better suited to a thumb.
 */
export default function RailNav() {
  const path = usePathname();

  const current = (href: string) => {
    if (href === "/") return path === "/";
    return path === href || path.startsWith(`${href}/`);
  };

  /* The work lives at the root, so a case study is still "Work". */
  const onWork = (href: string) => href === "/" && path.startsWith("/work");

  const link = (href: string, label: string, here = false) => (
    <Link
      key={label}
      href={href}
      /* The site's own link: ink, with the underline wiping in from the
         left on hover. The page you are on wears it already. */
      className={`${styles.navItem} ${styles.railItem} bit ${
        here ? styles.navItemActive : ""
      }`}
      aria-current={here ? "page" : undefined}
    >
      {label}
    </Link>
  );

  const contact = site.links.filter((l) => CONTACT.includes(l.label));

  return (
    <nav className={styles.rail} aria-label="Primary">
      <div className={styles.railGroup}>
        {PAGES.map((item) =>
          link(item.href, item.label, current(item.href) || onWork(item.href)),
        )}
      </div>

      <div className={styles.railContact}>
        <p className={`${styles.railLabel} bit`}>Contact</p>
        <div className={styles.railGroup}>
          {contact.map((l) =>
            /* Resume is a file and the rest are elsewhere, so none of them
               is a route this menu can be "on". */
            l.href.startsWith("/") ? (
              <Link
                key={l.label}
                href={l.href}
                className={`${styles.navItem} ${styles.railItem} bit`}
                download
              >
                {l.label}
              </Link>
            ) : (
              <a
                key={l.label}
                href={l.href}
                className={`${styles.navItem} ${styles.railItem} bit`}
                target={l.href.startsWith("mailto:") ? undefined : "_blank"}
                rel={l.href.startsWith("mailto:") ? undefined : "noreferrer"}
              >
                {l.label === "Linkedin" ? "LinkedIn" : l.label}
              </a>
            ),
          )}
        </div>
      </div>
    </nav>
  );
}
