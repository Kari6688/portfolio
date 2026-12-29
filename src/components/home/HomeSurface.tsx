import Link from "next/link";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import { site } from "@/data/site";
import { work } from "@/data/work";
import CoverVideo from "@/components/ui/CoverVideo";
import Card from "./Card";
import InternalTools from "./InternalTools";
import styles from "./home.module.css";

/**
 * The homepage, from Figma node 641:62311.
 *
 * The margin carries everything about her — name, what she does, the
 * menu, how to reach her — and the rest of the page is four cards in two
 * columns.
 *
 * The columns are written as columns rather than as one grid of four.
 * They do not share a row: the left runs tall-then-short and the right
 * short-then-tall, which is the arrangement the design makes and which a
 * single grid can only reach by being told the four heights twice. As two
 * flex columns each card is a share of the height instead — 60/40 on the
 * left, 43/57 on the right — so the set fills whatever window it is given
 * and the page never has to scroll to finish a thought.
 */
export default function HomeSurface() {
  /* Column-major: Rebates and the claim form on the left, Shipment
     Protection over the internal tools on the right. */
  const [rebates, claims, protection] = work;

  /* `inset` holds the cover inside its card with a margin all round —
     see .cardArtInset. */
  const cover = (item: (typeof work)[number], inset = false) =>
    item.video ? (
      <CoverVideo
        className={`${styles.cardArt} ${inset ? styles.cardArtInset : ""}`}
        src={item.video.src}
        webm={item.video.webm}
        still={item.video.still}
        alt={item.video.alt}
      />
    ) : null;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <div className={styles.rail}>
          <div className={styles.enter}>
            {/* No "currently designing at" line: the margin says what she
                does directly above it, and the work says where. */}
            <Identity />
          </div>

          <div className={`${styles.signoff} ${styles.enter}`} style={{ ["--d" as string]: "420ms" }}>
            {/* The log of everything that has changed on the site. */}
            <Link href="/learnings" className={`${styles.logLink} bit`}>
              Log
              <span className={styles.logArrow} aria-hidden="true">
                →
              </span>
            </Link>
            <p className={styles.credit}>© {site.name} 2026</p>
          </div>
        </div>

        <div className={styles.cards}>
          <div className={`${styles.col} ${styles.colLeft}`}>
            <Card
              variant={styles.card9}
              title={rebates.title}
              href={rebates.href}
              tags={rebates.tags}
              blurb={rebates.blurb}
              ground={rebates.ground}
              delay={150}
            >
              {cover(rebates)}
            </Card>

            <InternalTools delay={240} />
          </div>

          <div className={`${styles.col} ${styles.colRight}`}>
            <Card
              variant={styles.card7}
              title={protection.title}
              href={protection.href}
              tags={protection.tags}
              blurb={protection.blurb}
              ground={protection.ground}
              delay={195}
            >
              {/* Drawn square, in a card half again as wide: it keeps a
                  margin on every side rather than filling or touching
                  the edges. */}
              {cover(protection, true)}
            </Card>

            <Card
              variant={styles.card6}
              title={claims.title}
              href={claims.href}
              tags={claims.tags}
              blurb={claims.blurb}
              ground={claims.ground}
              delay={285}
            >
              {cover(claims)}
            </Card>
          </div>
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
