import { site } from "@/data/site";
import AsciiBirds from "./AsciiBirds";
import CursorTrail from "./CursorTrail";
import HeroClock from "./HeroClock";
import TapCount from "./TapCount";
import styles from "./hero.module.css";

/**
 * A grainy colour field with ASCII birds flying across it, a ring of
 * characters wherever it is tapped, and a trail behind the mouse.
 *
 * The field fades up first and the words follow 0.15s behind.
 */
export default function Hero() {
  return (
    <section className={styles.hero}>
      {/* Layer 1: gradient + grain */}
      <div className={`${styles.background} ${styles.enterImage}`} aria-hidden="true">
        <div className={styles.grain} />
        <div className={styles.fade} />
      </div>

      {/* Layer 2: birds + tap ripples */}
      <div className={`${styles.birds} ${styles.enterImage}`}>
        <AsciiBirds />
      </div>

      {/* Layer 3: text */}
      <div className={`${styles.content} ${styles.enterText}`}>
        <div className={styles.topRow}>
          <TapCount className={styles.small} />
        </div>

        <div className={styles.bottomRow}>
          <h1 className={styles.bio}>
            {site.name} is a product &amp; interaction designer building products from 0 to 1.
            <br />
            {site.now}.
          </h1>
          <div className={styles.status}>
            <HeroClock timeZone="America/New_York" />
            <p>Eastern Time</p>
          </div>
        </div>
      </div>

      {/* Layer 4: cursor trail */}
      <CursorTrail />
    </section>
  );
}
