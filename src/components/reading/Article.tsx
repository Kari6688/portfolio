import type { ComponentType } from "react";
import { longDate, type Entry } from "@/content";
import Reader from "./Reader";
import styles from "./reading.module.css";

/** One note or piece of writing, set for reading. */
export default function Article({ entry, Body }: { entry: Entry; Body: ComponentType }) {
  return (
    <Reader title={entry.title} section={entry.section}>
      <header className="mt-10 lg:mt-14">
        <p className="text-[13px] text-muted-foreground">{longDate(entry.date)}</p>
        <h1 className="mt-2 text-3xl leading-[1.1] font-medium tracking-tight text-balance lg:text-4xl">{entry.title}</h1>
        {entry.dek && <p className="mt-3 text-lg leading-snug text-pretty text-muted-foreground">{entry.dek}</p>}
      </header>
      {entry.summary?.length ? (
        <section aria-label="In short" className="mt-8 rounded-xl border border-border bg-card px-5 py-4">
          <p className="text-[13px] font-medium">In short</p>
          <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-4 text-[15px] leading-snug text-muted-foreground marker:text-muted-foreground/60">
            {entry.summary.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className={`${styles.prose} mt-8`}>
        <Body />
      </div>
    </Reader>
  );
}
