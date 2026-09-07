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
          <Identity />
          <Sidebar active="work" />
        </div>

        <div className={`${styles.column} ${styles.centre}`}>
          <Card
            variant={styles.featured}
            title={featured.title}
            delay={60}
            href={featured.href}
            locked={featured.locked}
          >
            <span className={styles.featuredArt}>
              <span className={styles.featuredGlow} />
              <span className={styles.featuredDither} />
              <span className={`${styles.featuredBar} ${styles.featuredBarTop}`} />
              <span className={`${styles.featuredBar} ${styles.featuredBarBottom}`} />
              <span className={styles.featuredCopy}>
                <span className={styles.featuredTitle}>
                  The world&rsquo;s
                  <br />
                  most powerful search
                </span>
                <span className={styles.featuredMark}>
                  <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
                    <rect
                      x="0.6"
                      y="0.6"
                      width="11.8"
                      height="11.8"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      fill="none"
                    />
                    <path d="M4 4h5M4 6.5h5M4 9h3" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                  exa
                </span>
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
                delay={260 + i * 70}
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
              delay={120 + i * 90}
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
                style={{ ["--d" as string]: `${360 + i * 90}ms` }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <div className={styles.footerMid}>
          <CmdChip />
        </div>

        <div className={styles.footerEnd}>
          <Colophon />
        </div>
      </div>
    </div>
  );
}
