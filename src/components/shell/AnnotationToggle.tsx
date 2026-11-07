import styles from "./annotation.module.css";

/**
 * The switch for the annotated version of the site.
 *
 * Off, and not yet throwable. When it is, it turns on a layer of design
 * notes pinned to the page — why a thing is the way it is, said beside
 * the thing itself.
 *
 * It stands at the foot of the menu rather than floating in a corner of
 * the window. Floating, it was a thing the site kept having to find room
 * for: every page's own bottom-left corner had to be checked against it,
 * and the brand run's was full. In the menu it is simply the last item —
 * under where you can go and how to reach her, which is the right place
 * for how you would like to read the thing.
 *
 * It is drawn as the real control rather than greyed into illegibility:
 * the track and the label it will have, in the grey the palette already
 * keeps for a label. The only signs it will not move yet are the word
 * that comes up beside it and the cursor.
 */
export default function AnnotationToggle({
  /**
   * Where the "coming soon" sits. Beside the switch by default, which is
   * what a menu in a margin has room for. "below" is for a column with
   * something close on its right — the case study's, which has the body
   * of the page a few pixels past its edge.
   */
  note = "beside",
}: {
  note?: "beside" | "below";
}) {
  return (
    <span
      className={`${styles.switch} ${note === "below" ? styles.noteBelow : ""}`}
      role="switch"
      aria-checked="false"
      aria-disabled="true"
      aria-label="Annotation, coming soon"
    >
      <span className={`${styles.label} bit`}>Annotation</span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.knob} />
      </span>
      <span className={`${styles.soon} bit`} aria-hidden="true">
        Coming soon
      </span>
    </span>
  );
}
