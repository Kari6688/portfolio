import LampRoom from "@/components/lamps/LampRoom";
import styles from "../advent.module.css";

/**
 * Day 4 — the lamps.
 *
 * The room itself, in the panel: ten lamps, each in a dark room of its
 * own, live, so the door is the thing rather than a way to it. /lamps
 * still has it full-window for anyone with the link.
 */
export default function LampDoor() {
  return (
    <div className={styles.lampDoor}>
      <LampRoom embedded />
    </div>
  );
}
