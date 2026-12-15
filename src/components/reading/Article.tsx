import type { ComponentType } from "react";
import { longDate, type Entry } from "@/content";
import Reader from "./Reader";
import styles from "./reading.module.css";

/** One note or piece of writing, set for reading. */
export default function Article({ entry, Body }: { entry: Entry; Body: ComponentType }) {
  return (
    <Reader title={entry.title} section={entry.section}>
      <header className={styles.head}>
        <p className={`${styles.date} bit`}>{longDate(entry.date)}</p>
        <h1 className={styles.title}>{entry.title}</h1>
        {entry.dek && <p className={styles.dek}>{entry.dek}</p>}
      </header>
      {entry.summary?.length ? (
        <section className={styles.short} aria-label="In short">
          <p className={`${styles.shortLabel} bit`}>In short</p>
          <ul>
            {entry.summary.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className={styles.prose}>
        <Body />
      </div>
    </Reader>
  );
}
