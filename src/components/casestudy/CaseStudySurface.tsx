import Identity from "@/components/shell/Identity";
import BackLink from "@/components/shell/BackLink";
import CmdChip from "@/components/shell/CmdChip";
import Colophon from "@/components/shell/Colophon";
import Reveal from "@/components/Reveal";
import type { CaseStudy } from "@/data/case-studies/types";
import Blocks from "./Blocks";
import SectionNav from "./SectionNav";
import styles from "./casestudy.module.css";

/** Case study layout — Figma node 412:1534. */
export default function CaseStudySurface({ study }: { study: CaseStudy }) {
  return (
    <article className={styles.page}>
      <header className={styles.head}>
        <Identity />
        <div className={styles.headBack}>
          <BackLink />
        </div>
        <div className={styles.headEnd}>
          <CmdChip />
        </div>
      </header>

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
          <BackLink />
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
        <BackLink />
        <div className={styles.footMid}>
          <CmdChip />
        </div>
        <div className={styles.footEnd}>
          <Colophon />
        </div>
      </div>
    </article>
  );
}
