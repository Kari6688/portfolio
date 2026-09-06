import Link from "next/link";
import type { ReactNode } from "react";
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
  /** Show the blue Figma-style corner handles. */
  handles?: boolean;
};

export default function Card({
  href,
  variant = "",
  caption,
  metric,
  title,
  children,
  delay = 0,
  handles = false,
}: Props) {
  const inner = (
    <>
      {handles ? (
        <>
          <span className={styles.handle} />
          <span className={styles.handle} />
          <span className={styles.handle} />
          <span className={styles.handle} />
        </>
      ) : null}

      <span className={styles.cardBody}>
        <span className={styles.cardMedia}>{children}</span>
        <span className={styles.selectRing} />

        {caption ? (
          <span className={`${styles.cardCaption} bit`}>
            <span>{caption}</span>
            {metric ? <span className={styles.cardMetric}>{metric}</span> : null}
          </span>
        ) : null}

        {href ? (
          <span className={`${styles.cardOpen} bit`} aria-hidden="true">
            Open ↗
          </span>
        ) : null}
      </span>
    </>
  );

  const className = `${styles.card} ${variant} ${styles.enter} ${
    href ? styles.cardLink : ""
  }`;

  if (!href) {
    return (
      <div className={className} style={{ ["--d" as string]: `${delay}ms` }}>
        {inner}
        <span className="visually-hidden">{title}</span>
      </div>
    );
  }

  return (
    <Link
      href={href}
      className={className}
      style={{ ["--d" as string]: `${delay}ms` }}
      aria-label={title}
    >
      {inner}
    </Link>
  );
}
