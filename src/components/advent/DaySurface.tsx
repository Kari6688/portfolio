import Link from "next/link";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import { doors, doorFor } from "@/data/advent";
import { demoFor } from "./demos";
import styles from "./advent.module.css";

/**
 * One door, open.
 *
 * This is the page a link from a post lands on, so it has to stand on
 * its own: the thing running at the top, the problem it is about
 * underneath it, and the way back to the other twenty-four at the foot.
 *
 * The interaction is given a stage rather than being dropped into the
 * column — a plain frame on the artwork ground, the same one the case
 * studies frame their screens with, so a small control reads as an
 * exhibit instead of as a stray widget in the prose.
 */
export default function DaySurface({ day }: { day: number }) {
  const door = doorFor(day);
  if (!door) return null;

  const Demo = demoFor(day);
  /* Every day is reachable: the wall shows all twenty-five, so the pages
     behind it cannot be the ones that gate. */
  const prev = doors.find((d) => d.day === day - 1);
  const next = doors.find((d) => d.day === day + 1);

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <p className={styles.crumb}>
            <Link href="/25" className={`${styles.crumbLink} bit`}>
              <span aria-hidden="true">←</span> All twenty-five
            </Link>
          </p>

          <header className={styles.dayHead}>
            <p className={`${styles.dayNum} bit`}>
              {String(day).padStart(2, "0")}
              <span className={styles.dayOf}> / 25</span>
            </p>
            <h1 className={`${styles.dayTitle} display`}>{door.title}</h1>
          </header>

          {Demo ? (
            <div className={styles.stage}>
              <Demo />
            </div>
          ) : (
            <div className={`${styles.stage} ${styles.stageEmpty}`}>
              <p className={`${styles.stageSoon} bit`}>
                Not built yet — {String(day).padStart(2, "0")} December
              </p>
            </div>
          )}

          <section className={styles.why}>
            <h2 className={`${styles.whyLabel} bit`}>The problem</h2>
            <p className={styles.whyBody}>{door.premise}</p>
          </section>

          <nav className={styles.step} aria-label="Other days">
            {prev ? (
              <Link href={`/25/${prev.day}`} className={styles.stepBtn}>
                <span aria-hidden="true">←</span>
                <span className={styles.stepName}>{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link
                href={`/25/${next.day}`}
                className={`${styles.stepBtn} ${styles.stepNext}`}
              >
                <span className={styles.stepName}>{next.title}</span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="advent" />
        </div>
      </div>
    </div>
  );
}
