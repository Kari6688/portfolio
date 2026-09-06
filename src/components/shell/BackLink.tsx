import Link from "next/link";
import styles from "./shell.module.css";

export default function BackLink({
  href = "/",
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`${styles.back} bit ${className}`}>
      <span className={styles.backArrow} aria-hidden="true">
        ←
      </span>
      Back
    </Link>
  );
}
