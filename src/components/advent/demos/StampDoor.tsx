import Link from "next/link";
import { designs, inks } from "@/components/stamps/art";
import styles from "../advent.module.css";

/* One ink each, so the four read as a set pressed in a hurry. */
const INK = ["vermilion", "indigo", "pine", "plum"];
const TILT = [-6, 4, -2, 7];

/**
 * Day 3 — the eki stamps.
 *
 * The desk is a page of its own: a pad, a book and a rack want the whole
 * window, and squeezed into a panel they would be a picture of a desk.
 * So the door shows what the desk makes — one print of each stamp — and
 * the way to it. On the wall the same thing is the tile, inert, which is
 * the right preview for a page whose whole point is the prints.
 */
export default function StampDoor() {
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
      <Link href="/stamps" className={`${styles.stampGo} bit`}>
        Open the stamp desk →
      </Link>
    </div>
  );
}
