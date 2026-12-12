"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/data/site";
import styles from "./header.module.css";

/* Pointed at the rooms that exist: the work is the homepage, and the
   playground is the advent wall. */
const links = [
  { href: "/", label: "Work" },
  { href: "/31", label: "Playground" },
  { href: "/about", label: "About" },
  { href: "/resume.pdf", label: "Resume", external: true },
];

const ext = { target: "_blank", rel: "noopener noreferrer" };

export default function HeroHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={styles.header}>
      <nav className={styles.bar} aria-label="Main">
        <Link href="/" className={styles.link}>
          {site.name}
        </Link>

        <div className={styles.links}>
          {links.map((l) => (
            <a key={l.label} href={l.href} className={styles.link} {...(l.external ? ext : {})}>
              {l.label}
            </a>
          ))}
        </div>

        <button
          type="button"
          className={styles.menuButton}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="hero-mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          <span className={`${styles.line} ${open ? styles.lineTopOpen : ""}`} />
          <span className={`${styles.line} ${open ? styles.lineBottomOpen : ""}`} />
        </button>
      </nav>

      {/* Opens by transitioning grid rows 0fr -> 1fr. */}
      <div id="hero-mobile-menu" className={`${styles.drawer} ${open ? styles.drawerOpen : ""}`}>
        <div className={styles.drawerInner} inert={!open}>
          <div className={styles.drawerLinks}>
            {links.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className={styles.drawerLink}
                onClick={() => setOpen(false)}
                {...(l.external ? ext : {})}
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
