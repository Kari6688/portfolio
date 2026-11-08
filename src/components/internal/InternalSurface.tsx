import SiteFooter from "@/components/shell/SiteFooter";
import BackLink from "@/components/shell/BackLink";
import TopBar from "@/components/casestudy/TopBar";
import { internal } from "@/data/work";
import { internalTools } from "@/data/internal-tools";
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
                  {tool.meta.map((m) => (
                    <div className={styles.metaItem} key={m.label}>
                      <dt className={`${styles.metaLabel} bit`}>{m.label}</dt>
                      <dd className={styles.metaValue}>{m.value}</dd>
                    </div>
                  ))}
                </dl>

                {tool.body.map((p) => (
                  <p className={styles.para} key={p.slice(0, 32)}>
                    {p}
                  </p>
                ))}

                {tool.points?.length ? (
                  <ul className={styles.points}>
                    {tool.points.map((point) => (
                      <li className={styles.point} key={point.title}>
                        <span className={styles.pointTitle}>{point.title}</span>
                        <span className={styles.pointBody}>{point.body}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {tool.media ? (
                  <div
                    className={styles.shot}
                    style={tool.media.ground ? { background: tool.media.ground } : undefined}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tool.media.src} alt={tool.media.alt} />
                  </div>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>

      <SiteFooter />
    </article>
  );
}
