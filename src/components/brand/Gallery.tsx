"use client";

import { useState } from "react";
import { brandProjects, coverOf } from "@/data/brand";
import Detail from "./Detail";
import styles from "./brand.module.css";

/**
 * The brand work, as one cover per project.
 *
 * It used to be every asset in one endless sideways run. The run was the
 * most distinctive thing on the site and the least legible: nothing was
 * named, so you could not tell four projects from twelve pictures, there
 * was no sign you were meant to scroll sideways, and two thirds of what
 * went past were slots for exports that have not landed. A project now
 * puts up one cover and says what it is; the rest of its set is behind it.
 *
 * Four covers across one screen, which is the shape the homepage and the
 * about page already are — this page scrolls no more than they do. The
 * frames are portrait and the art is contained inside them on its own
 * ground rather than cropped to fit, because a 16:9 slide and a 9:16
 * story both have to lead a project here and neither survives a square.
 */
export default function Gallery() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className={styles.galleryWrap}>
      <div className={styles.gallery}>
        {brandProjects.map((project, i) => {
          const cover = coverOf(project);
          const n = project.assets.length;
          return (
            <article
              className={styles.cover}
              key={project.slug}
              style={{
                ["--d" as string]: `${140 + i * 70}ms`,
                /*
                  Width from the cover's own shape, so nothing is cropped
                  or matted — but by its square root, not the ratio
                  itself. Straight proportion makes equal heights, and
                  equal heights made the one portrait in the row half the
                  width of the landscapes beside it: the lead project came
                  out the smallest thing on the page. Taking the root
                  halves that spread, so a portrait is a little narrower
                  and a good deal taller than its neighbours instead of
                  simply smaller. The lead cover then takes a sixth again
                  on top, because it is the one the page opens on.
                */
                ["--w" as string]: `${
                  Math.sqrt(cover.w / cover.h) * (i === 0 ? 1.18 : 1)
                }`,
                /* And a small drop, alternating, so the row reads as a
                   pinboard rather than a filmstrip. */
                ["--shift" as string]: `${[0, 2.75, 0.75, 3.5][i % 4]}rem`,
              }}
            >
              <button
                type="button"
                className={styles.coverBtn}
                onClick={() => setOpen(i)}
                aria-label={`Open ${project.name} — ${n} ${
                  n === 1 ? "piece" : "pieces"
                }`}
              >
                <span className={styles.coverFrame}>
                  {cover.src ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      className={styles.coverArt}
                      src={cover.src}
                      width={cover.w}
                      height={cover.h}
                      alt={cover.alt}
                      loading={i < 2 ? "eager" : "lazy"}
                    />
                  ) : (
                    /* The export has not landed. The frame is the real one,
                       so the row's shape does not change when it does. */
                    <span className={`${styles.coverSlot} ph`}>
                      <span className={`${styles.coverSlotLabel} bit`}>
                        {project.name}
                      </span>
                    </span>
                  )}
                </span>
              </button>

              <p className={styles.coverMeta}>
                <span className={styles.coverName}>{project.name}</span>
                <span className={styles.coverNote}>{project.note}</span>
              </p>
            </article>
          );
        })}
      </div>

      {open !== null ? (
        <Detail
          index={open}
          onClose={() => setOpen(null)}
          onStep={(dir) =>
            setOpen((i) =>
              i === null
                ? i
                : (i + dir + brandProjects.length) % brandProjects.length,
            )
          }
        />
      ) : null}
    </div>
  );
}
