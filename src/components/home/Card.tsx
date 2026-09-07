import Link from "next/link";
import type { ReactNode } from "react";
import Pill from "@/components/ui/Pill";
import Lock from "@/components/ui/Lock";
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
  /** Gated work: the art is veiled and the callout asks for a password. */
  locked?: boolean;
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
}: Props) {
  const interactive = Boolean(href) || locked;

  const inner = (
    /* One inner box so the ring, handles and callout move with the card
       on hover instead of the art sliding out from under them. */
    <span className={styles.cardInner}>
      <span className={styles.cardBody}>
        <span className={styles.cardMedia}>{children}</span>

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

      {/* Selection ring and handles — a hover state, not a resting one. */}
      <span className={styles.selectRing} />
      <span className={`${styles.handle} ${styles.handleTL}`} />
      <span className={`${styles.handle} ${styles.handleTR}`} />
      <span className={`${styles.handle} ${styles.handleBL}`} />
      <span className={`${styles.handle} ${styles.handleBR}`} />

      {!locked && interactive ? (
        <span className={styles.callout}>
          <Pill>{kind === "personal" ? "View project" : "View case study"}</Pill>
        </span>
      ) : null}
    </span>
  );

  const className = `${styles.card} ${variant} ${styles.enter} ${
    interactive ? styles.cardLink : ""
  } ${locked ? styles.cardLocked : ""}`;
  const style = { ["--d" as string]: `${delay}ms` };

  if (!href) {
    return (
      <div className={className} style={style}>
        {inner}
        <span className="visually-hidden">
          {title}
          {locked ? " — password protected" : ""}
        </span>
      </div>
    );
  }

  return (
    <Link href={href} className={className} style={style} aria-label={title}>
      {inner}
    </Link>
  );
}
