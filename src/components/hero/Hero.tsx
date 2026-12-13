import AsciiKoi from "./AsciiKoi";
import CursorTrail from "./CursorTrail";
import styles from "./hero.module.css";

/**
 * Just the visual: a grainy colour field with ASCII koi swimming around
 * it, a ring of characters wherever it is tapped, and a trail behind the
 * mouse. The field fades up as the page loads.
 */
export default function Hero() {
  return (
    <section className={styles.hero} aria-label="ASCII koi swimming over a colour gradient">
      {/* Layer 1: gradient + grain */}
      <div className={`${styles.background} ${styles.enterImage}`} aria-hidden="true">
        <div className={styles.grain} />
        <div className={styles.fade} />
      </div>

      {/* Layer 2: koi + tap ripples */}
      <div className={`${styles.koi} ${styles.enterImage}`}>
        <AsciiKoi />
      </div>

      {/* Layer 3: cursor trail */}
      <CursorTrail />
    </section>
  );
}
