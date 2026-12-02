import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import BookShelf from "./BookShelf";
import styles from "./library.module.css";

/**
 * The library — a shelf that gets added to rather than a project that gets
 * finished, so the page says how many are on it and leaves the rest to the
 * books.
 */
export default function LibrarySurface() {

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
              Some of my favorites and what I&rsquo;m currently reading.
              {/* The second sentence starts its own line rather than
                  running on from the first. */}
              <br />
              My neverending TBR (to-be-read) coming soon!
            </p>
          </header>

          <BookShelf />

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="library" />
        </div>
      </div>
    </div>
  );
}
