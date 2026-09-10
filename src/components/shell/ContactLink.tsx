"use client";

import { useRef, useState, type MouseEvent } from "react";
import CursorFollow from "@/components/ui/CursorFollow";
import Pill from "@/components/ui/Pill";
import styles from "./shell.module.css";

type Props = {
  label: string;
  href: string;
  /** Copy for the badge that rides the pointer. */
  cta: string;
  /**
   * When set, the link copies this instead of navigating. The href stays a
   * real mailto so right-click, middle-click and no-clipboard browsers
   * all still do something sensible.
   */
  copy?: string;
  /** Fetch the file rather than opening it in a tab. */
  download?: boolean;
};

const DONE_MS = 1500;

/**
 * A contact link that names its own action on hover, using the same badge
 * the cards and the page-turn corner use. "Resume" does not say what will
 * happen when you click it; "Download" does.
 */
export default function ContactLink({ label, href, cta, copy, download }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [done, setDone] = useState(false);
  const external = href.startsWith("http");

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!copy) return;
    // Let the browser handle a deliberate new-tab or context click.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (!navigator.clipboard) return; // no clipboard — the mailto runs
    e.preventDefault();
    void navigator.clipboard.writeText(copy).then(
      () => {
        setDone(true);
        window.setTimeout(() => setDone(false), DONE_MS);
      },
      () => {
        window.location.href = href;
      }
    );
  };

  return (
    <span className={styles.contactItem} ref={ref}>
      <a
        href={href}
        className={styles.navItem}
        onClick={onClick}
        download={download || undefined}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        aria-label={copy ? `${cta} address` : undefined}
      >
        {label}
      </a>

      <CursorFollow
        containerRef={ref}
        className={styles.contactFollow}
        /* Beside the link, not above it — the contact list is tight enough
           that a badge overhead lands on whichever link sits above. */
        offset={{ x: 96 }}
      >
        <Pill arrow={!copy}>{done ? "Copied" : cta}</Pill>
      </CursorFollow>
    </span>
  );
}
