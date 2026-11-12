"use client";

import { Fragment, useState } from "react";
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
            <Fragment key={project.slug}>
            <article
              className={styles.cover}
              style={{
                ["--d" as string]: `${140 + i * 70}ms`,
                /*
                  Width straight from the cover's own proportion, which is
                  what levels a row: two covers whose widths stand in the
                  same ratio as their shapes come out exactly as tall as
                  each other, with neither cropped nor matted to get
                  there. The portrait is the narrower of its pair — that
                  is what a portrait is — and the collage is sized so that
                  narrower still means large.
                */
                ["--w" as string]: `${cover.w / cover.h}`,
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

            {/* Breaks the line after the second cover. A cover takes its
                width from a grow factor against a zero basis, which is
                the only way two of them come out the same height — and a
                zero basis leaves flex-wrap nothing to wrap on. This
                full-width, zero-height item is the wrap. */}
            {i === 1 ? (
              <span className={styles.rowBreak} aria-hidden="true" />
            ) : null}
            </Fragment>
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
