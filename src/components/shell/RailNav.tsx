"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCommandMenu } from "@/components/cmdk/CommandMenu";
import styles from "./shell.module.css";

type Item = {
  label: string;
  href?: string;
  /** Named before it exists, so the shape of the site reads whole — but
   *  not a link to a room with nothing in it yet. */
  soon?: boolean;
  download?: boolean;
};

const ITEMS: Item[] = [
  { label: "Work", href: "/" },
  { label: "Brand", href: "/brand" },
  { label: "Playground", soon: true },
  /* The library lives on About, so it is not a stop of its own. */
  { label: "About", href: "/about" },
  { label: "Resume", href: "/resume.pdf", download: true },
];

/**
 * The menu, standing open in the left margin.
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
  const cmd = useCommandMenu();

  const current = (href?: string) => {
    if (!href) return false;
    if (href === "/") return path === "/";
    return path === href || path.startsWith(`${href}/`);
  };

  /* The work lives at the root, so a case study is still "Work". */
  const onWork = (href?: string) => href === "/" && path.startsWith("/work");

  return (
    <nav className={styles.rail} aria-label="Primary">
      {ITEMS.map((item) =>
        item.soon ? (
          <span key={item.label} className={`${styles.railSoon} bit`}>
            {item.label}
            <span className={styles.railSoonTag}>Coming soon</span>
          </span>
        ) : (
          <Link
            key={item.label}
            href={item.href ?? "/"}
            /* The site's own link: ink, with the underline wiping in
               from the left on hover. The page you are on wears it
               already. */
            className={`${styles.navItem} ${styles.railItem} bit ${
              current(item.href) || onWork(item.href) ? styles.navItemActive : ""
            }`}
            aria-current={current(item.href) ? "page" : undefined}
            download={item.download || undefined}
          >
            {item.label}
          </Link>
        ),
      )}

      <button
        type="button"
        className={`${styles.railCmd} bit`}
        onClick={() => cmd.open()}
      >
        [CMD + K]
      </button>
    </nav>
  );
}
