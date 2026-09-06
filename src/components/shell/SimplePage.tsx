import Identity from "./Identity";
import Sidebar from "./Sidebar";
import CmdChip from "./CmdChip";
import Colophon from "./Colophon";
import styles from "./simple.module.css";

/**
 * Chrome-only page for sections that are drawn in the Figma nav but do not
 * have a layout yet. Keeps every nav target and command resolving.
 */
export default function SimplePage({
  active,
  title,
  body,
}: {
  active: "about" | "kitchen";
  title: string;
  body: string;
}) {
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.rail}>
          <Identity />
          <Sidebar active={active} />
        </div>

        <div className={styles.main}>
          <h1 className={`${styles.title} display`}>{title}</h1>
          <p className={styles.body}>{body}</p>
        </div>
      </div>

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
