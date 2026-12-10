import styles from "./shape.module.css";

/**
 * Day 11 on the wall: the sheet with one idea being stretched open by
 * two fingertips and another folded down to its name. Drawn, not run.
 */
export default function ShapeTile() {
  return (
    <div className={styles.tile} role="img" aria-label="A plan for a Saturday written as short paragraphs, one being pinched open to say more while it writes">
      <p className={styles.tileTitle}>A Saturday in Montreal</p>
      <div className={styles.tileCard}>
        <b>01</b>
        <span>Start with bagels at St-Viateur in Mile End.</span>
      </div>
      <div className={styles.tileCard} data-on="">
        <b>02</b>
        <span>
          Then a walk up Mount Royal to the lookout. <em>At the top, all of downtown sits between you</em>
          <i className={styles.tileCaret} />
        </span>
        <i className={styles.tileFinger} data-at="top" />
        <i className={styles.tileFinger} data-at="bottom" />
      </div>
      <div className={styles.tileCard}>
        <b>03</b>
        <span className={styles.tileChip}>Jean-Talon</span>
      </div>
      <div className={styles.tileCard}>
        <b>04</b>
        <span>Finish with the Old Port, along rue Saint-Paul and the quay.</span>
      </div>
    </div>
  );
}
