import { designs, inks } from "@/components/stamps/art";
import styles from "../advent.module.css";

/* One ink each, so the four read as a set pressed in a hurry. */
const INK = ["vermilion", "indigo", "pine", "plum"];
const TILT = [-6, 4, -2, 7];

/**
 * Day 3 on the wall: one print of each stamp, which is what the desk
 * behind the door makes.
 */
export default function StampPrints() {
  return (
    <div className={styles.stampDoor}>
      <div className={styles.stampSheet}>
        {designs.map((d, i) => (
          <span
            key={d.id}
            className={styles.stampPrint}
            style={{
              color: inks.find((k) => k.id === INK[i])?.hex,
              transform: `rotate(${TILT[i]}deg)`,
            }}
            aria-label={`${d.name} stamp`}
            role="img"
          >
            <svg
              viewBox="0 0 200 200"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: d.art(`door${d.id}`) }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}
