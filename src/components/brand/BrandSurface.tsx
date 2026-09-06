import Identity from "@/components/shell/Identity";
import Sidebar from "@/components/shell/Sidebar";
import BackLink from "@/components/shell/BackLink";
import CmdChip from "@/components/shell/CmdChip";
import Colophon from "@/components/shell/Colophon";
import Gallery from "./Gallery";
import styles from "./brand.module.css";

/** Brand project layout — Figma node 410:468. */
export default function BrandSurface() {
  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <div className={styles.headLeft}>
          <Identity />
          <div className={styles.rail}>
            <Sidebar active="work" branch="brand" />
          </div>
        </div>
        <div className={styles.headBack}>
          <BackLink />
        </div>
      </header>

      <Gallery />

      <div className={styles.footer}>
        <span />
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
