"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import Pill from "@/components/ui/Pill";
import Lock from "@/components/ui/Lock";
import CursorFollow from "@/components/ui/CursorFollow";
import useTilt from "./useTilt";
import styles from "./home.module.css";

type Props = {
  href?: string;
  /** Extra class from the caller — .featured / .wide / .small. */
  variant?: string;
  caption?: string;
  metric?: string;
  title: string;
  children?: ReactNode;
  delay?: number;
  /** Case studies get "View case study"; personal work gets "View project". */
  kind?: "case-study" | "personal";
  /** Gated work: the art is frosted and the callout asks for a password. */
  locked?: boolean;
  /** Revealed on hover, over a scrim: what the work was, and what it did. */
  tags?: string[];
  blurb?: string;
  /** The card's ground, as the art's own background colour. */
  ground?: string;
};

export default function Card({
  href,
  variant = "",
  caption,
  metric,
  title,
  children,
  delay = 0,
  kind = "case-study",
  locked = false,
  tags,
  blurb,
  ground,
}: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const interactive = Boolean(href) || locked;

  /* The card leans towards the pointer and its edge lights up under it —
     where there is somewhere for the click to go. */
  useTilt(ref, { enabled: interactive });

  const inner = (
    /* One inner box so the handles and callout move with the card on hover
       instead of the art sliding out from under them. */
    <span className={styles.cardInner}>
      <span
        className={styles.cardBody}
        style={ground ? { background: ground } : undefined}
      >
        <span className={styles.cardMedia}>{children}</span>

        {/*
          The second look. Decorative here — the link already carries the
          title, and everything this says is said again on the page it
          opens, so a screen reader gains nothing from reading it twice.
        */}
        {tags?.length || blurb ? (
          <span className={styles.reveal} aria-hidden="true">
            <span className={styles.revealScrim} />
            {tags?.length ? (
              <span className={styles.tagRow}>
                {tags.map((tag) => (
                  <span className={`${styles.tag} bit`} key={tag}>
                    {tag}
                  </span>
                ))}
              </span>
            ) : null}
            {blurb ? <span className={styles.blurb}>{blurb}</span> : null}
          </span>
        ) : null}

        {locked ? (
          <span className={styles.lockVeil}>
            <span className={styles.lockMark}>
              <Lock />
            </span>
            <span className={`${styles.lockCopy} bit bit-14`}>
              Enter password to view
            </span>
          </span>
        ) : null}

        {caption ? (
          <span className={`${styles.cardCaption} bit`}>
            <span>{caption}</span>
            {metric ? <span className={styles.cardMetric}>{metric}</span> : null}
          </span>
        ) : null}
      </span>

      {/* Corner handles — a hover state, not a resting one. */}
      <span className={`${styles.handle} ${styles.handleTL}`} />
      <span className={`${styles.handle} ${styles.handleTR}`} />
      <span className={`${styles.handle} ${styles.handleBL}`} />
      <span className={`${styles.handle} ${styles.handleBR}`} />
    </span>
  );

  const className = `${styles.card} ${variant} ${styles.enter} ${
    interactive ? styles.cardLink : ""
  } ${locked ? styles.cardLocked : ""}`;
  const style = { ["--d" as string]: `${delay}ms` };

  const callout =
    !locked && interactive ? (
      <CursorFollow containerRef={ref} className={styles.callout}>
        <Pill>{kind === "personal" ? "View project" : "View case study"}</Pill>
      </CursorFollow>
    ) : null;

  if (!href) {
    return (
      <div
        className={className}
        style={style}
        ref={ref as React.Ref<HTMLDivElement>}
      >
        {inner}
        {callout}
        <span className="visually-hidden">
          {title}
          {locked ? " — password protected" : ""}
        </span>
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={className}
      style={style}
      aria-label={title}
      ref={ref as React.Ref<HTMLAnchorElement>}
    >
      {inner}
      {callout}
    </Link>
  );
}
