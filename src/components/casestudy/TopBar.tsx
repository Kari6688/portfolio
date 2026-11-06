"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Star from "@/components/shell/Star";
import CmdChip from "@/components/shell/CmdChip";
import { site } from "@/data/site";
import styles from "./casestudy.module.css";

/* What the side menu lists, which is where this bar stands in for it. */
const LINKS = [
  { label: "Work", href: "/" },
  { label: "About", href: "/about" },
];

/**
 * The main menu, laid out inline across the top. It gets out of the way as
 * you read down and comes back the moment you scroll up.
 */
export default function TopBar() {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const delta = y - lastY.current;

      // Ignore jitter, and never hide while still near the top of the page.
      if (Math.abs(delta) > 6) {
        setHidden(delta > 0 && y > 120);
        lastY.current = y;
      }
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header className={`${styles.topBar} ${hidden ? styles.topBarHidden : ""}`}>
      <div className={styles.topBarInner}>
        {/*
          The mark alone, without the name beside it.

          A case study is her work on someone else's product, and her name
          was standing over the top of it in the display face — twice the
          size of anything else in the bar, on every page of a document
          that is not about her. The mark holds the left end and goes
          home, which is all this corner was for; the name is read on the
          pages that are about her.
        */}
        <Link href="/" className={styles.topWordmark} aria-label={site.name}>
          <Star size={7} />
        </Link>

        <nav className={`${styles.topNav} bit bit-14`} aria-label="Primary">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={styles.topNavItem}>
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Wrapped so the phone size can take it out: see the note in
            the stylesheet. */}
        <div className={styles.topCmd}>
          <CmdChip />
        </div>
      </div>
    </header>
  );
}
