import Identity from "@/components/shell/Identity";
import Sidebar from "@/components/shell/Sidebar";
import CmdChip from "@/components/shell/CmdChip";
import Colophon from "@/components/shell/Colophon";
import { site } from "@/data/site";
import { featured, personal, work } from "@/data/work";
import CoverVideo from "@/components/ui/CoverVideo";
import Card from "./Card";
import styles from "./home.module.css";

/**
 * The homepage composition from Figma node 410:608 — one large featured
 * card in the centre, two wide case study cards down the right, and three
 * small cards underneath.
 */
export default function HomeSurface() {
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.rail}>
          <div className={styles.enter}>
            <Identity />
          </div>
          <div className={styles.enter} style={{ ["--d" as string]: "80ms" }}>
            <Sidebar active="work" />
          </div>
        </div>

        {/*
          Placed straight onto the grid, in reading order: the featured card
          and the first case study fill the top row, then the three small
          cards and the second case study fill the bottom one. No column
          wrappers — the grid owns the arrangement, so there is nowhere for a
          second set of spacing rules to live.
        */}
        <div className={styles.cards}>
          <Card
              variant={styles.featured}
              title={featured.title}
              delay={150}
              href={featured.href}
              locked={featured.locked}
              caption={featured.caption}
              metric={featured.metric}
              tags={featured.tags}
              blurb={featured.blurb}
            >
              {featured.video ? (
                /*
                  Contained, not cropped. The art is three screens set side
                  by side in a 4:3 frame and the card is taller than it is
                  wide — filling it would cut the outer two in half. The
                  card's ground is the cover's own colour, so the band above
                  and below reads as the same field.
                */
                <CoverVideo
                  className={styles.featuredArt}
                  src={featured.video.src}
                  webm={featured.video.webm}
                  still={featured.video.still}
                  alt={featured.video.alt}
                />
              ) : featured.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className={styles.featuredArt}
                  src={featured.image.src}
                  alt={featured.image.alt}
                />
              ) : (
                <span className={`${styles.featuredLabel} bit`}>
                  {featured.title}
                </span>
              )}
            </Card>

          {work[0] ? (
            <Card
              key={work[0].slug}
              variant={styles.wide}
              title={work[0].title}
              href={work[0].href}
              caption={work[0].caption}
              metric={work[0].metric}
              locked={work[0].locked}
              delay={210}
            />
          ) : null}

          {personal.map((item, i) => (
            <Card
              key={item.slug}
              variant={styles.small}
              title={item.title}
              href={item.href}
              kind="personal"
              delay={300 + i * 55}
            >
              <span className={`${styles.cardLabel} bit`}>{item.caption}</span>
            </Card>
          ))}

          {work.slice(1).map((item) => (
            <Card
              key={item.slug}
              variant={styles.wide}
              title={item.title}
              href={item.href}
              caption={item.caption}
              metric={item.metric}
              locked={item.locked}
              delay={470}
            />
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        {/* The display headline is out for now. The page still needs one
            heading for its outline, so the name carries it unseen. */}
        <h1 className="visually-hidden">
          {site.name} — {site.role[0]}
        </h1>

        <div
          className={`${styles.footerMid} ${styles.enter}`}
          style={{ ["--d" as string]: "640ms" }}
        >
          <CmdChip />
        </div>

        <div
          className={`${styles.footerEnd} ${styles.enter}`}
          style={{ ["--d" as string]: "690ms" }}
        >
          <Colophon />
        </div>
      </div>
    </div>
  );
}
