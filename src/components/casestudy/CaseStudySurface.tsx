import Link from "next/link";
import Colophon from "@/components/shell/Colophon";
import Reveal from "@/components/Reveal";
import type { CaseStudy } from "@/data/case-studies/types";
import Blocks from "./Blocks";
import SectionNav from "./SectionNav";
import TopBar from "./TopBar";
import ReadingProgress from "./ReadingProgress";
import styles from "./casestudy.module.css";

/** Case study layout — Figma node 412:1534. */
export default function CaseStudySurface({
  study,
  next,
}: {
  study: CaseStudy;
  next?: { slug: string; title: string };
}) {
  return (
    <article className={styles.page}>
      <ReadingProgress />
      <TopBar />

      <div className={styles.hero}>
        <div className={`${styles.heroInner} ph`} role="img" aria-label={study.hero.label}>
          <span className="ph-label bit">{study.hero.label}</span>
        </div>
      </div>

      <div className={styles.titleBlock}>
        <p className={`${styles.client} bit`}>{study.client}</p>
        <h1 className={styles.title}>{study.title}</h1>
        <p className={styles.standfirst}>{study.standfirst}</p>
      </div>

      <div className={styles.body}>
        <div className={styles.rail}>
          <SectionNav items={study.sections.map((s) => ({ id: s.id, nav: s.nav }))} />
        </div>

        <div className={styles.content}>
          <Reveal className={styles.meta}>
            {study.meta.map((item) => (
              <div className={styles.metaItem} key={item.label}>
                <p className={styles.metaLabel}>{item.label}</p>
                <p className={`${styles.metaChip} bit bit-16`}>
                  {item.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </p>
              </div>
            ))}
          </Reveal>

          {study.sections.map((section) => (
            <section className={styles.section} id={section.id} key={section.id}>
              <Reveal>
                <p className={styles.eyebrow}>{section.eyebrow}</p>
              </Reveal>
              <Reveal delay={60}>
                <h2 className={styles.heading}>{section.heading}</h2>
              </Reveal>
              <Blocks blocks={section.blocks} />
            </section>
          ))}
        </div>
      </div>

      <div className={styles.foot}>
        <Link
          href={next ? `/work/${next.slug}` : "/"}
          className={styles.nextStudy}
        >
          <span className={`${styles.nextLabel} bit`}>Next case study</span>
          {next ? <span className={styles.nextTitle}>{next.title}</span> : null}
          <span className={styles.nextArrow} aria-hidden="true">
            →
          </span>
        </Link>

        <div className={styles.footEnd}>
          <Colophon />
        </div>
      </div>
    </article>
  );
}
