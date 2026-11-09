import BackLink from "@/components/shell/BackLink";
import TopBar from "@/components/casestudy/TopBar";
import GateForm from "./GateForm";
import { internal } from "@/data/work";
import styles from "./internal.module.css";

/**
 * What the page is when you arrive without the cookie.
 *
 * The same ask the card makes, on the page it guards — so a link to this
 * URL works for someone who has the password and has not been to the
 * homepage, which is the way a link gets shared.
 */
export default function InternalGate() {
  return (
    <article className={styles.page}>
      <TopBar />

      <div className={`${styles.body} ${styles.gateBody}`}>
        <div className={styles.rail}>
          <BackLink href="/" className={styles.railBack} />
        </div>

        <div className={`${styles.column} ${styles.gateCard}`}>
          <p className={`${styles.eyebrow} bit`}>{internal.client}</p>
          <h1 className={styles.gateTitle}>This project needs a password</h1>
          <GateForm reload />
        </div>
      </div>
    </article>
  );
}
