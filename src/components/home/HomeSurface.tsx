import Identity from "@/components/shell/Identity";
import Sidebar from "@/components/shell/Sidebar";
import CmdChip from "@/components/shell/CmdChip";
import Colophon from "@/components/shell/Colophon";
import { site } from "@/data/site";
import { featured, personal, work } from "@/data/work";
import Card from "./Card";
import styles from "./home.module.css";

/**
 * The homepage composition from Figma node 410:608 — one large featured
 * card in the centre, two wide case study cards down the right, three
 * small cards underneath, and the display headline anchored bottom-left.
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

        <div className={`${styles.column} ${styles.centre}`}>
          <Card
            variant={styles.featured}
            title={featured.title}
            delay={150}
            href={featured.href}
            locked={featured.locked}
            caption={featured.caption}
            metric={featured.metric}
          >
            <span className={styles.featuredArt}>
              <span className={styles.featuredGlow} />
              <span className={styles.featuredDither} />
              <span className={`${styles.featuredBar} ${styles.featuredBarTop}`} />
              <span className={`${styles.featuredBar} ${styles.featuredBarBottom}`} />
              <span className={`${styles.featuredLabel} bit`}>
                {featured.title}
              </span>
            </span>
          </Card>

          <div className={styles.smallRow}>
            {personal.map((item, i) => (
              <Card
                key={item.slug}
                variant={styles.small}
                title={item.title}
                href={item.href}
                kind="personal"
                delay={330 + i * 55}
              >
                <span className={`${styles.cardLabel} bit`}>{item.caption}</span>
              </Card>
            ))}
          </div>
        </div>

        <div className={`${styles.column} ${styles.right}`}>
          {work.map((item, i) => (
            <Card
              key={item.slug}
              variant={styles.wide}
              title={item.title}
              href={item.href}
              caption={item.caption}
              metric={item.metric}
              locked={item.locked}
              delay={210 + i * 60}
            />
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        <h1 className={`${styles.headline} display`}>
          {site.headline.map((line, i) => (
            <span className={styles.headlineLine} key={line}>
              <span
                className={styles.headlineInner}
                style={{ ["--d" as string]: `${470 + i * 70}ms` }}
              >
                {line}
              </span>
            </span>
          ))}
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
