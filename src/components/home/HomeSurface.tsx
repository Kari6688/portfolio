import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import { site } from "@/data/site";
import { featured, personal, work } from "@/data/work";
import CoverVideo from "@/components/ui/CoverVideo";
import Card from "./Card";
import LibraryCard from "./LibraryCard";
import shell from "@/components/shell/shell.module.css";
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
        {/* The nav left this column for the bar at the foot of the page,
            so the identity is all that stands in the margin now. */}
        <div className={styles.rail}>
          <div className={styles.enter}>
            <Identity>
              {/* Where she is now, under the tagline that says what she
                  does. One line of fact beats a row of logos — and it
                  belongs with the words about her, above the menu. */}
              <p className={shell.now}>{site.now}</p>
            </Identity>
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
              variant={`${styles.wide} ${work[0].video || work[0].image ? styles.protection : ""}`}
              title={work[0].title}
              href={work[0].href}
              locked={work[0].locked}
              delay={210}
            >
              {/* Contained, as the featured card is: the cover is wider
                  than the card, and filling it would crop the coverage
                  rows off one side. */}
              {work[0].video ? (
                <CoverVideo
                  className={styles.featuredArt}
                  src={work[0].video.src}
                  webm={work[0].video.webm}
                  still={work[0].video.still}
                  alt={work[0].video.alt}
                />
              ) : null}
            </Card>
          ) : null}

          {/*
            The case studies run first, all three of them, and the smaller
            work follows. On a phone, where the grid is one column, that
            order is the page — so the work you came for is not below a
            shelf and a side project.
          */}
          {work.slice(1).map((item) => (
            <Card
              key={item.slug}
              variant={styles.wide}
              title={item.title}
              href={item.href}
              locked={item.locked}
              delay={300}
            />
          ))}

          {personal[0] ? (
            <Card
              key={personal[0].slug}
              variant={styles.small}
              title={personal[0].title}
              href={personal[0].href}
              kind="personal"
              delay={410}
            />
          ) : null}

          <LibraryCard delay={465} />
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
          <NavBar active="product" />
        </div>
      </div>
    </div>
  );
}
