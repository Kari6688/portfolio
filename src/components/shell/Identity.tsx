import type { ReactNode } from "react";
import Link from "next/link";
import { site } from "@/data/site";
import RailNav from "./RailNav";
import Star from "./Star";
import styles from "./shell.module.css";

/**
 * The name, what she does, and the menu under it.
 *
 * `children` lands between the strapline and the menu — the homepage puts
 * its "currently designing at" line there, which belongs with the words
 * about her rather than below a list of pages.
 */
export default function Identity({ children }: { children?: ReactNode }) {
  return (
    <div className={styles.identity}>
      {/* The name is the one piece of display type in the margin, so it
          is set in the display face rather than in the label treatment
          every other small thing here wears. */}
      <Link href="/" className={styles.wordmark}>
        <span className={styles.wordmarkStar}>
          <Star />
        </span>
        {site.name}
      </Link>
      {/* What she does, then the longer line about it: the same two tiers
          the name's own hierarchy implies, the first in ink and the rest
          stepped back. */}
      <p className={styles.role}>
        {site.role.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </p>

      {children}

      {/* The menu stands under the identity on a desktop. Below that it
          is not drawn: the bar at the foot of the window is the nav. */}
      <RailNav />
    </div>
  );
}
