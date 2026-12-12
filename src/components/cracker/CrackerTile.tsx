import { Half } from "./shapes";
import styles from "./cracker.module.css";

const colours = { body: "#c23a2c", band: "#e0b04a", frill: "#a82e22" };

/**
 * Day 12 on the wall: the cracker at a slant, its ends just starting
 * to come apart. Nothing moves.
 */
export default function CrackerTile() {
  return (
    <div className={styles.tile} role="img" aria-label="A red Christmas cracker, its ends being pulled">
      <div className={styles.cracker}>
        <div className={styles.tremble}>
          <div className={styles.half} data-side="l" style={{ transform: "translateX(-2.5%)" }}>
            <Half colours={colours} id="tile-l" />
          </div>
          <div className={styles.half} data-side="r" style={{ transform: "translateX(2.5%)" }}>
            <Half colours={colours} id="tile-r" />
          </div>
        </div>
      </div>
    </div>
  );
}
