"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import styles from "./header.module.css";

/* The four the template asked for, pointed at the rooms that exist:
   the work is the homepage, and the playground is the advent wall. */
const links = [
  { href: "/", label: "Work" },
  { href: "/31", label: "Playground" },
  { href: "/about", label: "About" },
  { href: "/resume.pdf", label: "Resume", external: true },
];

/**
 * A sticky bar: the name on the left, the pages on the right. Below
 * 720px the pages fold into a two-bar button that drops a list.
 */
export default function HeroHeader() {
  const [open, setOpen] = useState(false);

  /* Escape closes the list, as it would any menu. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const external = { target: "_blank", rel: "noopener noreferrer" };

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo}>
        {site.name}
      </Link>

      <nav className={styles.nav} aria-label="Main">
        {links.map((l) => (
          <a key={l.label} href={l.href} className={styles.link} {...(l.external ? external : {})}>
            {l.label}
          </a>
        ))}
      </nav>

      <button
        type="button"
        className={styles.menuButton}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="hero-mobile-nav"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={`${styles.bar} ${styles.barTop} ${open ? styles.barTopOpen : ""}`} />
        <span className={`${styles.bar} ${styles.barBottom} ${open ? styles.barBottomOpen : ""}`} />
      </button>

      <nav
        id="hero-mobile-nav"
        className={`${styles.mobileNav} ${open ? styles.mobileNavOpen : ""}`}
        aria-label="Mobile"
        aria-hidden={!open}
        inert={!open}
      >
        {links.map((l) => (
          <a
            key={l.label}
            href={l.href}
            className={styles.mobileLink}
            onClick={() => setOpen(false)}
            {...(l.external ? external : {})}
          >
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
