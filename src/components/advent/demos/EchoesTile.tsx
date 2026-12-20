import { INSPO } from "@/components/knowledge/inspo";
import type { LinkCard } from "@/components/knowledge/types";
import styles from "./echoes-tile.module.css";

/**
 * Day 20 on the wall: Echoes as it opens, small. The name and its
 * search over the first links from the shelf, each a card with a
 * picture panel, its name and its tag. Drawn, not the live app, so the
 * wall stays light. Nothing moves.
 */
const TINTS = ["#ece9e4", "#e6e9ec", "#ebe6ea", "#e7ebe6"];

export default function EchoesTile() {
  const cards = INSPO.slice(0, 4) as LinkCard[];
  return (
    <div className={styles.tile} role="img" aria-label="Echoes: a library of saved links, starting with Yihui Hu, Maria Wisa and Thuan Phung">
      <div className={styles.head}>
        <span className={styles.name}>echoes</span>
        <span className={styles.count}>{INSPO.length} links</span>
      </div>
      <div className={styles.search} />
      <div className={styles.grid}>
        {cards.map((c, i) => (
          <div key={c.id} className={styles.card}>
            <div className={styles.thumb} style={{ background: TINTS[i % TINTS.length] }}>
              {c.site}
            </div>
            <div className={styles.body}>
              <div className={styles.title}>{c.title}</div>
              <span className={styles.tag}>{c.tags?.[0]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
