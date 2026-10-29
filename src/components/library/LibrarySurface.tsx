import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import Colophon from "@/components/shell/Colophon";
import { library } from "@/data/library";
import Shelf from "./Shelf";
import styles from "./library.module.css";

/**
 * The library — a shelf that gets added to rather than a project that gets
 * finished, so the page says how many are on it and leaves the rest to the
 * books.
 */
export default function LibrarySurface() {
  const reading = library.filter((b) => b.status === "reading").length;

  return (
    <div className={styles.page}>
      {/*
        One two-column block rather than a head with the shelf loose
        under it. The shelf, the heading and the sign-off all want to
        start at the same place, and that place is wherever the identity
        happens to end — which moves with the viewport, so it is better
        held by a column than written down as a number.
      */}
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <header className={styles.head}>
            <h1 className={`${styles.title} display`}>Library.</h1>
            <p className={styles.blurb}>
              An ongoing shelf of the books the work is argued out of —
              novels mostly, and whatever else is being read at the time.
              Open a spine to read why it is here.
            </p>
            <p className={`${styles.count} bit`}>
              {library.length} on the shelf
              {reading ? ` · reading ${reading}` : ""}
            </p>
          </header>

          <Shelf />

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="library" />
        </div>
        <div className={styles.footerEnd}>
          <Colophon />
        </div>
      </div>
    </div>
  );
}
