import Identity from "@/components/shell/Identity";
import Sidebar from "@/components/shell/Sidebar";
import CmdChip from "@/components/shell/CmdChip";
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
      <header className={styles.head}>
        <div className={styles.headLeft}>
          <Identity />
          <div className={styles.navRail}>
            <Sidebar active="library" />
          </div>
        </div>

        <div className={styles.headMain}>
          <h1 className={`${styles.title} display`}>Library.</h1>
          <p className={styles.blurb}>
            An ongoing shelf of the books the work is argued out of — design,
            type, colour and the odd thing that does not fit. Open a spine to
            read why it is here.
          </p>
          <p className={`${styles.count} bit`}>
            {library.length} on the shelf
            {reading ? ` · reading ${reading}` : ""}
          </p>
        </div>
      </header>

      <Shelf />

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
