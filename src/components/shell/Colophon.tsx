import { site } from "@/data/site";
import styles from "./shell.module.css";

export default function Colophon() {
  return (
    <div className={styles.colophon} tabIndex={0}>
      <dl className={`${styles.colophonCard} bit`} aria-hidden="true">
        {site.colophon.rows.map(([term, detail], i) => (
          <div className={styles.colophonRow} key={`${term}-${i}`}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <p className={`${styles.colophonLabel} bit`}>Colophon</p>
    </div>
  );
}
