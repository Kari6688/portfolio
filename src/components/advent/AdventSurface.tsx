"use client";

import Link from "next/link";
import { useState } from "react";
import Identity from "@/components/shell/Identity";
import NavBar from "@/components/shell/NavBar";
import SiteFooter from "@/components/shell/SiteFooter";
import { doors, kinds, builtCount, type Kind } from "@/data/advent";
import { demoFor } from "./demos";
import styles from "./advent.module.css";

/* Three shapes, cycling, so a wall of placeholders still has a rhythm.
   A tile with something in it takes the height that thing needs. */
const RATIOS = ["4 / 3", "1 / 1", "3 / 4"];

/**
 * Twenty-five interactions, on one page.
 *
 * It started as an advent calendar — a board of shut doors, one page
 * behind each, one link a day. One link wants the opposite: everything
 * the post is about on the page the post points at. So the doors are
 * gone and the things themselves are here, running, all twenty-five at
 * once.
 *
 * Masonry rather than a grid of identical boxes. The set runs from a
 * switch to a scrubber, so a common tile height is a lie about half of
 * them; columns let each one be as tall as what is in it. The order goes
 * down a column and then across, which for a set shown all at once is
 * worth the packing.
 *
 * The chips are the part a plain wall cannot do. Twenty-five is a lot to
 * arrive at, and four kinds is the difference between a wall you scroll
 * past and one you can ask a question of. The wall re-lays rather than
 * paginating, so the count under them is always the whole truth about
 * what is on screen.
 *
 * Each tile is live — the switch flips, the number counts, the button
 * copies — so nothing has to be clicked into. The link out is in the
 * label that comes up on hover, and only there: a tile that was itself
 * a link would navigate the first time anyone tried to use what is
 * inside it.
 */
export default function AdventSurface() {
  const [kind, setKind] = useState<Kind | "All">("All");
  const shown = kind === "All" ? doors : doors.filter((d) => d.kind === kind);

  return (
    <div className={styles.page}>
      <div className={styles.body}>
        <div className={styles.bodyLeft}>
          <Identity />
        </div>

        <div className={styles.bodyMain}>
          <header className={styles.head}>
            <p className={`${styles.eyebrow} bit`}>December 2026</p>
            <h1 className={`${styles.title} display`}>
              Twenty-five interactions.
            </h1>
            <p className={styles.blurb}>
              One a day until Christmas. A switch, a stepper, an undo — the
              small parts of an interface everyone has used a hundred times
              and nobody has had to think about, each one built properly and
              with the thinking shown.
            </p>
            <p className={`${styles.state} bit`}>
              <span className={styles.stateOn}>{builtCount} built</span>
              <span aria-hidden="true"> · </span>
              {25 - builtCount} to come
            </p>
          </header>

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

          <p className={`${styles.chipCount} bit`} aria-live="polite">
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

                    {/* The way to the one page this has of its own, which
                        is what a post about a single day links to. Only
                        the label is the link: the tile around it is the
                        interaction, and has to stay usable. */}
                    <span className={styles.tileHover}>
                      <Link href={`/25/${door.day}`} className={`${styles.tileGo} bit`}>
                        {Demo ? "Open ↗" : "Not built yet"}
                      </Link>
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

          <SiteFooter />
        </div>
      </div>

      <div className={styles.footer}>
        <span />
        <div className={styles.footerMid}>
          <NavBar active="advent" />
        </div>
      </div>
    </div>
  );
}
