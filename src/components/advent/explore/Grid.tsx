"use client";

import { useState } from "react";
import { doors, kinds, type Kind } from "@/data/advent";
import { demoFor } from "../demos";
import styles from "../advent.module.css";

/* Three shapes, cycling, so a wall of placeholders still has a rhythm.
   A tile with something in it takes the height that thing needs. */
const RATIOS = ["4 / 3", "1 / 1", "3 / 4"];

/**
 * D — the wall, filtered.
 *
 * The same single link, but the twenty-five are a masonry of their own
 * shapes rather than a grid of identical boxes: each one is as tall as
 * what is in it, which is the honest answer when the set runs from a
 * switch to a scrubber.
 *
 * The chips are the other half. Twenty-five of anything is a lot to
 * arrive at, and four kinds is the difference between a wall you scroll
 * past and one you can ask a question of — "show me the gestures" is a
 * thing a visitor wants and a thing a post can link to.
 *
 * Nothing is hidden on a filter: the wall re-lays rather than paginating,
 * so the count under the chips is always the whole truth about what is
 * on screen.
 */
export default function Grid() {
  const [kind, setKind] = useState<Kind | "All">("All");
  const shown = kind === "All" ? doors : doors.filter((d) => d.kind === kind);

  return (
    <div>
      <div className={styles.chips} role="tablist" aria-label="Kinds">
        {(["All", ...kinds] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={k === kind}
            className={`${styles.chip} bit`}
            data-on={k === kind ? "" : undefined}
            onClick={() => setKind(k)}
          >
            {k}
          </button>
        ))}
      </div>

      <p className={`${styles.chipCount} bit`}>
        {shown.length} {shown.length === 1 ? "interaction" : "interactions"}
      </p>

      <div className={styles.masonry}>
        {shown.map((door) => {
          const Demo = demoFor(door.day);
          return (
            <article className={styles.tile} key={door.day}>
              <div
                className={styles.tileArt}
                data-ready={Demo ? "" : undefined}
                style={
                  Demo
                    ? undefined
                    : ({ ["--ratio" as string]: RATIOS[door.day % 3] } as object)
                }
              >
                {Demo ? <Demo /> : null}

                {/* The second look, on hover: what it is, and the
                    invitation. Hidden from a reader without a pointer —
                    the caption under the tile already names it. */}
                <span className={styles.tileHover} aria-hidden="true">
                  <span className={`${styles.tileGo} bit`}>
                    {Demo ? "Try it" : "Not built yet"}
                  </span>
                </span>
              </div>

              <p className={styles.tileTitle}>{door.title}</p>
              <p className={styles.tileKind}>
                {door.kind}
                <span className={styles.tileDay}>
                  {" "}
                  · {String(door.day).padStart(2, "0")} Dec
                </span>
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
