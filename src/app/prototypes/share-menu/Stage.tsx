import type { ReactNode } from "react";
import { share } from "./targets";
import styles from "./share.module.css";

/**
 * What a share menu sits in: one day of the advent wall, open as a card,
 * with the share control in its header where a close button would be on
 * the left.
 */
export default function Stage({ children }: { children: ReactNode }) {
  return (
    <main className={styles.stage}>
      <article className={styles.dayCard}>
        <header className={styles.dayHead}>
          <span className={styles.dayNum}>06 / 31</span>
          <div className={styles.shareSlot}>{children}</div>
        </header>
        <div className={styles.dayArt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={share.image} alt="" />
        </div>
        <h1 className={styles.dayTitle}>{share.title}</h1>
        <p className={styles.dayPremise}>{share.text}</p>
      </article>
    </main>
  );
}
