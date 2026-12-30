import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import LibraryWall, { type WallProps } from "./wall/LibraryWall";
import styles from "./library.module.css";

/**
 * The library: every book face out, and what she thought of it a tap away.
 * The shelf of spines it used to be is still day 2 of the advent wall.
 */
export default function LibrarySurface(props: WallProps) {
  return (
    <div className={styles.page}>
      {/*
        One two-column block rather than a head with the books loose under
        it: the heading, the books and the sign-off all start where the
        identity ends, which moves with the viewport.
      */}
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>
        <div className={styles.bodyMain}>
          <LibraryWall {...props} />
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
