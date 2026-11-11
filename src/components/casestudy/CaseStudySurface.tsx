import Link from "next/link";
import SiteFooter from "@/components/shell/SiteFooter";
import Reveal from "@/components/Reveal";
import type { CaseStudy } from "@/data/case-studies/types";
import Blocks from "./Blocks";
import SectionNav from "./SectionNav";
import CoverVideo from "@/components/ui/CoverVideo";
import TopBar from "./TopBar";
import ReadingProgress from "./ReadingProgress";
import AnnotationToggle from "@/components/shell/AnnotationToggle";
import BackLink from "@/components/shell/BackLink";
import styles from "./casestudy.module.css";

/**
 * Case study layout.
 *
 * Full-bleed hero, then one 864px content column with the section rail
 * sitting in its left margin. The meta row and the rail both start level
 * with each other directly under the image, and the title block opens the
 * column as the overview rather than sitting above the fold on its own.
 */
export default function CaseStudySurface({
  study,
  next,
}: {
  study: CaseStudy;
  next?: { slug: string; title: string };
}) {
  const [overview, ...rest] = study.sections;

  return (
    <article className={styles.page} data-study={study.slug}>
      <ReadingProgress />
      <TopBar />

      <div className={styles.hero}>
        {study.hero.video ? (
          /*
            The art is a 4:3 composition and the hero band is far wider than
            that, so it is contained rather than cropped — filling the band
            would take the tops and bottoms off the screens it shows. The
            ground is the cover's own colour, which makes the space either
            side read as the same field rather than as letterboxing.
          */
          <div
            className={`${styles.heroInner} ${styles.heroArt}`}
            style={study.hero.ground ? { background: study.hero.ground } : undefined}
          >
            <CoverVideo
              className={styles.heroImg}
              src={study.hero.video.src}
              webm={study.hero.video.webm}
              still={study.hero.video.still}
              alt={study.hero.label}
            />
          </div>
        ) : study.hero.image ? (
          <div
            className={`${styles.heroInner} ${styles.heroArt}`}
            style={study.hero.ground ? { background: study.hero.ground } : undefined}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className={styles.heroImg}
              src={study.hero.image}
              alt={study.hero.label}
            />
          </div>
        ) : (
          <div className={`${styles.heroInner} ph`} role="img" aria-label={study.hero.label}>
            <span className="ph-label bit">{study.hero.label}</span>
          </div>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.rail}>
          {/*
            The way out, over the way around.

            A case study is the one page on the site you arrive at from
            somewhere rather than browse into, and until now the only way
            back to the work was the bar at the top, which gets out of the
            way the moment you read downwards. This column is already
            sticky and already the page's table of contents, so the way
            back belongs at the head of it — and it is set apart from the
            sections rather than sitting in the list, because it leaves the
            page and they move around inside it.
          */}
          <BackLink href="/" className={styles.railBack} />

          <SectionNav items={study.sections.map((s) => ({ id: s.id, nav: s.nav }))} />

          {/* Last in this column, as it is last in the side menu: the way
              out at the head, the sections in the middle, and how you
              would like to read them at the foot. */}
          <span className={styles.railSwitch}>
            <AnnotationToggle note="below" />
          </span>
        </div>

        <div className={styles.content}>
          {/*
            Not a Reveal. This sits directly under the hero, so on a short
            viewport a scroll-triggered reveal leaves the framing of the
            piece blank until you move — it opens with the page instead.
          */}
          <div className={styles.metaBlock}>
            <div className={styles.meta}>
              {study.meta.map((item) => (
                <div className={styles.metaItem} key={item.label}>
                  <p className={styles.metaLabel}>{item.label}</p>
                  <p className={styles.metaChip}>
                    {item.lines.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </p>
                </div>
              ))}
            </div>

            {study.metaNotes?.length ? (
              <dl className={styles.metaNotes}>
                {study.metaNotes.map((note) => (
                  <div className={styles.factRow} key={note.term}>
                    <dt className={styles.factTerm}>{note.term}</dt>
                    <dd className={styles.factDetail}>{note.detail}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {/*
              What happened, before what it took. Same treatment as the
              figures further down the piece — they are the same kind of
              thing, and a second one would only be a second thing to
              learn.
            */}
            {study.outcome?.length ? (
              <dl className={`${styles.stats} ${styles.outcome}`}>
                {study.outcome.map((stat) => (
                  <div className={styles.stat} key={stat.label}>
                    <dt className="visually-hidden">{stat.label}</dt>
                    <dd className={styles.statValue}>{stat.value}</dd>
                    <p className={styles.statLabel} aria-hidden="true">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          {/*
            Title first, then the overview names itself. The meta row sets
            up the piece, the title says what it is, and the section label
            opens the first chapter under it — which is the order the
            design carries.
          */}
          <section className={styles.section} id={overview.id}>
            {/*
              Not a Reveal either, for the reason the meta block is not
              one. With the figures above it the title now starts below
              where the observer calls something seen on a 980px window,
              so a scroll-triggered reveal left the piece untitled until
              you moved. It is framing, like the row above it, and it
              arrives with the page on the same curve.
            */}
            <div className={styles.titleBlock}>
              {/* The intro's heading names the client in a full sentence,
                  so a study that has one does not also stack the bare
                  name above the title. */}
              {study.intro ? null : (
                <p className={`${styles.client} bit`}>{study.client}</p>
              )}
              <h1 className={styles.title}>{study.title}</h1>
              {study.standfirst ? (
                <p className={styles.standfirst}>{study.standfirst}</p>
              ) : null}
            </div>

            {study.intro ? (
              <Reveal className={styles.intro} delay={40}>
                <h2 className={styles.heading}>{study.intro.heading}</h2>
                <div className={styles.text}>
                  {study.intro.body.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>
              </Reveal>
            ) : null}

            <Reveal delay={60}>
              {overview.eyebrow ? (
                <p className={styles.eyebrow}>{overview.eyebrow}</p>
              ) : null}
              {overview.heading ? (
                <h2 className={styles.heading}>{overview.heading}</h2>
              ) : null}
            </Reveal>

            <Blocks blocks={overview.blocks} />
          </section>

          {rest.map((section) => (
            <section className={styles.section} id={section.id} key={section.id}>
              <Reveal>
                {section.eyebrow ? (
                  <p className={styles.eyebrow}>{section.eyebrow}</p>
                ) : null}
                {section.heading ? (
                  <h2 className={styles.heading}>{section.heading}</h2>
                ) : null}
              </Reveal>
              <Blocks blocks={section.blocks} />
            </section>
          ))}
        </div>
      </div>

      <div className={styles.foot}>
        <div className={styles.footInner}>
          <Link href={next ? `/work/${next.slug}` : "/"} className={styles.nextStudy}>
            <span className={`${styles.nextLabel} bit`}>Next case study</span>
            {next ? <span className={styles.nextTitle}>{next.title}</span> : null}
            <span className={styles.nextArrow} aria-hidden="true">
              →
            </span>
          </Link>
        </div>

        <div className={styles.footInner}>
          <SiteFooter />
        </div>
      </div>
    </article>
  );
}
