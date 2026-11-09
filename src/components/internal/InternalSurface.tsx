import SiteFooter from "@/components/shell/SiteFooter";
import BackLink from "@/components/shell/BackLink";
import TopBar from "@/components/casestudy/TopBar";
import { internal } from "@/data/work";
import { internalTools } from "@/data/internal-tools";
import InternalBlocks from "./InternalBlocks";
import styles from "./internal.module.css";

/**
 * The page behind the password.
 *
 * Not a case study: two tools, each a line you can read at a glance and
 * a section that opens when you want the rest. `<details>` rather than a
 * state hook — it opens without JavaScript, it is in the tab order and
 * announced as expandable for free, and the browser's own find-in-page
 * can reach inside a closed one.
 *
 * Both open to begin with. Someone who has just typed a password came
 * for the contents, not for two closed drawers.
 */
export default function InternalSurface() {
  return (
    <article className={styles.page}>
      <TopBar />

      <div className={styles.body}>
        <BackLink href="/" className={styles.back} />

        <header className={styles.head}>
          <p className={`${styles.eyebrow} bit`}>{internal.client}</p>
          <h1 className={styles.title}>{internal.title}</h1>
          <p className={styles.standfirst}>
            Two things I designed and built for the people I work with rather
            than for the people who buy. Neither has a public page, which is
            why this one has a password.
          </p>
        </header>

        <div className={styles.tools}>
          {internalTools.map((tool, i) => (
            <details key={tool.slug} className={styles.tool} open>
              <summary className={styles.summary}>
                <span className={styles.summaryText}>
                  <span className={`${styles.index} bit`}>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className={styles.name}>{tool.name}</span>
                    <span className={styles.lede}>{tool.summary}</span>
                  </span>
                </span>
                {/* The marker is drawn rather than listed, so it can turn. */}
                <span className={styles.mark} aria-hidden="true">
                  <span />
                  <span />
                </span>
              </summary>

              <div className={styles.content}>
                <dl className={styles.meta}>
                  <div className={styles.metaItem}>
                    <dt className={`${styles.metaLabel} bit`}>Tools</dt>
                    <dd className={styles.metaValue}>{tool.tools.join(", ")}</dd>
                  </div>
                </dl>

                {tool.sections.map((section) => (
                  <section className={styles.section} key={section.heading}>
                    <h2 className={styles.sectionHeading}>{section.heading}</h2>
                    <InternalBlocks blocks={section.blocks} />
                  </section>
                ))}
              </div>
            </details>
          ))}
        </div>
      </div>

      <SiteFooter />
    </article>
  );
}
