import SiteFooter from "@/components/shell/SiteFooter";
import BackLink from "@/components/shell/BackLink";
import TopBar from "@/components/casestudy/TopBar";
import CoverVideo from "@/components/ui/CoverVideo";
import { internal } from "@/data/work";
import {
  internalIntro,
  internalLearnings,
  internalTools,
} from "@/data/internal-tools";
import InternalBlocks from "./InternalBlocks";
import InternalNav from "./InternalNav";
import styles from "./internal.module.css";

/* The page head, a row per tool, and the close. */
const NAV = [
  { id: "overview", nav: "Overview" },
  ...internalTools.map((t) => ({ id: t.slug, nav: t.name })),
  { id: "learnings", nav: internalLearnings.heading },
];

/**
 * The page behind the password, from Figma node 705:73048.
 *
 * Each tool is a row you can read without opening anything: its name and
 * one line on the left, the clip of it running on the right. The write-up
 * is underneath, in a <details> rather than a state hook — it opens
 * without JavaScript, it is in the tab order and announced as expandable
 * for free, and find-in-page can reach inside a closed one.
 *
 * Shut to begin with. The page is the two rows and what they are, which
 * is the whole of the layout — the write-up is there for whoever wants
 * it, and the rail opens the one you ask for.
 */
export default function InternalSurface() {
  return (
    <article className={styles.page}>
      <TopBar />

      <div className={styles.body}>
        <div className={styles.rail}>
          <BackLink href="/" className={styles.railBack} />
          <InternalNav items={NAV} />
        </div>

        <div className={styles.column}>
          <header className={styles.head} id="overview">
            <p className={`${styles.eyebrow} bit`}>{internal.client}</p>
            <h1 className={styles.title}>{internal.title}</h1>
            <p className={styles.standfirst}>{internalIntro.standfirst}</p>

            <div className={styles.intro}>
              {/* The marks carry the row now that the names are gone, so
                  each one has to say which tool it is. */}
              <dl className={styles.meta}>
                <div className={`${styles.metaItem} ${styles.markRow}`}>
                  <dt className={`${styles.metaLabel} bit`}>Tools</dt>
                  <dd className={styles.metaValue}>
                    <ul className={styles.marks}>
                      {internalIntro.toolMarks.map((mark) => (
                        <li key={mark.name}>
                          <img
                            className={styles.toolMark}
                            src={mark.src}
                            alt={mark.name}
                            width={mark.w}
                            height={56}
                          />
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>
            </div>
          </header>

          <div className={styles.tools}>
            {internalTools.map((tool) => (
              <details key={tool.slug} id={tool.slug} className={styles.tool}>
                {/*
                  The row: the name and its line on the left, the clip on
                  the right, and the marker at the end of the measure.
                */}
                <summary className={styles.summary}>
                  <span className={styles.summaryText}>
                    <span className={styles.name}>{tool.name}</span>
                    <span className={styles.lede}>{tool.summary}</span>
                  </span>

                  <span
                    className={styles.thumb}
                    style={{ ["--ratio" as string]: tool.thumb.ratio }}
                  >
                    <CoverVideo
                      className={styles.thumbMedia}
                      src={tool.thumb.src}
                      webm={tool.thumb.webm}
                      still={tool.thumb.still}
                      alt={tool.thumb.alt}
                    />
                  </span>

                  {/* Drawn rather than listed, so it can turn. */}
                  <span className={styles.mark} aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </summary>

                <div className={styles.content}>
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

          <section className={styles.learnings} id="learnings">
            <header className={styles.learnHead}>
              <p className={styles.learnEyebrow}>{internalLearnings.eyebrow}</p>
              <h2 className={styles.learnHeading}>{internalLearnings.heading}</h2>
            </header>
            {/* Ordered, because the numerals are read as a sequence. */}
            <ol className={styles.notes}>
              {internalLearnings.items.map((note, i) => (
                <li className={styles.note} key={note.title}>
                  <span className={`${styles.noteNum} bit`} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className={styles.noteTitle}>{note.title}</h3>
                  <p className={styles.noteBody}>{note.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>

      {/* In the measure, not across the page — as a case study's is. */}
      <div className={styles.foot}>
        <div className={styles.footInner}>
          <SiteFooter />
        </div>
      </div>
    </article>
  );
}
