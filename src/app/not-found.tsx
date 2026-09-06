import Link from "next/link";
import Identity from "@/components/shell/Identity";
import styles from "@/components/shell/simple.module.css";

export default function NotFound() {
  return (
    <div className={styles.page}>
      <div className={styles.top}>
        <div className={styles.rail}>
          <Identity />
        </div>
        <div className={styles.main}>
          <h1 className={`${styles.title} display`}>Nothing here.</h1>
          <p className={styles.body}>
            That page does not exist — <Link href="/">back to the work</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
