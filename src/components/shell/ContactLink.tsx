"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Pill from "@/components/ui/Pill";
import styles from "./shell.module.css";

type Props = {
  label: ReactNode;
  href: string;
  /** Copy for the badge that names the action. Without it, no badge. */
  cta?: string;
  /**
   * When set, the link copies this instead of navigating. The href stays a
   * real mailto so right-click, middle-click and no-clipboard browsers
   * all still do something sensible.
   */
  copy?: string;
  /** Fetch the file rather than opening it in a tab. */
  download?: boolean;
  /** A page of this site, opened in a tab of its own. */
  newTab?: boolean;
  /** Extra classes for the link itself, so a menu can style its own rows. */
  className?: string;
};

const DONE_MS = 1500;

/**
 * A contact link that names its own action on hover, using the same badge
 * the cards and the page-turn corner use. "Resume" does not say what will
 * happen when you click it; "Download" does.
 *
 * The badge is parked just past the label rather than riding the pointer.
 * Those surfaces are large enough for a badge to roam across; a nav link
 * is the width of its own word, so following would only jitter it — and a
 * pointer-anchored badge cannot hold an even gap when both the word and
 * the label it carries change length.
 */
export default function ContactLink({
  label,
  href,
  cta,
  copy,
  download,
  newTab,
  className,
}: Props) {
  const [done, setDone] = useState(false);
  const external = newTab || href.startsWith("http");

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
    <span className={styles.contactItem} data-done={done ? "" : undefined}>
      <a
        href={href}
        className={`${styles.navItem}${className ? ` ${className}` : ""}`}
        onClick={onClick}
        download={download || undefined}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        aria-label={copy ? `${cta} address` : undefined}
      >
        {label}
      </a>

      {cta ? (
        <span className={styles.contactCta} aria-hidden="true">
          <Pill arrow={!copy && !download}>{done ? "Copied" : cta}</Pill>
        </span>
      ) : null}
    </span>
  );
}
