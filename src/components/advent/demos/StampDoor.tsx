import StampDesk from "@/components/stamps/StampDesk";
import styles from "../advent.module.css";

/**
 * Day 3 — the eki stamps.
 *
 * The desk itself, in the panel: the pad, the book and the four stamps,
 * live, so the door is the thing rather than a way to it. /stamps still
 * has it full-window for anyone with the link.
 */
export default function StampDoor() {
  return (
    <div className={styles.stampDesk}>
      <StampDesk embedded />
    </div>
  );
}
