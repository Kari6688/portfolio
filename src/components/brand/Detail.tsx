"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { brandProjects, coverOf, restOf } from "@/data/brand";
import styles from "./brand.module.css";

/* Small glyphs, drawn here rather than imported — there are four of them
   and no icon set to belong to. */
const Close = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <path
      d="M4 4l8 8M12 4l-8 8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const Expand = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <path
      d="M9.5 2.5H13.5V6.5M6.5 13.5H2.5V9.5M13.5 2.5l-4.5 4.5M2.5 13.5L7 9"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Collapse = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
    <path
      d="M13 3.5H9.5V7M3 12.5h3.5V9M9.5 7L13.5 3M6.5 9L2.5 13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg
    viewBox="0 0 16 16"
    width="14"
    height="14"
    aria-hidden="true"
    style={back ? { transform: "scaleX(-1)" } : undefined}
  >
    <path
      d="M3 8h10M9 4l4 4-4 4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * One project, opened.
 *
 * The panel is a page rather than a lightbox: the project's cover leads,
 * its facts sit beside it, and the writing and the rest of the set follow
 * underneath. It scrolls in place over a blurred page, so closing it puts
 * you back on the index exactly where you were.
 *
 * It used to open onto one asset out of the whole run, which meant the
 * same project could be reached thirteen different ways and the panel's
 * count read "07 / 13" — a number for a position in a list the reader
 * never saw. It is one of four now, and stepping moves between projects.
 *
 * Focus moves in on open and back to whatever opened it on close, and the
 * page behind is locked so a wheel gesture over the scrim does not move a
 * run the reader cannot see.
 */
export default function Detail({
  index,
  onClose,
  onStep,
}: {
  index: number;
  onClose: () => void;
  onStep: (dir: 1 | -1) => void;
}) {
  const project = brandProjects[index];
  const cover = coverOf(project);
  const [wide, setWide] = useState(false);
  /*
    Portalled to the body, and the portal is the point rather than tidiness.
    The page sits inside the peel's sheet, which is transformed and so opens
    a stacking context of its own — a z-index set in here is only ever
    compared against the sheet's other children, and the peel's own corner,
    a sibling of the whole sheet, sat on top of the panel however high the
    number went. Expanded, that put the grab handle directly over the
    shrink button and made it unclickable.
  */
  const [host, setHost] = useState<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setHost(document.body);
    returnTo.current = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const back = returnTo.current;
    return () => {
      document.body.style.overflow = overflow;
      back?.focus?.();
    };
  }, []);

  /* A step is a new project, so the reading starts at the top again. */
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onStep(1);
      else if (e.key === "ArrowLeft") onStep(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onStep]);

  /* Everything the cover is not. */
  const rest = restOf(project);

  if (!host) return null;

  return createPortal(
    <div
      className={styles.scrim}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={styles.panel}
        data-wide={wide ? "true" : "false"}
        role="dialog"
        aria-modal="true"
        aria-labelledby="brand-detail-title"
        tabIndex={-1}
      >
        <div className={styles.panelBar}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            aria-label="Close"
          >
            <Close />
          </button>

          <p className={`${styles.panelCount} bit`} aria-hidden="true">
            {String(index + 1).padStart(2, "0")} /{" "}
            {String(brandProjects.length).padStart(2, "0")}
          </p>

          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setWide((w) => !w)}
            aria-label={wide ? "Shrink" : "Fill the window"}
            aria-pressed={wide}
          >
            {wide ? <Collapse /> : <Expand />}
          </button>
        </div>

        <div className={styles.panelScroll} ref={scrollRef}>
          <div className={styles.panelTop}>
            <div className={styles.panelIntro}>
              <h2 className={styles.panelTitle} id="brand-detail-title">
                {project.name}
              </h2>
              {/* What kind of work and when, which the index shows under
                  the cover and the panel used to drop. */}
              <p className={styles.panelNote}>
                {project.note}
                <span aria-hidden="true"> · </span>
                {project.assets.length}{" "}
                {project.assets.length === 1 ? "piece" : "pieces"}
              </p>
              <p className={styles.panelBlurb}>{project.blurb}</p>

              <dl className={styles.facts}>
                {project.facts.map((f) => (
                  <div className={styles.fact} key={f.label}>
                    <dt className={styles.factLabel}>{f.label}</dt>
                    <dd className={styles.factValue}>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <figure className={styles.panelArtWrap}>
              {cover.src ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  className={styles.panelArt}
                  src={cover.src}
                  width={cover.w}
                  height={cover.h}
                  alt={cover.alt}
                />
              ) : (
                <span
                  className={`${styles.panelArt} ${styles.pieceSlot} ph`}
                  style={{ ["--ratio" as string]: `${cover.w} / ${cover.h}` }}
                >
                  <span className={`${styles.pieceSlotLabel} bit`}>
                    {cover.caption}
                  </span>
                </span>
              )}
              <figcaption className={`${styles.panelArtMeta} bit`}>
                {cover.caption}
              </figcaption>
            </figure>
          </div>

          <div className={styles.panelBody}>
            <p className={`${styles.panelKicker} bit`}>Overview</p>
            <p className={styles.panelLead}>{project.overview}</p>
            {project.body.map((para) => (
              <p className={styles.panelPara} key={para.slice(0, 40)}>
                {para}
              </p>
            ))}
          </div>

          {rest.length ? (
            <div className={styles.panelMore}>
              <p className={`${styles.panelKicker} bit`}>
                The rest of the set
              </p>
              <div className={styles.moreGrid}>
                {rest.map((asset) => (
                  <figure className={styles.more} key={asset.slug}>
                    {asset.src ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        className={styles.moreArt}
                        src={asset.src}
                        width={asset.w}
                        height={asset.h}
                        alt={asset.alt}
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className={`${styles.moreArt} ${styles.pieceSlot} ph`}
                        style={{
                          ["--ratio" as string]: `${asset.w} / ${asset.h}`,
                        }}
                      >
                        <span className={`${styles.pieceSlotLabel} bit`}>
                          {asset.caption}
                        </span>
                      </span>
                    )}
                    <figcaption className={`${styles.moreMeta} bit`}>
                      {asset.caption}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ) : null}

          <div className={styles.panelStep}>
            <button
              type="button"
              className={styles.stepBtn}
              onClick={() => onStep(-1)}
            >
              <Arrow back />
              <span>
                {
                  brandProjects[
                    (index - 1 + brandProjects.length) % brandProjects.length
                  ].name
                }
              </span>
            </button>
            <button
              type="button"
              className={styles.stepBtn}
              onClick={() => onStep(1)}
            >
              <span>
                {brandProjects[(index + 1) % brandProjects.length].name}
              </span>
              <Arrow />
            </button>
          </div>
        </div>
      </div>
    </div>,
    host,
  );
}
