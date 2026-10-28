import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import Gallery from "./Gallery";
import styles from "./brand.module.css";

/** Brand project layout — Figma node 410:468. */
export default function BrandSurface() {
  return (
    <div className={styles.page}>
      {/*
        The identity sits exactly where it sits on the homepage: same
        gutter, same top. It used to carry the nav underneath it, which
        made this head twice as deep as the homepage's and pushed the run
        down the page to clear it — the nav is at the foot of the page now,
        the same object in the same place on both.
      */}
      <header className={styles.head}>
        <div className={styles.headLeft}>
          <Identity />
        </div>
      </header>

      <Gallery />

      <div className={styles.footer}>
        <SiteFooter />
        <NavBar active="brand" />
      </div>
    </div>
  );
}
