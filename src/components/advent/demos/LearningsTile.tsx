import { bars, busiest } from "@/components/learnings/log";
import styles from "@/components/learnings/learnings.module.css";

/** Day 31 on the wall: the last month of the strip, still, on its busiest day. */
export default function LearningsTile() {
  const month = bars.slice(-28);
  const top = month.reduce((a, b) => (b.count > a.count ? b : a));
  return (
    <div className={styles.tile} role="img" aria-label="A strip of bars, one for each day of December, taller the more that shipped">
      <span className={styles.tileBars}>
        {month.map((b) => (
          <i key={b.date} data-on={b === top ? "" : undefined} style={{ ["--h" as string]: b.count / busiest }} />
        ))}
      </span>
    </div>
  );
}
