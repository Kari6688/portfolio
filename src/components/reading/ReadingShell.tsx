"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import BackLink from "@/components/shell/BackLink";
import { longDate, SECTION_LABEL, type Entry, type Section } from "@/content";
import styles from "./reading.module.css";

/**
 * Notes and writing: a list that opens into a reader.
 *
 * Wide, the list stays on the left and the piece reads beside it, so
 * moving from one to the next is one click. On a phone the list is the
 * page, and a piece opens over it with a way back.
 */
export default function ReadingShell({
  section,
  list,
  children,
}: {
  section: Section;
  list: Entry[];
  children: ReactNode;
}) {
  const path = usePathname();
  const open = path.split("/")[2] ?? null;

  return (
    <div className={styles.shell} data-open={open ? "" : undefined}>
      <aside className={styles.side}>
        <BackLink className={styles.back} />
        <nav className={styles.sections} aria-label="Sections">
          {(["notes", "writing"] as const).map((s) => (
            <Link key={s} href={`/${s}`} className={`${styles.section} bit`} aria-current={s === section ? "page" : undefined}>
              {SECTION_LABEL[s]}
            </Link>
          ))}
          <Link href="/knowledge" className={`${styles.section} bit`}>
            Kept
          </Link>
        </nav>

        <h2 className={styles.heading}>{SECTION_LABEL[section]}</h2>
        <p className={styles.blurb}>
          {section === "notes" ? "Things I'm learning, kept as I go." : "Longer pieces, finished."}
        </p>

        {list.length ? (
          <ol className={styles.list}>
            {list.map((e) => {
              const here = e.slug === open || (!open && e === list[0]);
              return (
                <li key={e.slug}>
                  <Link
                    href={`/${section}/${e.slug}`}
                    className={styles.item}
                    aria-current={e.slug === open ? "page" : undefined}
                    data-here={here ? "" : undefined}
                  >
                    <span className={styles.itemTitle}>{e.title}</span>
                    <span className={`${styles.itemDate} bit`}>{longDate(e.date)}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className={styles.none}>Nothing here yet. The first piece is being written.</p>
        )}
      </aside>

      <main className={styles.main}>{children}</main>
    </div>
  );
}
