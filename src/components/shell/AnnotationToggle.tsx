"use client";

import { usePathname } from "next/navigation";
import styles from "./annotation.module.css";

/**
 * The switch for the annotated version of the site.
 *
 * Off, and not yet throwable. When it is, it turns on a layer of design
 * notes pinned to the page — why a thing is the way it is, said beside
 * the thing itself. Until then it is here because the site is a portfolio
 * and the reasoning is half of the work: naming the layer before it
 * exists is a promise, not a placeholder.
 *
 * It floats rather than living in a menu. The menus are a list of places
 * and a list of ways to reach her, and this is neither — it is a lens
 * over whatever page you are already on, so it travels with the window
 * rather than with the page.
 *
 * It is drawn as the real thing rather than as a disabled control that
 * has been greyed into illegibility: the track and the label are the
 * ones it will have, in the grey the palette keeps for a label, and the
 * only sign that it will not move yet is the word that comes up beside
 * it. The two cursors say it too — nothing here takes a pointer.
 */
export default function AnnotationToggle() {
  /*
    One page keeps its own things in this corner. The brand run is the
    only surface whose foot is pinned to the window rather than ending
    with the page — "drag or scroll" above the sign-off, both at the
    left gutter — so there the control stands above that pair instead of
    on top of it. Everywhere else the corner is empty and it sits in it.
  */
  const onBrand = usePathname().startsWith("/brand");

  return (
    <div className={`${styles.dock} ${onBrand ? styles.lifted : ""}`}>
      <span
        className={styles.switch}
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
    </div>
  );
}
