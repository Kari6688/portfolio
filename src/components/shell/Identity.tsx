import Link from "next/link";
import { site } from "@/data/site";
import Star from "./Star";
import styles from "./shell.module.css";

export default function Identity() {
  return (
    <div className={styles.identity}>
      <Link href="/" className={`${styles.wordmark} bit`}>
        <span className={styles.wordmarkStar}>
          <Star />
        </span>
        {site.name}
      </Link>
      <p className={`${styles.role} bit`}>
        {site.role.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>
    </div>
  );
}
