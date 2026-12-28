import Link from "next/link";
import BackLink from "@/components/shell/BackLink";
import Blocks from "@/components/casestudy/Blocks";
import study from "@/components/casestudy/casestudy.module.css";
import { protection } from "@/data/case-studies/protection";
import Margins from "./Margins";
import styles from "./margins.module.css";

/* The two chapters with the most to argue with: a guess, then a test. */
const CHAPTERS = protection.sections.filter((s) => ["challenge", "approach"].includes(s.id));

/**
 * Day 29: margins you can write in.
 *
 * Two chapters of a real case study, set narrow so there is a margin to
 * use. The words come from the study itself, and so do the notes: both
 * are kept under "protection", so a note made here is there as well.
 */
export default function MarginsPage({ embedded = false }: { embedded?: boolean }) {
  return (
    <div className={styles.page} data-embedded={embedded || undefined}>
      {embedded ? null : <BackLink href="/31" />}
      <article className={styles.sheet}>
        <header className={styles.head}>
          <h1>{protection.title}</h1>
          <p className={styles.from}>
            Two chapters from{" "}
            <Link href={`/work/${protection.slug}`}>the case study</Link>, with room to write.
          </p>
        </header>
        {CHAPTERS.map((s) => (
          <section className={study.section} key={s.id}>
            <h2 className={study.heading}>{s.heading}</h2>
            <Blocks blocks={s.blocks} />
          </section>
        ))}
        <Margins id={protection.slug} raised={embedded} />
      </article>
    </div>
  );
}
