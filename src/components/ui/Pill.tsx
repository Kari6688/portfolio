import type { ReactNode } from "react";
import styles from "./pill.module.css";

export default function Pill({
  children,
  arrow = true,
  className = "",
}: {
  children: ReactNode;
  arrow?: boolean;
  className?: string;
}) {
  return (
    <span className={`${styles.pill} bit ${className}`}>
      {children}
      {arrow ? (
        <span className={styles.arrow} aria-hidden="true">
          ↗
        </span>
      ) : null}
    </span>
  );
}
